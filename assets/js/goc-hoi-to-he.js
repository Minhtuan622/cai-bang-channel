// Tò he đặt hiên là một bản sao trang trí riêng. Không đưa vào mã GH1, tranh gửi bạn,
// trạng thái bố cục chung hoặc giỏ tác phẩm đang nặn.
import {readShelf,validateWork,workBounds,WIDTH,HEIGHT,KEY as SHELF_KEY} from './to-he-core.js'
import {renderWork} from './to-he-ve.js'
export const PORCH_TO_HE_KEY='cb-goc-hoi-to-he-v1'

export function porchToHeSnapshot(work){
 const valid=validateWork(work)
 return valid?.pieces.length?{...valid,name:''}:null
}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
export function readPorchToHe(storage){
 try{
  const raw=storage.getItem(PORCH_TO_HE_KEY)
  if(raw===null)return {status:'ok',raw,work:null}
  let work=null
  if(typeof raw==='string'&&raw.length<=50000){
   try{
    const saved=JSON.parse(raw)
    if(saved?.v===1)work=porchToHeSnapshot(saved.work)
   }catch{}
  }
  return work?{status:'ok',raw,work}:{status:'invalid',raw,work:null}
 }catch{return {status:'unavailable',raw:null,work:null}}
}
export function writePorchToHe(storage,work,expectedRaw){
 const snapshot=work===null?null:porchToHeSnapshot(work)
 if(work!==null&&!snapshot)return {status:'invalid'}
 try{
  if(storage.getItem(PORCH_TO_HE_KEY)!==expectedRaw)return {status:'conflict'}
  const raw=snapshot?JSON.stringify({v:1,work:snapshot}):null
  if(raw===null)storage.removeItem(PORCH_TO_HE_KEY)
  else storage.setItem(PORCH_TO_HE_KEY,raw)
  return storage.getItem(PORCH_TO_HE_KEY)===raw?{status:'ok',raw,work:snapshot}:{status:'unavailable'}
 }catch{return {status:'unavailable'}}
}
export function porchToHeOptions(storage,current){
 const shelf=readShelf(storage),choices=[{key:'none',label:'Không đặt tò he',work:null}]
 let selected='none'
 for(const [index,item] of shelf.works.entries()){
  const work=porchToHeSnapshot(item.work)
  if(!work)continue
  const key='saved-'+item.id
  choices.push({key,label:(index+1)+'. '+(item.work.name.trim()||'Tò he không tên'),work})
  if(current&&selected==='none'&&same(work,current))selected=key
 }
 if(current&&selected==='none'){
  choices.push({key:'snapshot',label:'Mẫu đang đặt · khác mẫu ở gánh',work:current})
  selected='snapshot'
 }
 return {status:shelf.status,choices,selected,count:shelf.works.length}
}
export function porchToHeCrop(work){
 const b=workBounds(work)
 if(!b)return null
 // Phần que cắm có thể dài hơn đường bao bột; giữ cả bóng đổ quanh từng chi tiết.
 const stickBottom=work.stick?Math.min(HEIGHT-10,b.bottom-12+100)+3:b.bottom
 const x=Math.max(0,Math.floor(b.left-18)),y=Math.max(0,Math.floor(b.top-18))
 const right=Math.min(WIDTH,Math.ceil(b.right+24)),bottom=Math.min(HEIGHT,Math.ceil(Math.max(stickBottom,b.bottom)+24))
 return {x,y,width:right-x,height:bottom-y}
}
function paint(canvas,work,night,doc){
 const ctx=canvas.getContext('2d')
 if(!ctx)return false
 ctx.clearRect(0,0,canvas.width,canvas.height)
 if(!work)return false
 const crop=porchToHeCrop(work);if(!crop)return false
 const source=doc.createElement('canvas'),w=canvas.width,h=canvas.height
 source.width=WIDTH;source.height=HEIGHT
 const clay=source.getContext('2d');if(!clay)return false
 renderWork(clay,work,{night})
 const scale=Math.min((w-36)/crop.width,(h-20)/crop.height)
 const dw=crop.width*scale,dh=crop.height*scale
 // Nằm trên phần chiếu bên trái, bóng tiếp xúc nhẹ tại chân vật.
 ctx.save()
 const sx=w/2,sy=h-12,rx=Math.max(12,dw*.35)
 ctx.translate(sx,sy);ctx.scale(1,.23)
 const shadow=ctx.createRadialGradient(0,0,0,0,0,rx)
 shadow.addColorStop(0,night?'rgba(32,16,8,.32)':'rgba(67,42,21,.23)')
 shadow.addColorStop(1,'rgba(67,42,21,0)')
 ctx.fillStyle=shadow;ctx.beginPath();ctx.arc(0,0,rx,0,Math.PI*2);ctx.fill();ctx.restore()
 ctx.drawImage(source,crop.x,crop.y,crop.width,crop.height,(w-dw)/2,h-12-dh,dw,dh)
 return true
}
export function installCornerToHe(doc,win,storage){
 const box=doc.getElementById('corner-tohe-box'),canvas=doc.getElementById('corner-tohe-art')
 const select=doc.getElementById('corner-tohe'),save=doc.getElementById('corner-tohe-save')
 const note=doc.getElementById('corner-tohe-status'),hint=doc.getElementById('corner-tohe-hint')
 if(!box||!canvas||!select||!save||!note||!hint)return {render:()=>false}
 let own=readPorchToHe(storage),list=null,visiting=null,painted=null,paintedNight=null
 const message=text=>{note.textContent=text}
 function updatePaint(){
  const current=visiting?null:own.work,night=doc.documentElement.classList.contains('night')
  if(!same(current,painted)||night!==paintedNight){
   try{canvas.hidden=!paint(canvas,current,night,doc)}catch{canvas.hidden=true}
   painted=current;paintedNight=night
  }
  return !canvas.hidden
 }
 function buttons(){
  const choice=list?.choices.find(item=>item.key===select.value)
  save.disabled=visiting||own.status==='unavailable'||!choice||(own.status==='ok'&&same(choice.work,own.work))
 }
 function refresh(){
  if(visiting)return
  list=porchToHeOptions(storage,own.work)
  select.replaceChildren(...list.choices.map(({key,label})=>{
   const opt=doc.createElement('option');opt.value=key;opt.textContent=label;return opt
  }))
  select.value=list.selected
  hint.firstChild.textContent=list.status==='ok'?(list.count?'Chọn tác phẩm đã lưu ở ':'Chưa có tò he đã lưu. Ghé '):'Không đọc được giỏ tò he. Thử lại tại '
  select.disabled=own.status==='unavailable'
  buttons()
 }
 function read(){
  own=readPorchToHe(storage);refresh();updatePaint()
  if(visiting)return
  message(own.status==='invalid'?'Không đọc được mẫu cũ. Bạn có thể chọn mẫu mới rồi lưu để thay thế.':own.status==='unavailable'?'Trình duyệt chưa cho phép lưu trang trí.':own.work?'Đã đặt một bản sao riêng trên hiên.':'Chưa đặt tò he trên hiên.')
 }
 select.addEventListener('change',buttons)
 save.addEventListener('click',()=>{
  if(save.disabled||visiting)return
  // Tác phẩm đã chọn là ảnh chụp hình dạng hiện tại, không liên kết với ID kho.
  const choice=list.choices.find(item=>item.key===select.value);if(!choice)return
  const result=writePorchToHe(storage,choice.work,own.raw)
  if(result.status==='ok'){
   own=result;refresh();updatePaint()
   message(own.work?'Đã lưu tò he riêng trên hiên.':'Đã cất tò he khỏi hiên.')
  }else if(result.status==='conflict'){read();message('Một tab khác vừa đổi tò he. Chọn lại nếu muốn.')}
  else message('Chưa lưu được trang trí. Mẫu đang đặt vẫn được giữ.')
 })
 win.addEventListener('storage',event=>{
  if(event.key===PORCH_TO_HE_KEY||event.key===null)read()
  else if(event.key===SHELF_KEY){refresh()}
 })
 if(typeof win.MutationObserver==='function')new win.MutationObserver(updatePaint).observe(doc.documentElement,{attributes:true,attributeFilter:['class']})
 function render(visitor){
  const next=!!visitor
  if(visiting!==next){
   visiting=next;box.hidden=visiting
   if(visiting){
    select.replaceChildren()
    hint.firstChild.textContent='Trang trí riêng tại '
    message('')
    list=null
    save.disabled=true
   }else read()
  }
  return updatePaint()
 }
 return {render}
}
