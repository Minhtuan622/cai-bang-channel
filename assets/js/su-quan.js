(async()=>{
 const linkTo=x=>'chuyen/'+encodeURIComponent(x.id)+'.html'
 const date=x=>x.date?.split('-').reverse().join('/')||''
 const photoFor=x=>x.type==='photo'?'nhat-ky-anh.html?anh='+encodeURIComponent(x.id):photoURL(x.photo)
 const number=n=>String(n).padStart(2,'0')
 const team=findId('team'),behind=findId('behind')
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
       portrait.style.backgroundImage='url("assets/img/muc/'+x.id+'.webp")'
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
