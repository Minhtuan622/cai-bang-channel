"""Tạo trang tĩnh cho từng ký sự và video, để liên kết chia sẻ có đúng ảnh và tiêu đề."""
from pathlib import Path
from datetime import datetime, timedelta, timezone
from email.utils import format_datetime
import xml.etree.ElementTree as ET
from html import escape
from urllib.parse import quote
import base64
import json
import re

SITE = 'https://minhtuan622.github.io/cai-bang-channel/'
YOUTUBE = re.compile(r'^https://(www\.)?(youtube\.com|youtu\.be)/')
VIDEO_ID = re.compile(r'(?:[?&]v=|youtu\.be/|/shorts/|/live/|/embed/)([\w-]{11})')
# Chạy trên bản dựng (tools/dung_trang.py chép sẵn trang và dữ liệu vào đây).
root = Path(__file__).resolve().parent.parent / '_site'
out = root / 'chuyen'


def local(block):
    """Đổi đường dẫn tương đối của trang gốc cho đúng khi nằm trong thư mục con."""
    return re.sub(r'\b(href|src)="(?!#|https?:|/|mailto:|data:)(?:\./)?', r'\1="../', block)


shell = (root / 'bai-viet.html').read_text()
icons = re.search(r'<svg xmlns.*?</svg>', shell, re.S).group()
header = local(re.search(r'<header class="wrap">.*?</header>', shell, re.S).group())
footer = local(re.search(r'<footer class="wrap">.*?</footer>', shell, re.S).group())


def summary(text):
    line = ' '.join(text.split())
    return line if len(line) <= 160 else line[:157].rsplit(' ', 1)[0] + '…'


def picture(item):
    """Trả về (địa chỉ ảnh trong trang, địa chỉ đầy đủ cho ảnh chia sẻ)."""
    photo = item.get('photo', '')
    if photo.startswith('data:image/jpeg;base64,'):
        name = item['id'] + '.jpg'
        (out / name).write_bytes(base64.b64decode(photo.split(',', 1)[1]))
        return name, SITE + 'chuyen/' + name
    if re.fullmatch(r'[a-z]+', photo):
        return f'../assets/img/photos/{photo}.jpg', f'{SITE}assets/img/photos/{photo}.jpg'
    video = VIDEO_ID.search(item.get('video', ''))
    if video:
        cover = f'assets/img/small/video/{video[1]}.jpg'
        if (root / cover).exists():
            return '../' + cover, SITE + cover
        url = f'https://i.ytimg.com/vi/{video[1]}/hqdefault.jpg'
        return url, url
    return '', SITE + 'assets/img/small/chia-se.jpg'


def dimensions(share):
    """Khai kích thước để Facebook, Zalo hiện ảnh ngay lần chia sẻ đầu."""
    file = root / share[len(SITE):] if share.startswith(SITE) else None
    if not file or not file.is_file():
        return ''
    data = file.read_bytes()
    frame = re.search(rb'\xff[\xc0-\xc2]..\x08(.{2})(.{2})', data, re.S)
    if not frame:
        return ''
    height, width = (int.from_bytes(x, 'big') for x in frame.groups())
    return (f'<meta property="og:image:width" content="{width}">\n'
            f'<meta property="og:image:height" content="{height}">\n')


def related(item):
    def code(record):
        video = VIDEO_ID.search(record.get('video',''))
        return video[1] if video else None
    def match(other):
        return (item.get('series') and item['series']==other.get('series')) or (code(item) and code(item)==code(other))
    links = []
    for other in items:
        if other==item or not match(other):
            continue
        name = 'Ký sự' if other['type']=='post' else 'Video'
        links.append(f'<a href="{other["id"]}.html"><small>{name}</small>{escape(other["title"])} →</a>')
    if item['type']=='video':
        for shot in records:
            if shot['type'] not in ('photo','post') or not shot.get('photo') or not match(shot):
                continue
            photo = shot['photo']
            if re.fullmatch('[a-z]+',photo):
                href = f'../assets/img/photos/{photo}.jpg'
            elif shot['type']=='post':
                href = f'{shot["id"]}.jpg'
            else:
                href = '../nhat-ky-anh.html?anh='+shot['id']
            links.insert(0,f'<a href="{escape(href)}"><small>Ảnh hậu trường</small>{escape(shot["title"])} ↗</a>')
    return '<aside class="companions"><h2>Cùng câu chuyện</h2>'+''.join(links)+'</aside>' if links else ''


