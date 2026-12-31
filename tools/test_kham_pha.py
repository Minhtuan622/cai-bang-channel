import tempfile
import unittest
from pathlib import Path
from kham_pha import build_index, photo_rows

class SearchIndexTest(unittest.TestCase):
    def test_only_public_editorial_content_and_real_links(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d)
            (root/'assets/img/photos').mkdir(parents=True)
            (root/'assets/img/photos/moon.jpg').write_bytes(b'fixture')
            records=[
                dict(id='post-1', type='post', title='Ký sự', text='Đoạn kể', date='2026-12-30', private='never', member='never'),
                dict(id='video-1', type='video', title='Phim', video='https://youtu.be/abcdefghijk', rubik=True, date='2026-12-31'),
                dict(id='member-1', type='member', name='private'),
                dict(id='friend-1', type='friend', title='private'),
                dict(id='note-1', type='note', title='private'),
                dict(id='future', type='post', title='Chưa tới', date='2027-01-01'),
                dict(id='video-bad',type='video',title='Bad',video='https://example.invalid/watch?v=abcdefghijk'),
                dict(id='../bad',type='post',title='Bad path')]
            photos=[dict(id='moon',type='photo',title='Trăng',category='Bầu trời',alt='Một tấm ảnh',text='Lời kể',date='')]
            index=build_index(root,records,photos,{'abcdefghijk':{'seconds':121}},'2026-12-31')
            self.assertEqual({r['id'] for r in index},{'post-1','video-1','moon'})
            result={x['id']:x for x in index}
            self.assertEqual(result['moon']['href'],'nhat-ky-anh.html?anh=moon')
            self.assertEqual(result['moon']['date'],'')
            self.assertEqual(result['video-1']['seconds'],121)
            self.assertEqual(result['post-1']['href'],'chuyen/post-1.html')
            self.assertNotIn('private',result['post-1'])
            self.assertNotIn('member',result['post-1'])
    def test_real_gallery_is_all_28_images_without_private_camera_field(self):
        source=(Path(__file__).parent.parent/'assets/js/journal.js').read_text()
        rows=photo_rows(source)
        self.assertEqual(len(rows),28)
        self.assertEqual(sum(bool(x['date']) for x in rows),27)
        self.assertTrue(all('camera' not in x for x in rows))
        self.assertEqual(next(x for x in rows if x['id']=='moon')['category'],'Bầu trời')

if __name__ == '__main__':
    unittest.main()
