"""Dựng trang vào _site/: GitHub Actions đăng đúng thư mục này.

Trang nguồn nằm trong pages/ (chia nhóm cho dễ tìm) nhưng khi đăng đều về gốc,
nên địa chỉ không đổi. Xem thử ở máy:
    python3 tools/dung_trang.py && python3 -m http.server -d _site
"""
from pathlib import Path
import hashlib
import re
import shutil
import subprocess
import sys
from sync_menu import navigation

REPO = Path(__file__).resolve().parent.parent
SITE = REPO / '_site'


# Trình duyệt tải trước trang khi khách rê chuột hoặc chạm vào liên kết, nên bấm là hiện ngay.
TAI_TRUOC = ('<script type="speculationrules">{"prefetch":[{"where":{"and":[{"href_matches":"/*"},'
             '{"not":{"href_matches":"/*quan-tri*"}},{"not":{"selector_matches":"[download]"}}]},'
             '"eagerness":"moderate"}]}</script>\n')


def version_assets():
    # Ghép những nhóm stylesheet liền nhau, giữ thứ tự CSS riêng của từng trang.
    css = SITE / 'assets/css'
    bundles = {}
    for name, parts in [('nen-chung', ('fonts', 'tokens', 'site')),
                        ('net-chung', ('thanh-phan', 'bieu-mau', 'bang', 'hop-thoai', 'net-ve', 'thanh-cuon', 'dieu-huong'))]:
        (css / f'{name}.css').write_text('\n'.join((css / f'{part}.css').read_text() for part in parts))
        if name == 'net-chung':
            continue
        links = [f'<link rel="stylesheet" href="assets/css/{part}.css">' for part in parts]
        bundles['\n'.join(links)] = f'<link rel="stylesheet" href="assets/css/{name}.css">'
    # Phiên bản của mô-đun phụ phải đi theo cả đường mở ván và chơi tiếp.
    js = SITE / 'assets/js'
    # Bản CSS phụ được tải qua @import và JS cũng phải đổi phiên bản.
    for dependency, consumers in [('ky-uc-tuoi-tho.css', [(css/'chuyen-lang.css', './ky-uc-tuoi-tho.css')]),
                                  ('ban-bang-huu.css', [(js/'ban-bang-huu.js', '../css/ban-bang-huu.css')]),
                                  ('phong.css', [(js/'phong.js', '../css/phong.css')])]:
        digest = hashlib.sha256((css/dependency).read_bytes()).hexdigest()[:12]
        for path, ref in consumers:
            path.write_text(path.read_text().replace(ref, f'{ref}?v={digest}'))
    for module in ('vat-ly.js', 'phong.js', 'san-hoi-song.js', 'to-he-song.js', 'anh-gio.js', 'khong-khi-lang.js', 'canh-hoi.js', 'giu-van.js', 'ban-hoi.js', 'so-hoi.js',
                   'ban-bang-huu.js', 'khoanh-khac.js', 'ky-uc-tuoi-tho.js', 'xuong-dieu.js', 'goc-hoi-thiep.js', 'to-he-core.js', 'to-he-ve.js', 'goc-hoi-to-he.js', 'dong-ho-motifs.js', 'dong-ho-ink.js', 'dong-ho-core.js', 'dong-ho-template.js', 'dong-ho-draft.js', 'dong-ho-ve.js', 'dong-ho-touch.js', 'goc-hoi-dong-ho.js'):
        digest = hashlib.sha256((js / module).read_bytes()).hexdigest()[:12]
        for path in js.glob('*.js'):
            src = path.read_text()
            ref = f"'./{module}'"
            if ref in src:
                path.write_text(src.replace(ref, f"'./{module}?v={digest}'"))
    # Chỉ đổi URL khi nội dung CSS hoặc JS thay đổi.
    versions = {
        path.relative_to(SITE).as_posix(): hashlib.sha256(path.read_bytes()).hexdigest()[:12]
        for folder in ('css','js') for path in (SITE/'assets'/folder).glob('*.'+folder)
    }
    pattern = re.compile(r'(assets/(?:css|js)/[\w.-]+\.(?:css|js))(?=")')
    for page in SITE.rglob('*.html'):
        html = page.read_text()
        updated = html
        for links, bundle in bundles.items():
            updated = updated.replace(links, bundle)
        # Mọi trang có head, kể cả bài sinh tự động. Bỏ qua tệp xác minh Google.
        if '</head>' in updated:
            # 404 có thể hiện ở đường dẫn bất kỳ nên dùng gốc của GitHub Pages.
            prefix = '/cai-bang-channel/' if page.name == '404.html' else '../' * (len(page.relative_to(SITE).parts) - 1)
            # Khai báo trước khi tải CSS để trình duyệt biết sớm trang có hiệu ứng chuyển cảnh.
            updated = updated.replace('<head>', '<head>\n<style>@media(prefers-reduced-motion:no-preference){@view-transition{navigation:auto}}</style>', 1)
            current = page.relative_to(SITE).as_posix()
            slot = '<header class="wrap"></header>'
            if updated.count(slot) != 1:
                raise ValueError(f'{current} thiếu khung điều hướng dùng chung')
            updated = updated.replace(slot, navigation('./' if current == 'index.html' else current, prefix))
            link = f'<link rel="stylesheet" href="{prefix}assets/css/net-chung.css">'
            updated = updated.replace('</head>', link + '\n</head>', 1)
        if 'assets/js/hoi-lang.js' in updated or 'assets/css/san-dinh.css' in updated:
            updated = updated.replace('</head>', '<link rel="stylesheet" href="assets/css/khong-khi-lang.css">\n</head>', 1)
        updated = pattern.sub(lambda m: m[1]+'?v='+versions[m[1]], updated)
        if page.name != 'quan-tri.html':
            updated = updated.replace('</head>', TAI_TRUOC + '</head>', 1)
        if updated != html:
            page.write_text(updated)


# Trang đã gom vào trang khác: địa chỉ cũ vẫn dẫn tới đúng chỗ.
DA_GOM = {'so-nam.html': 'bang-su.html', 'dau-chan.html': 'thanh-tuu.html#dau-chan',
          'luu-but.html': 'gop-chuyen.html#luu-but', 'bang-huu.html': 'gop-chuyen.html#bang-huu',
          'hoi-dap.html': 've-cai-bang.html'}


def redirects():
    for old, new in DA_GOM.items():
        path, _, anchor = new.partition('#')
        (SITE / old).write_text(
            '<!doctype html>\n<html lang="vi"><meta charset="utf-8"><title>Đã dời trang · Cái Bang Channel</title>'
            '<meta name="robots" content="noindex">'
            f'<script>location.replace("{path}"+location.search+(location.hash||"{"#" + anchor if anchor else ""}"))</script>'
            f'<noscript><meta http-equiv="refresh" content="0; url={new}"></noscript>'
            f'<a href="{new}">Trang này đã dời, bấm để ghé.</a></html>\n')


def build():
    shutil.rmtree(SITE, ignore_errors=True)
    for folder in ('assets', 'data'):
        shutil.copytree(REPO / folder, SITE / folder)
    for source in sorted((REPO / 'pages').glob('*/*')):
        target = SITE / source.name
        if target.exists():
            raise SystemExit(f'Hai trang trùng tên: {source.name}')
        shutil.copy2(source, target)
    subprocess.run([sys.executable, '-B', REPO / 'tools' / 'tao_trang.py'], check=True)
    version_assets()
    redirects()


if __name__ == '__main__':
    build()
