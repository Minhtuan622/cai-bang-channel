"""Import public YouTube uploads once. Hand-edited records remain authoritative."""
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.request import Request, urlopen
from xml.etree import ElementTree as ET
import json
import re
import time

ROOT = Path(__file__).parent
HANDLE = 'caibangvlog'
YT = 'https://www.youtube.com'
TZ = timezone(timedelta(hours=7))
NS = {'a':'http://www.w3.org/2005/Atom', 'yt':'http://www.youtube.com/xml/schemas/2015',
      'm':'http://search.yahoo.com/mrss/'}
ID = re.compile(r'(?:[?&]v=|youtu\.be/|/shorts/|/live/|/embed/)([\w-]{11})', re.ASCII)


def fetch(url):
    for attempt in range(3):
        try:
            with urlopen(Request(url, headers={'User-Agent':'Mozilla/5.0 (compatible; CaiBangChannel/1.0)'}), timeout=25) as res:
                return res.read(6000000)
        except OSError:
            if attempt == 2:
                raise
            time.sleep(5 * (attempt+1))


def resolve():
    html = fetch(f'{YT}/@{HANDLE}').decode('utf-8', 'replace')
    match = re.search(r'(?:channel_id=|"externalId"\s*:\s*"|itemprop="channelId" content=")(UC[\w-]{22})', html, re.ASCII)
    if not match:
        raise ValueError('Không tìm được mã kênh @'+HANDLE)
    return match[1]


def parse(xml, channel):
    feed = ET.fromstring(xml)
    owner = feed.findtext('yt:channelId', namespaces=NS)
    print('Nguồn:',channel,owner,feed.findtext('a:title',namespaces=NS),feed.findtext('a:author/a:uri',namespaces=NS))
    if owner not in (channel,channel[2:]):
        raise ValueError('Sai kênh YouTube')
    for entry in feed.findall('a:entry', NS):
        def value(path):
            return (entry.findtext(path, namespaces=NS) or '').strip()
        vid, title = value('yt:videoId'), value('a:title')
        if not re.fullmatch(r'[a-zA-Z0-9_-]{11}', vid) or not title or value('yt:channelId') not in (channel,channel[2:]):
            raise ValueError('Dữ liệu video không hợp lệ')
        published = datetime.fromisoformat(value('a:published').replace('Z','+00:00')).astimezone(TZ)
        if published > datetime.now(TZ):
            continue
        intro = next((s.strip() for s in value('m:group/m:description').splitlines()
                      if s.strip() and not s.strip().startswith(('#','@')) and 'http' not in s), '')
        item = dict(type='video', id=vid, title=title, category='Video mới', date=str(published.date()),
                    text=(intro[:217]+'…' if len(intro)>220 else intro) or 'Xem trọn video trên kênh Cái Bang.',
                    video=f'{YT}/watch?v={vid}', published=published.isoformat())
        if re.search('rubik|speedcub|master cube',title,re.I):
            item['rubik']='1'
        yield item


def merge(records, seen, entries):
    known = {r['id'] for r in records}
    known.update(m[1] for r in records if r['type']=='video' and (m:=ID.search(r.get('video',''))))
    new = []
    for item in entries:
        vid = item['id']
        if vid not in known and vid not in seen:
            new.append(item)
        seen.add(vid)
    return sorted(new, key=lambda r:r['published'], reverse=True) + records


def run():
    source, state = ROOT/'content.json', ROOT/'youtube.json'
    data = json.loads(source.read_text())
    cfg = json.loads(state.read_text()) if state.exists() else {}
    channel = cfg.get('channel') or resolve()
    if not re.fullmatch('UC[a-zA-Z0-9_-]{22}', channel):
        raise ValueError('Mã kênh không hợp lệ')
    xml = fetch(f'{YT}/feeds/videos.xml?channel_id={channel}')
    seen = set(cfg.get('seen',[]))
    entries = list(parse(xml, channel))
    if not cfg and not any(x['id'] in {r['id'] for r in data if r['type']=='video'} for x in entries):
        raise ValueError('Chưa khớp video với danh mục hiện tại')
    merged = merge(data, seen, entries)
    print(f'{channel} · Thêm {len(merged)-len(data)} video')
    if merged != data:
        source.write_text(json.dumps(merged, ensure_ascii=False, indent=2)+'\n')
    state.write_text(json.dumps(dict(channel=channel,seen=sorted(seen)),indent=2)+'\n')


if __name__ == '__main__':
    run()
