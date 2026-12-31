const findId=id=>document.getElementById(id)
const catalog=fetch('data/content.json',{cache:'no-cache'}).then(r=>{
 if(!r.ok)throw Error()
 return r.json()
})
function node(tag,parent,text,cls){
 const n=document.createElement(tag)
 if(text)n.textContent=text
 if(cls)n.className=cls
 parent.append(n)
 return n
}
// Dùng cho trường chọn tệp hiện trên form, không thay nút chọn ảnh ẩn của Góp chuyện.
function fileField(input){
 const wrap=document.createElement('span')
 wrap.className='tep-giay'
 input.before(wrap)
 const button=node('span',wrap,'Chọn tệp')
 const name=node('span',wrap)
 for(const span of [button,name])span.setAttribute('aria-hidden','true')
 wrap.append(input)
 const refresh=(empty='Chưa chọn tệp')=>{name.textContent=Array.from(input.files,f=>f.name).join(', ')||empty}
 input.addEventListener('change',()=>refresh())
 refresh()
 return refresh
}
document.addEventListener('reset',event=>{
 const form=event.target
 setTimeout(()=>{
  if(!event.defaultPrevented)for(const input of form.querySelectorAll('.tep-giay input')){
   input.previousElementSibling.textContent='Chưa chọn tệp'
  }
 })
})
function photoURL(value){
 if(value.startsWith('data:image/jpeg;base64,'))return value
 // Ảnh tải lên từ Tổng quản đường nằm thành tệp riêng trong assets/img/tai-len/.
 if(value.startsWith('tai-len/'))return window.anhVuaDang?.[value]||'assets/img/'+value
 return 'assets/img/photos/'+value+'.jpg'
}
function thumbnail(value){
 return /^[a-z]+$/.test(value)?'assets/img/small/thumb/'+value+'.webp':photoURL(value)
}
const youtubeLink=/^https:\/\/(www\.)?(youtube\.com|youtu\.be)\//
function videoLink(parent,url){
 if(!youtubeLink.test(url))return
 node('a',parent,'Xem trên YouTube ↗','quiet').href=url
}
function showRecord(parent,item,detail=false){
 const a=node('article',parent,'','record')
 if(item.photo){
  const pic=node('img',a)
  pic.decoding='async'
  if(!detail)pic.loading='lazy'
  pic.src=detail || parent.id==='place'?photoURL(item.photo):thumbnail(item.photo)
  pic.alt=item.title
 }
 const copy=node('div',a)
 node('div',copy,[item.category,item.date&&item.date.split('-').reverse().join('/'),item.camera].filter(Boolean).join(' · '),'eyebrow')
 const link='bai-viet.html?id='+encodeURIComponent(item.id)
 const isPost=['post','friend'].includes(item.type)
 if(detail)node('h1',copy,item.title,'page-title')
 else if(isPost)node('a',node('h3',copy),item.title).href=link
 else node('h3',copy,item.title)
 node('p',copy,isPost&&!detail?item.text.split('\n')[0]:item.text)
 if(isPost&&!detail)node('a',copy,'Đọc tiếp →','quiet').href=link
 else videoLink(copy,item.video)
 if(detail){
  const share=node('button',copy,'Truyền tin bài này','quiet')
  share.onclick=async()=>{
   try{
    if(navigator.share)await navigator.share({title:item.title,url:location.href})
    else {await navigator.clipboard.writeText(location.href);share.textContent='Đã chép liên kết'}
   }catch(e){if(e.name!=='AbortError')chepTay('Liên kết bài viết',location.href)}
  }
 }
}
// Each chapter keeps its own painting, in daylight and under the moon.
const chapterArt={'Du lịch':'hoi-du-ky','Đời thường':'hoi-doi-thuong','Tâm sự':'hoi-tam-su'}
// New videos fall back to YouTube until their cover is added to assets/img/small/video.
let metrics={}
const statsReady=fetch('data/thong-ke.json').then(r=>r.ok?r.json():{}).then(info=>{
 metrics=info.videos||{}
 if(findId('channel-stats')&&info.subscribers)findId('channel-stats').textContent=info.subscribers+' người theo bang · YouTube'
 return info
}).catch(()=>({}))
const detailOf=x=>metrics[videoId(x.video)]||{}
const isShort=x=>detailOf(x).short??(/#shorts?\b/i.test(x.title)||x.video.includes('/shorts/'))
function playLink(link,item){
 link.href=item.video
 link.dataset.play=videoId(item.video)||''
 link.dataset.title=item.title
 link.setAttribute('aria-haspopup','dialog')
}
function facts(parent,item){
 const meta=detailOf(item)
 const line=node('div',parent,'','film-facts')
 node('span',line,[isShort(item)?'Shorts':'Video',meta.seconds&&window.bangPlayer.fmt(meta.seconds),meta.views!=null&&meta.views.toLocaleString('vi-VN')+' lượt ghé xem'].filter(Boolean).join(' · '))
 node('strong',line).dataset.progress=videoId(item.video)
}
function videoId(url){
 return url?.match(/(?:[?&]v=|youtu\.be\/|\/(?:shorts|live|embed)\/)([\w-]{11})/)?.[1]
}
function videoCover(parent,item){
 const id=videoId(item.video)
 if(!id)return
 const pic=node('img',parent,'','cover')
 pic.alt=''
 pic.loading='lazy'
 pic.decoding='async'
 pic.onerror=()=>{
  pic.onerror=()=>{pic.onerror=null;pic.src='assets/img/small/chia-se.jpg'}
  pic.src='https://i.ytimg.com/vi/'+id+'/mqdefault.jpg'
 }
 pic.src='assets/img/small/video/'+id+(item.published?'.jpg':'.webp')
}
function homeRecent(parent,records,known,heading='Đọc và xem thêm',featured=true){
 if(!records.length)return
 const home=window.bangTongDan
 const section=node('div',parent,'','home-doc-recent')
 const title=node(featured?'h3':'h2',section,heading)
 if(!featured)title.id='tale-title'
 const list=node('ul',section)
 for(const record of records){
  const link=node('a',node('li',list),record.title)
  if(record.type==='photo')link.href='nhat-ky-anh.html?anh='+encodeURIComponent(record.id)
  else if(known.includes(record.id))link.href='chuyen/'+encodeURIComponent(record.id)+'.html'
  else if(record.type==='video')playLink(link,record)
  node('small',link,home.kind(record)+' · '+home.displayDate(home.when(record)))
 }
}
function showLatestTale(parent,item,recent=[],known=[]){
 const art=chapterArt[item.category]||'len-duong'
 const scene=node('a',parent,'','scene')
 playLink(scene,item)
 scene.setAttribute('aria-label','Phát: '+item.title)
 const pic=node('img',scene)
 pic.alt=''
 pic.loading='lazy'
 pic.decoding='async'
 videoCover(scene,item)
 const paint=()=>{
   const file=art+(document.documentElement.classList.contains('night')?'-dem':'')+'.webp'
   const wide=art==='len-duong'
   const fast=wide?1440:720
   const full=wide?(file.endsWith('-dem.webp')?1254:2172):1024
   if(!window.bangSaver){
     pic.sizes=wide?'(max-width:760px) 175vw, min(86vw, 1290px)':'(max-width:760px) 118vw, min(57vw, 865px)'
     pic.srcset=full>fast?'assets/img/small/'+file+' '+fast+'w, assets/img/'+file+' '+full+'w':'assets/img/'+file+' '+full+'w'
   }
   pic.src='assets/img/small/'+file
 }
 paint()
 document.addEventListener('bang-theme',paint)
 const copy=node('div',parent)
 const home=window.bangTongDan
 node('p',copy,['Video gần đây nhất',home?.displayDate(home.when(item)),item.category].filter(Boolean).join(' · '),'eyebrow')
 node('h2',copy,item.title).id='tale-title'
 node('p',copy,item.text)
 facts(copy,item)
 const links=node('div',copy,'','row')
 playLink(node('a',links,'▶︎  Xem ngay','watch'),item)
 if(known.includes(item.id))node('a',links,'Xem câu chuyện →','quiet').href='chuyen/'+encodeURIComponent(item.id)+'.html'
 node('a',links,'Xem hết thoại bản →','quiet').href='thoai-ban.html'
 homeRecent(copy,recent,known)
 parent.hidden=false
}
// Trang chia sẻ riêng do tao_trang.py tạo; chỉ liên kết tới trang đã có.
const pages=fetch('chuyen/index.json',{cache:'no-cache'}).then(r=>r.ok?r.json():[]).catch(()=>[])
function showTale(parent,item){
 const row=node('article',parent,'','tale-row')
 const frame=node('a',row,'','frame')
 playLink(frame,item)
 frame.tabIndex=-1
 frame.setAttribute('aria-hidden','true')
 videoCover(frame,item)
 const copy=node('div',row)
 node('p',copy,[item.category,item.rubik&&'Rubik',item.date?.slice(0,4)].filter(Boolean).join(' · '),'eyebrow')
 playLink(node('a',node('h3',copy),item.title),item)
 facts(copy,item)
 node('p',copy,item.text)
 pages.then(ids=>{if(ids.includes(item.id))node('a',copy,item.series?'Cùng loạt · '+item.series+' →':'Trang riêng để truyền tay →','quiet').href='chuyen/'+item.id+'.html'})
 const link=node('a',row,'▶︎ Xem','quiet')
 playLink(link,item)
 window.bangPlayer.badges()
 link.setAttribute('aria-label','Phát: '+item.title)
}
async function initChannel(){
 const data=await catalog
 await statsReady
 const rows=type=>data.filter(x=>x.type===type)
 if(!findId('edit'))window.bangLetters?.bulletins(rows('news'))
 const tales=rows('video').filter(x=>youtubeLink.test(x.video)).sort((a,b)=>(b.published||b.date||'').localeCompare(a.published||a.date||''))
 const home=window.bangTongDan
 const homeMain=findId('chuyen-moi')
 let featured=null
 if(homeMain&&home){
  const ids=await pages,known=Array.isArray(ids)?ids:[],ordered=home.eligible(data,known)
  featured=ordered.find(x=>x.type==='video')||null
  if(featured){
   const recent=home.recents(ordered,featured)
   showLatestTale(homeMain,featured,recent,known);window.bangPlayer.badges()
  }else{
   const recent=ordered.slice(0,3)
   homeMain.hidden=!recent.length
   if(recent.length){
    homeMain.classList.add('home-only-recent')
    homeRecent(homeMain,recent,known,'Những chuyện gần đây',false)
   }
  }
 }
 if(findId('shelves')){
  const shelves={'Tất cả':()=>true,'Chuyện dài':x=>!isShort(x),'Shorts':isShort}
  for(const name of Object.keys(chapterArt))shelves[name]=x=>x.category===name
  shelves['Đại hội Rubik']=x=>x.rubik
  for(const [name,fits] of Object.entries(shelves)){
   const list=tales.filter(fits)
   if(!list.length)continue
   const btn=node('button',findId('shelves'),name)
   btn.onclick=()=>{
    for(const b of findId('shelves').children)b.setAttribute('aria-pressed',String(b===btn))
    findId('tales').replaceChildren()
    list.forEach(x=>showTale(findId('tales'),x))
   }
  }
  if(tales.length)findId('shelves').firstChild.click()
  else baoTrong(findId('tales'),'Bang chủ còn đang dọn tay nải. Chưa có chuyện nào ở đây.')
 }
 const board=findId('tin-moi')
 if(board){
  for(const [item,label] of home?.news(data,featured)||[]){
   const card=node('article',board)
   node('p',card,label,'eyebrow')
   node('h2',card,item.title)
   node('p',card,item.text)
   videoLink(card,item.video)
  }
  if(board.children.length){
   node('a',board,'Xem tất cả cáo thị →','quiet').href='cao-thi.html'
   board.hidden=false
  }
 }
 for(const list of document.querySelectorAll('[data-que]')){
  const found=data.filter(x=>['video','post'].includes(x.type)&&x.que===list.dataset.que).sort((a,b)=>(b.date||'').localeCompare(a.date||''))
  if(found.length)list.replaceChildren()
  found.forEach(x=>x.type==='video'&&youtubeLink.test(x.video)?showTale(list,x):showRecord(list,x))
 }
 if(findId('post')){
  const id=new URLSearchParams(location.search).get('id')
  const item=data.find(x=>['post','friend'].includes(x.type)&&x.id===id)
  if(item&&(await pages).includes(item.id)){
   location.replace('chuyen/'+item.id+'.html')
  }else if(item){
   document.title=item.title+' · Cái Bang Channel'
   showRecord(findId('post'),item,true)
   window.bangAward?.('story')
  }else node('h1',findId('post'),'Chưa tìm thấy bài này','page-title')
 }
 if(findId('genres')){
  const posts=rows('post')
  for(const category of new Set(['Tất cả',...posts.map(x=>x.category)])){
   const btn=node('button',findId('genres'),category)
   btn.onclick=()=>{
    for(const b of findId('genres').children)b.setAttribute('aria-pressed',String(b===btn))
    findId('posts').replaceChildren()
    posts.filter(x=>category==='Tất cả'||category===x.category).forEach(x=>showRecord(findId('posts'),x))
   }
  }
  findId('genres').firstChild.click()
 }
 if(findId('atlas')){
  const stops=rows('place')
  const visited=new Set()
  try{
   const previous=JSON.parse(localStorage.getItem('bang-route'))
   for(const x of stops)if(previous?.includes(x.id))visited.add(x.id)
  }catch{}
  const pins=findId('pins')
  function progress(){
   findId('trail-count').textContent='Đã ghé '+visited.size+' / '+stops.length+' điểm'
   Array.from(pins.children).forEach((b,i)=>{
    b.textContent=(visited.has(stops[i].id)?'✓ ':'')+(i+1)+' · '+stops[i].title
   })
  }
  for(const [i,item] of stops.entries()){
   const pin=node('button',findId('atlas'),'','pin')
   pin.style.left=(item.lon-101)*100/15+'%'
   pin.style.top=(24-item.lat)*100/17+'%'
   pin.title=item.title
   pin.textContent=i+1
   if(item.album)pin.style.setProperty('--offset', ['-44px','0px','44px'][['fog','road','moon'].indexOf(item.id)])
   pin.setAttribute('aria-label',item.title)
   const btn=node('button',findId('pins'),(i+1)+' · '+item.title)
   pin.onclick=btn.onclick=event=>{
    document.querySelectorAll('#pins button,.pin').forEach(b=>b.setAttribute('aria-pressed',String(b===pin||b===btn)))
    findId('place').replaceChildren()
    showRecord(findId('place'),item)
    if(item.album){
     const strip=node('div',findId('place'),'','strip')
     const label=node('p',findId('place'))
     for(const shot of item.album){
      const button=node('button',strip)
      const img=node('img',button)
      img.src=thumbnail(shot.photo)
      img.alt='Ảnh ngày '+shot.date
      button.onclick=()=>{
       const pic=document.querySelector('#place .record img')
       pic.src=photoURL(shot.photo)
       pic.alt=img.alt
       label.textContent='Ngày chụp · '+shot.date.split('-').reverse().join('/')
      }
     }
     strip.children[item.album.findIndex(x=>x.photo===item.photo)]?.click()
    }
    const here=x=>x.place===item.id||Boolean(x.photo&&(x.photo===item.photo||item.album?.some(s=>s.photo===x.photo)))
    const related=rows('post').filter(here)
    for(const post of related){
     node('a',findId('place'),'Đọc ký sự · '+post.title+' →','quiet').href='bai-viet.html?id='+encodeURIComponent(post.id)
    }
    for(const video of rows('video').filter(v=>v.place===item.id||related.some(p=>p.series&&p.series===v.series))){
     playLink(node('a',findId('place'),'▶︎ Xem video · '+video.title,'quiet'),video)
    }
    for(const shot of rows('photo').filter(x=>x.place===item.id)){
     node('a',findId('place'),'Xem ảnh · '+shot.title+' →','quiet').href='nhat-ky-anh.html?anh='+encodeURIComponent(shot.id)
    }
    const controls=node('div',findId('place'),'','row')
    if(stops.length>1){
     node('button',controls,'← Điểm trước').onclick=()=>pins.children[(i+stops.length-1)%stops.length].click()
     node('button',controls,'Điểm tiếp →').onclick=()=>pins.children[(i+1)%stops.length].click()
    }
    visited.add(item.id)
    try{localStorage.setItem('bang-route',JSON.stringify([...visited]))}catch{}
    progress()
    if(visited.size===stops.length)window.bangAward?.('map')
    if(event.isTrusted&&innerWidth<761)pins.scrollIntoView({block:'start'})
   }
  }
  // Nối các ghim sau khi đã tính cả độ giãn để dễ chạm.
  const map=findId('atlas')
  if(stops.length>1){
   const ns='http://www.w3.org/2000/svg'
   const path=document.createElementNS(ns,'svg')
   const line=document.createElementNS(ns,'polyline')
   path.setAttribute('aria-hidden','true')
   path.append(line)
   map.querySelector('.pin').before(path)
   new ResizeObserver(()=>{
    const points=Array.from(map.querySelectorAll('.pin'),pin=>{
     const dx=parseFloat(pin.style.getPropertyValue('--offset'))||0
     return [pin.offsetLeft+dx,pin.offsetTop].join(',')
    })
    line.setAttribute('points',points.join(' '))
   }).observe(map)
  }
  const first=findId('pins').firstChild
  if(first)first.click()
  else baoTrong(findId('pins'),'Chưa có dấu chân nào.')
 }
 if(findId('news')||findId('notes')||findId('friends')){
  for(const [id,type,empty] of [['news','news','Chưa có tin mới.'],['notes','note','Chưa có lưu bút nào được đăng.'],['friends','friend','Chuyện đầu tiên đang chờ người kể.']]){
   const target=findId(id)
   if(!target)continue
   if(type==='news'){
    const scheduled=x=>['Lịch lên sóng','Chuyến đi'].includes(x.category)&&x.date
    const today=new Date().toLocaleDateString('sv-SE')
    const upcoming=rows(type).filter(x=>scheduled(x)&&x.date>=today).sort((a,b)=>a.date.localeCompare(b.date))
    const schedule=findId('schedule')
    if(!upcoming.length)node('p',schedule,'Chưa chốt lịch. Khi có ngày hẹn, anh em sẽ báo ở đây.')
    for(const item of upcoming)showRecord(schedule,item)
    rows(type).filter(x=>!scheduled(x)).forEach(x=>showRecord(target,x))
    const past=rows(type).filter(x=>scheduled(x)&&x.date<today)
    if(past.length){
     const archive=node('details',schedule)
     node('summary',archive,'Lịch đã qua')
     past.sort((a,b)=>b.date.localeCompare(a.date)).forEach(item=>showRecord(archive,item))
    }
   }else rows(type).forEach(x=>showRecord(target,x))
   if(!target.children.length)baoTrong(target,empty)
  }
 }
 if(typeof entries!=='undefined'&&document.querySelector('#photo-viewer')){
  const additions=rows('photo').reverse()
  for(const x of additions)entries.unshift([x.photo,x.category,x.title,x.title,x.text,x.camera,x.date,x])
  items=entries
  if(grid){
    const id=new URLSearchParams(location.search).get('anh')
    const pos=id?entries.findIndex(x=>x[7]?.id===id||x[0]===id):-1
    if(id&&pos>=0){viewing=entries;show(pos)}
  }
  if(grid && additions.length){
   document.querySelector('#nhat-ky small').textContent=entries.length+' tấm'
   render()
  }
  if(findId('draw')){
   const day=new Date().toLocaleDateString('sv-SE')
   const gifts=[...entries,...data.filter(x=>['gift','post','news'].includes(x.type)).map(x=>[x.photo||'street','gift',x.title,x.title,x.text,'','',x])]
   const key='bang-gift'
   let pick
   try{
    const saved=localStorage.getItem(key)
    pick=gifts.find(x=>day+':'+(x[7]?.id||x[2])===saved)
   }catch{}
   pick??=gifts[Math.floor(Math.random()*gifts.length)]
   findId('draw').onclick=()=>{
    try{localStorage.setItem(key,day+':'+(pick[7]?.id||pick[2]))}catch{}
    chapter=null
    viewing=[pick]
    show(0)
    findId('chapter-name').textContent='Quà hôm nay · '+day
   }
  }
 }
}
if(findId('guest')&&window.bangContribution){
 const form=findId('guest')
 const by=form.elements.by,words=form.elements.words
 const preview=findId('guest-preview'),forget=findId('forget-note')
 const status=findId('guest-status'),key='bang-guest-draft'
 const {guestDraft,guestMessage}=window.bangContribution
 function display(){
  const note=guestDraft(by.value,words.value)
  preview.textContent=note?note.words+(note.by?'\n— '+note.by:''):'Chưa có lời nhắn.'
 }
 try{
  const saved=JSON.parse(localStorage.getItem(key))
  const note=saved&&guestDraft(saved.by,saved.words)
  if(note){by.value=note.by;words.value=note.words;forget.hidden=false}
 }catch{}
 findId('guest-fields').disabled=false
 display()
 function valid(){
  if(!form.reportValidity())return null
  const note=guestDraft(by.value,words.value)
  if(!note)status.textContent='Nhớ điền lời nhắn không quá 600 ký tự nhé.'
  return note
 }
 form.addEventListener('input',()=>{display();status.textContent=''})
 findId('keep-note').onclick=()=>{
  const note=valid()
  if(!note)return
  try{localStorage.setItem(key,JSON.stringify(note))}
  catch{status.textContent='Không lưu được. Hãy chép lại để giữ lời nhắn.';return}
  forget.hidden=false
  status.textContent='Đã lưu trên thiết bị này. Chưa gửi đi.'
  window.bangAward?.('guest')
 }
 forget.onclick=()=>{
  try{localStorage.removeItem(key)}catch{status.textContent='Không bỏ được bản thảo.';return}
  forget.hidden=true
  status.textContent='Đã xóa bản lưu. Bạn vẫn có thể sửa phần đang gõ.'
 }
 form.onsubmit=e=>e.preventDefault()
 findId('copy-guest').onclick=async()=>{
  const note=valid()
  if(!note)return
  const purpose=form.elements.purpose.value
  const text=guestMessage(note,purpose)
  try{
   await navigator.clipboard.writeText(text)
   const current=guestDraft(by.value,words.value)
   status.textContent=current?.by===note.by&&current?.words===note.words&&purpose===form.elements.purpose.value
    ?'Đã chép lời nhắn. Chưa gửi đi; bạn có thể dán và xem lại trước khi tự gửi.'
    :'Đã chép nội dung lúc bấm. Nội dung hoặc ý định đã đổi; hãy chép lại trước khi gửi.'
  }catch{chepTay('Chép lời lưu bút',text)}
 }
}
window.addEventListener('DOMContentLoaded',()=>initChannel().catch(()=>{
 if(findId("chuyen-moi"))findId("chuyen-moi").hidden=true
 document.querySelectorAll('.cho').forEach(x=>x.classList.remove('cho'))
 node('p',document.querySelector('main'),'Không tải được nội dung mới. Hãy tải lại trang.','wrap')
}))
