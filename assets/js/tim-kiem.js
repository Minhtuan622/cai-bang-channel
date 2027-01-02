// Tìm chuyện trên chỉ mục biên tập công khai: không cần đăng nhập, không theo dõi hành vi.
(()=>{
 const types=['video','post','photo'],labels={video:'Video',post:'Ký sự',photo:'Ảnh'}
 const plain=value=>String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/đ/g,'d').replace(/[^\p{L}\p{N}]+/gu,' ').trim()
 // Lối đến một địa điểm không phải một mục video, ký sự hay ảnh trong chỉ mục.
 const exact=value=>String(value??'').normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim()
 const villageRoutes=[
  {aliases:['đông hồ','dong ho','in tranh đông hồ','in tranh dong ho','phường in đông hồ','phuong in dong ho'],title:'Phường in Đông Hồ',href:'phuong-in-dong-ho.html',text:'Đọc chuyện nghề và tự tay in tranh bằng mộc bản.'},
  {aliases:['tò he','to he','gánh tò he','ganh to he','nặn tò he','nan to he'],title:'Gánh tò he',href:'ganh-to-he.html',text:'Tìm hiểu bột màu và nặn hình dân gian.'},
  {aliases:['một sắc đỏ','mot sac do','một sắc đỏ hai chất liệu','mot sac do hai chat lieu'],title:'Một sắc đỏ, hai chất liệu',href:'hoi-lang.html#sac-do',text:'So sánh màu trên tranh Đông Hồ với màu trong khối bột tò he.'}
 ]
 function villageRoute(query,{type='all',topic=''}={}){
  if(type!=='all'||topic)return null
  const term=exact(query)
  const route=villageRoutes.find(r=>r.aliases.includes(term))
  return route?{title:route.title,href:route.href,text:route.text}:null
 }
 const safeId=id=>typeof id==='string'&&/^[\w-]{1,100}$/.test(id)
 const editorPhotoId=id=>typeof id==='string'&&id.length===36&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(id)
 const uploadPhoto=path=>typeof path==='string'&&path.length===39&&/^assets\/img\/tai-len\/[0-9a-f]{16}\.jpg$/.test(path)
 const topicLabels=x=>[x.category,x.series,x.rubik?'Rubik':''].filter(x=>typeof x==='string'&&x.trim())
 const key=x=>x.type+':'+x.id
 const dateOrder=(a,b)=>(b.date||'').localeCompare(a.date||'')||a.title.localeCompare(b.title,'vi')||key(a).localeCompare(key(b))
 function validIndex(raw){
  const seen=new Set(),result=[]
  for(const x of Array.isArray(raw)?raw:[]){
   if(!x||!types.includes(x.type)||!safeId(x.id)||typeof x.title!=='string'||!x.title.trim()||seen.has(key(x)))continue
   if(x.type==='photo'&&!/^[a-z]+$/.test(x.id)&&!(editorPhotoId(x.id)&&uploadPhoto(x.thumb)))continue
   if(x.type==='video'&&!/^[\w-]{11}$/.test(x.videoId||''))continue
   seen.add(key(x));result.push(x)
  }
  return result.sort(dateOrder)
 }
 function topics(items){
  const map=new Map()
  for(const item of items)for(const label of new Set(topicLabels(item))){
   const normalized=plain(label);if(!normalized)continue
   const entry=map.get(normalized)||{name:label,count:0}
   entry.count++;map.set(normalized,entry)
  }
  return [...map.entries()].map(([id,v])=>({id,...v})).sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name,'vi'))
 }
 function match(item,query){
  const phrase=plain(query)
  if(!phrase)return {score:0,reason:''}
  const words=[...new Set(phrase.split(' '))]
  const title=plain(item.title),topic=plain(topicLabels(item).join(' ')),description=plain([item.text,item.alt].join(' '))
  const hay=[title,topic,description].join(' ')
  if(!words.every(w=>hay.includes(w)))return null
  const inTitle=words.every(w=>title.includes(w)),inTopic=words.every(w=>topic.includes(w))
  const score=(title===phrase?100:0)+(title.includes(phrase)?50:0)+(inTitle?28:0)+(inTopic?14:0)+words.reduce((n,w)=>n+(title.includes(w)?12:0)+(topic.includes(w)?6:0)+(description.includes(w)?1:0),0)
  return {score,reason:inTitle?'Khớp tiêu đề':inTopic?'Khớp chủ đề':'Khớp nội dung'}
 }
 function find(items,{query='',type='all',topic=''}={}){
  const normalized=plain(topic),active=plain(query)
  const found=[]
  for(const item of items){
   if(types.includes(type)&&item.type!==type)continue
   if(normalized&&!topicLabels(item).some(t=>plain(t)===normalized))continue
   const m=match(item,query)
   if(m)found.push({item,...m})
  }
  found.sort((a,b)=>b.score-a.score||dateOrder(a.item,b.item))
  if(!active&&!normalized&&type==='all'){
   // Một lối bắt đầu hữu hạn có đủ định dạng, không đoán sở thích hay theo dõi người đọc.
   const first=[]
   for(const kind of types)first.push(...found.filter(r=>r.item.type===kind).slice(0,2))
   return [...first.sort((a,b)=>dateOrder(a.item,b.item)),...found.filter(r=>!first.includes(r))]
  }
  return found
 }
 const href=item=>item.type==='photo'?'nhat-ky-anh.html?anh='+encodeURIComponent(item.id):'chuyen/'+encodeURIComponent(item.id)+'.html'
 const thumb=item=>(item.type==='photo'&&editorPhotoId(item.id)&&uploadPhoto(item.thumb))||/^assets\/img\/(?:small\/(?:thumb\/[a-z]+\.webp|video\/[\w-]{11}\.(?:jpg|webp)|the-chuyen\.webp)|photos\/[a-z]+\.jpg)$/.test(item.thumb||'')?item.thumb:'assets/img/small/the-chuyen.webp'
 const readableDate=value=>typeof value==='string'&&/^\d{4}-\d\d-\d\d$/.test(value)?value.split('-').reverse().join('/'):''
 function excerpt(text,query='',length=166){
  const words=String(text||'').replace(/\s+/g,' ').trim().split(' ')
  if(!words[0])return ''
  const q=plain(query).split(' ').filter(Boolean)
  let at=q.length?words.findIndex(w=>q.some(t=>plain(w).includes(t))):-1
  let start=at>10?Math.max(0,at-6):0
  const selected=[]
  for(let i=start;i<words.length;i++){
   if(selected.length&&selected.join(' ').length+words[i].length+1>length)break
   if(!selected.length&&words[i].length>length){selected.push(words[i].slice(0,length)+'…');break}
   selected.push(words[i])
  }
  return (start?'… ':'')+selected.join(' ')+(start+selected.length<words.length?' …':'')
 }
 const api={plain,validIndex,topics,match,find,href,thumb,readableDate,excerpt,villageRoute}
 if(typeof module==='object'&&module.exports){module.exports=api;return}
 window.addEventListener('DOMContentLoaded',async()=>{
  const get=id=>document.getElementById(id),form=get('search'),input=form.elements.q,found=get('found'),results=get('results')
  const format=get('search-format'),topic=get('search-topic'),chips=get('search-topics'),reset=get('search-reset'),more=get('search-more'),heading=get('search-heading')
  let items
  try{const r=await fetch('data/tim-chuyen.json');if(!r.ok)throw Error('Chưa có chỉ mục');items=validIndex(await r.json())}
  catch{found.textContent='Không tải được chỉ mục. Hãy tải lại trang, hoặc mở các lối đọc bên dưới.';form.hidden=true;return}
  function node(tag,parent,text,cls){
   const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;if(parent)parent.append(n);return n
  }
  const availableTopics=topics(items)
  for(const t of availableTopics){const o=node('option',topic,t.name+' · '+t.count);o.value=t.id}
  for(const kind of types){
   const opt=Array.from(format.options).find(o=>o.value===kind)
   opt.textContent=labels[kind]+' · '+items.filter(x=>x.type===kind).length
  }
  const top=availableTopics.filter(t=>t.count>=2).slice(0,6)
  for(const t of top){const b=node('button',chips,t.name+' · '+t.count,'search-chip');b.type='button';b.dataset.topic=t.id;b.setAttribute('aria-pressed','false');b.onclick=()=>{topic.value=topic.value===t.id?'':t.id;show(true)}}
  const params=new URLSearchParams(location.search)
  input.value=(params.get('q')||'').slice(0,120)
  format.value=types.includes(params.get('loai'))?params.get('loai'):'all'
  const requested=plain(params.get('chu-de'));topic.value=availableTopics.some(t=>t.id===requested)?requested:''
  let limit=6,rows=[]
  function saveQuery(){
   const url=new URL(location.href);url.searchParams.delete('q');url.searchParams.delete('loai');url.searchParams.delete('chu-de')
   const value=input.value.trim();if(value)url.searchParams.set('q',value)
   if(format.value!=='all')url.searchParams.set('loai',format.value)
   if(topic.value)url.searchParams.set('chu-de',topic.value)
   history.replaceState(null,'',url.pathname+url.search+url.hash)
  }
  function card(row){
   const x=row.item,a=node('article',results,undefined,'discover-card')
   a.dataset.kind=x.type;a.dataset.id=x.id
   const link=node('a',a,undefined,'discover-cover');link.href=href(x);link.setAttribute('aria-label','Mở '+labels[x.type].toLowerCase()+': '+x.title)
   const pic=node('img',link);pic.src=thumb(x);pic.loading='lazy';pic.decoding='async';pic.alt=''
   const body=node('div',a,undefined,'discover-copy')
   const facts=[labels[x.type],readableDate(x.date),x.type==='video'&&Number.isInteger(x.seconds)&&x.seconds>0?Math.ceil(x.seconds/60)+' phút':''].filter(Boolean)
   node('p',body,facts.join(' · '),'discover-facts')
   node('a',node('h3',body),x.title).href=href(x)
   const snippet=excerpt(x.text||x.alt,input.value)
   if(snippet)node('p',body,snippet,'discover-excerpt')
   const theme=topicLabels(x)[0];if(theme)node('small',body,[theme,row.reason].filter(Boolean).join(' · '),'discover-meta')
   const actions=node('div',body,undefined,'discover-links')
   const open=node('a',actions,({video:'Xem câu chuyện',photo:'Xem ảnh',post:'Đọc ký sự'})[x.type]+' →');open.href=href(x)
   if(x.type==='video'){const play=node('a',actions,'▶ Phát video');play.href='https://www.youtube.com/watch?v='+x.videoId;play.dataset.play=x.videoId;play.dataset.title=x.title;play.setAttribute('aria-haspopup','dialog')}
  }
  function render(resetList){
   if(resetList)results.replaceChildren()
   const from=results.children.length
   rows.slice(from,limit).forEach(card)
   more.hidden=limit>=rows.length
   more.textContent='Xem thêm '+Math.min(9,rows.length-limit)+' chuyện'
   get('search-visible').textContent=rows.length?'Đang hiện '+Math.min(limit,rows.length)+' / '+rows.length+' nội dung':''
  }
  function show(write){
   const active=!!plain(input.value)||format.value!=='all'||!!topic.value
   limit=active?9:6;rows=find(items,{query:input.value,type:format.value,topic:topic.value})
   const route=villageRoute(input.value,{type:format.value,topic:topic.value})
   const routeBox=get('village-route'),routeLink=get('village-route-link')
   routeBox.hidden=!route
   if(route){routeLink.href=route.href;routeLink.textContent=route.title+' →';get('village-route-description').textContent=route.text}
   else{routeLink.removeAttribute('href');routeLink.textContent='';get('village-route-description').textContent=''}
   if(write)saveQuery()
   for(const b of chips.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.topic===topic.value))
   reset.disabled=!active
   heading.textContent=active?'Những chuyện phù hợp':'Một vài lối đọc để bắt đầu'
   found.textContent=route
    ?(rows.length?'Tìm thấy '+rows.length+' nội dung biên tập.':'Chưa có video, ký sự hoặc ảnh phù hợp.')+' Có lối đến Hội làng ở trên.'
    :active?(rows.length?'Tìm thấy '+rows.length+' nội dung.':'Chưa có nội dung phù hợp. Thử bỏ bộ lọc hoặc rút ngắn từ khóa.'):'Có '+items.length+' nội dung để khám phá. Chọn chủ đề hoặc bắt đầu với những chuyện dưới đây.'
   render(true)
  }
  form.oninput=()=>show(true)
  format.onchange=topic.onchange=()=>show(true)
  form.onsubmit=e=>{e.preventDefault();show(true)}
  reset.onclick=()=>{input.value='';format.value='all';topic.value='';show(true);input.focus()}
  more.onclick=()=>{const before=results.children.length;limit+=9;render(false);results.children[before]?.querySelector('a')?.focus()}
  show(false)
 })
})()
