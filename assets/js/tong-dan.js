// Các lối đọc trên Tổng đàn chỉ dựa vào ngày và nội dung đã có.
(()=>{
 const VN=7*3600000,DAY=86400000
 const dateOnly=(time)=>Number.isFinite(time)?new Date(time+VN).toISOString().slice(0,10):''
 const today=(now=Date.now())=>dateOnly(now)
 function parseDate(value){
  if(typeof value!=='string'||!/^\d{4}-\d\d-\d\d(?:T\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d))?$/.test(value))return NaN
  const day=value.slice(0,10),utc=Date.parse(day+'T00:00:00Z')
  if(!Number.isFinite(utc)||new Date(utc).toISOString().slice(0,10)!==day)return NaN
  return Date.parse(value.length===10?value+'T00:00:00+07:00':value)
 }
 const when=item=>parseDate(item.published||item.date)
 const displayDate=time=>dateOnly(time).split('-').reverse().join('/')
 const kind=item=>({video:'Video',post:'Ký sự',photo:'Ảnh'}[item.type]||'')
 const vid=item=>/^https:\/\/(www\.)?(youtube\.com|youtu\.be)\//.test(item.video||'')?item.video.match(/(?:[?&]v=|youtu\.be\/|\/(?:shorts|live|embed)\/)([\w-]{11})/)?.[1]:null
 const safeId=id=>typeof id==='string'&&/^[\w-]+$/.test(id)
 function eligible(data,ids,now=Date.now()){
  const known=new Set(Array.isArray(ids)?ids:[])
  return Array.isArray(data)?data.filter(x=>x&&safeId(x.id)&&kind(x)&&typeof x.title==='string'&&x.title.trim()&&Number.isFinite(when(x))&&when(x)<=now&&
   (x.type==='photo'?!!x.photo:x.type==='video'?!!vid(x):known.has(x.id)))
   .sort((a,b)=>when(b)-when(a)||a.id.localeCompare(b.id)):[]
 }
 function recents(ordered,featured,max=2){
  const pool=ordered.filter(x=>x.id!==featured?.id)
  const chosen=[]
  // Ưu tiên lối đọc khác định dạng, sau đó mới thêm nội dung cùng loại.
  for(const kind of ['post','photo','video']){
   const item=pool.find(x=>x.type===kind)
   if(item&&chosen.length<max)chosen.push(item)
  }
  for(const item of pool)if(chosen.length<max&&!chosen.includes(item))chosen.push(item)
  return chosen.sort((a,b)=>when(b)-when(a)||a.id.localeCompare(b.id))
 }
 function topics(data,annual,now=Date.now()){
  const byName=new Map(),curated=new Map()
  // Chỉ dùng nhãn của tủ du ký đã sinh; mã phải tồn tại trong danh mục gốc.
  for(const volume of Object.values(annual||{}))for(const row of Array.isArray(volume?.rows)?volume.rows:[]){
   if(safeId(row?.id)&&typeof row.series==='string'&&row.series.trim())curated.set(row.id,row.series)
  }
  for(const record of data||[]){
   const label=typeof record.series==='string'&&record.series.trim()?record.series:curated.get(record.id)
   const name=typeof label==='string'?label.trim().replace(/\s+/g,' '):''
   const time=when(record)
   if(!name||!kind(record)||!safeId(record.id)||!Number.isFinite(time)||time>now)continue
   const entry=byName.get(name)||{ids:new Set(),time:0}
   entry.ids.add(record.id);entry.time=Math.max(entry.time,time);byName.set(name,entry)
  }
  const found=new Map()
  for(const year of Object.values(annual||{}))for(const book of Array.isArray(year?.books)?year.books:[]){
   const source=byName.get(book?.name)
   if(source?.ids.size>=2&&/^du-ky-[a-f0-9]{12}$/.test(book.key))found.set(book.key,{key:book.key,name:book.name,time:source.time})
  }
  return [...found.values()].sort((a,b)=>b.time-a.time||a.name.localeCompare(b.name,'vi')).slice(0,2)
 }
 function resume(data,read,seconds,now=Date.now()){
  const seen=new Set(),list=[]
  for(const item of data||[]){
   if(item?.type!=='video'||!vid(item)||seen.has(vid(item))||!Number.isFinite(when(item))||when(item)>now)continue
   const id=vid(item);seen.add(id)
   let state;try{state=read(id)}catch{continue}
   if(!state||state.done===true||!Number.isFinite(state.time)||state.time<=0)continue
   const duration=seconds(id)
   if(Number.isFinite(duration)&&duration>0&&state.time>=duration)continue
   const at=Number.isFinite(state.at)&&state.at>0&&state.at<=now?state.at:0
   list.push({item,time:state.time,total:Number.isFinite(duration)&&duration>0?duration:null,at})
  }
  return list.sort((a,b)=>b.at-a.at||when(b.item)-when(a.item)).slice(0,3)
 }
 function news(data,featured,now=Date.now()){
  const dates=today(now),exclude=featured&&vid(featured),scheduled=x=>['Lịch lên sóng','Chuyến đi'].includes(x.category)
  const items=(data||[]).filter(x=>x?.type==='news'&&x.home!=='0'&&(!exclude||vid(x)!==exclude))
  const next=items.filter(x=>scheduled(x)&&Number.isFinite(parseDate(x.date))&&x.date>=dates).sort((a,b)=>a.date.localeCompare(b.date))[0]
  const notices=items.filter(x=>!scheduled(x)&&(!x.date||(Number.isFinite(parseDate(x.date))&&parseDate(x.date)<=now)))
  const latest=notices.sort((a,b)=>(parseDate(b.date)||0)-(parseDate(a.date)||0))[0]
  return [[next,next?'Dự kiến · '+next.category+' · '+displayDate(parseDate(next.date)):''],[latest,latest?.date?'Cáo thị · '+displayDate(parseDate(latest.date)):'Cáo thị']].filter(([item])=>item)
 }
 const api={today,parseDate,when,displayDate,kind,vid,eligible,recents,topics,resume,news,DAY}
 if(typeof module==='object'&&module.exports)module.exports=api
 else window.bangTongDan=api
})()
