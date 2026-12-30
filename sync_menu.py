"""Generate shared static navigation and footer for GitHub Pages."""
from pathlib import Path
import re

links = {
    './': 'Tổng đàn',
    'chuyen-giang-ho.html': 'Chuyện giang hồ',
    'nhat-ky-anh.html': 'Nhật ký ảnh',
    'ban-do.html': 'Bản đồ hành tẩu',
    'hoi-quan.html': 'Hội quán',
}
groups = {
    'chuyen-giang-ho.html': {
        'chuyen-giang-ho.html#chuyen': 'Ba hồi chuyện ảnh',
        'thoai-ban.html': 'Thoại bản · Video',
        'ky-su.html': 'Giang hồ ký sự',
        'hau-truong.html': 'Hậu trường',
        'tim-kiem.html': 'Tìm kiếm',
        've-que.html': 'Về quê ăn Tết',
    },
    'hoi-quan.html': {
        'cao-thi.html': 'Cáo thị',
        've-cai-bang.html': 'Về Cái Bang',
        'bang-su.html': 'Bang sử',
        'quan-hung.html': 'Quần hùng',
        'so-tay.html': 'Sổ tay thương hiệu',
        'thu-vien.html': 'Thư viện truyền thông',
        'cai-dat.html': 'Cài đặt',
        'goc-vui.html': 'Góc vui',
    }
}
# Các trang trong Góc vui không nằm trên menu nhưng vẫn thuộc Hội quán.
vui = {'xin-que.html', 'danh-thiep.html', 'thanh-tuu.html', 'dau-chan.html', 'tuu-quan.html',
       'dich-tram.html', 'luu-but.html', 'gop-chuyen.html', 'bang-huu.html'}
root = Path(__file__).parent
header = re.compile(r'<header class="wrap">.*?</header>', re.S)
template = header.search((root / 'index.html').read_text()).group()
footer = """<footer class="wrap"><a class="wordmark" href="./">Cái Bang Channel</a>
<a href="ve-cai-bang.html">Về Cái Bang</a>
<a href="so-tay.html">Sổ tay thương hiệu</a>
<a href="goc-vui.html">Góc vui</a>
<a href="#top">Về đầu trang ↑</a></footer>"""

for path in root.glob('*.html'):
    if path.name.startswith('google'):
        continue  # Search Console verification file, not a page.
    current = './' if path.name == 'index.html' else path.name
    items = []
    for url, label in links.items():
        children = groups.get(url, {})
        active = current in children or (current == 'bai-viet.html' and url == 'chuyen-giang-ho.html') or (current in vui and url == 'hoi-quan.html')
        attr = ' aria-current="page"' if current == url else ' class="parent-active"' if active else ''
        item = f'<a href="{url}"{attr}>{label}</a>'
        if children:
            key = url.split('.')[0]
            item = f'<div class="nav-group">{item}' + (
                f'<button class="expand" aria-label="Mục con của {label}" aria-expanded="false" aria-controls="{key}-links"></button>'
                f'<div class="subnav" id="{key}-links" hidden>')
            for target, name in children.items():
                attr = ' aria-current="page"' if current == target else ''
                item += f'\n<a href="{target}"{attr}>{name}</a>'
            item += '\n</div></div>'
        items.append(item)
    block = re.sub(r'(<nav [^>]+>).*?</nav>', lambda m: m[1]+'\n'+'\n'.join(items)+'\n</nav>', template, flags=re.S)
    page, count = header.subn(lambda m: block, path.read_text())
    assert count == 1, path
    page, count = re.subn(r'<footer class="wrap">.*?</footer>', footer, page, flags=re.S)
    assert count == 1, path
    if path.name == '404.html':
        # Served at any depth, so local addresses must start at the site root.
        page = re.sub(r'\b(href|src|data-day|data-night)="(?!#|https?:|/|mailto:)(?:\./)?',
                      lambda m: m[1] + '="/cai-bang-channel/', page)
    path.write_text(page)
