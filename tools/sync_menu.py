"""Điều hướng dùng chung. Dựng một lần cho từng trang, kể cả bài trong chuyen/."""
from pathlib import Path
import re

groups = [
    ('Lối chính', [
        ('./','Tổng đàn','house'), ('thoai-ban','Thoại bản','laptop'),
        ('chuyen-giang-ho','Chuyện giang hồ','peaks'), ('nhat-ky-anh','Nhật ký ảnh','camera'),
        ('ve-cai-bang','Về kênh','gourd'), ('hoi-quan','Hội quán','lantern'),
    ]),
    ('Dọc đường', [
        ('chuyen-giang-ho.html#chuyen','Ba hồi chuyện ảnh','river'), ('ban-do','Bản đồ hành tẩu','compass'),
        ('ky-su','Giang hồ ký sự','brush'), ('hau-truong','Hậu trường','tripod'),
        ('ve-que','Về quê ăn Tết','cake'), ('chuyen/du-ky','Tủ du ký','bike'),
    ]),
    ('Chuyện trong bang', [
        ('bang-su','Bang sử','book'), ('quan-hung','Quần hùng','coat'),
        ('do-nghe','Đồ nghề hành tẩu','bag'), ('so-tay','Sổ tay bổn bang','notes'),
        ('thu-vien','Tàng thư các','sd'), ('cao-thi','Cáo thị','drum'),
    ]),
    ('Góc vui', [
        ('hoi-lang','Hội làng','kite'),
        ('xin-que','Xin quẻ','knot'), ('danh-thiep','Danh thiếp','flag'),
        ('tuu-quan','Tửu quán','bottle'), ('dich-tram','Dịch trạm','letter'),
        ('thanh-tuu','Thành tựu','coin'), ('gop-chuyen','Góp chuyện','tea'),
        ('phuong-in-dong-ho','Phường in Đông Hồ','brush'),
    ]),
]


def navigation(current, prefix):
    def link(key, label, icon=None):
        url = key if key == './' or '#' in key else key+'.html'
        active = ' aria-current="page"' if current == url else ''
        picture = f'<img loading="lazy" alt="" src="{prefix}assets/img/muc/{icon}.webp">' if icon else ''
        return f'<a href="{prefix}{url}"{active}>{picture}{label}</a>'

    def panel(key, title, body):
        return f"""<dialog class="atlas" id="{key}" aria-labelledby="{key}-title">
<div class="atlas-top"><h2 id="{key}-title">{title}</h2>
<button type="button" class="atlas-close" aria-label="Đóng {title}" autofocus>×</button></div>
{body}
</dialog>"""

    sections = []
    for title, entries in groups:
        heading = link('goc-vui','Góc vui →') if title == 'Góc vui' else title
        tiles = '\n'.join(link(*entry) for entry in entries)
        sections.append(f'<section><h3>{heading}</h3><div class="tiles">{tiles}</div></section>')
    routes = panel('giang-ho','Giang hồ','\n'.join(sections))
    tools = panel('hanh-trang','Hành trang',f"""<div class="tiles">
{link('tim-kiem','Tìm kiếm','find')}
<button id="theme">Chế độ đêm</button>
<button id="phi-thu" aria-haspopup="dialog"><img loading="lazy" alt="" src="{prefix}assets/img/muc/bell.webp">Phi thư<span hidden></span></button>
{link('cai-dat','Bài trí','power')}
<a href="https://www.youtube.com/@caibangvlog"><svg aria-hidden="true"><use href="#youtube"/></svg>YouTube</a>
<a href="https://www.facebook.com/caibangchannel"><svg aria-hidden="true"><use href="#facebook"/></svg>Facebook</a>
</div>""")
    return f"""<header class="wrap">
<a href="{prefix}./" class="logo" aria-label="Cái Bang Channel"><img src="{prefix}assets/img/small/logo.webp" alt="" width="108" height="72"><span>Cái Bang <small>Channel</small></span></a>
<span class="le-dau" aria-hidden="true"><i></i></span>
<div class="portals" role="navigation" aria-label="Điều hướng chính">
<button aria-haspopup="dialog" aria-controls="giang-ho"><img alt="" src="{prefix}assets/img/muc/compass.webp">Giang hồ</button>
<button aria-haspopup="dialog" aria-controls="hanh-trang"><img alt="" src="{prefix}assets/img/muc/bundle.webp">Hành trang</button>
</div>
</header>
{routes}
{tools}"""


footer = """<footer class="wrap">
<div class="wrap farewell">
<p>Giang hồ tái ngộ!</p>
<small><img src="assets/img/small/logo.webp" width="66" height="44" loading="lazy" alt="">Cái Bang Channel <span>·</span> Từ 2020</small>
<a class="loi-quan-tri" href="quan-tri.html" rel="nofollow">Tổng quản đường</a>
</div>
</footer>"""

if __name__ == '__main__':
    root = Path(__file__).resolve().parent.parent / 'pages'
    for path in root.glob('*/*.html'):
        if path.name.startswith('google'):
            continue
        content = footer.replace('src="assets/', 'src="/cai-bang-channel/assets/').replace('href="quan-tri', 'href="/cai-bang-channel/quan-tri') if path.name == '404.html' else footer
        page, count = re.subn(r'<footer class="wrap">.*?</footer>', content, path.read_text(), flags=re.S)
        assert count == 1, path
        path.write_text(page)
