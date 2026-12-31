from html.parser import HTMLParser
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parent.parent
DESTINATIONS = [
    ('Dừng chân', ['goc-hoi-rieng.html']),
    ('Tự tay làm', ['xuong-dieu.html', 'ganh-to-he.html', 'phuong-in-dong-ho.html']),
    ('Chơi một ván', ['co-tuong.html', 'co-ganh.html', 'o-an-quan.html',
                      'bau-cua.html', 'danh-dao.html', 'nem-con.html']),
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
        self.assertEqual(len(village.links), 10)
        self.assertEqual(len(set(targets)), 10)
        self.assertEqual(len(village.map), 9)
        self.assertEqual(set(village.map), set(targets) - {'phuong-in-dong-ho.html'})
        self.assertEqual(set(village.game_map), set(DESTINATIONS[-1][1]))
        self.assertTrue(all(name and description for _, name, description in village.links))
        self.assertEqual(len({link[2] for link in village.links}), 10)
        self.assertIn('<h2 id="ten-loi-ghe">Lối ghé làng</h2>', html)
        self.assertIn('<a href="phuong-in-dong-ho.html">Phường in Đông Hồ →</a>', html)
        for target in targets:
            self.assertTrue((destination_dir / target).is_file(), target)

    def test_source_routes_and_map(self):
        folder = ROOT / 'pages/goc-vui'
        self.check(folder / 'hoi-lang.html', folder)

    @unittest.skipUnless((ROOT / '_site/hoi-lang.html').is_file(), 'Build required')
    def test_built_routes_and_map(self):
        self.check(ROOT / '_site/hoi-lang.html', ROOT / '_site')


if __name__ == '__main__':
    unittest.main()
