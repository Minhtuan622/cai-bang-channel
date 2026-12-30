"""Generate shared static navigation and footer for GitHub Pages."""
from pathlib import Path
import re

links = {
    './': 'Tổng đàn',
    'thoai-ban.html': 'Video',
    'chuyen-giang-ho.html': 'Chuyện giang hồ',
    'nhat-ky-anh.html': 'Nhật ký ảnh',
    've-cai-bang.html': 'Về kênh',
    'hoi-quan.html': 'Hội quán',
}
groups = {
    'chuyen-giang-ho.html': {
        'chuyen-giang-ho.html#chuyen': 'Ba hồi chuyện ảnh',
        'ban-do.html': 'Bản đồ hành tẩu',
        'ky-su.html': 'Giang hồ ký sự',
        'hau-truong.html': 'Hậu trường',
        've-que.html': 'Về quê ăn Tết',
        'chuyen/du-ky.html': 'Tủ du ký',
        'so-nam.html': 'Sổ cuối năm',
    },
    'hoi-quan.html': {
        'cao-thi.html': 'Cáo thị',
        'cai-dat.html': 'Cài đặt',
        'goc-vui.html': 'Góc vui',
    },
    've-cai-bang.html': {
        'bang-su.html': 'Bang sử',
        'quan-hung.html': 'Quần hùng',
        'do-nghe.html': 'Đồ nghề hành tẩu',
        'so-tay.html': 'Sổ tay thương hiệu',
        'thu-vien.html': 'Thư viện truyền thông',
        'hoi-dap.html': 'Hỏi đáp',
    },

}
# Các trang trong Góc vui không nằm trên menu nhưng vẫn thuộc Hội quán.
vui = {'xin-que.html', 'danh-thiep.html', 'thanh-tuu.html', 'dau-chan.html', 'tuu-quan.html',
       'dich-tram.html', 'luu-but.html', 'gop-chuyen.html', 'bang-huu.html'}
root = Path(__file__).resolve().parent.parent / 'pages'
header = re.compile(r'<header class="wrap">.*?</header>', re.S)
template = header.search((root / 'chinh' / 'index.html').read_text()).group()
footer = """<footer class="wrap">
<div class="wrap farewell">
<p>Giang hồ tái ngộ!</p>
<small><img src="assets/img/small/logo.webp" width="66" height="44" loading="lazy" alt="">Cái Bang Channel <span>·</span> Từ 2020</small>
</div>
</footer>"""

for path in root.glob('*/*.html'):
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
            state = ' parent-active' if active or current == url else ''
            item = (f'<div class="nav-group"><button class="expand{state}" type="button" '
                    f'aria-expanded="false" aria-controls="{key}-links">{label}</button>'
                    f'<div class="subnav" id="{key}-links" hidden>')
            heading = 'Về Cái Bang' if key == 've-cai-bang' else label
            for target, name in [(url, heading), *children.items()]:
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
