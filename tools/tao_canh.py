"""Vẽ tranh chân trang cho từng dịp lễ: assets/img/holiday/footer/<mã lễ>.svg.

Mỗi tranh là một lớp phủ cùng khổ với doi.webp (2172x724), đặt chồng lên tranh đồi
gốc nên giữ được nét in mộc của chân trang. Sửa ở đây rồi chạy: python3 tao_canh.py
"""
from math import cos, pi, sin
from pathlib import Path
from random import Random

INK, AMBER, RED, OLIVE, BROWN = '#3b2a1e', '#c97a2b', '#a93a28', '#6d7743', '#96653a'
CREAM, YELLOW, PINK, WHITE, DARK, GREY = '#f4e9d6', '#e3ac35', '#d5827a', '#fbf6ec', '#515c35', '#cbbba2'


def g(x, y, body, s=1, r=0):
    return f'<g transform="translate({x} {y}) rotate({r}) scale({s})">{body}</g>'


def dot(x, y, r, c):
    return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{c}"/>'


def path(d, c='none', stroke=None, w=0):
    extra = f' stroke="{stroke}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"' if stroke else ''
    return f'<path d="{d}" fill="{c}"{extra}/>'


def star(x, y, r, c=YELLOW):
    points = ' '.join(f'{x + (r if i % 2 == 0 else r * .4) * sin(i * pi / 5):.1f},{y - (r if i % 2 == 0 else r * .4) * cos(i * pi / 5):.1f}' for i in range(10))
    return f'<polygon points="{points}" fill="{c}"/>'


def bloom(x, y, r, c, core=AMBER, n=5):
    return ''.join(dot(f'{x + r * .85 * sin(i * 2 * pi / n):.1f}', f'{y - r * .85 * cos(i * 2 * pi / n):.1f}', f'{r * .62:.1f}', c) for i in range(n)) + dot(x, y, f'{r * .45:.1f}', core)


def tree(x, y, petal, s=1, core=AMBER, seed=1):
    rnd = Random(seed)
    wood = path('M0 0Q-8-60 14-110Q30-150 10-205M8-92Q-40-130-92-140M16-118Q60-160 108-158M12-176Q-20-220-55-235M14-180Q45-225 70-245', stroke=INK, w=11)
    spots = [(10, -205), (-92, -140), (-60, -132), (108, -158), (70, -150), (-55, -235), (-25, -210), (70, -245), (40, -200), (-30, -118), (30, -250)]
    flowers = ''.join(bloom(px + rnd.randint(-22, 22), py + rnd.randint(-20, 20), rnd.choice((9, 12, 15)), petal, core) for px, py in spots for _ in range(3))
    return g(x, y, wood + flowers, s)


def lantern(x, y, s=1, c=RED, cord=40):
    return g(x, y, path(f'M0 {-cord}V0', stroke=INK, w=3) + f'<ellipse cy="30" rx="34" ry="28" fill="{c}"/>' + path('M-12 4Q-26 30-12 56M12 4Q26 30 12 56M0 2V58', stroke=YELLOW, w=2.5) + path('M-15 2H15M-15 58H15', stroke=INK, w=8) + path('M0 62V88M-6 66V84M6 66V84', stroke=c, w=3), s)


def sky_lantern(x, y, s=1):
    return g(x, y, path('M-22 0Q-30-52 0-54Q30-52 22 0Z', AMBER) + path('M-11-4Q-15-40 0-44Q15-40 11-4Z', YELLOW) + path('M-22 0H22', stroke=BROWN, w=5), s)


def flag(x, y, s=1, pole=190):
    return g(x, y, path(f'M0 0V{-pole}', stroke=INK, w=7) + path(f'M3 {-pole}Q45 {-pole - 16} 82 {-pole}T160 {-pole - 4}V{-pole + 98}Q125 {-pole + 112} 84 {-pole + 98}T3 {-pole + 100}Z', '#c42b1f') + star(82, -pole + 48, 30, '#ffd94a') + dot(0, -pole - 6, 8, YELLOW), s)


def burst(x, y, r, c):
    rays = ''.join(path(f'M{r * .3 * cos(a):.1f} {r * .3 * sin(a):.1f}L{r * cos(a):.1f} {r * sin(a):.1f}', stroke=c, w=6) + dot(f'{r * 1.18 * cos(a):.1f}', f'{r * 1.18 * sin(a):.1f}', 4, c) for a in (i * pi / 7 for i in range(14)))
    return g(x, y, rays)


