"""Chỉ lập chỉ mục nội dung biên tập đã công bố: video, ký sự, ảnh Nhật ký."""
import ast
import json
import re
from datetime import date, datetime, timedelta, timezone
from urllib.parse import quote

TYPES = ('video', 'post', 'photo')
PHOTO_LABELS = {'day': 'Đời thường', 'sky': 'Bầu trời', 'nature': 'Cây cỏ & nước'}
ID = re.compile(r'[\w-]{1,100}')
EDITOR_PHOTO_ID = re.compile(r'[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}')
UPLOAD_PHOTO = re.compile(r'tai-len/[0-9a-f]{16}\.jpg')
VIDEO_ID = re.compile(r'(?:[?&]v=|youtu\.be/|/shorts/|/live/|/embed/)([\w-]{11})')
YT = re.compile(r'^https://(www\.)?(youtube\.com|youtu\.be)/')

def text(value):
    return value.strip() if isinstance(value, str) else ''

def day(value):
    if not isinstance(value, str):
        return ''
    try:
        return date.fromisoformat(value[:10]).isoformat()
    except ValueError:
        return ''

def photo_rows(source):
    gallery = ast.literal_eval(source.split('const entries =', 1)[1].split('const details=', 1)[0])
    details = json.loads(source.split('const details=', 1)[1].split('for(const photo of entries)', 1)[0])
    return [dict(id=p[0], type='photo', category=PHOTO_LABELS.get(p[1], ''), title=p[2],
                 text=p[4], alt=p[3], date=day(details.get(p[0], ['', ''])[1]))
            for p in gallery if len(p) >= 5 and re.fullmatch(r'[a-z]+', p[0])]

def build_index(root, items, photos, metrics, today=None):
    today = today or datetime.now(timezone(timedelta(hours=7))).date().isoformat()
    result, seen = [], set()
    for item in [*items, *photos]:
        kind, ident = item.get('type'), item.get('id')
        if kind not in TYPES or not isinstance(ident, str) or not ID.fullmatch(ident):
            continue
        title = text(item.get('title'))
        when = day(item.get('published')) or day(item.get('date'))
        key = f'{kind}:{ident}'
        if not title or key in seen or (when and when > today):
            continue
        record = dict(id=ident, type=kind, title=title, date=when, category=text(item.get('category')),
                      series=text(item.get('series')), text=text(item.get('text')))
        if kind == 'photo':
            if EDITOR_PHOTO_ID.fullmatch(ident):
                # Published editor uploads have a UUID and a separate local JPEG;
                # do not index draft data URLs or non-editorial records.
                photo = item.get('photo')
                category = PHOTO_LABELS.get(text(item.get('category')))
                if (not isinstance(photo, str) or not UPLOAD_PHOTO.fullmatch(photo)
                        or not category or item.get('draft') or item.get('private')
                        or item.get('published') is False
                        or item.get('status') not in (None, '', 'published')):
                    continue
                source = f'assets/img/{photo}'
                path = root / source
                if not path.is_file() or path.resolve() != root.resolve() / source:
                    continue
                record['category'] = category
                record['alt'] = title  # Same alternative text used by the gallery.
                record['href'] = 'nhat-ky-anh.html?anh=' + quote(ident, safe='')
                record['thumb'] = source
            else:
                if not re.fullmatch('[a-z]+', ident) or item.get('photo'):
                    continue
                record['alt'] = text(item.get('alt'))
                record['href'] = 'nhat-ky-anh.html?anh=' + quote(ident, safe='')
                thumbnail = f'assets/img/small/thumb/{ident}.webp'
                original = f'assets/img/photos/{ident}.jpg'
                if not (root / original).is_file():
                    continue
                record['thumb'] = thumbnail if (root / thumbnail).is_file() else original
        else:
            record['href'] = 'chuyen/' + quote(ident, safe='') + '.html'
            if kind == 'video':
                url = text(item.get('video'))
                code = VIDEO_ID.search(url) if YT.match(url) else None
                if not code:
                    continue
                record['videoId'] = code[1]
                stat = metrics.get(code[1], {})
                seconds = stat.get('seconds')
                if isinstance(seconds, (float, int)) and not isinstance(seconds, bool) and 0 < seconds < 864000:
                    record['seconds'] = int(seconds)
                record['rubik'] = bool(item.get('rubik'))
                choices = [f'assets/img/small/video/{code[1]}.{ext}' for ext in ('jpg', 'webp')]
                record['thumb'] = next((p for p in choices if (root / p).is_file()), 'assets/img/small/the-chuyen.webp')
            else:
                photo = text(item.get('photo'))
                thumb = f'assets/img/small/thumb/{photo}.webp'
                original = f'assets/img/photos/{photo}.jpg'
                record['thumb'] = next((p for p in (thumb, original) if re.fullmatch('[a-z]+', photo) and (root / p).is_file()),
                                       'assets/img/small/the-chuyen.webp')
        seen.add(key)
        result.append(record)
    return sorted(result, key=lambda r: (r['date'], r['id']), reverse=True)

def write_index(root, items, metrics):
    photos = photo_rows((root / 'assets/js/journal.js').read_text())
    index = build_index(root, items, photos, metrics)
    (root / 'data/tim-chuyen.json').write_text(json.dumps(index, ensure_ascii=False) + '\n')
    return index
