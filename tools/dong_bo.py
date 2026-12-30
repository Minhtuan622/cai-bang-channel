"""Import public YouTube uploads once. Hand-edited records remain authoritative."""
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.request import Request, urlopen
from xml.etree import ElementTree as ET
import json
import re
import time

ROOT = Path(__file__).resolve().parent.parent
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


def classify(title):
    text = title.casefold()
    details = {'category':'YouTube'}
    if re.search(r'rubik|speedcub|\bwca\b|master cube|vietnam championship',text):
        details.update(category='Du lịch',rubik='1')
    elif re.search(r'du lịch|về quê|đi dạo|đi phượt|du ký',text):
        details.update(category='Du lịch')
    elif re.search(r'nấu|gói bánh|cúp tiết|cà phê|ăn gì|mì gói|phòng trọ|góc làm việc|bữa |dọn phòng',text):
        details.update(category='Đời thường')
    elif re.search(r'tâm sự|tản mạn',text):
        details.update(category='Tâm sự')
    if match := re.search(r'(master cube(?: hcmc)?|vietnam championship) (20[0-9]{2})', text):
        details['series'] = ('Master Cube ' if match[1].startswith('master') else 'Vietnam Championship ')+match[2]
    return details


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
        intro = re.split(r'(?:hãy |nhớ )?đăng ký kênh|liên hệ với|theo dõi kênh', intro, flags=re.I)[0].strip()
        item = dict(type='video', id=vid, title=title, date=str(published.date()),
                    text=(intro[:217]+'…' if len(intro)>220 else intro) or 'Xem trọn video trên kênh Cái Bang.',
                    video=f'{YT}/watch?v={vid}', published=published.isoformat())
        item.update(classify(title))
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


def announce(rows, before, now=None):
    """Thêm cáo thị cho video vừa lên kênh; video cũ nhập bù thì không báo."""
    now = now or datetime.now(TZ)
    known = {r['id'] for r in before}
    news = []
    for row in rows:
        if row['type'] != 'video' or row['id'] in known or 'tin-'+row['id'] in known:
            continue
        stamp = datetime.fromisoformat(row.get('published') or row['date'])
        if not stamp.tzinfo:
            stamp = stamp.replace(tzinfo=TZ)
        if now - stamp <= timedelta(days=3):
            news.append(dict(type='news', id='tin-'+row['id'], title='Video mới: '+re.sub(r'\s*#\S+', '', row['title']),
                             text=row['text'], video=row['video']))
    return news + rows


def large_cover(vid):
    # YouTube returns a small placeholder for videos without a large poster.
    folder = ROOT/'assets'/'img'/'small'/'video'
    for size, suffix, minimum in [('maxresdefault','-hd',960), ('sddefault','-sd',640)]:
        dest = folder/(vid+suffix+'.jpg')
        if dest.exists():
            return
        try:
            with urlopen(f'https://i.ytimg.com/vi/{vid}/{size}.jpg',timeout=6) as response:
                image = response.read(3000000)
        except OSError:
            continue
        if not image.startswith(b'\xff\xd8') or not image.endswith(b'\xff\xd9'):
            continue
        frame = re.search(rb'\xff[\xc0-\xc2]..\x08(.{2})(.{2})', image, re.S)
        if frame and int.from_bytes(frame[2],'big') >= minimum:
            dest.write_bytes(image)
            return


def covers(items):
    for item in items:
        if item['type']!='video':
            continue
        match = ID.search(item.get('video',''))
        if not match:
            continue
        large_cover(match[1])
        file = ROOT/'assets'/'img'/'small'/'video'/(match[1]+'.jpg')
        if not file.exists():
            try:
                image = fetch('https://i.ytimg.com/vi/'+match[1]+'/hqdefault.jpg')
                if image.startswith(b'\xff\xd8') and image.endswith(b'\xff\xd9') and len(image)>2500:
                    file.write_bytes(image)
            except OSError:
                print('Chưa lấy được ảnh bìa',match[1])


def listing_times(channel, info):
    # Use only visible duration labels from the channel's public video cards.
    for path in ('videos','shorts'):
        try:
            text = fetch(f'{YT}/channel/{channel}/{path}?hl=en').decode(errors='replace')
            match = re.search(r'var ytInitialData\s*=\s*',text)
            if not match:
                continue
            page, _ = json.JSONDecoder().raw_decode(text[match.end():])
        except (OSError, ValueError):
            continue
        stack = [page.get('contents',{})]
        while stack:
            obj=stack.pop()
            if isinstance(obj,list):
                stack.extend(obj)
            if not isinstance(obj,dict):
                continue
            stack.extend(obj.values())
            for kind in ('videoRenderer','lockupViewModel','shortsLockupViewModel','reelItemRenderer'):
                card=obj.get(kind)
                if not isinstance(card,dict):
                    continue
                raw=json.dumps(card)
                key=re.search(r'"(?:videoId|contentId)": "([\w-]{11})"',raw)
                if not key or key[1] not in info['videos']:
                    continue
                record=info['videos'][key[1]]
                record['short']=path=='shorts'
                duration=re.search(r'"(?:text|simpleText|content)": "(\d{1,3}:\d\d(?::\d\d)?)"',raw)
                if duration:
                    record['seconds']=sum(int(x)*60**i for i,x in enumerate(reversed(duration[1].split(':'))))
                count=re.search(r'([\d,]+) views?\b',raw)
                if count and record.get('asOf')!=info['updated']:
                    record.update(views=int(count[1].replace(',','')),asOf=info['updated'])


