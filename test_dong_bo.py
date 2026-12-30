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
