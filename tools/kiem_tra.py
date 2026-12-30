"""Tìm liên kết hỏng và ảnh lỗi. Thoát mã 1 khi có lỗi để GitHub báo cho chủ kênh."""
from datetime import date
from html.parser import HTMLParser
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import unquote, urlsplit
from urllib.request import Request, urlopen
import json
import re
import sys

ROOT = Path(__file__).resolve().parent.parent / '_site'
SITE_PATH = '/cai-bang-channel/'


class Refs(HTMLParser):
    def __init__(self):
        super().__init__()
        self.found = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == 'link' and attrs.get('rel') in ('preconnect', 'dns-prefetch'):
            return
        for name in ('href', 'src', 'data-day', 'data-night'):
            if attrs.get(name):
                self.found.append(attrs[name])


def local_target(page, ref):
    path = unquote(urlsplit(ref).path)
    if not path:
        return None
    if path.startswith(SITE_PATH):
        target = ROOT / path[len(SITE_PATH):]
    elif path.startswith('/'):
        target = ROOT / path.lstrip('/')
    else:
        target = page.parent / path
    return target / 'index.html' if target.is_dir() else target


def broken_image(file):
    head = file.read_bytes()[:12]
    kind = file.suffix.lower()
    if kind in ('.jpg', '.jpeg'):
        return not head.startswith(b'\xff\xd8')
    if kind == '.png':
        return not head.startswith(b'\x89PNG')
    if kind == '.webp':
        return head[:4] != b'RIFF' or head[8:12] != b'WEBP'
    return not head


LOAI = {'video', 'post', 'event', 'member', 'place', 'photo', 'news', 'note', 'friend', 'gift', 'quote', 'behind'}


def check_content(records):
    """Lỗi dữ liệu làm trang hiện sai hoặc hai mục đè lên nhau."""
    errors, seen = [], set()
    places = {r.get('id') for r in records if r.get('type') == 'place'}
    for row in records:
        name = 'content.json: ' + str(row.get('id'))
        if not re.fullmatch(r'[\w-]+', str(row.get('id', ''))):
            errors.append(name + ' có mã không hợp lệ')
        elif row['id'] in seen:
            errors.append(name + ' trùng mã')
        seen.add(row.get('id'))
        if row.get('type') not in LOAI:
            errors.append(name + ' sai loại')
        if not row.get('title') or not row.get('text'):
            errors.append(name + ' thiếu tiêu đề hoặc nội dung')
        if row.get('date'):
            try:
                date.fromisoformat(row['date'])
            except ValueError:
                errors.append(name + ' sai ngày ' + row['date'])
        elif row.get('type') in ('video', 'event'):
            errors.append(name + ' thiếu ngày')
        if row.get('place') and row['place'] not in places:
            errors.append(name + ' gắn địa điểm không còn nữa')
        if row.get('type') == 'place':
            try:
                float(row['lat']), float(row['lon'])
            except (KeyError, ValueError):
                errors.append(name + ' thiếu tọa độ')
    return errors


def check_local():
    errors, outside = [], {}
    for page in sorted([*ROOT.glob('*.html'), *(ROOT / 'chuyen').glob('*.html')]):
        parser = Refs()
        html = page.read_text()
        parser.feed(html)
        if '<head' in html and html.count('assets/css/net-chung.css') != 1:
            errors.append(f'{page.relative_to(ROOT)}: cần đúng một bộ CSS dùng chung')
        if '<head' in html:
            for key in ('giang-ho', 'hanh-trang'):
                if html.count(f'aria-controls="{key}"') != 1 or html.count(f'id="{key}"') != 1:
                    errors.append(f'{page.relative_to(ROOT)}: kiểm tra nút và hộp thoại {key}')
        for ref in parser.found:
            if ref.startswith(('http://', 'https://')):
                outside.setdefault(ref, page.name)
            elif not ref.startswith(('#', 'mailto:', 'tel:', 'data:', 'javascript:')):
                target = local_target(page, ref)
                if target and not target.exists():
                    errors.append(f'{page.relative_to(ROOT)}: thiếu {ref}')
    records = json.loads((ROOT / 'data'/'content.json').read_text())
    errors += check_content(records)
    for item in records:
        photo = item.get('photo', '')
        if re.fullmatch('[a-z]+', photo) and not (ROOT / 'assets' / 'img' / 'photos' / (photo + '.jpg')).exists():
            errors.append(f'content.json: {item["id"]} thiếu ảnh {photo}')
        if photo.startswith('tai-len/') and not (ROOT / 'assets' / 'img' / photo).is_file():
            errors.append(f'content.json: {item["id"]} thiếu ảnh {photo}')
        if item.get('video'):
            outside.setdefault(item['video'], 'content.json')
    for folder in ('assets/img',):
        for file in (ROOT / folder).rglob('*'):
            if file.suffix.lower() in ('.jpg', '.jpeg', '.png', '.webp') and broken_image(file):
                errors.append(f'Ảnh hỏng: {file.relative_to(ROOT)}')
    return errors, outside


def check_outside(links):
    errors = []
    for url, where in sorted(links.items()):
        # Chính trang mình đã kiểm tra trong kho.
        if url.startswith('https://minhtuan622.github.io' + SITE_PATH):
            continue
        video = re.search(r'(?:youtube\.com/watch\?v=|youtu\.be/)([\w-]{11})', url)
        # YouTube trả 200 cho video đã gỡ; oEmbed mới báo đúng.
        probe = f'https://www.youtube.com/oembed?format=json&url=https://youtu.be/{video[1]}' if video else url
        try:
            with urlopen(Request(probe, headers={'User-Agent': 'Mozilla/5.0 (compatible; CaiBangChannel/1.0)'}), timeout=20):
                pass
        except HTTPError as error:
            # Facebook và vài nơi chặn máy; chỉ báo khi chắc chắn đã mất.
            if error.code in (404, 410):
                errors.append(f'{where}: {url} trả về {error.code}')
        except OSError as error:
            print(f'::warning::Không gọi được {url}: {error}')
    return errors


if __name__ == '__main__':
    problems, links = check_local()
    if '--offline' not in sys.argv:
        problems += check_outside(links)
    for line in problems:
        print('::error::' + line)
    print(f'{len(problems)} lỗi')
    sys.exit(bool(problems))
