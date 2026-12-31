import json
import tempfile
import unittest
from pathlib import Path
from kham_pha import build_index, photo_rows
from photo_search_fixture import fixture_site, PHOTO_ID, TITLE, CAPTION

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
    def test_uploaded_photo_validation_and_public_field_allowlist(self):
        with tempfile.TemporaryDirectory() as d:
            root = Path(d)
            uploads = root / 'assets/img/tai-len'
            uploads.mkdir(parents=True)
            photo = 'tai-len/0123456789abcdef.jpg'
            (root / 'assets/img' / photo).write_bytes(b'fixture')
            (uploads / '1111111111111111.jpg').symlink_to(root / 'assets/img' / photo)
            def row(n, **changes):
                values = dict(id=f'8bd7e974-a97c-4ef2-8a9f-{n:012x}', type='photo',
                              title='Public photo', text='Caption', photo=photo,
                              category='day', date='2026-03-14')
                return dict(values, **changes)
            good = row(1, camera='camera not indexed', place='place not indexed', member='never')
            choices = [good, row(2, category='nature'), row(3, category='sky'),
                row(4, photo='tai-len/1111111111111111.jpg'),
                row(5, photo='tai-len/2222222222222222.jpg'),
                row(6, photo='data:image/jpeg;base64,AAAA'),
                row(7, photo='tai-len/../0123456789abcdef.jpg'),
                row(8, photo='https://example.invalid/0123456789abcdef.jpg'),
                row(9, category='unknown'), row(10, status='draft'), row(11, draft=True),
                row(12, private=True), row(13, published=False), row(14, date='2027-01-01'),
                row(15, type='member'), row(16, type='note'), row(17, type='friend'),
                row(18, id='unsafe-uuid'), row(19, id='8bd7e974-a97c-1ef2-8a9f-6d934d319915'),
                row(1, title='Duplicate')]
            found = {r['id']: r for r in build_index(root, choices, [], {}, '2026-12-31')}
            self.assertEqual(set(found), {row(i)['id'] for i in (1, 2, 3)})
            self.assertEqual([found[row(i)['id']]['category'] for i in (1, 2, 3)],
                             ['Đời thường', 'Cây cỏ & nước', 'Bầu trời'])
            self.assertEqual(found[good['id']]['title'], 'Public photo')
            self.assertEqual(set(found[good['id']]), {'id', 'type', 'title', 'date', 'category',
                              'series', 'text', 'alt', 'href', 'thumb'})
    def test_editor_publication_reaches_the_actual_built_index(self):
        with tempfile.TemporaryDirectory() as d:
            site, photo = fixture_site(Path(d) / 'fixture')
            rows = json.loads((site / 'data/tim-chuyen.json').read_text())
            found = [r for r in rows if r['id'] == PHOTO_ID]
            self.assertEqual(found, [dict(id=PHOTO_ID, type='photo', title=TITLE, text=CAPTION,
                category='Bầu trời', series='Chuyện kiểm thử', date='2026-03-14',
                alt=TITLE, href='nhat-ky-anh.html?anh=' + PHOTO_ID, thumb='assets/img/' + photo)])
            self.assertTrue((site / found[0]['thumb']).is_file())
            self.assertEqual(len([r for r in rows if r['type'] == 'photo' and r['id'].isalpha()]), 28)
            self.assertIn('entries.findIndex(x=>x[7]?.id===id||x[0]===id)', (site / 'assets/js/channel.js').read_text())
    def test_real_gallery_is_all_28_images_without_private_camera_field(self):
        source=(Path(__file__).parent.parent/'assets/js/journal.js').read_text()
        rows=photo_rows(source)
        self.assertEqual(len(rows),28)
        self.assertEqual(sum(bool(x['date']) for x in rows),27)
        self.assertTrue(all('camera' not in x for x in rows))
        self.assertEqual(next(x for x in rows if x['id']=='moon')['category'],'Bầu trời')

if __name__ == '__main__':
    unittest.main()