def person(x, y, s=1, coat=INK, hat=True, dress=False):
    body = path('M-18-62Q0-74 18-62L26-8H-26Z' if dress else 'M-17-62Q0-72 17-62L19-18H-19Z', coat) + path('M-10-20L-12 0M10-20L12 0', stroke=INK, w=8) + dot(0, -80, 13, INK)
    head = path('M-32-83L0-112 32-83Q0-76-32-83Z', BROWN) if hat else ''
    return g(x, y, body + head, s)


def house(x, y, s=1, wall=CREAM, roof=RED):
    return g(x, y, path('M-74 0V-70H74V0Z', wall) + path('M-108-66Q-78-72-60-118H60Q78-72 108-66Z', roof) + path('M-62-118H62', stroke=INK, w=7) + path('M-18 0V-48H18V0Z', BROWN) + path('M-56-48h26v24h-26zM30-48h26v24H30z', INK), s)


def lotus(x, y, s=1, c=PINK):
    petals = ''.join(g(0, 0, path('M0 0Q-22-22 0-58Q22-22 0 0Z', c if i % 2 else '#e9a79a'), 1, a) for i, a in enumerate((-70, 70, -46, 46, -22, 22, 0)))
    return g(x, y, f'<ellipse cy="8" rx="62" ry="15" fill="{DARK}"/>' + petals + dot(0, -6, 6, YELLOW), s)


def pond(x, y):
    return f'<ellipse cx="{x}" cy="{y}" rx="270" ry="52" fill="{CREAM}" opacity=".85"/>' + lotus(x - 150, y, 1.1) + lotus(x + 20, y + 18, 1.5) + lotus(x + 180, y - 6, .9) + path(f'M{x - 70} {y - 8}q20-60 8-92', stroke=DARK, w=5) + g(x - 62, y - 108, path('M-18 6Q0-44 18 6Q0 18-18 6Z', PINK))


def bunch(x, y, petal, s=1, seed=3):
    rnd = Random(seed)
    heads = [(rnd.randint(-70, 70), rnd.randint(-150, -80)) for _ in range(13)]
    stems = ''.join(path(f'M0 0Q{px * .2:.0f} {py * .5:.0f} {px} {py}', stroke=DARK, w=4) for px, py in heads)
    return g(x, y, stems + ''.join(bloom(px, py, 17, petal, AMBER, 7) for px, py in heads) + path('M-30-48L30-48 14 6H-14Z', CREAM) + path('M-24-34H24', stroke=RED, w=8), s)


def kite(x, y, s=1, a=RED, b=YELLOW, tail=True):
    line = path('M0 52q-30 60 10 110t-20 120', stroke=INK, w=2.5) if tail else ''
    return g(x, y, path('M0-58L44 0 0 52-44 0Z', a) + path('M0-58V52L-44 0Z', b) + path('M-44 0H44M0-58V52', stroke=INK, w=3) + line, s)


def book(x, y, s=1, r=0):
    return g(x, y, path('M0 8Q-40-18-92-4V-70Q-40-84 0-58Q40-84 92-70V-4Q40-18 0 8Z', CREAM, INK, 5) + path('M0-58V8M-74-52q28-7 54 6M-74-32q28-7 54 6M20-46q28-13 54-6M20-26q28-13 54-6', stroke=BROWN, w=3), s, r)


def drum(x, y, s=1):
    rings = ''.join(f'<circle r="{r}" fill="none" stroke="{YELLOW}" stroke-width="4"/>' for r in (80, 62, 40))
    ticks = ''.join(g(0, 0, path('M-7-44L0-60 7-44Z', YELLOW), 1, i * 30) for i in range(12))
    return g(x, y, dot(0, 0, 88, BROWN) + rings + ticks + star(0, 0, 34), s)


def gate(x, y, s=1):
    return g(x, y, path('M-90 0V-110M90 0V-110', stroke=BROWN, w=20) + path('M-130-104Q-95-112-80-150H80Q95-112 130-104Z', RED) + path('M-80-146Q-58-156-48-186H48Q58-156 80-146Z', RED) + path('M-48-188H48M-82-150H82', stroke=INK, w=7) + path('M-70-108H70V-84H-70Z', CREAM), s)


def tower(x, y):
    floors = ''.join(path(f'M{-w} {-b}H{w}V{-b - 46}H{-w}Z', CREAM, INK, 4) + path(f'M{-w - 16} {-b - 46}H{w + 16}', stroke=BROWN, w=12) + path(f'M-14 {-b - 6}v-20q14-18 28 0v20Z', INK) for w, b in ((74, 0), (54, 46), (34, 92)))
    return g(x, y, f'<ellipse rx="210" ry="36" cy="12" fill="{GREY}"/>' + floors + path('M-34-140Q0-184 34-140Z', RED))


