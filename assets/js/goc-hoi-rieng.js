import {defaultKite,readShelf,renderKite,encodeKiteDesign,decodeKiteDesign,STORAGE_KEY as KITE_KEY} from './xuong-dieu.js'
export const CORNER_KEY='cb-goc-hoi-rieng-v1'
export const SAMPLE_KITE=encodeKiteDesign(defaultKite())
export const CORNER_OPTIONS=Object.freeze({
 lamp:Object.freeze({bamboo:'Đèn nan tre',paper:'Đèn giấy đỏ',oil:'Đèn dầu',none:'Không đặt đèn'}),
 mat:Object.freeze({natural:'Chiếu cói mộc',indigo:'Chiếu chàm',brick:'Chiếu gạch hoa'}),
 furniture:Object.freeze({tea:'Bộ ấm trà',chess:'Bàn cờ gỗ',flowers:'Bình hoa',none:'Chiếu trống'})
})
export function defaultCorner(){return {v:1,kite:SAMPLE_KITE,lamp:'bamboo',mat:'natural',furniture:'tea'}}
export function validateCorner(value){
 if(!value||typeof value!=='object'||Array.isArray(value)||value.v!==1||
  typeof value.kite!=='string'||(value.kite!==''&&encodeKiteDesign(decodeKiteDesign(value.kite))!==value.kite)||
  !Object.keys(CORNER_OPTIONS).every(k=>typeof value[k]==='string'&&Object.hasOwn(CORNER_OPTIONS[k],value[k])))return null
 return {v:1,kite:value.kite,lamp:value.lamp,mat:value.mat,furniture:value.furniture}
}
export function readCorner(storage){
 try{
  const raw=storage.getItem(CORNER_KEY)
  if(raw===null)return {status:'ok',layout:defaultCorner(),raw}
  let layout
  if(typeof raw==='string'&&raw.length<=1024)try{layout=validateCorner(JSON.parse(raw))}catch{}
  return layout?{status:'ok',layout,raw}:{status:'invalid',layout:defaultCorner(),raw}
 }catch{return {status:'unavailable',layout:defaultCorner(),raw:null}}
}
export function writeCorner(storage,layout,expectedRaw,replaceInvalid=false){
 const valid=validateCorner(layout)
 if(!valid)return {status:'invalid'}
 try{
  const prior=readCorner(storage)
  if(prior.status==='unavailable'||(prior.status==='invalid'&&!replaceInvalid))return {status:prior.status}
  if(prior.raw!==expectedRaw)return {status:'conflict'}
  const raw=JSON.stringify(valid)
  storage.setItem(CORNER_KEY,raw)
  return storage.getItem(CORNER_KEY)===raw?{status:'ok',layout:valid,raw}:{status:'unavailable'}
 }catch{return {status:'unavailable'}}
}
// A displayed kite is the five preset design fields, never a live link to a workshop slot,
// a name, or an identifier; it remains the same even after its workshop copy is edited.
export function cornerKites(storage,current){
 const shelf=readShelf(storage)
 const options=[{code:'',label:'Không treo diều'},{code:SAMPLE_KITE,label:'Diều mẫu · đỏ và vàng'}]
 const seen=new Set(options.map(o=>o.code))
 for(const [index,kite] of shelf.book.kites.entries()){
  const code=encodeKiteDesign(kite)
  if(!code)continue
  if(seen.has(code)){if(code===SAMPLE_KITE)options[1].label='Diều mẫu · trùng với mẫu ở xưởng';continue}
  seen.add(code);options.push({code,label:(index+1)+'. '+(kite.name||'Diều không tên')+' · Mẫu đã lưu ở xưởng'})
 }
 if(current&&decodeKiteDesign(current)&&!seen.has(current))options.push({code:current,label:'Mẫu đang treo · không còn trong giỏ'})
 return {options,status:shelf.status,count:shelf.book.kites.length}
}
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
export function installCorner(doc=document,win=window){
 const root=doc.querySelector('.corner');if(!root)return
 const get=id=>doc.getElementById(id)
 const controls=Object.fromEntries(['kite','lamp','mat','furniture'].map(k=>[k,get('corner-'+k)]))
 const save=get('corner-save'),undo=get('corner-undo'),reset=get('corner-default'),status=get('corner-status')
 let storage;try{storage=win.localStorage}catch{}
 let saved=readCorner(storage),draft={...saved.layout},conflict=false,replaceInvalid=false
 const initialNote={invalid:'Bố cục cũ không đọc được. Chọn Mẫu ban đầu rồi Lưu nếu muốn thay thế dữ liệu đó.',unavailable:'Trình duyệt chưa cho phép lưu. Bạn vẫn có thể sắp xếp góc hiên trong phiên này.'}
 const refreshKites=()=>{
  const shelf=cornerKites(storage,draft.kite)
  controls.kite.replaceChildren(...shelf.options.map(({code,label})=>{
   const option=doc.createElement('option');option.value=code;option.textContent=label;return option
  }))
  get('corner-kite-hint').firstChild.textContent=shelf.status==='ok'?(shelf.count?'Chọn diều đang có trong giỏ ở ':'Chưa có diều đã lưu. Tạo một chiếc tại '):'Không đọc được giỏ diều. Bạn vẫn có thể chọn mẫu hoặc ghé '
 }
 const dirty=()=>!equal(draft,saved.layout)||replaceInvalid
 const buttons=()=>{
  save.disabled=saved.status==='unavailable'||conflict||(saved.status==='invalid'&&!replaceInvalid)||(!dirty()&&saved.raw!==null)
  undo.disabled=!dirty()&&!conflict
 }
 function render(){
  for(const key of Object.keys(controls))controls[key].value=draft[key]
  const kite=get('corner-kite-mount'),design=decodeKiteDesign(draft.kite)
  kite.toggleAttribute('hidden',!design)
  if(design)renderKite(get('corner-kite-art'),design)
  else get('corner-kite-art').replaceChildren()
  for(const key of ['lamp','mat','furniture'])for(const el of root.querySelectorAll('[data-corner-'+key+']'))el.toggleAttribute('hidden',el.getAttribute('data-corner-'+key)!==draft[key])
  const glow=root.querySelector('.corner-lamp-glow')
  glow.toggleAttribute('hidden',draft.lamp==='none')
  glow.setAttribute('transform',draft.lamp==='oil'?'translate(48 240) scale(.92)':'')
  const optic=[CORNER_OPTIONS.lamp[draft.lamp],CORNER_OPTIONS.mat[draft.mat],CORNER_OPTIONS.furniture[draft.furniture],design?'Có diều treo hiên':'Không treo diều'].join(' · ')
  get('corner-scene-desc').textContent='Hiên nhà gỗ nhìn ra đường làng. '+optic
  get('corner-caption').textContent=optic
  buttons()
 }
 const notify=text=>{status.textContent=text}
 function load(){
  saved=readCorner(storage);draft={...saved.layout};conflict=false;replaceInvalid=false
  refreshKites();render()
  notify(initialNote[saved.status]|| (saved.raw===null?'Đây là góc mặc định. Hãy sắp xếp theo ý bạn.':'Đã mở bố cục đã lưu trên thiết bị này.'))
 }
 for(const [key,el] of Object.entries(controls))el.addEventListener('change',()=>{
  const next=validateCorner({...draft,[key]:el.value})
  if(!next){render();return}
  draft=next;render()
  notify(conflict?'Một tab khác vừa đổi bố cục. Chọn Về bản đã lưu trước khi lưu tiếp.':dirty()?'Đang xem thử · chưa lưu.':initialNote[saved.status]||'Giống bố cục đang lưu.')
 })
 reset.addEventListener('click',()=>{
  draft=defaultCorner();replaceInvalid=saved.status==='invalid';refreshKites();render()
  notify(conflict?'Một tab khác vừa đổi bố cục. Chọn Về bản đã lưu trước khi lưu tiếp.':'Đang xem mẫu ban đầu. Bấm Lưu bố cục để dùng mẫu này.')
 })
 undo.addEventListener('click',load)
 save.addEventListener('click',()=>{
  if(save.disabled)return
  const result=writeCorner(storage,draft,saved.raw,replaceInvalid)
  if(result.status==='ok'){saved=result;draft={...result.layout};replaceInvalid=false;render();notify('Đã lưu góc hiên của bạn trên thiết bị này.')}
  else if(result.status==='conflict'){conflict=true;buttons();notify('Bố cục vừa đổi ở tab khác. Chọn Về bản đã lưu để đọc bản mới rồi chỉnh lại.')}
  else{notify(initialNote[result.status]||'Chưa lưu được bố cục. Vui lòng thử lại.');}
 })
 win.addEventListener('storage',event=>{
  if(event.key===CORNER_KEY||event.key===null){
   const latest=readCorner(storage)
   if(latest.raw!==saved.raw||latest.status!==saved.status){
    if(!dirty())load()
    else{conflict=true;buttons();notify('Một tab khác vừa đổi bố cục. Chọn Về bản đã lưu trước khi lưu tiếp.')}
   }
  }
  if(event.key===KITE_KEY||event.key===null){refreshKites();render()}
 })
 load()
}
if(typeof document!=='undefined')installCorner()
