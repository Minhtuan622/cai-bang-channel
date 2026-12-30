"""Tìm liên kết hỏng và ảnh lỗi. Thoát mã 1 khi có lỗi để GitHub báo cho chủ kênh."""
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


def check_local():
    errors, outside = [], {}
    for page in sorted([*ROOT.glob('*.html'), *(ROOT / 'chuyen').glob('*.html')]):
        parser = Refs()
        html = page.read_text()
        parser.feed(html)
        if '<head' in html and html.count('assets/css/net-chung.css') != 1:
            errors.append(f'{page.relative_to(ROOT)}: cần đúng một bộ CSS dùng chung')
        for ref in parser.found:
            if ref.startswith(('http://', 'https://')):
                outside.setdefault(ref, page.name)
            elif not ref.startswith(('#', 'mailto:', 'tel:', 'data:', 'javascript:')):
                target = local_target(page, ref)
                if target and not target.exists():
                    errors.append(f'{page.relative_to(ROOT)}: thiếu {ref}')
    for item in json.loads((ROOT / 'data'/'content.json').read_text()):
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
