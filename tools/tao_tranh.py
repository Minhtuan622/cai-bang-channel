"""Vẽ hình điểm thêm vào tranh thủy mặc theo từng dịp lễ.

Mỗi dịp có hai hình: assets/img/holiday/overlay/<mã>-treo.svg (treo từ mép trên) và assets/img/holiday/overlay/<mã>-dat.svg
(đặt ở chân tranh). le-hoi.js ghép chúng vào các chỗ trống của từng bức tranh.
Sửa hình ở đây rồi chạy: python3 tao_tranh.py
"""
from pathlib import Path

from tao_canh import *  # dùng chung nét vẽ với tranh chân trang


def cord(x, h):
    return path(f'M{x} 0Q{x + 6} {h / 2} {x} {h}', stroke=INK, w=3)


def branch(petal, core=AMBER, leaf=None):
    wood = path('M400 6Q310 10 250 60Q200 100 120 96M262 52Q250 130 270 175M200 90Q175 130 120 160M320 20Q300 80 320 110', stroke=INK, w=9)
    spots = ((120, 96), (165, 98), (215, 78), (250, 62), (300, 25), (270, 172), (258, 130), (122, 160), (160, 135), (320, 108), (350, 14), (188, 108))
    out = ''.join(bloom(x + dx, y + dy, r, petal, core) for x, y in spots for dx, dy, r in ((0, 0, 15), (19, 13, 10), (-15, 16, 8)))
    if leaf:
        out += ''.join(f'<ellipse cx="{x}" cy="{y + 26}" rx="18" ry="6" fill="{leaf}" transform="rotate(35 {x} {y + 26})"/>' for x, y in spots[::2])
    return wood + out


def strings(body, xs=((90, 130), (200, 190), (310, 110))):
    return path('M20 0Q200 46 380 0', stroke=INK, w=3) + ''.join(cord(x, h) + body(x, h) for x, h in xs)


def garland(petal, core=AMBER):
    return strings(lambda x, h: ''.join(bloom(x, y, 17, petal, core, 6) for y in range(46, h + 1, 36)))


def bunting(colors, stars=False):
    out = path('M0 6Q200 86 400 6', stroke=INK, w=3)
    for i in range(9):
        t = (i + .5) / 9
        x, y = 400 * t, 6 + 160 * t * (1 - t)
        out += path(f'M{x - 20} {y - 2}H{x + 20}L{x} {y + 52}Z', colors[i % len(colors)])
        if stars:
            out += star(x, y + 16, 10, '#ffd94a')
    return out


def lamp_at(x, h, c=RED, s=1):
    return lantern(x, h, s, c, h)