def stilt_house(x, y):
    return g(x, y, path('M-90 0V-52M-32 0V-52M32 0V-52M90 0V-52', stroke=INK, w=9) + path('M-108-52H108V-60H-108Z', BROWN) + path('M-92-60V-112H92V-60Z', CREAM, INK, 4) + path('M-126-106L-70-170H70L126-106Z', BROWN) + path('M-64-106h30v46h-30zM30-100h36v28H30z', INK))


def sheaf(x, y, s=1):
    stalks = ''.join(g(0, 0, path('M0 0V-112', stroke=BROWN, w=4) + ''.join(f'<ellipse cx="{dx}" cy="{-118 + i * 15}" rx="6" ry="12" fill="{YELLOW}" transform="rotate({dx * 3} {dx} {-118 + i * 15})"/>' for i in range(4) for dx in (-9, 9)), 1, a) for a in (-32, -16, 0, 16, 32))
    return g(x, y, stalks + path('M-20-36H20', stroke=RED, w=12), s)


def zongzi(x, y, s=1):
    return g(x, y, path('M-42 0L0-68 42 0Z', OLIVE, INK, 4) + path('M0-68L12 0M-26-26H28', stroke=CREAM, w=4), s)


def candle(x, y, s=1):
    return g(x, y, path('M-11 0V-60H11V0Z', CREAM, BROWN, 3) + path('M0-64Q-18-80 2-108Q0-90 10-82Q14-66 0-64Z', AMBER) + dot(0, -76, 5, YELLOW) + path('M-24 0H24', stroke=BROWN, w=9), s)


def pine(x, y, s=1):
    tiers = ''.join(path(f'M0 {t}L{w} {t + 78}Q0 {t + 98}{-w} {t + 78}Z', c) for t, w, c in ((-262, 56, OLIVE), (-214, 82, DARK), (-160, 108, OLIVE)))
    lights = ''.join(dot(px, py, 7, c) for px, py, c in ((-20, -200, RED), (24, -178, YELLOW), (-48, -128, YELLOW), (10, -116, RED), (56, -106, CREAM), (-4, -154, CREAM)))
    return g(x, y, path('M0 0V-66', stroke=INK, w=20) + tiers + lights + star(0, -268, 24), s)


def phuong(x, y, s=1):
    return tree(x, y, '#cf4128', s, YELLOW, 7)


def school_drum(x, y):
    return g(x, y, path('M-66 0L-30-70M66 0L30-70M-30-70H30', stroke=INK, w=11) + '<ellipse cy="-126" rx="68" ry="62" fill="%s"/>' % RED + path('M-58-160Q0-140 58-160M-58-92Q0-112 58-92', stroke=INK, w=7) + f'<ellipse cx="44" cy="-126" rx="22" ry="50" fill="{CREAM}" stroke="{INK}" stroke-width="5"/>')


def heart(x, y, s=1):
    return g(x, y, path('M0 30C-52-4-34-48 0-20C34-48 52-4 0 30Z', RED), s)


def dove(x, y, s=1):
    return g(x, y, path('M-44 4Q-14-6 0 6Q10-40 46-46Q30-20 28 6Q44 4 56-6Q46 24 10 24Q-20 24-44 4Z', WHITE, BROWN, 3), s)