def statistics(xml, rows, channel):
    """Store public counters separately so that editor drafts never include them."""
    target = ROOT/'data'/'thong-ke.json'
    prior = json.loads(target.read_text()) if target.exists() else {}
    stamp = datetime.now(TZ).isoformat(timespec='seconds')
    info = {'updated':stamp, 'videos':{}}
    # Hôm nào YouTube không trả số người đăng ký thì giữ số lần trước.
    if prior.get('subscribers'):
        info['subscribers'] = prior['subscribers']
    for row in rows:
        m = ID.search(row.get('video',''))
        if row['type']=='video' and m:
            info['videos'][m[1]] = prior.get('videos',{}).get(m[1],{})
    for entry in ET.fromstring(xml).findall('a:entry',NS):
        vid = entry.findtext('yt:videoId', namespaces=NS)
        if vid not in info['videos']:
            continue
        record = info['videos'][vid]
        stats = entry.find('m:group/m:community/m:statistics',NS)
        if stats is not None and stats.get('views','').isdigit():
            record.update(views=int(stats.get('views')),asOf=stamp)
        record['published'] = entry.findtext('a:published', namespaces=NS)
    try:
        html = fetch(f'{YT}/channel/{channel}?hl=en').decode(errors='replace')
        match = re.search(r'([0-9][0-9.,]*[KMB]?) subscribers?\b',html)
        if match:
            info['subscribers'] = match[1]
    except OSError:
        print('Chưa có số đăng ký công khai')
    listing_times(channel,info)
    for vid, record in info['videos'].items():
        if record.get('seconds') and record.get('asOf')==stamp:
            continue
        try:
            with urlopen(f'{YT}/watch?v={vid}', timeout=7) as response:
                page = response.read(3500000).decode(errors='replace')
        except OSError:
            continue
        length = re.search(r'itemprop="duration" content="PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?"',page)
        if length:
            seconds = sum(int(x or 0)*unit for x,unit in zip(length.groups(),(3600,60,1)))
            if seconds:
                record['seconds'] = seconds
        elif match := re.search(r'"videoDetails":\s*\{\s*"videoId":"'+re.escape(vid)+r'".{0,12000}?"lengthSeconds":"(\d+)"',page):
            if f'"videoId":"{vid}"' in page and int(match[1]):
                record['seconds']=int(match[1])
        if record.get('short') and not record.get('seconds'):
            try:
                short_page = fetch(f'{YT}/shorts/{vid}').decode(errors='replace')
                seconds = re.search(r'"videoDetails":\s*\{\s*"videoId":"'+re.escape(vid)+r'".{0,12000}?"lengthSeconds":"(\d+)"', short_page)
                if seconds and int(seconds[1]):
                    record['seconds'] = int(seconds[1])
            except OSError:
                pass
        views = re.search(r'itemprop="interactionCount" content="(\d+)"',page)
        if views and record.get('asOf')!=stamp:
            record.update(views=int(views[1]),asOf=stamp)
    for vid, record in info['videos'].items():
        record['cover'] = any((ROOT/'assets'/'img'/'small'/'video'/(vid+ext)).is_file() for ext in ('.webp','.jpg'))
    info['history'] = daily(prior.get('history',[]), info, stamp[:10])
    target.write_text(json.dumps(info,indent=2,sort_keys=True)+'\n')


def daily(history, info, day):
    """Một dòng mỗi ngày, giữ hơn một năm để so theo tuần và tháng."""
    row = {'date': day, 'videos': len(info['videos']),
           'views': sum(v.get('views', 0) for v in info['videos'].values())}
    if info.get('subscribers'):
        row['subscribers'] = info['subscribers']
    return [r for r in history if r['date'] != day][-399:] + [row]


