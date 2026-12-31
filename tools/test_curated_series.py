import unittest
from du_ky import CURATED_SERIES, curate_records


class CuratedSeriesTests(unittest.TestCase):
    def test_only_explicit_public_ids_with_empty_series(self):
        rows = [dict(id=ident, type='post' if ident == 'hai-cua-so' else 'video', title='Nội dung mẫu') for ident in CURATED_SERIES]
        rows.extend([dict(id='other', type='video', title='Khác'), dict(id='hai-cua-so', type='friend'), dict(id='BC9Obu5gZUk', type='video', series='Tủ khác')])
        result = curate_records(rows)
        self.assertEqual([r['series'] for r in result[:3]], ['Những góc nhỏ để thở'] * 3)
        self.assertTrue(all('series' not in r for r in rows[:3]))
        self.assertEqual(result[3:], rows[3:])
        self.assertIsNot(result[0], rows[0])
