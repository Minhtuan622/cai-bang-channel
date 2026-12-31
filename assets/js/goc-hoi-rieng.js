import {installCornerPrint} from './goc-hoi-dong-ho.js'
import {installCornerToHe} from './goc-hoi-to-he.js'
import {buildCornerCard,cornerCardPng,downloadCornerCard} from './goc-hoi-thiep.js'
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
const shareChoices=[['bamboo','paper','oil','none'],['natural','indigo','brick'],['tea','chess','flowers','none']]
const shareKeys=['lamp','mat','furniture']
const checkShare=body=>String([...body].reduce((n,c)=>(n*17+c.charCodeAt(0))%97,13)).padStart(2,'0')
export function encodeCornerShare(layout,night=false){
 const value=validateCorner(layout)
 if(!value||typeof night!=='boolean')return null
 const digits=shareKeys.map((key,i)=>shareChoices[i].indexOf(value[key])).join('')+(night?'1':'0')
 const body='GH1-'+digits+'-'+(value.kite||'NONE')
 return body+'-'+checkShare(body)
}
export function decodeCornerShare(raw){
 if(typeof raw!=='string'||raw.length>400)return null
 let code=raw.trim()
 const link=code.match(/^https?:\/\/[^#?\s]+\/goc-hoi-rieng\.html(?:\?[^#\s]*)?#goc=(GH1-[A-Z0-9-]+)$/)
 if(link)code=link[1]
 const m=code.match(/^GH1-([0-3])([0-2])([0-3])([01])-(NONE|CD1-[0-9]{5}-[0-9]{2})-([0-9]{2})$/)
 if(!m||checkShare(code.slice(0,-3))!==m[6])return null
 const layout=validateCorner({v:1,lamp:shareChoices[0][Number(m[1])],mat:shareChoices[1][Number(m[2])],furniture:shareChoices[2][Number(m[3])],kite:m[5]==='NONE'?'':m[5]})
 return layout&&encodeCornerShare(layout,m[4]==='1')===code?{layout,night:m[4]==='1'}:null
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
// Móc treo luôn chạm đúng đỉnh của từng hình diều được dựng bằng renderKite.
export function cornerKiteThread(shape){
 const top={diamond:-72,swallow:-48,delta:-73}[shape]
 if(!Number.isFinite(top))return ''
 const angle=-7*Math.PI/180,scale=.80
 const x=118-top*Math.sin(angle)*scale,y=105+top*Math.cos(angle)*scale
 return 'M118 10Q116 '+(y-10).toFixed(1)+' '+x.toFixed(1)+' '+y.toFixed(1)
}
const CORNER_KITE_PAPER=Object.freeze({
 diamond:{file:'dieu-thoi.webp',x:-69,y:-74,width:138,height:148},
 swallow:{file:'dieu-en.webp',x:-88,y:-67,width:176,height:101},
 delta:{file:'dieu-tam-giac.webp',x:-87,y:-75,width:174,height:123}
})
export function inkKite(target,design,doc){
 renderKite(target,design)
 const clip='url(#kite-clip-'+target.id+')'
 // Các nét khung số nhường chỗ cho lớp giấy/nan tre vẽ tay, không đổi hình hay mẫu màu.
 const clipped=Array.from(target.children).filter(n=>n.getAttribute('clip-path')===clip)
 if(clipped[1])clipped[1].setAttribute('opacity','.18')
 const outline=target.lastElementChild
 outline.setAttribute('stroke-width','1.2')
 outline.setAttribute('stroke-opacity','.45')
 const layer=(file,attrs,opacity)=>{
  const image=doc.createElementNS('http://www.w3.org/2000/svg','image')
  const all={href:'assets/img/san/goc-hoi/v2/'+file,...attrs,'clip-path':clip,opacity,preserveAspectRatio:'none',style:'mix-blend-mode:multiply'}
  for(const [key,value] of Object.entries(all))image.setAttribute(key,String(value))
  target.append(image)
 }
 layer('giay-dieu.webp',{x:-93,y:-80,width:186,height:160},.55)
 const {file,...size}=CORNER_KITE_PAPER[design.shape]
 layer(file,size,.76)
}
// Chỉ cuộn và đưa tiêu điểm tới mục đã mở rõ ràng bằng đường dẫn treo bản in.
// Chờ lớp riêng được hiện; không chọn tác phẩm và không ảnh hưởng mã GH1.
export function focusCornerPrintAnchor(doc,win,isVisiting=()=>false){
 const box=doc.getElementById('corner-print-box'),title=doc.getElementById('corner-print-title')
 const ready=()=>win.location.hash==='#corner-print-box'&&!isVisiting()&&box&&!box.hidden&&title
 if(!ready())return false
 win.requestAnimationFrame(()=>{
  if(!ready())return
  title.focus({preventScroll:true})
  title.scrollIntoView({block:'start',inline:'nearest',behavior:'auto'})
 })
 return true
}
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
export function installCorner(doc=document,win=window){
 const root=doc.querySelector('.corner');if(!root)return
 const get=id=>doc.getElementById(id)
 const controls=Object.fromEntries(['kite','lamp','mat','furniture'].map(k=>[k,get('corner-'+k)]))
 const save=get('corner-save'),undo=get('corner-undo'),reset=get('corner-default'),status=get('corner-status')
 let storage;try{storage=win.localStorage}catch{}
 const tohe=installCornerToHe(doc,win,storage),print=installCornerPrint(doc,win,storage)
 let saved=readCorner(storage),draft={...saved.layout},conflict=false,replaceInvalid=false,visitor=null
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
  for(const el of Object.values(controls))el.disabled=!!visitor
  reset.disabled=!!visitor
  save.disabled=!!visitor||saved.status==='unavailable'||conflict||(saved.status==='invalid'&&!replaceInvalid)||(!dirty()&&saved.raw!==null)
  undo.disabled=!!visitor||(!dirty()&&!conflict)
 }
 function render(){
  for(const key of Object.keys(controls))controls[key].value=draft[key]
  const shown=visitor?.layout??draft,scene=get('corner-scene')
  if(visitor)scene.dataset.visitTheme=visitor.night?'night':'day';else delete scene.dataset.visitTheme
  get('corner-visit-banner').hidden=!visitor
  const kite=get('corner-kite-mount'),design=decodeKiteDesign(shown.kite)
  kite.toggleAttribute('hidden',!design)
  if(design){inkKite(get('corner-kite-art'),design,doc);get('corner-kite-thread').setAttribute('d',cornerKiteThread(design.shape))}
  else get('corner-kite-art').replaceChildren()
  for(const key of ['lamp','mat','furniture'])for(const el of root.querySelectorAll('[data-corner-'+key+']'))el.toggleAttribute('hidden',el.getAttribute('data-corner-'+key)!==shown[key])
  const glow=root.querySelector('.corner-lamp-glow')
  glow.toggleAttribute('hidden',shown.lamp==='none')
  glow.setAttribute('transform',shown.lamp==='oil'?'translate(285 334) scale(.5)':'')
  const optic=[CORNER_OPTIONS.lamp[shown.lamp],CORNER_OPTIONS.mat[shown.mat],CORNER_OPTIONS.furniture[shown.furniture],design?'Có diều treo hiên':'Không treo diều'].join(' · ')
  tohe.render(visitor);print.render(visitor)
  get('corner-scene-desc').textContent='Hiên nhà gỗ nhìn ra đường làng. '+optic
  get('corner-caption').textContent=(visitor?'Góc bằng hữu · ':'')+optic
  buttons()
 }
 const notify=text=>{status.textContent=text}
 function load(){
  saved=readCorner(storage);draft={...saved.layout};conflict=false;replaceInvalid=false
  refreshKites();render()
  notify(initialNote[saved.status]|| (saved.raw===null?'Đây là góc mặc định. Hãy sắp xếp theo ý bạn.':'Đã mở bố cục đã lưu trên thiết bị này.'))
 }
 for(const [key,el] of Object.entries(controls))el.addEventListener('change',()=>{
  if(visitor)return
  const next=validateCorner({...draft,[key]:el.value})
  if(!next){render();return}
  draft=next;render()
  notify(conflict?'Một tab khác vừa đổi bố cục. Chọn Về bản đã lưu trước khi lưu tiếp.':dirty()?'Đang xem thử · chưa lưu.':initialNote[saved.status]||'Giống bố cục đang lưu.')
 })
 reset.addEventListener('click',()=>{
  if(visitor)return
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
 const nightView=()=>visitor?.night??doc.documentElement.classList.contains('night')
 const currentCode=()=>encodeCornerShare(visitor?.layout??draft,nightView())
 const shareDialog=get('corner-share-dialog'),visitDialog=get('corner-visit-dialog'),cardDialog=get('corner-card-dialog')
 const clearHash=()=>{if(win.location.hash.startsWith('#goc=')){const url=new win.URL(win.location.href);url.hash='';win.history.replaceState(null,'',url.href)}}
 const enterVisit=value=>{visitor=value;render();notify('Đang ghé hiên bằng hữu. Chưa thay đổi bố cục của bạn.')}
 const leaveVisit=()=>{visitor=null;clearHash();render();notify('Đã về góc của bạn. Bản nháp vẫn được giữ nguyên.')}
 get('corner-share-open').addEventListener('click',()=>{
  const url=new win.URL(win.location.href);url.search='';url.hash='goc='+currentCode()
  get('corner-share-link').value=url.href;get('corner-share-status').textContent=''
  shareDialog.showModal()
 })
 get('corner-copy-link').addEventListener('click',async()=>{
  const input=get('corner-share-link')
  try{await win.navigator.clipboard.writeText(input.value);get('corner-share-status').textContent='Đã chép. Bạn tự gửi cho bằng hữu.'}
  catch{input.focus();input.select();get('corner-share-status').textContent='Đường dẫn đã được chọn; bạn có thể sao chép.'}
 })
 get('corner-visit-open').addEventListener('click',()=>{get('corner-receive').value='';get('corner-visit-status').textContent='';visitDialog.showModal()})
 get('corner-visit-check').addEventListener('click',()=>{
  const value=decodeCornerShare(get('corner-receive').value)
  if(!value){get('corner-visit-status').textContent='Mã không hợp lệ. Góc của bạn vẫn nguyên vẹn.';return}
  clearHash();enterVisit(value);visitDialog.close();get('corner-return').focus()
 })
 get('corner-return').addEventListener('click',()=>{leaveVisit();get('corner-visit-open').focus()})
 get('corner-remix').addEventListener('click',()=>{
  if(!visitor)return
  if(dirty()&&!equal(draft,visitor.layout)&&!win.confirm('Dùng mẫu bằng hữu thay bản nháp chưa lưu? Bố cục đã lưu vẫn giữ nguyên.'))return
  draft={...visitor.layout};visitor=null;clearHash();refreshKites();render()
  notify('Đã lấy bản sao vào bản nháp. Bạn có thể chỉnh sửa hoặc bấm Lưu khi muốn.');get('corner-kite').focus()
 })
 get('corner-card-open').addEventListener('click',()=>{get('corner-card-status').textContent='';cardDialog.showModal()})
 let exporting=false
 async function exportCard(format){
  if(exporting)return
  exporting=true
  const png=get('corner-card-png'),svg=get('corner-card-svg'),note=get('corner-card-status')
  png.disabled=svg.disabled=true;note.textContent='Đang kết tranh từ bố cục hiện tại…'
  try{
   const code=currentCode(),night=nightView()
   const content=await buildCornerCard(get('corner-scene'),code,night,{doc,win})
   const blob=format==='png'?await cornerCardPng(content,{doc,win}):new win.Blob([content],{type:'image/svg+xml;charset=utf-8'})
   if(!blob){note.textContent='Không tạo được PNG. Bạn có thể chọn tải SVG.';return}
   // Không tự động chia sẻ; chỉ tải sau thao tác đã chọn.
   downloadCornerCard(blob,'buu-thiep-goc-hien.'+format,{doc,win})
   note.textContent='Đã chuẩn bị bưu thiếp để bạn gửi khi muốn.'
  }catch{note.textContent='Chưa tải được tranh. Kiểm tra kết nối rồi thử lại.'}
  finally{exporting=false;png.disabled=svg.disabled=false}
 }
 get('corner-card-png').addEventListener('click',()=>exportCard('png'))
 get('corner-card-svg').addEventListener('click',()=>exportCard('svg'))
 const visitHash=()=>{const hash=win.location.hash;if(!hash.startsWith('#goc=')){if(visitor)leaveVisit();focusCornerPrintAnchor(doc,win,()=>!!visitor);return}
  const entry=decodeCornerShare(hash.slice(5))
  if(entry)enterVisit(entry);else notify('Đường dẫn góc hiên không hợp lệ; bố cục của bạn vẫn nguyên vẹn.')
 }
 win.addEventListener('hashchange',visitHash)
 load();visitHash()
}
if(typeof document!=='undefined')installCorner()
