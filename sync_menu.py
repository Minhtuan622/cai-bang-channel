"""Generate static headers for all pages. Run from the repository root."""
from pathlib import Path
import re

links = {
    './': 'Tổng đàn',
    'chuyen-giang-ho.html': 'Chuyện giang hồ',
    've-cai-bang.html': 'Về Cái Bang',
    'nhat-ky-anh.html': 'Nhật ký ảnh',
    'ban-do.html': 'Bản đồ',
    'so-tay.html': 'Sổ tay',
    'hoi-quan.html': 'Hội quán',
}
root = Path('dist') if Path('dist/index.html').exists() else Path('.')
header = re.compile(r'<header class="wrap">.*?</header>', re.S)
template = header.search((root / 'index.html').read_text()).group().replace('href="#top" class="logo"', 'href="./" class="logo"')
for path in root.glob('*.html'):
    current = {'index.html': './', 'bai-viet.html': 'chuyen-giang-ho.html', 'gop-chuyen.html': 'hoi-quan.html'}.get(path.name, path.name)
    items = []
    for url, label in links.items():
        attr = ' aria-current="page"' if current == url else ''
        items.append(f'<a href="{url}"{attr}>{label}</a>')
    block = re.sub(r'(<nav [^>]+>).*?</nav>', lambda m: m[1]+'\n'+'\n'.join(items)+'\n</nav>', template, flags=re.S)
    page, count = header.subn(lambda m: block, path.read_text())
    assert count == 1, path
    path.write_text(page)
