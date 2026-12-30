// Trang chủ: video đang xem dở và chuyện cũ đúng dịp này những năm trước.
(async()=>{
 const resume=document.getElementById('xem-tiep'),past=document.getElementById('nam-ay')
 const data=await catalog
 await statsReady
 function card(box,item,line){
  const a=node('a',box,'','thuoc-phim')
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
 function shelf(section,title,list){
  section.replaceChildren()
  section.hidden=!list.length
  if(!list.length)return
  node('h2',section,title)
  const box=node('div',section,'','day-phim')
  for(const [item,line] of list)card(box,item,line)
 }
 function watching(){
  const list=[]
  for(const item of data.filter(x=>x.type==='video')){
   let state
   try{state=JSON.parse(localStorage.getItem('cb-watch-'+videoId(item.video)))}catch{}
   if(state?.time>0&&!state.done)list.push([item,'Xem tiếp từ '+window.bangPlayer.fmt(state.time),state.at||0])
  }
  shelf(resume,'Xem tiếp hành trình',list.sort((a,b)=>b[2]-a[2]).slice(0,3))
 }
 watching()
 // Đóng trình phát xong thì cập nhật ngay.
 new MutationObserver(records=>{
  if(records.some(r=>[...r.removedNodes].some(n=>n.id==='screen')))watching()
 }).observe(document.body,{childList:true})
 window.addEventListener('pageshow',watching)
 const now=new Date(Date.now()+7*3600000),year=now.getUTCFullYear()
 const today=Date.UTC(year,now.getUTCMonth(),now.getUTCDate())
 const found=[]
 for(const item of data.filter(x=>['video','post','photo'].includes(x.type)&&/^\d{4}-\d\d-\d\d$/.test(x.date||''))){
  const [y,m,d]=item.date.split('-').map(Number)
  // Xét cả dịp giáp năm, ví dụ 30/12 với 02/01.
  for(const near of [year-1,year,year+1]){
   const gap=Math.round((Date.UTC(near,m-1,d)-today)/86400000),ago=near-y
   if(Math.abs(gap)<=3&&ago>0){found.push([item,(gap?'Quanh ngày này':'Đúng ngày này')+' · '+ago+' năm trước',Math.abs(gap)]);break}
  }
 }
 shelf(past,'Giang hồ năm ấy',found.sort((a,b)=>a[2]-b[2]).slice(0,3))
})().catch(()=>{})
