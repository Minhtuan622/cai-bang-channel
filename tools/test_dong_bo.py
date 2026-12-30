import unittest
from dong_bo import merge, parse, classify


class ImportTest(unittest.TestCase):
    channel = 'UC' + 'a'*22
    xml = f'''<feed xmlns="http://www.w3.org/2005/Atom" xmlns:yt="http://www.youtube.com/xml/schemas/2015">
      <yt:channelId>{channel[2:]}</yt:channelId><entry>
      <yt:channelId>{channel}</yt:channelId><yt:videoId>abcd1234_A-</yt:videoId>
      <title>Clock ở Master Cube HCMC 2026 #shorts</title>
      <published>2025-12-31T20:00:00Z</published></entry></feed>'''

    def test_vietnam_time(self):
        video, = parse(self.xml, self.channel)
        self.assertEqual(video['date'],'2026-01-01')
        self.assertEqual(video['series'],'Master Cube 2026')
        self.assertNotIn('series',classify('Ghé quán nước'))

    def test_wrong_channel(self):
        with self.assertRaises(ValueError):
            list(parse(self.xml,'UC'+'b'*22))

    def test_editor_and_removal(self):
        video, = parse(self.xml, self.channel)
        old = dict(video,id='custom',title='Giữ tiêu đề này',video='https://youtu.be/'+video['id'])
        seen = set()
        self.assertEqual(merge([old],seen,[video]),[old])
        self.assertEqual(merge([],seen,[video]),[])
        self.assertEqual(merge([],set(),[video,video]),[video])

    def test_post_is_not_video(self):
        video, = parse(self.xml, self.channel)
        post = dict(type='post',id='report',video=video['video'])
        self.assertEqual(merge([post],set(),[video]),[video,post])

    def test_history_and_removed_entries(self):
        from unittest.mock import patch, MagicMock
        from dong_bo import history
        ids=['early_vid01','early_vid02','early_vid03','early_vid04']
        cards=[dict(id=i,channel_id=self.channel,title='Đi dạo') for i in ids]
        cards[2]['channel_id']='UC'+'x'*22
        cards[3]['availability']='private'
        module=MagicMock()
        api=module.YoutubeDL.return_value.__enter__.return_value
        api.extract_info.return_value={'entries':cards+cards}
        with patch.dict('sys.modules',{'yt_dlp':module}), patch('dong_bo.archive_date',return_value='2019-08-09') as date:
            item,=history(self.channel,{ids[0]})
            self.assertEqual(item['id'],ids[1])
            self.assertEqual(item['date'],'2019-08-09')
            date.assert_called_once_with(ids[1],self.channel)
            api.extract_info.assert_called_once_with('https://www.youtube.com/playlist?list=UU'+self.channel[2:],download=False)

    def test_archive_dates(self):
        from dong_bo import public_date
        vid='early_vid01'
        page='<meta itemprop="videoId" content="'+vid+'"><meta itemprop="datePublished" content="2020-12-31T20:00:00Z">'
        self.assertEqual(public_date(page,vid,self.channel)[:10],'2021-01-01')
        self.assertIsNone(public_date(page,'other_vid01',self.channel))
        self.assertEqual(public_date('"dateText":{"simpleText":"May 8, 2018"}',vid,self.channel),'2018-05-08')
        self.assertIsNone(public_date('"dateText":{"simpleText":"6 years ago"}',vid,self.channel))

    def test_announce_only_new_uploads(self):
        from datetime import datetime
        from dong_bo import announce, daily
        video, = parse(self.xml, self.channel)
        soon = datetime.fromisoformat('2026-01-02T08:00:00+07:00')
        rows = announce([video], [], soon)
        self.assertEqual([r['type'] for r in rows], ['news', 'video'])
        self.assertEqual(announce(rows, rows, soon), rows)
        late = datetime.fromisoformat('2026-02-01T08:00:00+07:00')
        self.assertEqual(announce([video], [], late), [video])
        info = {'videos': {'a': {'views': 3}, 'b': {}}, 'subscribers': '74'}
        one = daily([], info, '2026-01-01')
        self.assertEqual(daily(one, info, '2026-01-01'), one)
        self.assertEqual(one[0]['views'], 3)

    def test_content_errors(self):
        from kiem_tra import check_content
        good = dict(type='event', id='a', title='A', text='B', date='2026-01-01')
        self.assertEqual(check_content([good]), [])
        bad = dict(good, date='2026-13-01', place='gone')
        self.assertEqual(len(check_content([good, bad])), 3)

    def test_subscribers_survive_a_failed_fetch(self):
        import json
        import tempfile
        from pathlib import Path
        from unittest.mock import patch
        import dong_bo
        with tempfile.TemporaryDirectory() as folder:
            (Path(folder)/'data').mkdir()
            target = Path(folder)/'data'/'thong-ke.json'
            target.write_text(json.dumps({'subscribers': '74'}))
            with patch.object(dong_bo, 'ROOT', Path(folder)), patch.object(dong_bo, 'fetch', side_effect=OSError):
                dong_bo.statistics(b'<feed/>', [], self.channel)
            self.assertEqual(json.loads(target.read_text())['subscribers'], '74')
