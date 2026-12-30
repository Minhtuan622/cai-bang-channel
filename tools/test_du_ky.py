import re
import unittest
from pathlib import Path
import du_ky


class Books(unittest.TestCase):
    def test_archive(self):
        video=dict(id='trip',type='video',series='Đi xa',video='?v=test',date='2031-12-31')
        post=dict(id='post',type='post',video='?v=test',date='2032-01-01')
        photo=dict(type='photo',id='test',photo='test',series='Đi xa',date='')
        place=dict(id='place',type='place',title='Bến nước',photo='test',album=[dict(photo='test'),dict(photo='moon')])
        years,groups=du_ky.archive(Path(__file__).resolve().parents[1],
            [video,post,photo,place],[video,post],re.compile(r'v=(\w+)'))
        self.assertEqual(years['2031'],[video])
        self.assertEqual(years['2032'],[post])
        self.assertEqual(groups[du_ky.slug('Đi xa')]['rows'],[video,post,photo])
        album=groups['dia-danh-place']['rows']
        self.assertEqual(len(album),2)
        self.assertEqual(album[0]['title'],'Nguyệt thực toàn phần')
        self.assertFalse(any(photo in rows for rows in years.values()))