def markup(item,url,share):
    is_video=item['type']=='video'
    category,slug=('Video','thoai-ban') if is_video else ('Giang hồ ký sự','ky-su')
    crumbs=[('Tổng đàn',SITE),(category,SITE+slug+'.html'),(item['title'],url)]
    graph=[{'@type':'BreadcrumbList','itemListElement':[
        {'@type':'ListItem','position':i,'name':name,'item':href}
        for i,(name,href) in enumerate(crumbs,1)]}]
    match=VIDEO_ID.search(item.get('video',''))
    if is_video and match:
        stat=metrics.get(match[1],{})
        video={'@type':'VideoObject','name':item['title'],'description':item.get('text') or item['title'],
               'thumbnailUrl':[share],'url':url,'embedUrl':'https://www.youtube-nocookie.com/embed/'+match[1],
               'uploadDate':stat.get('published') or item.get('published') or item.get('date')}
        if stat.get('seconds'):
            video['duration']='PT'+str(stat['seconds'])+'S'
        graph.append(video)
    return json.dumps({'@context':'https://schema.org','@graph':graph},ensure_ascii=False).replace('<',r'\u003c')


def recommend(item):
    if item['type']!='video':
        return ''
    def score(x):
        return (bool(item.get('series') and x.get('series')==item['series']),
                bool(item.get('rubik') and x.get('rubik')),x.get('category')==item.get('category'),x.get('date',''))
    pool=sorted([x for x in items if x['type']=='video' and x!=item],key=score,reverse=True)
    cards=''
    for other in pool[:3]:
        src=picture(other)[0]
        cards+=f'<a href="{other["id"]}.html"><img loading="lazy" src="{escape(src)}" alt="">{escape(other["title"])}</a>'
    return '<section class="also"><h2>Xem tiếp</h2><div>'+cards+'</div></section>' if cards else ''


def page(item):
    image, share = picture(item)
    if item['type']=='video' and not item.get('photo') and (code:=VIDEO_ID.search(item.get('video',''))):
        for size in ('hd','sd'):
            poster = f'assets/img/small/video/{code[1]}-{size}.jpg'
            if (root / poster).is_file():
                image, share = '../'+poster, SITE+poster
                break
    title = escape(item['title'])
    seal = ('<div class="moc" role="img" aria-label="Dấu mộc Cái Bang"><span>Cái</span><span>Bang</span></div>\n'
            if item['type'] in ('post', 'friend') else '')
    description = escape(summary(item.get('text', '')))
    url = f'{SITE}chuyen/{item["id"]}.html'
    meta = ' · '.join(filter(None, [item.get('category'), '/'.join(reversed(item.get('date', '').split('-')))]))
    img = f'<img src="{escape(image)}" alt="{title}">\n' if image else ''
    video = item.get('video', '')
    watch = (f'<a class="watch" href="{escape(video)}">Xem trên YouTube</a>\n'
             if YOUTUBE.match(video) else '')
    back = 'thoai-ban.html">← Thoại bản' if item['type'] == 'video' else 'ky-su.html">← Giang hồ ký sự'
    match=VIDEO_ID.search(video)
    if match and item['type']=='video':
        play=f'data-play="{match[1]}" data-title="{title}" aria-haspopup="dialog"'
        img=f'<a href="{escape(video)}" class="poster" {play} aria-label="Phát {title}">{img}<span>▶ Xem ngay</span></a><div class="film-facts"><strong data-progress="{match[1]}"></strong></div>'
    if item.get('series'):
        watch += '<a class="quiet" href="../tim-kiem.html?q='+quote(item['series'])+'">Cùng loạt '+escape(item['series'])+' →</a>'
    return f'''<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<link rel="alternate" type="application/rss+xml" title="Cái Bang Channel" href="https://minhtuan622.github.io/cai-bang-channel/feed.xml">
<meta name="viewport" content="width=device-width, initial-scale=1">
<script type="application/ld+json">{markup(item,url,share)}</script>
<title>{title} · Cái Bang Channel</title>
<link rel="canonical" href="{url}">
<meta name="description" content="{description}">
<meta property="og:url" content="{url}">
<meta property="og:site_name" content="Cái Bang Channel">
<meta property="og:locale" content="vi_VN">
<meta property="og:type" content="article">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{description}">
<meta property="og:image" content="{escape(share)}">
{dimensions(share)}<meta property="og:image:alt" content="{title}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#f6f3ee">
<link rel="icon" href="../assets/img/small/icon.png">
<script src="../assets/js/theme.js"></script>
<link rel="stylesheet" href="../assets/css/fonts.css">
<link rel="stylesheet" href="../assets/css/tokens.css">
<link rel="stylesheet" href="../assets/css/site.css">
<script src="../assets/js/menu.js" defer></script>
<script src="../assets/js/lu-khach.js" defer></script>
<script src="../assets/js/le-hoi.js" defer></script>
<script src="../assets/js/hanh-tau.js" defer></script>
<link rel="stylesheet" href="../assets/css/channel.css">
<link rel="stylesheet" href="../assets/css/hon.css">
<link rel="stylesheet" href="../assets/css/thanh-phan.css">
<script src="../assets/js/phong-chieu.js" defer></script>
<script src="../assets/js/chia-se.js" defer></script>
</head>
<body id="top">
{icons}
{header}
<main class="wrap leaf"><article class="prose record" data-kind="{item["type"]}" style="border:0">
{img}<div class="eyebrow">{escape(meta)}</div>
<h1 class="page-title">{title}</h1>
<p>{escape(item.get('text', ''))}</p>
{seal}<div class="row">
{watch}<button class="quiet" id="share">Chia sẻ</button>
</div>
{related(item)}{recommend(item)}
</article><a class="quiet" href="../{back}</a></main>
{footer}
</body></html>
'''


