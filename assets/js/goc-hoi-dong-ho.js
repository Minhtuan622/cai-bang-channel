// Bản in treo hiên chỉ là bản sao trang trí riêng. Không đưa vào GH1,
// SVG bưu thiếp, lựa chọn bố cục hiên hay sổ bản in ở phường in.
import {readShelf,validatePrint,hasCustomPigments,WIDTH,HEIGHT,KEY as PRINT_KEY} from './dong-ho-core.js'
import {renderPrint} from './dong-ho-ve.js'
import {motifOf} from './dong-ho-motifs.js'
export const PORCH_PRINT_KEY='cb-goc-hoi-dong-ho-v1'
export const PORCH_PRINT_KEY_V2='cb-goc-hoi-dong-ho-v2'
const MAX_RAW=64000
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)

export function porchPrintSnapshot(print){
 const value=validatePrint(print)
 if(!value||value.impressions.length!==4)return null
 if(value.impressions.some((layer,index)=>layer.plate!==['vang','do','luc','muc'][index]))return null
 // Chỉ giữ dữ liệu cần để dựng bản in, không giữ tên hay ID tác phẩm.
 return {name:'',motif:value.motif,impressions:value.impressions.map(({plate,dx,dy,coverage,pigment})=>({plate,dx,dy,coverage:[...coverage],...(pigment?{pigment}:{})}))}
}
function readSnapshot(raw,version){
 if(raw===null)return {status:'ok',raw,print:null}
 const invalid={status:'invalid',raw,print:null}
 if(typeof raw!=='string'||raw.length>MAX_RAW)return invalid
 try{
  const saved=JSON.parse(raw)
  if(saved?.v!==version)return invalid
  if(version===2&&saved.print===null)return {status:'ok',raw,print:null}
  const print=porchPrintSnapshot(saved.print)
  return print&&!(version===1&&hasCustomPigments(print))?{status:'ok',raw,print}:invalid
 }catch{return invalid}
}
export function readPorchPrint(storage){
 try{
  // A v2 record (including a removed-print tombstone) is authoritative. Old
  // tabs are allowed to write their old key, but cannot erase the new palette.
  const newer=storage.getItem(PORCH_PRINT_KEY_V2)
  return newer!==null?readSnapshot(newer,2):readSnapshot(storage.getItem(PORCH_PRINT_KEY),1)
 }catch{return {status:'unavailable',raw:null,print:null}}
}
export function writePorchPrint(storage,print,expectedRaw){
 const snapshot=print===null?null:porchPrintSnapshot(print)
 if(print!==null&&!snapshot)return {status:'invalid'}
 try{
  const newer=storage.getItem(PORCH_PRINT_KEY_V2),legacy=storage.getItem(PORCH_PRINT_KEY)
  if((newer??legacy)!==expectedRaw)return {status:'conflict'}
  const useV2=newer!==null||hasCustomPigments(snapshot),key=useV2?PORCH_PRINT_KEY_V2:PORCH_PRINT_KEY
  const raw=useV2?JSON.stringify({v:2,print:snapshot}):snapshot?JSON.stringify({v:1,print:snapshot}):null
  if(raw!==null&&raw.length>MAX_RAW)return {status:'invalid'}
  // Both values were sampled before computing the write. Never remove the
  // legacy key when promoting: the v2 tombstone suppresses stale resurrection.
  if(storage.getItem(PORCH_PRINT_KEY_V2)!==newer||storage.getItem(PORCH_PRINT_KEY)!==legacy)return {status:'conflict'}
  if(raw===null)storage.removeItem(key)
  else storage.setItem(key,raw)
  const actual=readPorchPrint(storage)
  if(!useV2&&storage.getItem(PORCH_PRINT_KEY_V2)!==null)return {status:'conflict'}
  return actual.status==='ok'&&actual.raw===raw?actual:{status:'unavailable'}
 }catch{return {status:'unavailable'}}
}
export function porchPrintOptions(storage,current){
 const shelf=readShelf(storage),choices=[{key:'none',label:'Không treo bản in',print:null}]
 let selected='none'
 for(const [index,item] of shelf.works.entries()){
  const print=porchPrintSnapshot(item.print);if(!print)continue
  const key='saved-'+item.id
  choices.push({key,label:(index+1)+'. '+(item.print.name.trim()||'Bản in không tên')+' · '+motifOf(print.motif).label,print})
  if(current&&selected==='none'&&same(print,current))selected=key
 }
 if(current&&selected==='none'){
  choices.push({key:'snapshot',label:'Bản đang treo · khác bản ở phường in',print:current})
  selected='snapshot'
 }
 return {status:shelf.status,choices,selected,count:choices.length-1-(selected==='snapshot'?1:0)}
}
function paint(canvas,print){
 const ctx=canvas.getContext('2d')
 if(!ctx)return false
 ctx.clearRect(0,0,WIDTH,HEIGHT)
 if(!print)return false
 renderPrint(ctx,print,{paper:true})
 return true
}
export function installCornerPrint(doc,win,storage){
 const box=doc.getElementById('corner-print-box'),canvas=doc.getElementById('corner-print-art')
 const select=doc.getElementById('corner-print'),save=doc.getElementById('corner-print-save')
 const note=doc.getElementById('corner-print-status'),hint=doc.getElementById('corner-print-hint')
 if(!box||!canvas||!select||!save||!note||!hint)return {render:()=>false}
 let own=readPorchPrint(storage),list=null,visiting=null,painted=undefined
 const message=text=>{note.textContent=text}
 function updatePaint(){
  const current=visiting?null:own.print
  if(!same(current,painted)){
   try{canvas.hidden=!paint(canvas,current)}catch{canvas.hidden=true}
   painted=current
  }
  return !canvas.hidden
 }
 function buttons(){
  const choice=list?.choices.find(item=>item.key===select.value)
  save.disabled=visiting||own.status==='unavailable'||!choice||(own.status==='ok'&&same(choice.print,own.print))
 }
 function refresh(){
  if(visiting)return
  list=porchPrintOptions(storage,own.print)
  select.replaceChildren(...list.choices.map(({key,label})=>{
   const opt=doc.createElement('option');opt.value=key;opt.textContent=label;return opt
  }))
  select.value=list.selected
  hint.firstChild.textContent=list.status==='ok'?(list.count?'Chọn bản đã lưu ở ':'Chưa có bản in hoàn chỉnh. Ghé '):'Không đọc được sổ bản in. Thử lại tại '
  select.disabled=own.status==='unavailable'
  buttons()
 }
 function read(){
  own=readPorchPrint(storage);refresh();updatePaint()
  if(visiting)return
  message(own.status==='invalid'?'Không đọc được bản cũ. Bạn có thể chọn bản mới rồi lưu để thay thế.':own.status==='unavailable'?'Trình duyệt chưa cho phép lưu trang trí.':own.print?'Đã treo một bản sao riêng trên hiên.':'Chưa treo bản in trên hiên.')
 }
 select.addEventListener('change',buttons)
 save.addEventListener('click',()=>{
  if(save.disabled||visiting)return
  const choice=list.choices.find(item=>item.key===select.value);if(!choice)return
  const result=writePorchPrint(storage,choice.print,own.raw)
  if(result.status==='ok'){
   own=result;refresh();updatePaint()
   message(own.print?'Đã lưu bản in riêng trên hiên.':'Đã cất bản in khỏi hiên.')
  }else if(result.status==='conflict'){read();message('Một tab khác vừa đổi bản in. Chọn lại nếu muốn.')}
  else message('Chưa lưu được trang trí. Bản đang treo vẫn được giữ.')
 })
 win.addEventListener('storage',event=>{
  if(event.key===PORCH_PRINT_KEY||event.key===PORCH_PRINT_KEY_V2||event.key===null)read()
  else if(event.key===PRINT_KEY)refresh()
 })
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
