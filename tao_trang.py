"""Tạo trang tĩnh cho từng ký sự và video, để liên kết chia sẻ có đúng ảnh và tiêu đề."""
from pathlib import Path
from html import escape
import base64
import json
import re

SITE = 'https://minhtuan622.github.io/cai-bang-channel/'
YOUTUBE = re.compile(r'^https://(www\.)?(youtube\.com|youtu\.be)/')
VIDEO_ID = re.compile(r'(?:[?&]v=|youtu\.be/|/shorts/)([\w-]{11})')
root = Path(__file__).parent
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
        return f'../photos/{photo}.jpg', f'{SITE}photos/{photo}.jpg'
    video = VIDEO_ID.search(item.get('video', ''))
    if video:
        cover = f'fast/video/{video[1]}.jpg'
        if (root / cover).exists():
            return '../' + cover, SITE + cover
        url = f'https://i.ytimg.com/vi/{video[1]}/hqdefault.jpg'
        return url, url
    return '', SITE + 'fast/chia-se.jpg'


def page(item):
    image, share = picture(item)
    title = escape(item['title'])
    description = escape(summary(item.get('text', '')))
    url = f'{SITE}chuyen/{item["id"]}.html'
    meta = ' · '.join(filter(None, [item.get('category'), '/'.join(reversed(item.get('date', '').split('-')))]))
    img = f'<img src="{escape(image)}" alt="{title}">\n' if image else ''
    video = item.get('video', '')
    watch = (f'<a class="watch" href="{escape(video)}">Xem trên YouTube</a>\n'
             if YOUTUBE.match(video) else '')
    back = 'thoai-ban">← Thoại bản' if item['type'] == 'video' else 'ky-su">← Giang hồ ký sự'
    return f'''<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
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
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#f6f3ee">
<link rel="icon" href="../fast/icon.png">
<script src="../theme.js"></script>
<link rel="stylesheet" href="../fonts.css">
<link rel="stylesheet" href="../tokens.css">
<link rel="stylesheet" href="../site.css">
<script src="../menu.js" defer></script>
<script src="../lu-khach.js" defer></script>
<script src="../le-hoi.js" defer></script>
<script src="../hanh-tau.js" defer></script>
<link rel="stylesheet" href="../channel.css">
<script src="../chia-se.js" defer></script>
</head>
<body id="top">
{icons}
{header}
<main class="wrap leaf"><article class="prose record" data-kind="{item["type"]}" style="border:0">
{img}<div class="eyebrow">{escape(meta)}</div>
<h1 class="page-title">{title}</h1>
<p>{escape(item.get('text', ''))}</p>
<div class="row">
{watch}<button class="quiet" id="share">Chia sẻ</button>
</div>
</article><a class="quiet" href="../chuyen-giang-ho.html#{back}</a></main>
{footer}
</body></html>
'''


items = [x for x in json.loads((root / 'content.json').read_text())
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
