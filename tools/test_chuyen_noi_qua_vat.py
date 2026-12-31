"""Kiểm tra lời kể tự nguyện, nguồn và đường ghé trực tiếp trước/sau ghép trang."""
import re
import shutil
import tempfile
import unittest
from html.parser import HTMLParser
from pathlib import Path
from unittest.mock import patch

import dung_trang


ROOT = Path(__file__).resolve().parents[1]
PAGES = ROOT / 'pages/goc-vui'
STYLE = 'assets/css/chuyen-noi-qua-vat.css'
CONNECTIONS = {
    'xuong-dieu.html': (
        'ganh-to-he.html',
        'https://vme.vass.gov.vn/tin-tuc/trung-thu-2022-suc-song-do-choi-dan-gian-557349',
        ('2022', 'diều rô', 'tò he', 'không nhất thiết là diều rô'),
    ),
    'ganh-to-he.html': (
        'phuong-in-dong-ho.html',
        'https://vme.vass.gov.vn/tin-tuc/khai-mac-chuong-trinh-vui-xuan-binh-ngo-2026-sac-mau-van-hoa-hung-yen-559849',
        ('Bính Ngọ 2026', 'nặn tò he', 'in tranh Đông Hồ'),
    ),
    'phuong-in-dong-ho.html': (
        'xuong-dieu.html',
        'https://bvhttdl.gov.vn/Pages/chi-tiet.aspx?url=/con-trau-trong-doi-song-van-hoa-cua-nguoi-viet-2021021222520047.htm',
        ('2021', 'Bộ Văn hóa, Thể thao và Du lịch', 'Em bé chăn trâu thả diều', 'không có bản sao tranh này'),
    ),
}


class Reader(HTMLParser):
    def __init__(self, html):
        super().__init__(convert_charrefs=True)
        self.cards = []
        self.current = None
        self.styles = []
        self.feed(html)

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == 'link' and attrs.get('rel') == 'stylesheet':
            self.styles.append(attrs.get('href'))
        if tag == 'details' and 'chuyen-noi-qua-vat' in attrs.get('class', '').split():
            if self.current is not None:
                raise ValueError('Thẻ chuyện không được lồng nhau.')
            self.current = {'attrs': attrs, 'text': [], 'tags': [], 'links': []}
        elif self.current is not None:
            self.current['tags'].append((tag, attrs))
            if tag == 'a':
                self.current['links'].append({'attrs': attrs, 'text': []})

    def handle_data(self, data):
        if self.current is not None:
            self.current['text'].append(data)
            if self.current['links'] and self.current['links'][-1]['text'] is not None:
                # Ghi riêng nội dung liên kết gần nhất khi đang trong thẻ a.
                if self.current['links'][-1].get('active', True):
                    self.current['links'][-1]['text'].append(data)

    def handle_endtag(self, tag):
        if tag == 'a' and self.current is not None and self.current['links']:
            self.current['links'][-1]['active'] = False
        if tag == 'details' and self.current is not None:
            self.cards.append(self.current)
            self.current = None


class CraftConnections(unittest.TestCase):
    def check_pages(self, folder, built=False):
        graph = {}
        for page, (destination, source, facts) in CONNECTIONS.items():
            with self.subTest(page=page, built=built):
                html = (folder / page).read_text()
                reader = Reader(html)
                self.assertIsNone(reader.current)
                self.assertEqual(len(reader.cards), 1)
                card = reader.cards[0]
                self.assertNotIn('open', card['attrs'])
                self.assertEqual(card['tags'][0][0], 'summary')
                self.assertEqual(sum(tag == 'summary' for tag, _ in card['tags']), 1)
                text = ' '.join(card['text'])
                self.assertIn('Chuyện nối qua vật', text)
                for fact in facts:
                    self.assertIn(fact, text)
                if page == 'phuong-in-dong-ho.html':
                    self.assertNotIn('2/2020', text)
                    self.assertNotIn('được in khi trải nghiệm tại Bảo tàng', text)
                # Chỉ có chữ và liên kết; không điều khiển trò chơi hay buộc mở.
                for tag, attrs in card['tags']:
                    self.assertIn(tag, ('summary', 'p', 'a', 'cite'))
                    self.assertFalse(any(key.startswith('on') for key in attrs))
                self.assertEqual(len(card['links']), 2)
                self.assertEqual([link['attrs']['href'] for link in card['links']], [source, destination])
                for link in card['links']:
                    self.assertEqual(link['attrs'].get('target'), '_blank')
                    self.assertEqual(set(link['attrs'].get('rel', '').split()), {'noopener', 'noreferrer'})
                    self.assertIn('mở thẻ mới', ''.join(link['text']))
                self.assertTrue((folder / destination).is_file())
                graph[page] = destination
                if built:
                    style = [s for s in reader.styles if s.startswith(STYLE)]
                    self.assertEqual(len(style), 1)
                    self.assertRegex(style[0], re.escape(STYLE) + r'\?v=[0-9a-f]{12}$')
                    self.assertTrue((folder / STYLE).is_file())
                else:
                    self.assertEqual(reader.styles.count(STYLE), 1)
        self.assertEqual(graph['xuong-dieu.html'], 'ganh-to-he.html')
        self.assertEqual(graph[graph['xuong-dieu.html']], 'phuong-in-dong-ho.html')
        self.assertEqual(graph[graph[graph['xuong-dieu.html']]], 'xuong-dieu.html')
        # Tư liệu đã hiện hữu không bị thay thế.
        self.assertIn('lang-nghe-to-he-xuan-la', (folder / 'ganh-to-he.html').read_text())
        dong_ho = (folder / 'phuong-in-dong-ho.html').read_text()
        self.assertIn('art-of-dong-ho-folk-woodblock-printing-01737', dong_ho)
        self.assertIn('BAO-CAO-KET-QUA-KIEM-KE-KHOA-HOC-NGHE-LAM-TRANH-DAN-GIAN-DONG-HO', dong_ho)

    def test_source_cards_and_three_way_links(self):
        self.check_pages(PAGES)

    def test_real_asset_versioning_preserves_the_cards(self):
        # Dùng chính bước ghép trang thật, nhưng không đụng _site của người dùng.
        with tempfile.TemporaryDirectory() as tmp:
            site = Path(tmp)
            for asset in ('css', 'js'):
                shutil.copytree(ROOT / 'assets' / asset, site / 'assets' / asset)
            for page in CONNECTIONS:
                shutil.copy2(PAGES / page, site / page)
            with patch.object(dung_trang, 'SITE', site):
                dung_trang.version_assets()
            self.check_pages(site, built=True)


if __name__ == '__main__':
    unittest.main()
