"""Giữ ô trưng bày là hai góc nhìn tĩnh, có nguồn và không trộn đường ghé làng."""
from html.parser import HTMLParser
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'pages/goc-vui'
SOURCES = [
    'https://vicast.org.vn/pages/detail/625/7273/BAO-CAO-KET-QUA-KIEM-KE-KHOA-HOC-NGHE-LAM-TRANH-DAN-GIAN-DONG-HO.html',
    'https://vietnamtourism.vn/index.php/news/items/2244',
    'https://vov.gov.vn/nghe-nhan-nguyen-van-thanh-va-hanh-trinh-mang-to-he-xuat-ngoai-dtnew-181085',
]


class Exhibit(HTMLParser):
    def __init__(self, html):
        super().__init__(convert_charrefs=True)
        self.active = False
        self.cards = []
        self.styles = []
        self.guide_depth = 0
        self.feed(html)

    def handle_starttag(self, tag, pairs):
        attrs = dict(pairs)
        if tag == 'link' and attrs.get('rel') == 'stylesheet':
            self.styles.append(attrs.get('href'))
        if tag == 'section' and ('loi-ghe-lang' in attrs.get('class', '').split() or self.guide_depth):
            self.guide_depth += 1
        if tag == 'details' and attrs.get('id') == 'sac-do':
            assert not self.active and not self.guide_depth
            self.active = {'attrs': attrs, 'tags': [], 'text': []}
        elif self.active:
            self.active['tags'].append((tag, attrs))

    def handle_endtag(self, tag):
        if tag == 'section' and self.guide_depth:
            self.guide_depth -= 1
        if tag == 'details' and self.active:
            self.cards.append(self.active)
            self.active = False

    def handle_data(self, text):
        if self.active:
            self.active['text'].append(text)


class RedMaterials(unittest.TestCase):
    def check(self, folder):
        exhibit = Exhibit((folder / 'hoi-lang.html').read_text())
        self.assertFalse(exhibit.active)
        self.assertEqual(len(exhibit.cards), 1)
        self.assertTrue(any(s.split('?')[0] == 'assets/css/trung-bay-vat-lieu.css' for s in exhibit.styles))
        card = exhibit.cards[0]
        self.assertNotIn('open', card['attrs'])
        self.assertEqual(card['tags'][0][0], 'summary')
        labels = [attrs['for'] for tag, attrs in card['tags'] if tag == 'label']
        radios = [attrs for tag, attrs in card['tags'] if tag == 'input']
        self.assertEqual(labels, ['sac-do-mat', 'sac-do-cat'])
        self.assertEqual([r['id'] for r in radios], labels)
        self.assertEqual([r['type'] for r in radios], ['radio', 'radio'])
        self.assertEqual([r['name'] for r in radios], ['goc-nhin-sac-do'] * 2)
        self.assertIn('checked', radios[0])
        self.assertNotIn('checked', radios[1])
        self.assertEqual(sum(tag == 'fieldset' for tag, _ in card['tags']), 1)
        self.assertEqual(sum(tag == 'legend' for tag, _ in card['tags']), 1)
        self.assertEqual(sum(tag == 'figure' for tag, _ in card['tags']), 2)
        self.assertEqual(sum(tag == 'figcaption' for tag, _ in card['tags']), 2)
        for cls in ['vat-lieu-mat', 'vat-lieu-cat']:
            self.assertEqual(sum(cls in attrs.get('class', '').split() for _, attrs in card['tags']), 2)
        svgs = [attrs for tag, attrs in card['tags'] if tag == 'svg']
        self.assertEqual(len(svgs), 4)
        for attrs in svgs:
            self.assertEqual(attrs.get('aria-hidden'), 'true')
            self.assertEqual(attrs.get('focusable'), 'false')
            self.assertIn('viewbox', attrs)
        for tag, attrs in card['tags']:
            self.assertNotIn(tag, ('script', 'iframe', 'canvas', 'audio', 'video', 'img', 'form', 'button'))
            self.assertFalse(any(key.startswith('on') or key == 'src' for key in attrs))
        links = [attrs for tag, attrs in card['tags'] if tag == 'a']
        self.assertEqual([a['href'] for a in links], ['phuong-in-dong-ho.html', 'ganh-to-he.html'] + SOURCES)
        for a in links[:2]:
            self.assertTrue((folder / a['href']).is_file())
            self.assertNotIn('target', a)
        for a in links[2:]:
            self.assertEqual(a.get('target'), '_blank')
            self.assertEqual(set(a.get('rel', '').split()), {'noopener', 'noreferrer'})
        wording = ' '.join(card['text'])
        for term in ['Một sắc đỏ, hai chất liệu', 'Từ trên xuống: màu in, lớp điệp, nền giấy dó',
                     'Màu in có thể thấm vào giấy', 'từng vắt bột', 'sỏi son', 'gấc hoặc dành dành',
                     'màu thực phẩm công nghiệp', 'sơ đồ khái niệm', 'không mô tả độ thấm màu',
                     'Không phải công thức', 'không dùng màu của tranh làm màu thực phẩm']:
            self.assertIn(term, wording)

    def test_source(self):
        self.check(SOURCE)

    @unittest.skipUnless((ROOT / '_site/hoi-lang.html').is_file(), 'Build required')
    def test_built(self):
        self.check(ROOT / '_site')

    def test_static_control(self):
        css = (ROOT / 'assets/css/trung-bay-vat-lieu.css').read_text()
        self.assertIn('.vat-lieu-cap .vat-lieu-cat{display:none}', css)
        self.assertIn('#sac-do-cat:checked~.vat-lieu-cap .vat-lieu-mat{display:none}', css)
        self.assertIn('#sac-do-cat:checked~.vat-lieu-cap .vat-lieu-cat{display:block}', css)
        self.assertNotIn('url(', css)
        self.assertNotIn('@keyframes', css)
        self.assertIn(':focus-visible', css)


if __name__ == '__main__':
    unittest.main()