FLAGS = bunting(['#c42b1f'], True)
HANG = {
    'year': burst(95, 110, 66, RED) + burst(285, 80, 52, AMBER) + burst(235, 215, 40, YELLOW),
    'tet': branch(YELLOW, '#b4561f') + lamp_at(70, 70) + lamp_at(160, 130, RED, .8),
    'full': lamp_at(80, 60, AMBER) + lamp_at(200, 130, RED, 1.15) + lamp_at(320, 80, AMBER, .9),
    'moon': cord(135, 70) + g(135, 135, star(0, 0, 66, RED) + star(0, 0, 40, YELLOW) + f'<circle r="68" fill="none" stroke="{AMBER}" stroke-width="6"/>') + lamp_at(285, 120, AMBER) + lamp_at(350, 55, RED, .75),
    'love': strings(lambda x, h: ''.join(heart(x, y, .55) for y in range(50, h + 1, 46))),
    'women': garland(PINK),
    'youth': bunting(['#3f7fc0', YELLOW, RED, OLIVE]) + kite(285, 180, 1, '#3f7fc0', CREAM, False),
    'hung': cord(110, 40) + cord(290, 40) + ''.join(g(x, 40, ''.join(path(f'M{-i} 0H{i}V{i * 2.6}L0 {i * 2.2}L{-i} {i * 2.6}Z', c) for i, c in ((58, '#2f6a8a'), (46, RED), (32, YELLOW), (18, OLIVE)))) for x in (110, 290)),
    'book': strings(lambda x, h: book(x, h + 20, .5, 8 if x % 20 else -8)),
    'april': FLAGS + dove(120, 170, 1.1) + dove(290, 200, .8),
    'may': strings(lambda x, h: sheaf(x, h + 70, .55)),
    'victory': branch(WHITE, PINK, OLIVE),
    'birthday': strings(lambda x, h: lotus(x, h + 16, .75)),
    'buddha': strings(lambda x, h: lotus(x, h + 14, .6, '#e8b85a'), ((90, 110), (310, 90))) + bunting(['#3f6fb5', YELLOW, RED, WHITE, AMBER]),
    'children': kite(100, 90, 1.1) + kite(225, 150, .75, AMBER, CREAM) + kite(320, 75, .9, OLIVE, PINK),
    'ngo': strings(lambda x, h: zongzi(x, h + 62, .8)),
    'family': lamp_at(120, 90, AMBER, 1.1) + lamp_at(250, 140, AMBER, .9),
    'memory': garland(WHITE, YELLOW),
    'august': FLAGS,
    'parents': branch(PINK, RED, OLIVE),
    'sep': FLAGS + burst(100, 180, 52, RED) + burst(300, 190, 44, YELLOW),
    'school': branch('#cf4128', YELLOW, OLIVE),
    'capital': FLAGS + dove(200, 180, 1.3),
    'vnwomen': garland('#e9a79a', YELLOW),
    'teachers': garland(YELLOW),
    'army': FLAGS + g(200, 165, star(0, 0, 52, '#c42b1f') + star(0, 0, 24, '#ffd94a')),
    'christmas': path('M0 0H400V14Q360 70 320 30Q280 96 240 40Q200 110 160 40Q120 96 80 30Q40 70 0 14Z', DARK) + ''.join(dot(x, y, 14, c) for x, y, c in ((40, 40, RED), (120, 58, YELLOW), (200, 68, RED), (280, 58, YELLOW), (360, 40, RED))) + star(200, 100, 20),
}