def public_date(text, vid, channel):
    """Read structured HTML dates or the explicit publication label under a video."""
    from html.parser import HTMLParser
    tags={}
    class Meta(HTMLParser):
        def handle_starttag(self, tag, attrs):
            attrs=dict(attrs)
            if tag in ('meta','link') and 'itemprop' in attrs:
                tags[attrs['itemprop']]=attrs.get('content',attrs.get('href'))
    Meta().feed(text)
    if tags.get('channelId',channel)!=channel or tags.get('videoId',vid)!=vid:
        return None
    for field in ('datePublished','uploadDate'):
        date=tags.get(field)
        if date and re.match(r'^\d{4}-\d\d-\d\d',date):
            return datetime.fromisoformat(date.replace('Z','+00:00')).astimezone(TZ).isoformat() if 'T' in date else date
    for label in re.findall(r'"(?:dateText|publishDateText)"\s*:\s*\{\s*"(?:simpleText|content)"\s*:\s*"([^"]+)"',text):
        try:
            return str(datetime.strptime(label,'%b %d, %Y').date())
        except ValueError:
            pass
    return None


def archive_date(vid, channel):
    """Read the public release date, never a relative age or the import date."""
    for path in ('watch?v='+vid+'&hl=en', 'watch?v='+vid, 'shorts/'+vid):
        try:
            with urlopen(f'{YT}/{path}',timeout=10) as response:
                text=response.read(6000000).decode(errors='replace')
        except OSError:
            continue
        if date:=public_date(text,vid,channel):
            return date
        match=re.search(r'var ytInitialPlayerResponse\s*=\s*',text)
        if not match:
            continue
        try:
            player,_=json.JSONDecoder().raw_decode(text[match.end():])
        except ValueError:
            continue
        meta=player.get('microformat',{}).get('playerMicroformatRenderer',{})
        details=player.get('videoDetails',{})
        if details.get('videoId',vid)!=vid or meta.get('externalChannelId',details.get('channelId'))!=channel:
            continue
        date=meta.get('publishDate') or meta.get('uploadDate')
        if date:
            return datetime.fromisoformat(date.replace('Z','+00:00')).astimezone(TZ).isoformat() if 'T' in date else date
    return None


def history(channel, known):
    from yt_dlp import YoutubeDL
    # Flat metadata only. The uploads playlist follows continuation pages.
    opts=dict(extract_flat=True,skip_download=True,quiet=True,socket_timeout=15)
    with YoutubeDL(opts) as yt:
        playlist=yt.extract_info(f'{YT}/playlist?list=UU{channel[2:]}',download=False)
    cards={r['id']:r for r in playlist['entries'] if r and re.fullmatch(r'[a-zA-Z0-9_-]{11}',r.get('id',''))}
    print('Danh sách tải lên:',len(cards),'video, chưa đối chiếu:',len(cards.keys()-known))
    if not cards.keys() & known:
        raise ValueError('Không khớp danh sách tải lên')
    for vid,card in cards.items():
        if vid in known or card.get('channel_id') not in (None,channel):
            continue
        title=card.get('title')
        if not title or card.get('availability') in ('private','subscriber_only','premium_only','needs_auth','unlisted') or card.get('live_status') in ('is_upcoming','is_live'):
            continue
        date=archive_date(vid,channel)
        if not date:
            print('::warning::Chưa xác nhận ngày phát hành '+vid)
            continue
        if date>datetime.now(TZ).isoformat():
            continue
        print('Bổ sung',vid,date)
        yield dict(type='video',id=vid,title=title,date=date[:10],published=date,
                   video=f'{YT}/watch?v={vid}',text='Xem trọn video trên kênh Cái Bang.',**classify(title))


def run():
    source, state = ROOT/'data'/'content.json', ROOT/'data'/'youtube.json'
    data = json.loads(source.read_text())
    cfg = json.loads(state.read_text()) if state.exists() else {}
    channel = cfg.get('channel') or resolve()
    if not re.fullmatch('UC[a-zA-Z0-9_-]{22}', channel):
        raise ValueError('Mã kênh không hợp lệ')
    try:
        xml = fetch(f'{YT}/feeds/videos.xml?channel_id={channel}')
    except OSError as error:
        print('::warning::RSS tạm lỗi, dùng danh sách tải lên:',error)
        xml = None
    seen = set(cfg.get('seen',[]))
    entries = list(parse(xml, channel)) if xml else []
    if not cfg and not any(x['id'] in {r['id'] for r in data if r['type']=='video'} for x in entries):
        raise ValueError('Chưa khớp video với danh mục hiện tại')
    merged = merge(data, seen, entries)
    known = seen | {m[1] for r in merged if r['type']=='video' and (m:=ID.search(r.get('video','')))}
    try:
        archive=list(history(channel,known))
    except Exception as error:
        if not xml:
            raise
        print('::warning::Không đọc được kho video, vẫn nhập RSS:',error)
    else:
        merged=merge(merged,seen,archive)
        seen.update(known)
    print(f'{channel} · Thêm {len(merged)-len(data)} video')
    merged = announce(merged,data)
    covers(merged)
    statistics(xml or b'<feed/>',merged,channel)
    if merged != data:
        source.write_text(json.dumps(merged, ensure_ascii=False, indent=2)+'\n')
    state.write_text(json.dumps(dict(channel=channel,seen=sorted(seen)),indent=2)+'\n')


if __name__ == '__main__':
    run()