metrics=json.loads((root/'data'/'thong-ke.json').read_text())['videos']
records = json.loads((root / 'data'/'content.json').read_text())
items = [x for x in records
         if x.get('type') in ('post', 'friend', 'video') and re.fullmatch(r'[\w-]+', x.get('id', ''))]
out.mkdir(exist_ok=True)
for old in out.iterdir():
    old.unlink()
for item in items:
    (out / (item['id'] + '.html')).write_text(page(item))
(out / 'index.json').write_text(json.dumps(sorted(x['id'] for x in items)) + '\n')

sitemap = root / 'sitemap.xml'
text = re.sub(r'<url><loc>[^<]*/chuyen/[^<]*</loc></url>\n', '', sitemap.read_text())
entries = ''.join(f'<url><loc>{SITE}chuyen/{i}.html</loc></url>\n' for i in sorted(x['id'] for x in items))
sitemap.write_text(text.replace('</urlset>', entries + '</urlset>'))
print(f'Đã tạo {len(items)} trang trong chuyen/')

# Keep the readers' feed in step with the public video and post pages.
rss = ET.Element('rss', version='2.0')
channel = ET.SubElement(rss, 'channel')
ET.SubElement(channel,'title').text = 'Cái Bang Channel'
ET.SubElement(channel,'link').text = SITE
ET.SubElement(channel,'description').text = 'Video và ký sự mới của Cái Bang Channel'
ET.SubElement(channel,'language').text = 'vi'
records = sorted((r for r in items if r['type'] in ('post','video')),
                 key=lambda r:r.get('published') or r.get('date',''), reverse=True)
for row in records[:50]:
    article = ET.SubElement(channel,'item')
    ET.SubElement(article,'title').text = row['title']
    link = SITE+'chuyen/'+row['id']+'.html'
    ET.SubElement(article,'link').text = link
    ET.SubElement(article,'guid').text = link
    ET.SubElement(article,'description').text = summary(row.get('text',''))
    if row.get('date'):
        stamp = datetime.fromisoformat(row.get('published') or row['date'])
        if not stamp.tzinfo:
            stamp = stamp.replace(tzinfo=timezone(timedelta(hours=7)))
        ET.SubElement(article,'pubDate').text = format_datetime(stamp)
ET.indent(rss)
ET.ElementTree(rss).write(root/'feed.xml', encoding='utf-8', xml_declaration=True)
