// Tổng đàn: tôn trọng điểm dừng trên thiết bị và những câu chuyện thực sự có sẵn.
(async()=>{
 const resume=document.getElementById('xem-tiep'),past=document.getElementById('nam-ay'),topics=document.getElementById('chu-de')
 const home=window.bangTongDan
 if(!home||!resume||!past)return
 const data=await catalog
 const ids=await pages,known=new Set(Array.isArray(ids)?ids:[])
 await statsReady
 function card(box,item,line){
  const a=node('a',box,'','thuoc-phim')
  a.dataset.story=item.id
  if(item.type==='video'){
   playLink(a,item)
   videoCover(a,item)
  }else{
   a.href=item.type==='photo'?'nhat-ky-anh.html?anh='+encodeURIComponent(item.id):'chuyen/'+encodeURIComponent(item.id)+'.html'
   if(item.photo){const pic=node('img',a);pic.alt='';pic.loading='lazy';pic.src=thumbnail(item.photo)}
  }
  node('small',a,line,'eyebrow')
  node('strong',a,item.title)
 }
 function shelf(section,title,list,help=''){
  const active=section.contains(document.activeElement)?document.activeElement?.dataset?.story:null
  section.replaceChildren()
  section.hidden=!list.length
  if(!list.length){if(active)document.getElementById('tale-title')?.closest('section')?.querySelector('a')?.focus({preventScroll:true});return}
  const heading=node('h2',section,title)
  if(section===resume){heading.id='xem-tiep-title';heading.tabIndex=-1}
  if(help)node('p',section,help,'home-watch-help')
  const box=node('div',section,'','day-phim')
  for(const [item,line] of list)card(box,item,line)
  if(active)(Array.from(box.children).find(x=>x.dataset.story===active)||heading).focus({preventScroll:true})
 }
 function watching(){
  const list=home.resume(data,id=>JSON.parse(localStorage.getItem('cb-watch-'+id)),id=>metrics[id]?.seconds)
  const cards=list.map(({item,time,total,at})=>[item,['Xem tiếp từ '+window.bangPlayer.fmt(time)+(total?' / '+window.bangPlayer.fmt(total):''),at?'Lần xem '+home.displayDate(at):''].filter(Boolean).join(' · ')])
  shelf(resume,'Xem tiếp hành trình',cards,'Điểm dừng được lưu trên thiết bị này.')
 }
 watching()
 // Đóng trình phát xong hoặc thay đổi điểm dừng ở tab khác thì cập nhật.
 new MutationObserver(records=>{
  if(records.some(r=>[...r.removedNodes].some(n=>n.id==='screen')))watching()
 }).observe(document.body,{childList:true})
 window.addEventListener('pageshow',watching)
 window.addEventListener('storage',event=>{if(event.key===null||event.key.startsWith('cb-watch-'))watching()})
 const now=new Date(Date.now()+7*3600000),year=now.getUTCFullYear()
 const today=Date.UTC(year,now.getUTCMonth(),now.getUTCDate())
 const found=[]
 for(const item of data.filter(x=>['video','post','photo'].includes(x.type)&&Number.isFinite(home.parseDate(x.date))&&x.date.length===10&&(x.type==='photo'?x.photo:x.type==='video'?home.vid(x):known.has(x.id))&&home.when(x)<=Date.now())){
  const [y,m,d]=item.date.split('-').map(Number)
  // Xét cả dịp giáp năm, ví dụ 30/12 với 02/01.
  for(const near of [year-1,year,year+1]){
   const gap=Math.round((Date.UTC(near,m-1,d)-today)/home.DAY),ago=near-y
   if(Math.abs(gap)<=3&&ago>0){found.push([item,(gap?'Quanh ngày này':'Đúng ngày này')+' · '+ago+' năm trước · '+home.displayDate(home.parseDate(item.date)),Math.abs(gap)]);break}
  }
 }
 shelf(past,'Giang hồ năm ấy',found.sort((a,b)=>a[2]-b[2]).slice(0,3))
 if(topics){
  const annual=await fetch('data/so-nam.json',{cache:'no-cache'}).then(r=>r.ok?r.json():{}).catch(()=>({}))
  const list=home.topics(home.eligible(data,[...known]),annual)
  if(list.length){
   node('h2',topics,'Theo từng câu chuyện')
   const links=node('ul',topics)
   for(const book of list)node('a',node('li',links),book.name+' →').href='chuyen/'+book.key+'.html'
   node('a',node('li',links),'Tất cả Tủ du ký →').href='chuyen/du-ky.html'
   topics.hidden=false
  }
 }
})().catch(()=>{})
