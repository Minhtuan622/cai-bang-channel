(async()=>{
 const linkTo=x=>'chuyen/'+encodeURIComponent(x.id)+'.html'
 const date=x=>x.date?.split('-').reverse().join('/')||''
 const photoFor=x=>x.type==='photo'?'nhat-ky-anh.html?anh='+encodeURIComponent(x.id):photoURL(x.photo)
 const number=n=>String(n).padStart(2,'0')
 const list=findId('history-list'),team=findId('team'),behind=findId('behind')
 if(findId('palette')){
   const tokens=await fetch('assets/brand/tokens.json').then(r=>r.json())
   for(const {name,value} of tokens.color.tokens.slice(0,6)){
     const b=node('button',findId('palette'))
     node('i',b).style.backgroundColor=value
     node('span',b,value.toUpperCase())
     b.title=name
     b.onclick=async()=>{
       try{await navigator.clipboard.writeText(value);findId('copied').textContent='Đã chép '+value}
       catch{chepTay('Sao chép mã màu',value)}
     }
   }
   return
 }
 const data=await catalog
 const videos=data.filter(x=>x.type==='video')
 const stories=data.filter(x=>x.type==='post')
 const events=data.filter(x=>x.type==='event')
 const all=[...videos,...stories,...events].sort((a,b)=>(b.published||b.date||'').localeCompare(a.published||a.date||''))
 const numbers=findId('numbers')
 if(team){
   const people=data.filter(x=>x.type==='member')
   numbers.textContent=people.length+' thành viên'
   people.forEach((x,i)=>{
     const card=node('article',team)
     if(x.photo){
       const pic=node('img',card)
       pic.src=photoURL(x.photo)
       pic.alt=x.title
     }else if(/^member-(26|27|28|29|30)$/.test(x.id)){
       const portrait=node('div',card,'','portrait')
       portrait.style.backgroundPosition=((Number(x.id.slice(7))-26)*25)+'% center'
       portrait.setAttribute('role','img')
       portrait.setAttribute('aria-label','Minh họa '+x.role)
     }else{
       const stamp=node('div',card,x.title.split(/\s+/).at(-1).slice(0,5),'chop')
       stamp.setAttribute('aria-hidden','true')
     }
     node('p',card,number(i+1)+' · '+x.role,'eyebrow')
     node('h2',card,x.title)
     node('p',card,x.text)
   })
 }
 if(list){
   numbers.textContent=videos.length+' video　·　'+stories.length+' ký sự'
   const years=[...new Set(all.map(x=>x.date?.slice(0,4)).filter(Boolean))]
   const dates=findId('years')
   for(const year of years){
     node('a',dates,year).href='#nam-'+year
     const group=node('section',list)
     group.id='nam-'+year
     const heading=node('div',group)
     node('h2',heading,year)
     const entries=all.filter(x=>x.date?.startsWith(year))
     const notes=node('div',group)
     const first=entries.find(x=>x.type==='event')||entries.find(x=>x.milestone)||entries[0]
     const feature=node(first.type==='event'?'div':'a',notes,'','feature')
     if(first.type!=='event')feature.href=linkTo(first)
     if(first.type==='video')videoCover(feature,first)
     else if(first.photo)node('img',feature).src=thumbnail(first.photo)
     const copy=node('div',feature)
     node('small',copy,date(first)+' · '+(first.category||'Cột mốc'),'eyebrow')
     node('h3',copy,first.title)
     node('p',copy,first.milestone||(first.type==='event'?first.text:first.text.split('\n')[0]))
     for(const x of entries.filter(x=>x!==first)){
       if(x.type==='event'){
         const row=node('div',notes,'','entry')
         node('small',row,date(x)+' · Cột mốc')
         const caption=node('span',row,x.title)
         node('small',caption,x.text,'milestone')
         continue
       }
       const a=node('a',notes,'','entry')
       a.href=linkTo(x)
       node('small',a,date(x)+' · '+(x.type==='video'?'Video':'Ký sự'))
       const item=node('span',a,x.title+' →')
       if(x.milestone)node('small',item,x.milestone,'milestone')
     }
   }
 }
 if(behind){
   const shots=data.filter(x=>['post','photo'].includes(x.type))
   const match=(a,b)=>(a.series&&a.series===b.series)||(videoId(a.video)&&videoId(a.video)===videoId(b.video))
   const sections=new Map()
   for(const post of shots){
     const connected=videos.filter(v=>match(post,v))
     if(!post.photo&&!connected.length&&!post.series)continue
     if(post.type==='photo'&&!connected.length&&!post.series)continue
     const id=post.series||connected[0]?.series||post.id
     if(!sections.has(id))sections.set(id,{shots:[],videos:new Set()})
     sections.get(id).shots.push(post)
     connected.forEach(v=>sections.get(id).videos.add(v))
   }
   const target=new URLSearchParams(location.search).get('nhom')
   const told=data.filter(x=>x.type==='behind')
   numbers.textContent=told.length+sections.size+' câu chuyện'
   for(const x of told){
     const article=node('article',behind)
     if(x.photo){const pic=node('img',node('div',article,'','negatives'));pic.alt=x.title;pic.loading='lazy';pic.src=photoURL(x.photo)}
     const copy=node('div',article)
     node('p',copy,date(x)||'Chuyện sau ống kính','eyebrow')
     node('h2',copy,x.title)
     node('p',copy,x.text).style.whiteSpace='pre-line'
     videoLink(copy,x.video)
   }
   for(const [key,group] of [...sections].sort(([a],[b])=>Number(b===target)-Number(a===target))){
     const article=node('article',behind)
     const images=node('div',article,'','negatives')
     const copy=node('div',article)
     const primary=group.shots[0]
     node('p',copy,primary.series||date(primary)||'Nhật ký ảnh','eyebrow')
     node('h2',copy,primary.title)
     node('p',copy,primary.text.split('\n')[0])
     for(const x of group.shots){
       if(x.photo){
         const a=node('a',images)
         a.href=photoFor(x)
         const img=node('img',a)
         img.loading='lazy';img.src=thumbnail(x.photo);img.alt=x.title
         node('small',a,'Xem ảnh ↗')
       }
       if(x.type==='post')node('a',copy,'Đọc ký sự · '+x.title+' →','quiet').href=linkTo(x)
     }
     if(!images.children.length)images.remove()
     for(const video of group.videos){
       const a=node('a',copy,'','clip')
       a.href=linkTo(video)
       videoCover(a,video)
       node('span',a,video.title+' →')
     }
   }
 }
})().catch(()=>{const box=document.querySelector('.archives');node('p',box,'Chưa tải được dữ liệu. Bạn thử tải lại trang nhé.')})