GROUND = 690  # chân đồi phía trước, nơi đặt vật lớn
SCENES = {
    'year': burst(1180, 190, 92, RED) + burst(1420, 110, 62, AMBER) + burst(1990, 130, 78, YELLOW) + lantern(1915, 330, 1.2, cord=90) + lantern(2040, 280, 1.5, cord=110) + person(1500, 640, 1.2) + person(1570, 655, 1, RED, False),
    'tet': tree(2010, GROUND, YELLOW, 1.55) + lantern(1925, 385, .9) + lantern(2112, 370, .8) + house(1290, 565, 1.1) + path('M1262 517v44M1318 517v44', stroke=RED, w=10) + g(1440, 640, path('M-36-44h72v44h-72z', OLIVE, INK, 4) + path('M0-44V0M-36-22H36', stroke=CREAM, w=5) + path('M-28-82h56v38h-56z', OLIVE, INK, 4) + path('M0-82v38M-28-63H28', stroke=CREAM, w=5)),
    'full': ''.join(sky_lantern(x, y, s) for x, y, s in ((1090, 330, 1.1), (1200, 190, .8), (1330, 310, 1.4), (1430, 130, 1), (1870, 190, .9), (1990, 320, 1.3), (2080, 120, .7))) + person(1500, 650, 1.2) + sky_lantern(1545, 570, .8),
    'love': person(1650, 418, .95, INK) + person(1705, 420, .85, RED, False, True) + heart(1190, 260, 1.2) + heart(1300, 150, .8) + heart(1420, 250, .6) + bunch(2010, GROUND, RED, 1.3),
    'women': bunch(1330, 650, PINK, 1.5, 4) + bunch(2000, GROUND, YELLOW, 1.4, 5) + person(1700, 640, 1.5, PINK, True, True),
    'youth': kite(1210, 180, 1.2, '#3f7fc0', CREAM) + flag(1960, 640, 1.3) + path('M1220 660L1310 530 1400 660Z', OLIVE, INK, 5) + path('M1310 530L1290 660H1340Z', INK) + person(1490, 655, 1.1, '#3f7fc0', False) + person(1560, 668, 1.1, '#3f7fc0', False),
    'hung': gate(1300, 590, 1.25) + drum(2000, 560, 1.25) + flag(1740, 650, .7, 210) + person(1480, 655, 1) + person(1535, 668, .9, RED),
    'book': book(1330, 650, 1.6) + book(1185, 320, .55, -14) + book(1390, 200, .45, 12) + book(1960, 250, .5, -8) + tree(2030, GROUND, OLIVE, 1.2, DARK, 5) + person(1940, 680, 1.15, AMBER) + book(1945, 618, .35),
    'april': flag(1330, 640, 1.5) + dove(1180, 200, 1.4) + dove(1980, 170, 1.1) + dove(1430, 130, .8) + bunch(2040, GROUND, YELLOW, 1.1, 8),
    'may': sheaf(1270, 660, 1.3) + sheaf(1420, 690, 1.6) + person(1975, 650, 1.6, BROWN) + person(2080, 670, 1.45, OLIVE) + sheaf(1880, 690, 1.1),
    'victory': ''.join(tree(x, GROUND, WHITE, s, PINK, seed) for x, s, seed in ((1260, 1.15, 11), (2080, 1.25, 12))) + flag(1650, 400, .8) + person(1500, 645, 1.2, OLIVE),
    'birthday': stilt_house(1330, 580) + pond(1930, 640),
    'buddha': gate(1300, 560, .9) + pond(1900, 635) + sky_lantern(1190, 220) + sky_lantern(1430, 150, .8),
    'children': kite(1180, 190, 1.2) + kite(1400, 120, .8, AMBER, CREAM) + kite(1990, 200, 1, OLIVE, PINK) + ''.join(person(x, y, s, c, False) for x, y, s, c in ((1300, 650, .9, RED), (1390, 665, .75, AMBER), (1960, 650, .85, '#3f7fc0'))) + g(2060, 640, path('M0 0V-90', stroke=INK, w=5) + ''.join(g(0, -90, path('M0 0Q42-8 36-40Q10-26 0 0Z', c), 1, a) for a, c in ((0, RED), (90, YELLOW), (180, '#3f7fc0'), (270, OLIVE)))),
    'ngo': zongzi(1250, 660, 1.3) + zongzi(1345, 672, 1.1) + zongzi(1300, 596, 1) + ''.join(dot(x, y, r, c) for x, y, r, c in ((1450, 650, 30, PINK), (1505, 662, 24, YELLOW), (1482, 618, 22, RED))) + house(1950, 620, 1) + path('M2075 690Q2060 560 2105 470M2088 560q-42-10-56-44q42 2 56 44M2094 520q36-14 44-50q-36 8-44 50', stroke=DARK, w=9),
    'family': house(1320, 570, 1.35, CREAM, BROWN) + path('M1390 410q-30-30 6-54t-4-66', stroke=GREY, w=14) + person(1930, 650, 1.35) + person(2020, 655, 1.25, RED, True, True) + person(1975, 672, .8, AMBER, False),
    'memory': ''.join(candle(x, y, s) for x, y, s in ((1270, 640, 1.2), (1340, 665, 1), (1400, 635, .85), (1990, 660, 1.1))) + bunch(2070, GROUND, WHITE, 1.25, 13) + path('M1500 660V560M1522 660V540M1544 660V568', stroke=BROWN, w=5) + path('M1500 556q-18-24 0-44t-2-40M1522 536q18-22 0-46t4-44', stroke=GREY, w=5) + path('M1482 660H1562L1548 692H1496Z', BROWN),
    'august': ''.join(flag(x, y, s) for x, y, s in ((1180, 610, .8), (1340, 650, 1.1), (1950, 640, 1.3))) + ''.join(person(x, 668, .95, c) for x, c in ((1500, INK), (1555, BROWN), (1610, OLIVE))),
    'parents': pond(1340, 635) + person(1945, 665, 1.6, BROWN, True, True) + person(2025, 672, .95, AMBER, False) + bloom(1938, 588, 15, RED, YELLOW) + tree(2110, GROUND, PINK, .8, RED, 17),
    'sep': flag(1960, 620, 1.55, 220) + burst(1180, 190, 84, RED) + burst(1390, 110, 58, YELLOW) + burst(2080, 150, 60, AMBER) + lotus(1330, 650, 1.6),
    'school': school_drum(1310, 660) + phuong(2040, GROUND, 1.45) + person(1930, 670, .95, CREAM, False) + person(1870, 660, .85, CREAM, False) + path('M1922 610h16M1862 608h16', stroke=RED, w=8),
    'moon': g(1190, 220, path('M0 70V150', stroke=INK, w=3) + star(0, 0, 76, RED) + star(0, 0, 46, YELLOW) + '<circle r="76" fill="none" stroke="%s" stroke-width="5"/>' % AMBER) + person(1350, 660, .95, RED, False) + path('M1365 612L1420 560', stroke=INK, w=4) + g(1425, 552, star(0, 0, 36, YELLOW)) + person(1440, 672, .8, AMBER, False) + lantern(2000, 250, 1.1, cord=250) + lantern(2095, 330, .8, AMBER, 330) + g(1950, 655, path('M-90 0H90L74 30H-74Z', BROWN) + ''.join(dot(x, -20, 26, AMBER) + bloom(x, -20, 11, YELLOW, BROWN, 6) for x in (-44, 14)) + path('M42-46h42v42H42z', YELLOW, BROWN, 4)),
    'capital': tower(1330, 590) + flag(1980, 630, 1.25) + bunch(2085, GROUND, WHITE, .95, 19) + dove(1180, 210),
    'vnwomen': pond(1350, 635) + person(1950, 660, 1.6, RED, True, True) + bunch(2040, GROUND, PINK, 1.2, 21),
    'teachers': bunch(1300, 665, YELLOW, 1.55, 23) + book(1460, 665, .9) + person(1985, 655, 1.5, INK, False) + person(1870, 675, .9, AMBER, False) + bloom(1915, 605, 20, RED, YELLOW, 7) + phuong(2115, GROUND, .8),
    'army': flag(1340, 640, 1.45) + person(1960, 660, 1.5, OLIVE, False) + g(1960, 660, path('M-24-138Q0-178 24-138Z', OLIVE, INK, 4) + path('M-34-136H34', stroke=INK, w=5) + star(0, -150, 9), 1) + ''.join(path(f'M{x} 700q-12-130 {d} -230', stroke=DARK, w=9) for x, d in ((2080, 26), (2120, -8), (2050, 52))),
    'christmas': pine(2010, GROUND, 1.4) + pine(1240, 650, .75) + house(1400, 600, .8, CREAM, RED) + ''.join(dot(x, y, r, WHITE if y > 380 else GREY) for x, y, r in ((1100 + Random(i).randint(0, 1040), 40 + Random(i + 99).randint(0, 600), 4 + i % 4) for i in range(70))) + person(1880, 665, 1.1, RED, False),
}

# Hạt in mộc như tranh gốc: mép hơi xù và lốm đốm giấy.
GRAIN = ('<filter id="in" x="0" y="0" width="2172" height="724" filterUnits="userSpaceOnUse">'
         '<feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed="4"/>'
         '<feDisplacementMap in="SourceGraphic" scale="5" xChannelSelector="R" yChannelSelector="G" result="net"/>'
         '<feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="1" seed="9"/>'
         '<feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -9 6.3" result="hat"/>'
         '<feComposite in="net" in2="hat" operator="in"/></filter>')

if __name__ == '__main__':
    folder = Path(__file__).resolve().parent.parent / 'assets' / 'img' / 'holiday' / 'footer'
    folder.mkdir(parents=True, exist_ok=True)
    for name, body in SCENES.items():
        (folder / f'{name}.svg').write_text(
            f'<svg xmlns="http://www.w3.org/2000/svg" width="2172" height="724" viewBox="0 0 2172 724"><defs>{GRAIN}</defs><g filter="url(#in)">{body}</g></svg>\n')
    print(len(SCENES), 'tranh')
