from html.parser import HTMLParser
from pathlib import Path
import unittest
from sync_menu import navigation

ROOT = Path(__file__).resolve().parent.parent
DESTINATIONS = [
    ('Dừng chân', ['goc-hoi-rieng.html']),
    ('Tự tay làm', ['xuong-dieu.html', 'ganh-to-he.html', 'phuong-in-dong-ho.html']),
    ('Chơi một ván', ['co-tuong.html', 'co-ganh.html', 'o-an-quan.html',
                      'bau-cua.html', 'danh-dao.html', 'nem-con.html']),
    ('Đua kỷ lục', ['nhay-sap.html', 'danh-du.html', 'rong-ran.html']),
]


class Village(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.guide = False
        self.sections = 0
        self.groups = []
        self.heading = False
        self.map = []
        self.game_map = []
        self.links = []
        self.link = None
        self.feed(html)

    def handle_starttag(self, tag, pairs):
        a = dict(pairs)
        classes = a.get('class', '').split()
        if tag == 'section':
            if 'loi-ghe-lang' in classes:
                assert a.get('role') == 'navigation'
                assert a.get('aria-labelledby') == 'ten-loi-ghe'
                assert 'hidden' not in a
                self.guide = True
            if self.guide:
                self.sections += 1
                assert 'hidden' not in a
        if tag == 'a' and 'diem-hoi' in classes:
            self.map.append(a['href'])
            if 'data-van' in a:
                self.game_map.append(a['href'])
        if tag == 'a' and self.guide:
            assert not set(a) & {'onclick', 'target', 'data-van', 'hidden', 'tabindex'}
            assert 'diem-hoi' not in classes
            assert self.groups
            self.groups[-1][1].append(a['href'])
            self.link = [a['href'], '', '']
            self.links.append(self.link)
        if self.guide and tag == 'h3':
            self.groups.append(['', []])
            self.heading = True
        if self.guide and tag == 'small':
            self.in_description = True

    def handle_endtag(self, tag):
        if self.guide and tag == 'section':
            self.sections -= 1
            if not self.sections:
                self.guide = False
        if tag == 'h3':
            self.heading = False
        if tag == 'small':
            self.in_description = False
        if tag == 'a':
            self.link = None

    def handle_data(self, data):
        if self.heading:
            self.groups[-1][0] += data.strip()
        if self.link:
            self.link[2 if getattr(self, 'in_description', False) else 1] += data.strip()


class WayfindingTest(unittest.TestCase):
    def check(self, path, destination_dir):
        html = path.read_text()
        village = Village(html)
        self.assertEqual([(name, links) for name, links in village.groups], DESTINATIONS)
        targets = [x for _, links in DESTINATIONS for x in links]
        self.assertEqual(len(village.links), 13)
        self.assertEqual(len(set(targets)), 13)
        self.assertEqual(len(village.map), 9)
        self.assertEqual(set(village.map), set(targets) - {'phuong-in-dong-ho.html'} - set(DESTINATIONS[-1][1]))
        self.assertEqual(set(village.game_map), set(DESTINATIONS[-2][1]))
        self.assertTrue(all(name and description for _, name, description in village.links))
        self.assertEqual(len({link[2] for link in village.links}), 13)
        self.assertIn('<h2 id="ten-loi-ghe">Lối ghé làng</h2>', html)
        reading = '<a class="loi-doc-lang" href="#sac-do">Vì sao màu đỏ trên tranh khác màu đỏ trong tò he?</a>'
        self.assertEqual(html.count(reading), 1)
        self.assertLess(html.index(reading), html.index('<div class="ban-hoi">'))
        self.assertEqual(html.count('id="sac-do"'), 1)
        self.assertIn('<details class="trung-bay-vat-lieu" id="sac-do" tabindex="-1">', html)
        for attribute in ('name="description"', 'property="og:description"'):
            self.assertIn(f'<meta {attribute} content="Ghé Hội làng Cái Bang: đọc chuyện nghề, in tranh Đông Hồ,', html)
        self.assertIn('<a href="phuong-in-dong-ho.html">Phường in Đông Hồ →</a>', html)
        for target in targets:
            self.assertTrue((destination_dir / target).is_file(), target)

    def test_direct_village_menu_access(self):
        for prefix in ('', '../', '/cai-bang-channel/'):
            menu = navigation('hoi-lang.html', prefix)
            for target in ('hoi-lang.html', 'goc-vui.html', 'phuong-in-dong-ho.html'):
                self.assertEqual(menu.count(f'href="{prefix}{target}"'), 1, target)
            self.assertIn(f'href="{prefix}hoi-lang.html" aria-current="page"', menu)
        landing = (ROOT / 'pages/goc-vui/goc-vui.html').read_text()
        self.assertIn('Phường in Đông Hồ', landing)
        self.assertIn('Chín trò dân gian, chuyện nghề, Xưởng diều', landing)
        self.assertNotIn('Sáu trò dân gian', landing)

    def test_source_routes_and_map(self):
        folder = ROOT / 'pages/goc-vui'
        self.check(folder / 'hoi-lang.html', folder)

    @unittest.skipUnless((ROOT / '_site/hoi-lang.html').is_file(), 'Build required')
    def test_built_routes_and_map(self):
        self.check(ROOT / '_site/hoi-lang.html', ROOT / '_site')


if __name__ == '__main__':
    unittest.main()
