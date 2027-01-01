import {shelfThumbnails} from './anh-gio.js'
import {WIDTH,HEIGHT,MAX_PIECES,MAX_WORKS,PALETTE,KEY,defaultWork,addPiece,hit,transformPiece,editPiece,removePiece,raisePiece,colorPiece,readShelf,writeShelf,saveWork,pointIn,radiusAt} from './to-he-core.js'
import {renderWork} from './to-he-ve.js'
import {taoNhun,installToHeSong} from './to-he-song.js'
const TOOL_HELP={
 shape:'Chạm khối bột rồi kéo cạnh ra ngoài hoặc vào trong để nặn. Kéo sát giữa khối để nặn theo hướng di chuyển.',
 roll:'Miết qua khối bột để dần vo tròn. Thao tác dài hơn làm bề mặt đều hơn.',
 press:'Ấn hoặc vuốt nhẹ trên khối bột để tạo dấu vân tay. Mạnh hơn thì dấu rõ hơn.',
 move:'Kéo một khối bột đến cạnh hoặc chồng lên khối khác để ghép hình. Các khối vẫn có thể tách ra.'
}
const stable=w=>JSON.stringify(w),copy=w=>JSON.parse(stable(w))
export function installToHe(doc=document,win=window){
 const $=id=>doc.getElementById(id),canvas=$('tohe-canvas')
 if(!canvas)return
 const ctx=canvas.getContext('2d')
 if(!ctx){$('tohe-status').textContent='Trình duyệt này không hỗ trợ mặt bàn nặn tò he.';return}
 let storage;try{storage=win.localStorage}catch{}
 let shelf=readShelf(storage),work=defaultWork(),selected=null,savedId=null,baseline=stable(work),color='son',tool='shape',stroke=null,undo=[],redo=[],cursor=null,frame=0
 const status=msg=>$('tohe-status').textContent=msg
 let song
 const nhun=taoNhun(win,()=>redraw(),(id,luc)=>{
   const p=work.pieces.find(v=>v.id===id)
   if(p)song.bui(p.x,p.y+Math.max(...p.r),luc)
 })
 const current=()=>work.pieces.find(p=>p.id===selected)||null
 const dirty=()=>stable(work)!==baseline
 const safeLeave=()=>!dirty()||win.confirm('Bản đang nặn có thay đổi chưa lưu. Bạn có muốn bỏ bản nháp này không?')
 function redraw(){
   const night=doc.documentElement.classList.contains('night')
   renderWork(ctx,work,{selected,night,cursor:doc.activeElement===canvas&&tool==='press'?cursor:null,nhun:nhun.hinh()})
 }
 function requestDraw(){if(frame)return;frame=win.requestAnimationFrame(()=>{frame=0;redraw()})}
 function push(old){if(stable(old)===stable(work))return false;undo.push(old);if(undo.length>48)undo.shift();redo=[];return true}
 function change(next,msg=''){
   const previous=work;work=next;push(previous);if(msg)status(msg);update()
 }
 function setSelection(id){
   selected=work.pieces.some(p=>p.id===id)?id:null
   const p=current();cursor=p?{x:p.x,y:p.y}:null
 }
 function update(){
   if(selected!==null&&!current())setSelection(null)
   const p=current()
   $('tohe-selected').textContent=p?'Khối '+p.id+' · '+PALETTE[p.color][0]:'Chưa chọn khối bột'
   $('tohe-pieces').textContent=work.pieces.length+' / '+MAX_PIECES+' khối'
   const select=$('tohe-piece-select'),opt=doc.createElement('option')
   opt.value='';opt.textContent=work.pieces.length?'Chọn khối bột':'Chưa có khối bột'
   select.replaceChildren(opt)
   for(const k of work.pieces){const o=doc.createElement('option');o.value=String(k.id);o.textContent='Khối '+k.id+' · '+PALETTE[k.color][0];select.append(o)}
   select.value=selected===null?'':String(selected)
   $('tohe-add').disabled=work.pieces.length>=MAX_PIECES
   for(const id of ['tohe-recolor','tohe-front','tohe-remove'])$(id).disabled=!p
   $('tohe-undo').disabled=!undo.length;$('tohe-redo').disabled=!redo.length
   $('tohe-stick').checked=work.stick
   if($('tohe-name').value!==work.name)$('tohe-name').value=work.name
   $('tohe-save').disabled=!work.pieces.length
   $('tohe-copy').disabled=!work.pieces.length||savedId===null
   $('tohe-download').disabled=!work.pieces.length
   requestDraw()
 }
 function openWork(next,id){
   if(!safeLeave())return
   work=copy(next);savedId=id;baseline=stable(work);undo=[];redo=[];setSelection(work.pieces.at(-1)?.id??null);update()
   status(id===null?'Mặt bàn đã sẵn sàng. Lấy bột mới để bắt đầu.':'Đã mở tác phẩm trong giỏ. Thay đổi chỉ lưu khi bạn bấm Lưu tò he.')
 }
 const shelfImages=shelfThumbnails(win)
 function renderShelf(){
   shelfImages.reset()
   const box=$('tohe-gallery');box.replaceChildren()
   $('tohe-shelf-count').textContent=shelf.status==='ok'?shelf.works.length+' / '+MAX_WORKS+' tác phẩm':'Chưa đọc được giỏ'
   if(shelf.status!=='ok'||!shelf.works.length){
     const p=doc.createElement('p');p.className='tohe-note';p.textContent=shelf.status==='ok'?'Giỏ còn trống, hãy giữ tác phẩm đầu tiên khi bạn muốn.':'Giỏ chưa đọc được. Bản nháp vẫn có thể tải hình; không ghi đè dữ liệu cũ.';box.append(p);return
   }
   for(const item of shelf.works){
     const card=doc.createElement('article');card.className='tohe-card'
     const thumb=doc.createElement('canvas');thumb.width=WIDTH;thumb.height=HEIGHT;thumb.setAttribute('role','img');thumb.setAttribute('aria-label','Tò he '+(item.work.name||item.id));
     const title=doc.createElement('h3');title.textContent=item.work.name||'Tò he '+item.id
     const controls=doc.createElement('div');controls.className='tohe-actions'
     const b=doc.createElement('button');b.type='button';b.textContent='Mở';b.setAttribute('aria-label','Mở '+title.textContent);b.onclick=()=>openWork(item.work,item.id)
     const del=doc.createElement('button');del.type='button';del.textContent='Xóa';del.setAttribute('aria-label','Xóa '+title.textContent);del.onclick=()=>{
       if(!win.confirm('Xóa tác phẩm này khỏi giỏ?'))return
       const result=writeShelf(storage,shelf.raw,shelf.works.filter(x=>x.id!==item.id))
       if(result.status!=='ok'){status('Không xóa được. Đọc lại giỏ để kiểm tra thay đổi ở tab khác.');return}
       shelf=result
       if(savedId===item.id){savedId=null;baseline='';update()}
       renderShelf();status('Đã bỏ tác phẩm khỏi giỏ. Bản đang nặn vẫn được giữ nếu bạn đang mở tác phẩm này.')
     }
     controls.append(b,del);card.append(thumb,title,controls);box.append(card)
     shelfImages.add(thumb,()=>{const context=thumb.getContext('2d');if(context)renderWork(context,item.work)})
   }
 }
 function save(asCopy=false){
   if(shelf.status!=='ok'){status('Giỏ chưa đọc được. Hãy đọc lại giỏ; tác phẩm đang nặn không bị mất.');return}
   const next=saveWork(shelf,work,asCopy?null:savedId)
   if(!next){status('Chưa lưu được: giỏ có thể đã đủ 8 tác phẩm hoặc tác phẩm chưa có bột.');return}
   const result=writeShelf(storage,shelf.raw,next.works)
   if(result.status!=='ok'){status(result.status==='conflict'?'Một tab khác vừa đổi giỏ. Đọc lại giỏ rồi bấm lưu. Bản đang nặn vẫn giữ nguyên.':'Không lưu được trên trình duyệt. Bạn có thể tải PNG để giữ hình.');return}
   shelf=result;savedId=next.id;baseline=stable(work);renderShelf();update();status('Đã lưu tò he trên thiết bị này.');song.dong()
 }
 const palette=$('tohe-colors')
 for(const [key,[label,hex]] of Object.entries(PALETTE)){
   const b=doc.createElement('button');b.type='button';b.dataset.color=key;b.setAttribute('aria-pressed',String(key===color))
   const swatch=doc.createElement('i');swatch.setAttribute('aria-hidden','true');swatch.style.setProperty('--bột',hex)
   b.append(swatch,doc.createTextNode(label));palette.append(b)
   b.onclick=()=>chooseColor(key)
 }
 function chooseColor(key){color=key;for(const x of palette.querySelectorAll('button'))x.setAttribute('aria-pressed',String(x.dataset.color===key))}
 for(const b of doc.querySelectorAll('[data-bowl]'))b.onclick=()=>{chooseColor(b.dataset.bowl);addClay()}
 for(const b of $('tohe-toolbar').querySelectorAll('button')){
   b.onclick=()=>{
     tool=b.dataset.tool
     for(const a of $('tohe-toolbar').querySelectorAll('button'))a.setAttribute('aria-pressed',String(a===b))
     $('tohe-gesture').textContent=TOOL_HELP[tool];requestDraw()
   }
 }
 const strength=()=>Number($('tohe-strength').value)/100
 $('tohe-size').oninput=()=>{$('tohe-size-label').textContent=Number($('tohe-size').value)<=40?'Ít':Number($('tohe-size').value)>=68?'Nhiều':'Vừa'}
 $('tohe-strength').oninput=()=>{$('tohe-strength-label').textContent=strength()<=.4?'Nhẹ':strength()>=.8?'Mạnh':'Vừa'}
 function addClay(){
   let x=WIDTH/2,y=HEIGHT/2
   const size=Number($('tohe-size').value)
   for(let i=0;hit(work,x,y)&&i<14;i++){const a=i*2.4,r=80+i*11;x=WIDTH/2+Math.cos(a)*r;y=HEIGHT/2+Math.sin(a)*r}
   const result=addPiece(work,color,x,y,size)
   if(!result){status('Mặt bàn đang giữ tối đa 18 khối.');return}
   const previous=work;work=result.work;push(previous);setSelection(result.id);nhun.roi(result.id);update();status('Đã lấy bột mới. Chọn Nặn / kéo, Vo tròn, Ấn vân tay hoặc Di chuyển / ghép.')
 }
 $('tohe-add').onclick=addClay
 $('tohe-piece-select').onchange=e=>{setSelection(Number(e.target.value)||null);update()}
 $('tohe-recolor').onclick=()=>{if(current()){change(colorPiece(work,selected,color),'Đã đổi màu khối đang chọn.');nhun.nan(selected,.9)}}
 $('tohe-front').onclick=()=>{if(current())change(raisePiece(work,selected),'Đã đưa khối lên trước.')}
 $('tohe-remove').onclick=()=>{if(current()){const next=removePiece(work,selected);selected=null;change(next,'Đã bỏ khối khỏi mặt bàn. Có thể hoàn tác.');}}
 $('tohe-undo').onclick=()=>{if(!undo.length)return;redo.push(work);work=undo.pop();setSelection(current()?.id??work.pieces.at(-1)?.id??null);update();status('Đã hoàn tác.')}
 $('tohe-redo').onclick=()=>{if(!redo.length)return;undo.push(work);work=redo.pop();setSelection(current()?.id??work.pieces.at(-1)?.id??null);update();status('Đã làm lại.')}
 $('tohe-stick').onchange=e=>change({...work,stick:e.target.checked})
 $('tohe-name').oninput=e=>{work={...work,name:e.target.value.slice(0,40)}}
 $('tohe-save').onclick=()=>save(false);$('tohe-copy').onclick=()=>save(true)
 $('tohe-new').onclick=()=>openWork(defaultWork(),null)
 $('tohe-refresh').onclick=()=>{
   shelf=readShelf(storage)
   if(savedId!==null&&!shelf.works.some(w=>w.id===savedId)){savedId=null;baseline=''}
   else if(savedId!==null){baseline=stable(shelf.works.find(w=>w.id===savedId).work)}
   renderShelf();update();status(shelf.status==='ok'?'Đã đọc lại giỏ. Bản đang nặn được giữ nguyên.':'Vẫn chưa đọc được giỏ. Bản đang nặn được giữ nguyên.')
 }
 win.addEventListener('storage',e=>{if(e.key===KEY||e.key===null)status('Giỏ có thể đã đổi ở tab khác. Đọc lại giỏ trước khi lưu.')})
 $('tohe-download').onclick=()=>{
   try{
     const out=doc.createElement('canvas');out.width=WIDTH;out.height=HEIGHT
     const c=out.getContext('2d');if(!c)throw Error('canvas')
     renderWork(c,work,{paper:true})
     out.toBlob(blob=>{
       if(!blob){status('Không tạo được PNG.');return}
       const url=win.URL.createObjectURL(blob),a=doc.createElement('a')
       a.href=url;a.download='to-he-cai-bang.png';doc.body.append(a);a.click();a.remove();win.setTimeout(()=>win.URL.revokeObjectURL(url),1000);status('Đã yêu cầu tải hình tò he PNG.')
     },'image/png')
   }catch{status('Không tạo được hình PNG trên trình duyệt này.')}
 }
 const position=e=>{
   const r=canvas.getBoundingClientRect()
   return {x:(e.clientX-r.left)*WIDTH/r.width,y:(e.clientY-r.top)*HEIGHT/r.height}
 }
 function gesture(a,b,e){
   const p=current();if(!p)return
   const pressure=e?.pointerType==='pen'&&e.pressure>0?(.7+.6*e.pressure):1
   const next=transformPiece(p,tool,a,b,strength()*pressure)
   if(next!==p){work=editPiece(work,p.id,()=>next);requestDraw()}
 }
 canvas.addEventListener('pointerdown',e=>{
   if(stroke||e.button!==0||!e.isPrimary)return
   e.preventDefault();canvas.focus({preventScroll:true});const pos=position(e),p=hit(work,pos.x,pos.y)
   if(!p){setSelection(null);update();status('Chạm khối bột hoặc lấy bột mới để nặn.');return}
   setSelection(p.id);stroke={id:e.pointerId,previous:work,last:pos};try{canvas.setPointerCapture(e.pointerId)}catch{}
   if(tool==='press'){gesture(pos,pos,e);nhun.nan(p.id,.9)}
   if(tool==='move')nhun.nang(p.id)
   update()
 })
 canvas.addEventListener('pointermove',e=>{
   if(!stroke||stroke.id!==e.pointerId)return
   e.preventDefault();const pos=position(e),last=stroke.last
   gesture(last,pos,e);stroke.last=pos
 })
 function finish(e,cancel=false){
   if(!stroke||stroke.id!==e.pointerId)return
   const old=stroke.previous;stroke=null
   const moved=!cancel&&stable(old)!==stable(work)
   if(cancel)work=old;else push(old)
   // Buông tay: khối đang nhấc thì rơi xuống, khối vừa nặn thì rung nhẹ rồi yên.
   if(selected!==null){
     nhun.tha(selected)
     if(moved&&(tool==='shape'||tool==='roll'))nhun.nan(selected,tool==='roll'?1.3:.8)
   }
   update()
 }
 canvas.addEventListener('pointerup',e=>finish(e))
 canvas.addEventListener('pointercancel',e=>finish(e,true))
 canvas.addEventListener('lostpointercapture',e=>finish(e,true))
 canvas.addEventListener('keydown',e=>{
   const p=current();if(!p||stroke)return
   const arrows={ArrowLeft:{x:-1,y:0},ArrowRight:{x:1,y:0},ArrowUp:{x:0,y:-1},ArrowDown:{x:0,y:1}},dir=arrows[e.key]
   if(tool==='press'&&e.key===' '){e.preventDefault();const old=work,c=cursor||{x:p.x,y:p.y};gesture(c,c);push(old);update();return}
   if(!dir)return
   e.preventDefault()
   if(tool==='press'){
     const old=cursor||{x:p.x,y:p.y},next={x:old.x+dir.x*9,y:old.y+dir.y*9}
     if(pointIn(p,next.x,next.y))cursor=next
     requestDraw();return
   }
   const old=work,dist=e.shiftKey&&tool==='shape'?-14:14
   let from={x:p.x,y:p.y},to={x:p.x+dir.x*dist,y:p.y+dir.y*dist}
   if(tool==='shape'){
     const a=Math.atan2(dir.y,dir.x),r=radiusAt(p,a)*.8
     from={x:p.x+dir.x*r,y:p.y+dir.y*r};to={x:from.x+dir.x*dist,y:from.y+dir.y*dist}
   }
   gesture(from,to);push(old);update()
 })
 canvas.addEventListener('focus',requestDraw);canvas.addEventListener('blur',requestDraw)
 doc.addEventListener('bang-theme',requestDraw)
 song=installToHeSong(doc,win,{mau:PALETTE,chonMau:chooseColor,layBot:addClay})
 update();renderShelf();status('Mặt bàn đã sẵn sàng. Lấy bột mới để bắt đầu.')
}
if(typeof document!=='undefined')installToHe()
