"""Build the annual editions and travel books from published channel material."""
import ast
import json
import re

from hashlib import sha256
from html import escape as esc
from urllib.parse import quote

TITLES = {
    '2020': ('Hai thước phim đầu tay', 'Ngày 15 tháng 8, video đầu tiên lên kênh. Ba hôm sau, anh em đã xách máy đi một vòng quanh khoa và thư viện.'),
    '2023': ('Một vòng Bình Long', 'Đầu năm, bang chủ về quê. Mở máy ra, cứ thế đi một vòng Bình Long.'),
    '2024': ('Từ bàn thi đến bàn ăn', 'Tháng Hai gói bánh chưng. Tháng Chín thi Rubik. Hôm sau lên kênh đã thấy một đĩa chả cá sốt gừng tỏi.'),
    '2025': ('Hai phía bàn thi', 'Có lúc bang chủ ngồi thi, có lúc lại đứng ngoài quay chung kết. Mấy đoạn phim tháng Tám lưu được cả hai góc nhìn.'),
    '2026': ('Chuyện trên đường, chuyện ở nhà', 'Tháng Ba, anh em ngồi soi tấm ảnh nguyệt thực. Đến tháng Mười hai, thứ khiến cả hội ghé sát vào xem lại là chiếc đồng hồ trên bàn thi Rubik.'),
}
INTRO = {
    'Những góc nhỏ để thở':'Một vệt nắng trên tường, một góc phòng vừa dọn, một chỗ đủ yên để làm việc. Ba chuyện nhỏ về những nơi ta có thể dừng lại một chút.',
    'Master Cube 2026':'Ngày đầu thi năm môn, riêng Clock có hai lượt không được tính. Ngày thứ hai, thi xong thì ra hàng ghế khán giả ngồi xem chung kết.',
    'Vietnam Championship 2025':'Hai trận chung kết nhìn từ hàng ghế khán giả, rồi đến lượt bang chủ kể chuyện mình đi thi.',
}
LABELS = dict(video='video',post='ký sự',photo='ảnh',event='cột mốc',behind='hậu trường')

# Tuyển chọn biên tập bằng mã nội dung công khai; giữ nguyên dữ liệu gốc.
CURATED_SERIES = {
    'hai-cua-so': 'Những góc nhỏ để thở',
    'BC9Obu5gZUk': 'Những góc nhỏ để thở',
    'tkLsLlOTnS0': 'Những góc nhỏ để thở',
}


def curate_records(records):
    result = []
    for record in records:
        series = CURATED_SERIES.get(record.get('id'))
        if series and record.get('type') in ('post', 'video') and not record.get('series', '').strip():
            result.append(dict(record, series=series))
        else:
            result.append(record)
    return result


def slug(name):
    return 'du-ky-'+sha256(name.casefold().encode()).hexdigest()[:12]


def date(r):
    return '/'.join(reversed(r.get('date','').split('-')))


def count(rows):
    counts = {k:sum(r['type']==k for r in rows) for k in LABELS}
    return ' · '.join(f'{n} {LABELS[k]}' for k,n in counts.items() if n)


def archive(root, records, items, video_id):
    # Reuse the gallery captions and original capture dates without executing JS.
    source=(root/'assets/js/journal.js').read_text()
    details=json.loads(source.split('const details=',1)[1].split('for(const photo of entries)',1)[0])
    gallery=ast.literal_eval(source.split('const entries =',1)[1].split('const details=',1)[0])
    photos={p[0]:dict(type='photo',id=p[0],photo=p[0],title=p[2],text=p[4],date=details[p[0]][1]) for p in gallery}
    for r in records:
        if r['type']=='photo' and r.get('photo'):
            photos[r['photo']]=r
    articles=[r for r in items if r['type'] in ('video','post')]
    extras=[r for r in records if r['type'] in ('event','behind')]
    rows=articles+extras+list(photos.values())
    groups={}
    def series(r):
        return ' '.join(r.get('series','').split())
    def vid(r):
        m=video_id.search(r.get('video',''))
        return m[1] if m else None
    for r in rows:
        name=series(r)
        if name:
            groups.setdefault(slug(name),dict(name=name,intro=INTRO.get(name,''),rows=[]))['rows'].append(r)
    for place in records:
        if place['type']!='place':
            continue
        album={p['photo'] for p in place.get('album',[])}
        if place.get('photo'):
            album.add(place['photo'])
        linked=[r for r in rows if r.get('place')==place['id'] or r.get('photo') in album]
        if len(linked)>=2:
            groups['dia-danh-'+quote(place['id'],safe='')]=dict(name=place['title'],intro=place.get('text',''),rows=linked)
    def ordered(entries):
        return sorted(entries,key=lambda r:r.get('published') or r.get('date') or '9999')
    for group in groups.values():
        members=group['rows']
        ids={vid(r) for r in members if vid(r)}
        pictures={r['photo'] for r in members if r.get('photo')}
        group['rows']=ordered([r for r in rows if r in members or
          (r['type']!='event' and vid(r) in ids) or (r['type']=='photo' and r['photo'] in pictures)])
    years={}
    for r in ordered(rows):
        if re.fullmatch(r'\d{4}-\d\d-\d\d',r.get('date','')):
            years.setdefault(r['date'][:4],[]).append(r)
    return years,groups