# Gốc (200, 400): đáy giữa của hình.
LANTERN_STAR = g(200, 260, path('M0 40V140', stroke=INK, w=6) + star(0, 0, 70, RED) + star(0, 0, 42, YELLOW))
GROUND_ART = {
    'year': g(200, 372, ''.join(path(f'M{x} 0v-62h46v62Z', c, INK, 4) + path(f'M{x} -34h46M{x + 23} -62v62', stroke=YELLOW, w=6) for x, c in ((-80, RED), (-14, OLIVE), (44, AMBER)))),
    # Cặp bánh chưng buộc lạt bên chậu mai nhỏ.
    'tet': tree(262, 322, YELLOW, .62) + g(262, 392, path('M-46-72H46L32 0H-32Z', RED, INK, 4) + path('M-50-72H50', stroke=INK, w=10) + star(0, -36, 16)) + ''.join(g(x, y, path('M-44-30L-28-48H52L36-30Z', DARK, INK, 4) + path('M36-30L52-48V14L36 32Z', DARK, INK, 4) + path('M-44-30H36V32H-44Z', OLIVE, INK, 4) + path('M-4-30V32M-44 1H36M-4-30L12-48', stroke=CREAM, w=5), .9) for x, y in ((120, 362), (172, 368))),
    'full': sky_lantern(150, 380, 1.5) + sky_lantern(280, 395, 1.1),
    'moon': g(200, 360, path('M-130 0H130L108 36H-108Z', BROWN) + ''.join(dot(x, -30, 38, AMBER) + bloom(x, -30, 16, YELLOW, BROWN, 6) for x in (-70, 16)) + path('M62-68h60v60h-60z', YELLOW, BROWN, 5)),
    'love': bunch(200, 390, RED, 1.5),
    'women': bunch(200, 390, PINK, 1.6, 4),
    'youth': flag(130, 395, 1.3),
    'hung': drum(200, 300, 1.05),
    'book': book(200, 385, 1.7),
    'april': flag(120, 395, 1.3) + bunch(300, 392, YELLOW, .9, 8),
    'may': sheaf(140, 385, 1.5) + sheaf(270, 395, 1.2),
    'victory': flag(120, 395, 1.3) + tree(300, 395, WHITE, .9, PINK, 12),
    'birthday': pond(200, 362),
    'buddha': pond(200, 362),
    'children': LANTERN_STAR.replace(RED, '#3f7fc0') + bunch(90, 395, AMBER, .9, 31),
    'ngo': zongzi(130, 392, 1.5) + zongzi(240, 396, 1.3) + zongzi(188, 310, 1.2),
    'family': house(200, 390, 1.45, CREAM, BROWN),
    'memory': candle(120, 385, 1.6) + candle(185, 395, 1.3) + bunch(290, 390, WHITE, 1.2, 13),
    'august': flag(100, 395, 1.1) + flag(230, 398, 1.4),
    'parents': pond(200, 362),
    'sep': flag(120, 395, 1.45, 220) + lotus(300, 370, 1.2),
    'school': school_drum(200, 390),
    'capital': g(.0 + 200, 390, '') + bunch(200, 390, WHITE, 1.5, 19),
    'vnwomen': bunch(200, 390, PINK, 1.6, 21),
    'teachers': bunch(170, 390, YELLOW, 1.5, 23) + book(300, 385, .8),
    'army': flag(120, 395, 1.45),
    'christmas': pine(200, 395, 1.3),
    'moon_extra': '',
}
del GROUND_ART['moon_extra']
GROUND_ART['moon'] += LANTERN_STAR.replace('translate(200 260)', 'translate(330 230)')
SHADOW = f'<ellipse cx="200" cy="390" rx="150" ry="11" fill="{INK}" opacity=".28"/>'
GROUND_ART = {name: SHADOW + body for name, body in GROUND_ART.items()}


def ink(w, h):
    # Viền mực đậm và hạt giấy để hình ăn với nét tranh vẽ tay.
    return (f'<filter id="muc" x="0" y="0" width="{w}" height="{h}" filterUnits="userSpaceOnUse">'
            '<feTurbulence type="fractalNoise" baseFrequency=".07" numOctaves="2" seed="4"/>'
            '<feDisplacementMap in="SourceGraphic" scale="6" xChannelSelector="R" yChannelSelector="G" result="net"/>'
            '<feMorphology in="net" operator="dilate" radius="1.8" result="day"/>'
            '<feColorMatrix in="day" values="0 0 0 0 .16  0 0 0 0 .1  0 0 0 0 .06  0 0 0 .85 0" result="vien"/>'
            '<feTurbulence type="fractalNoise" baseFrequency=".12" numOctaves="3" seed="9"/>'
            '<feColorMatrix values="0 0 0 0 .25  0 0 0 0 .14  0 0 0 0 .05  0 0 0 1.1 -.45" result="loang"/>'
            '<feComposite in="loang" in2="net" operator="in" result="bong"/>'
            '<feMerge><feMergeNode in="vien"/><feMergeNode in="net"/><feMergeNode in="bong"/></feMerge></filter>')


folder = Path(__file__).resolve().parent.parent / 'assets' / 'img' / 'holiday' / 'overlay'
folder.mkdir(exist_ok=True)
for kind, scenes, h in (('treo', HANG, 320), ('dat', GROUND_ART, 400)):
    for name, body in scenes.items():
        (folder / f'{name}-{kind}.svg').write_text(
            f'<svg xmlns="http://www.w3.org/2000/svg" width="400" height="{h}" viewBox="0 0 400 {h}"><defs>{ink(400, h)}</defs><g filter="url(#muc)">{body}</g></svg>\n')
assert set(HANG) == set(GROUND_ART) == set(SCENES)
print(len(HANG) + len(GROUND_ART), 'hình')