def render(years,groups,picture,video_id,save):
    def image(r,large=False):
        if r.get('photo') and re.fullmatch('[a-z]+',r['photo']) and not large:
            return '../assets/img/small/thumb/'+r['photo']+'.webp'
        return picture(r)[0]
    def link(r):
        if r['type']=='photo':
            return '../nhat-ky-anh.html?anh='+quote(r['id'],safe='')
        return r['id']+'.html'
    def still(r):
        if r['type']=='video':
            return 'video'
        return 'photo' if r.get('photo') else ''
    def cover(rows):
        return next((r for r in rows if r['type']=='post' and r.get('photo')),
               next((r for r in rows if still(r)),None))
    def photo(r):
        return f'<a href="{link(r)}"><img loading="lazy" src="{esc(image(r,True))}" alt=""><small>{date(r)}</small><span>{esc(r["title"])}</span><p>{esc(r.get("text",""))}</p></a>'
    def film(r):
        title=esc(r['title'])
        m=video_id.search(r.get('video',''))
        play=f'<a class="poster" href="{link(r)}" data-play="{m[1]}" data-title="{title}" aria-label="Xem {title}" aria-haspopup="dialog"><img loading="lazy" src="{esc(image(r))}" alt=""><span>▶︎ Xem</span></a>' if m else ''
        return f'<div>{play}<small>{date(r)}</small><a href="{link(r)}">{title} →</a></div>'
    def section(title,content,cls=''):
        return f'<section class="volume-part"><h2>{esc(title)}</h2><div class="{cls}">{content}</div></section>' if content else ''
    def books(keys):
        html=''
        for key in keys:
            g=groups[key]
            lead=cover(g['rows'])
            src=image(lead) if lead else '../assets/img/small/the-chuyen.webp'
            html+=f'<a class="spine" href="{key}.html"><img loading="lazy" src="{esc(src)}" alt=""><small>{count(g["rows"])}</small><strong>{esc(g["name"])}</strong><span>{esc(g["intro"])}</span></a>'
        return html
    def hero(label,title,desc,info,art):
        return f'<div class="binding"><div><p class="eyebrow">{esc(label)}</p><h1>{esc(title)}</h1><p>{esc(desc)}</p><small>{esc(info)}</small></div><img data-day="../assets/img/{art}.webp" data-night="../assets/img/{art}-dem.webp" alt=""></div>'
    def parts(rows):
        content=''
        for r in rows:
            if r['type'] not in ('post','behind'):
                continue
            pic=''
            if r.get('photo'):
                pic=f'<a href="{esc(image(r,True))}"><img loading="lazy" src="{esc(image(r,True))}" alt="{esc(r["title"])}"></a>'
            text=r.get('text','')
            more=f'<a class="quiet" href="{link(r)}">Đọc ký sự →</a>' if r['type']=='post' else ''
            content+=f'<div class="passage">{pic}<div><small>{date(r)} · {LABELS[r["type"]]}</small><h3>{esc(r["title"])}</h3><p>{esc(text)}</p>{more}</div></div>'
        out=section('Dọc đường ghi lại',content)
        out+=section('Những thước phim',''.join(film(r) for r in rows if r['type']=='video'),'reels')
        out+=section('Trong cuộn ảnh',''.join(photo(r) for r in rows if r['type']=='photo'),'contact-sheet')
        return out
    intro='Có chuyến đi chỉ gói trong hai ngày thi. Có nơi, mấy năm sau anh em lại ghé, giơ máy lên chụp thêm một tấm.'
    body=hero('Chuyện giang hồ','Tủ du ký',intro,'','hoi-du-ky')
    save('du-ky','Tủ du ký',intro,body+'<div class="shelf">'+books(groups)+'</div>',None)
    for key,g in groups.items():
        rows=g['rows']
        dates=sorted({r['date'][:4] for r in rows if r.get('date')})
        intro=g['intro'] or next((r['text'].split('\n')[0] for r in rows if r.get('text') and r['type']=='post'),'')
        body=hero('Du ký  ·  '+' / '.join(dates),g['name'],intro,count(rows),'hoi-du-ky')
        body+='<div class="volume-tabs"><a href="du-ky.html">← Tủ du ký</a>'+''.join(f'<a href="../bang-su.html?nam={y}">Nhìn lại {y}</a>' for y in dates if y in years)+'</div>'
        body+=parts(rows)
        save(key,g['name'],intro or count(rows),body,cover(rows))
