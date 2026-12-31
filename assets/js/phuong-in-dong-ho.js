import {shelfThumbnails} from './anh-gio.js'
import {WIDTH,HEIGHT,PLATES,MAX_WORKS,KEY,defaultSheet,paletteOf,sheetFromTemplate,plateOf,hasCoverage,choosePigment,brushSheet,brushLine,placePaper,setRegistration,startRub,peelPaper,redoPlate,undoPeel,finishedPrint,readShelf,savePrint,writeShelf} from './dong-ho-core.js'
import {renderPrint,renderBoard,renderMotifPreview} from './dong-ho-ve.js'
import {MOTIF_IDS,motifOf} from './dong-ho-motifs.js'
import {INK_IDS,inkFor} from './dong-ho-ink.js'
import {bindWorkshopButtons} from './dong-ho-touch.js'
import {printTemplateCode,readPrintTemplate,paletteMap} from './dong-ho-template.js'
import {DRAFT_KEY,readDraft,writeDraft,removeDraft} from './dong-ho-draft.js'
const HELP={
 ink:'Miết ngang, dọc trên phần nổi của ván gỗ để chấm mực. Mực đậm dần theo lực và số lượt chấm.',
 align:'Kéo tờ giấy trên ván hoặc dùng các nút mũi tên để căn dấu. Mép xanh trùng dấu cố định là vị trí giữa.',
 rub:'Chà mặt sau giấy để mực từ ván bám vào giấy. Chỗ chưa chà sẽ ít hoặc không lên màu khi bóc.',
 done:'Đã bóc cả bốn lượt in. Có thể lưu, tải hình hoặc in tờ mới theo ý bạn.'
}
const copy=x=>JSON.parse(JSON.stringify(x)),stable=x=>JSON.stringify(x),clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
export function installDongHo(doc=document,win=window){
 const $=id=>doc.getElementById(id),canvas=$('dh-canvas');if(!canvas)return
 const ctx=canvas.getContext('2d'),preview=$('dh-preview').getContext('2d')
 const inkPreview=$('dh-ink-preview')?.getContext('2d')
 if(!ctx||!preview){$('dh-status').textContent='Trình duyệt chưa hỗ trợ mặt bàn in.';return}
 const bind=bindWorkshopButtons(canvas.closest('main.phuong-in-dong-ho'),win)
 let storage;try{storage=win.localStorage}catch{}
 let draft=readDraft(storage),keepDraft=false,draftNote=''
 let sheet=defaultSheet(),shelf=readShelf(storage),savedId=null,baseline=stable(sheet),stroke=null,cursor={x:WIDTH/2,y:HEIGHT/2},frame=0,shownLayers=null,shownPalette=null
 const hidePorchOffer=()=>{$('dh-porch-offer').hidden=true}
 const status=msg=>$('dh-status').textContent=msg,pressure=()=>Number($('dh-pressure').value)/100,radius=()=>Number($('dh-radius').value)
 const dirty=()=>baseline!==stable(sheet)
 const safeLeave=()=>!dirty()||win.confirm(keepDraft?'Tờ đang in chưa lưu vào giá. Bạn muốn chuyển sang tờ khác và tạm dừng giữ tự động không? Bản phục hồi hiện tại vẫn được giữ.':'Tờ tranh đang in hoặc chưa lưu. Bạn có muốn bỏ bản đang làm không?')
 function renderDraft(){
   const toggle=$('dh-draft-toggle'),resume=$('dh-draft-resume'),forget=$('dh-draft-forget'),summary=$('dh-draft-summary')
   toggle.setAttribute('aria-pressed',String(keepDraft))
   toggle.textContent=keepDraft?'Dừng giữ tự động':'Giữ bản đang in trên thiết bị này'
   toggle.disabled=draft.status==='unavailable'||(!keepDraft&&draft.raw!==null)
   resume.hidden=keepDraft||draft.status!=='ok'||!draft.sheet
   forget.hidden=draft.raw===null||draft.status==='unavailable'
   summary.hidden=!draft.sheet
   if(draft.sheet){
     const label={ink:'chấm mực',align:'căn giấy',rub:'chà giấy',done:'đã bóc đủ'}[draft.sheet.stage]
     summary.textContent=motifOf(draft.sheet.motif).label+' · '+draft.sheet.impressions.length+'/4 lượt · '+label
   }else summary.textContent=''
   const msg=draftNote||(draft.status==='unavailable'?'Trình duyệt không cho lưu bản phục hồi. Bạn vẫn có thể tiếp tục in.':draft.status==='invalid'?'Bản phục hồi không đọc được. Có thể bỏ bản lỗi bằng nút Bỏ bản phục hồi; không tự ghi đè.':keepDraft?'Đang giữ bản đang in sau từng thao tác trên thiết bị này, không lưu vào giá tranh.':draft.sheet?'Có một bản phục hồi trên thiết bị này. Chọn Tiếp tục hoặc Bỏ; bản đang mở chưa bị thay đổi.':'Mặc định tắt. Bật để giữ bản đang in sau từng thao tác, riêng trên trình duyệt này; không tự lưu vào giá tranh.')
   if($('dh-draft-status').textContent!==msg)$('dh-draft-status').textContent=msg
 }
 function suspendDraft(result){
   keepDraft=false;draft=readDraft(storage)
   draftNote=result.status==='conflict'?'Bản phục hồi vừa thay đổi ở tab khác. Đã dừng giữ tự động; tờ đang in vẫn còn trên bàn.':'Không cập nhật được bản phục hồi. Đã dừng giữ tự động; tờ đang in vẫn còn trên bàn.'
   renderDraft()
 }
 function persistDraft(){
   if(keepDraft){
     const result=writeDraft(storage,draft.raw,sheet)
     if(result.status!=='ok'){suspendDraft(result);return}
     draft=result;draftNote=''
   }
   renderDraft()
 }
 // Delete only the recovery record this session still owns. The current
 // drawing is not touched, including on conflict or localStorage denial.
 function clearOwnedDraft(){
   if(draft.raw===null){keepDraft=false;return true}
   const result=removeDraft(storage,draft.raw)
   if(result.status!=='ok'){suspendDraft(result);return false}
   draft=result;keepDraft=false;draftNote='Đã cất bản phục hồi. Tờ tranh trên bàn không bị xóa.';return true
 }
 bind($('dh-draft-toggle'),()=>{
   if(keepDraft){keepDraft=false;draftNote='Đã dừng giữ tự động. Bản phục hồi cuối cùng vẫn còn; chọn Tiếp tục hoặc Bỏ khi muốn.';renderDraft();return}
   const current=readDraft(storage)
   if(current.status!=='ok'||current.raw!==null){draft=current;draftNote='';renderDraft();return}
   draft=current;keepDraft=true;draftNote='';persistDraft()
 })
 bind($('dh-draft-resume'),()=>{
   const current=readDraft(storage)
   if(current.raw!==draft.raw||current.status!=='ok'||!current.sheet){
     draft=current;draftNote='Bản phục hồi vừa thay đổi hoặc không còn. Kiểm tra bản mới trước khi tiếp tục.';renderDraft();return
   }
   if(dirty()&&stable(sheet)!==stable(current.sheet)&&!win.confirm('Tiếp tục bản phục hồi sẽ thay tờ đang làm trên bàn. Bạn có muốn tiếp tục không?'))return
   const latest=readDraft(storage)
   if(latest.raw!==current.raw||latest.status!=='ok'||!latest.sheet){draft=latest;draftNote='Bản phục hồi vừa thay đổi. Chưa tiếp tục bản cũ; hãy kiểm tra bản mới.';renderDraft();return}
   // A recovered draft is always detached from any saved work ID; finishing it
   // saves a new print instead of accidentally overwriting a shelf original.
   hidePorchOffer();sheet=copy(latest.sheet);savedId=null;baseline='';cursor={x:WIDTH/2,y:HEIGHT/2}
   draft=latest;keepDraft=true;draftNote='';update();status('Đã tiếp tục đúng bản phục hồi. Tờ này chưa được lưu vào giá tranh.')
 })
 bind($('dh-draft-forget'),()=>{
   if(draft.raw===null||!win.confirm('Bỏ bản phục hồi trên thiết bị này? Tờ đang mở trên bàn vẫn giữ nguyên.'))return
   clearOwnedDraft();renderDraft()
 })
 function requestDraw(){
   if(frame)return
   frame=win.requestAnimationFrame(()=>{
     frame=0
     renderBoard(ctx,sheet,{cursor:doc.activeElement===canvas&&!stroke?cursor:null,radius:radius()})
     if(shownLayers!==sheet.impressions){renderPrint(preview,sheet);shownLayers=sheet.impressions}
   })
 }
 function signed(x){return x>0?'+'+x:String(x)}
 function update(){
   const stage=sheet.stage,p=plateOf(sheet)
   canvas.dataset.stage=stage;canvas.dataset.motif=sheet.motif
   $('dh-preview').dataset.motif=sheet.motif
   const design=motifOf(sheet.motif)
   $('dh-motif-title').textContent=design.label
   $('dh-motif-description').textContent=design.blurb+' · Họa tiết minh họa, không phải bản sao tranh cổ.'
   for(const b of $('dh-motif-list').querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.motif===sheet.motif))
   // Display the exact inks fixed for completed layers, and the draft choice
   // only for the current plate. Ideal preview is separate from transferred ink.
   const colors=paletteOf(sheet),pigments=paletteMap(colors)
   $('dh-template-code').value=printTemplateCode(sheet.motif,colors)??''
   const signature=stable([sheet.motif,pigments])
   if(inkPreview&&signature!==shownPalette){renderMotifPreview(inkPreview,sheet.motif,pigments);shownPalette=signature}
   const locked=stage!=='ink'||hasCoverage(sheet.ink)
   $('dh-ink-options').hidden=!p||p.id==='muc'
   $('dh-ink-current').textContent=p?p.label+' · '+inkFor(sheet.motif,p.id,sheet.pigment).label:'Màu của bản in đã bóc'
   $('dh-ink-status').textContent=!p?'Màu của bản in đã cố định. In tờ mới để chọn màu khác.':p.id==='muc'?'Bản nét đen được giữ nguyên, không đổi màu.':locked?'Mực đã chấm. Bấm Lau ván, làm lại nếu muốn chọn màu khác cho lượt này.':'Chọn màu trước khi chấm mực. Màu nguyên bản là màu của mẫu đã chọn.'
   canvas.dataset.pigment=sheet.pigment??'default'
   for(const b of $('dh-ink-options').querySelectorAll('button')){
     const id=b.dataset.pigment==='default'?null:b.dataset.pigment
     if(p){const ink=inkFor(sheet.motif,p.id,id);b.querySelector('i').style.setProperty('--dh-ink',ink.color);b.querySelector('span').textContent=id===null?'Nguyên bản':ink.label;b.setAttribute('aria-label',id===null?'Chọn màu nguyên bản':'Chọn mực '+ink.label)}
     b.setAttribute('aria-pressed',String(id===sheet.pigment));b.disabled=!p||p.id==='muc'||locked
   }
   $('dh-help').textContent=HELP[stage]
   $('dh-stage-caption').textContent=stage==='done'?'Tờ tranh đã hoàn tất':p.label+' · '+({ink:'chấm mực lên mặt ván đối xứng',align:'căn giấy vào dấu',rub:'chà mặt sau giấy'})[stage]
   $('dh-impressions').textContent=sheet.impressions.length===0?'Chưa bóc lượt in nào.':sheet.impressions.length===4?'Đã bóc cả bốn lượt in.':'Đã bóc '+sheet.impressions.length+' lượt in; các mảng màu đã hiện trên giấy.'
   for(const [i,li] of [...$('dh-plate-list').children].entries()){
     if(i===sheet.impressions.length)li.setAttribute('aria-current','step')
     else li.removeAttribute('aria-current')
     const plateId=PLATES[i].id,ink=inkFor(sheet.motif,plateId,pigments[plateId])
     li.querySelector('i').style.setProperty('--dh-pigment',ink.color)
     li.querySelector('i').title=ink.label
     li.querySelector('small').textContent=(i<sheet.impressions.length?'Đã bóc':i===sheet.impressions.length?'Đang in':'Chưa in')+(pigments[plateId]?' · '+ink.label:'')
   }
   $('dh-place').hidden=stage!=='ink';$('dh-place').disabled=!hasCoverage(sheet.ink)
   $('dh-rub').hidden=stage!=='align'
   $('dh-peel').hidden=stage!=='rub';$('dh-peel').disabled=!hasCoverage(sheet.rub)
   $('dh-align-controls').hidden=stage!=='align'
   $('dh-offset').textContent='Lệch bản in ngang '+signed(sheet.dx)+' · dọc '+signed(sheet.dy)
   $('dh-reset-plate').disabled=stage==='done'
   $('dh-undo-peel').disabled=!sheet.impressions.length
   $('dh-finish').hidden=stage!=='done'
   $('dh-copy').disabled=savedId===null
   if($('dh-name').value!==sheet.name)$('dh-name').value=sheet.name
   for(const id of ['dh-pressure','dh-radius'])$(id).disabled=!['ink','rub'].includes(stage)
   requestDraw();persistDraft()
 }
 function change(next,msg){if(next===sheet)return;hidePorchOffer();sheet=next;update();if(msg)status(msg)}
 function openSheet(next,id){
   if(stroke||!safeLeave())return false
   if(keepDraft){keepDraft=false;draftNote='Đã tạm dừng giữ tự động khi chuyển tờ. Bản phục hồi của tờ trước vẫn được giữ, không thay bằng tờ mới.'}
   hidePorchOffer();sheet=copy(next);savedId=id;baseline=stable(sheet);cursor={x:WIDTH/2,y:HEIGHT/2};update()
   status(id===null?'Đã đặt ván vàng. Chấm mực lên ván để bắt đầu.':'Đã mở bản in đã lưu trên thiết bị này.')
   return true
 }
 let received=null
 const templateStatus=msg=>$('dh-template-status').textContent=msg
 function clearTemplate(){received=null;$('dh-template-proof').hidden=true;$('dh-template-apply').disabled=true}
 $('dh-template-input').oninput=()=>{clearTemplate();templateStatus('')}
 bind($('dh-template-copy'),async()=>{
   const code=$('dh-template-code').value;if(!code)return
   try{await win.navigator.clipboard.writeText(code);templateStatus('Đã sao chép mã mẫu và màu.')}
   catch{$('dh-template-code').focus();$('dh-template-code').select();templateStatus('Đã chọn mã. Sao chép bằng chức năng của trình duyệt.')}
 })
 bind($('dh-template-check'),()=>{
   clearTemplate();const parsed=readPrintTemplate($('dh-template-input').value)
   if(!parsed){templateStatus('Mã mẫu không hợp lệ. Chưa thay đổi tờ trên bàn.');return}
   received=parsed;const proof=$('dh-template-preview').getContext('2d')
   if(proof)renderMotifPreview(proof,parsed.motif,paletteMap(parsed.palette))
   $('dh-template-caption').textContent=motifOf(parsed.motif).label+' · '+parsed.palette.map((p,i)=>inkFor(parsed.motif,PLATES[i].id,p).label).join(' · ')+' · Nét đen nguyên bản'
   $('dh-template-proof').hidden=false;$('dh-template-apply').disabled=false
   templateStatus('Đã xem mẫu nhận được. Tờ đang in vẫn giữ nguyên.')
 })
 bind($('dh-template-apply'),()=>{
   if(!received||printTemplateCode(received.motif,received.palette)!==$('dh-template-input').value)return
   const next=sheetFromTemplate(received.motif,received.palette)
   if(next&&openSheet(next,null)){templateStatus('Đã đặt tờ mới đúng mẫu và màu nhận được. Bạn vẫn tự chấm mực và in từng ván.');clearTemplate()}
 })
 for(const id of [null,...INK_IDS]){
   const button=doc.createElement('button');button.type='button';button.className='dh-ink-swatch';button.dataset.pigment=id??'default'
   const swatch=doc.createElement('i');swatch.setAttribute('aria-hidden','true')
   const label=doc.createElement('span');button.append(swatch,label)
   bind(button,()=>change(choosePigment(sheet,id),id===null?'Đã chọn màu nguyên bản của mẫu.':'Đã chọn mực cho lượt in này.'))
   $('dh-ink-options').append(button)
 }
 for(const id of MOTIF_IDS){
   const design=motifOf(id),button=doc.createElement('button');button.type='button';button.className='dh-motif-card';button.dataset.motif=id;button.setAttribute('aria-pressed',String(id===sheet.motif))
   button.setAttribute('aria-label','Chọn mẫu '+design.label)
   const thumb=doc.createElement('canvas');thumb.width=240;thumb.height=180;thumb.setAttribute('aria-hidden','true')
   const g=thumb.getContext('2d');if(g)renderMotifPreview(g,id)
   const label=doc.createElement('strong');label.textContent=design.label
   const note=doc.createElement('small');note.textContent=design.blurb
   button.append(thumb,label,note)
   bind(button,()=>{if(sheet.motif!==id)openSheet(defaultSheet(id),null)})
   $('dh-motif-list').append(button)
 }
 for(const p of PLATES){const li=doc.createElement('li'),ink=doc.createElement('i'),name=doc.createElement('span'),line=doc.createElement('small')
   ink.setAttribute('aria-hidden','true');ink.style.setProperty('--dh-pigment',p.color);name.textContent=p.label;line.style.display='block';li.append(ink,name,line);$('dh-plate-list').append(li)
 }
 $('dh-pressure').oninput=()=>{$('dh-pressure-label').textContent=pressure()<=.4?'Nhẹ':pressure()>=.8?'Mạnh':'Vừa';requestDraw()}
 $('dh-radius').oninput=()=>{$('dh-radius-label').textContent=radius()<=54?'Hẹp':radius()>=102?'Rộng':'Vừa';requestDraw()}
 bind($('dh-place'),()=>change(placePaper(sheet),'Đã đặt giấy. Căn dấu trước khi chà.'))
 bind($('dh-rub'),()=>change(startRub(sheet),'Chà mặt sau của tờ giấy rồi bóc để xem mảng màu.'))
 bind($('dh-peel'),()=>{
   const p=plateOf(sheet),next=peelPaper(sheet)
   if(next===sheet)return
   change(next,next.stage==='done'?'Đã bóc bản nét cuối cùng. Tờ tranh của bạn đã hoàn thành.':'Đã bóc '+p.label.toLowerCase()+'. Xem mảng màu vừa in trên tờ tranh bên cạnh, rồi chuẩn bị ván tiếp theo.')
 })
 function align(dir,amount=4){
   const delta={left:[-amount,0],right:[amount,0],up:[0,amount],down:[0,-amount]}[dir]
   if(delta)change(setRegistration(sheet,sheet.dx+delta[0],sheet.dy+delta[1]))
 }
 for(const b of doc.querySelectorAll('[data-align]'))bind(b,()=>align(b.dataset.align))
 bind($('dh-center'),()=>change(setRegistration(sheet,0,0),'Đã căn giấy vào dấu giữa.'))
 bind($('dh-reset-plate'),()=>{if((hasCoverage(sheet.ink)||sheet.stage!=='ink')&&!win.confirm('Lau mực và đặt lại giấy ở lượt in đang làm? Những mảng đã bóc vẫn còn.'))return;change(redoPlate(sheet),'Đã làm lại ván hiện tại.')})
 bind($('dh-undo-peel'),()=>{if(!win.confirm('Bỏ lượt in đã bóc cuối cùng và in lại ván đó?'))return;savedId=null;change(undoPeel(sheet),'Đã trở lại ván trước. Bản lưu cũ (nếu có) vẫn ở giá tranh.')})
 $('dh-name').oninput=e=>{hidePorchOffer();sheet={...sheet,name:e.target.value.slice(0,40)};persistDraft()}
 function position(e){
   const r=canvas.getBoundingClientRect()
   return {x:clamp((e.clientX-r.left)*WIDTH/r.width,0,WIDTH),y:clamp((e.clientY-r.top)*HEIGHT/r.height,0,HEIGHT)}
 }
 const force=e=>pressure()*(e?.pointerType==='pen'&&e.pressure>0?.7+.6*e.pressure:1)
 canvas.addEventListener('pointerdown',e=>{
   if(stroke||sheet.stage==='done'||e.button!==0||!e.isPrimary)return
   // touch-action:none already suppresses scrolling gestures on the worktable.
   // Do not cancel a touch pointerdown: its compatibility click state must not
   // leak into the next button tap. Touch pointers have implicit capture.
   if(e.pointerType!=='touch'){e.preventDefault();canvas.focus({preventScroll:true})}
   const p=position(e);cursor=p;stroke={id:e.pointerId,previous:sheet,last:p,dx:sheet.dx,dy:sheet.dy,origin:p}
   if(e.pointerType!=='touch')try{canvas.setPointerCapture(e.pointerId)}catch{}
   if(sheet.stage!=='align')sheet=brushSheet(sheet,p.x,p.y,force(e),radius())
   requestDraw()
 })
 canvas.addEventListener('pointermove',e=>{
   if(!stroke||stroke.id!==e.pointerId)return
   if(e.pointerType!=='touch')e.preventDefault();const p=position(e);cursor=p
   if(sheet.stage==='align'){
     sheet=setRegistration(sheet,stroke.dx+p.x-stroke.origin.x,stroke.dy-p.y+stroke.origin.y)
   }else sheet=brushLine(sheet,stroke.last,p,force(e),radius())
   stroke.last=p;requestDraw()
 })
 function finish(e,cancel=false){
   if(!stroke||stroke.id!==e.pointerId)return
   if(cancel)sheet=stroke.previous
   stroke=null
   try{if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId)}catch{}
   update()
 }
 canvas.addEventListener('pointerup',e=>finish(e));canvas.addEventListener('pointercancel',e=>finish(e,true));canvas.addEventListener('lostpointercapture',e=>finish(e,true))
 canvas.addEventListener('focus',requestDraw);canvas.addEventListener('blur',requestDraw)
 canvas.addEventListener('keydown',e=>{
   if(stroke||sheet.stage==='done')return
   const dir={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down'}[e.key]
   if(sheet.stage==='align'){if(dir){e.preventDefault();align(dir)}return}
   if(e.key===' '){e.preventDefault();sheet=brushSheet(sheet,cursor.x,cursor.y,pressure(),radius());update();return}
   if(!dir)return
   e.preventDefault();const delta={left:[-24,0],right:[24,0],up:[0,-24],down:[0,24]}[dir]
   const next={x:clamp(cursor.x+delta[0],0,WIDTH),y:clamp(cursor.y+delta[1],0,HEIGHT)}
   if(e.shiftKey){sheet=brushLine(sheet,cursor,next,pressure(),radius());update()}
   cursor=next;requestDraw()
 })
 const shelfImages=shelfThumbnails(win)
 function renderShelf(){
   shelfImages.reset()
   const box=$('dh-gallery');box.replaceChildren()
   $('dh-shelf-count').textContent=shelf.status==='ok'?shelf.works.length+' / '+MAX_WORKS+' bức tranh':'Chưa đọc được giá tranh'
   if(shelf.status!=='ok'||!shelf.works.length){const p=doc.createElement('p');p.className='dh-note';p.textContent=shelf.status==='ok'?'Giá tranh còn trống. Hãy lưu tác phẩm đầu tiên khi muốn.':'Giá tranh chưa đọc được; không ghi đè dữ liệu cũ. Bạn vẫn có thể tải PNG.';box.append(p);return}
   for(const item of shelf.works){
     const card=doc.createElement('article');card.className='dh-card'
     const picture=doc.createElement('canvas');picture.width=WIDTH;picture.height=HEIGHT;picture.setAttribute('role','img');picture.setAttribute('aria-label','Bản in '+(item.print.name||item.id))
     const h=doc.createElement('h3');h.textContent=item.print.name||'Bản in '+item.id
     const label=doc.createElement('small');label.className='dh-motif-label';label.textContent='Mẫu: '+motifOf(item.print.motif).label
     const controls=doc.createElement('div');controls.className='dh-actions'
     const b=doc.createElement('button');b.type='button';b.textContent='Mở';b.setAttribute('aria-label','Mở '+h.textContent);bind(b,()=>openSheet({...defaultSheet(),...item.print,stage:'done'},item.id))
     const del=doc.createElement('button');del.type='button';del.textContent='Xóa';del.setAttribute('aria-label','Xóa '+h.textContent);bind(del,()=>{
       if(!win.confirm('Xóa bản in này khỏi giá tranh?'))return
       const next=writeShelf(storage,shelf.raw,shelf.works.filter(x=>x.id!==item.id))
       if(next.status!=='ok'){status('Không xóa được. Đọc lại giá tranh rồi thử lại.');return}
       hidePorchOffer();shelf=next;if(savedId===item.id){savedId=null;baseline='';update()}renderShelf();status('Đã xóa bản in khỏi giá tranh. Bản đang mở vẫn được giữ.')
     })
     controls.append(b,del);card.append(picture,h,label,controls);box.append(card)
     shelfImages.add(picture,()=>{const c=picture.getContext('2d');if(c)renderPrint(c,item.print)})
   }
 }
 function save(asCopy=false){
   // Lối treo hiên chỉ xuất hiện sau một lần ghi vào giá tranh thành công.
   hidePorchOffer()
   const print=finishedPrint(sheet)
   if(!print){status('Bóc đủ bốn lượt in trước khi lưu.');return}
   if(shelf.status!=='ok'){status('Giá tranh chưa đọc được. Bản đang in được giữ nguyên; bạn có thể tải PNG.');return}
   const saved=savePrint(shelf,print,asCopy?null:savedId)
   if(!saved){status('Giá tranh có thể đã đủ tám bức. Xóa một bản cũ hoặc tải PNG để giữ tác phẩm.');return}
   const next=writeShelf(storage,shelf.raw,saved.works)
   if(next.status!=='ok'){status(next.status==='conflict'?'Giá tranh vừa thay đổi ở tab khác. Đọc lại giá trước khi lưu; bản hiện tại được giữ nguyên.':'Không lưu được trên trình duyệt. Bạn vẫn có thể tải PNG.');return}
   shelf=next;savedId=saved.id;baseline=stable(sheet)
   if(keepDraft)clearOwnedDraft()
   renderShelf();update();status('Đã lưu bản in trên thiết bị này.');$('dh-porch-offer').hidden=false
 }
 bind($('dh-save'),()=>save(false));bind($('dh-copy'),()=>save(true))
 bind($('dh-new'),()=>openSheet(defaultSheet(sheet.motif),null))
 bind($('dh-refresh'),()=>{
   hidePorchOffer();shelf=readShelf(storage)
   if(savedId!==null&&!shelf.works.some(w=>w.id===savedId)){savedId=null;baseline=''}
   else if(savedId!==null){const saved=shelf.works.find(x=>x.id===savedId).print;baseline=stable(finishedPrint(sheet))===stable(saved)?stable(sheet):stable({...defaultSheet(),...saved,stage:'done'})}
   renderShelf();update();status(shelf.status==='ok'?'Đã đọc lại giá tranh, giữ nguyên bản đang mở.':'Vẫn chưa đọc được giá tranh. Bản đang mở được giữ nguyên.')
 })
 win.addEventListener('storage',e=>{
   if(e.key===KEY||e.key===null){hidePorchOffer();status('Giá tranh có thể đã đổi ở tab khác. Đọc lại giá trước khi lưu.')}
   if(e.key===DRAFT_KEY||e.key===null){
     const latest=readDraft(storage)
     if(keepDraft&&latest.raw!==draft.raw){suspendDraft({status:'conflict'});return}
     if(!keepDraft){draft=latest;draftNote='';renderDraft()}
   }
 })
 bind($('dh-download'),()=>{
   const print=finishedPrint(sheet);if(!print)return
   try{
     const c=doc.createElement('canvas');c.width=WIDTH;c.height=HEIGHT;const g=c.getContext('2d')
     if(!g)throw Error('canvas')
     renderPrint(g,print)
     c.toBlob(blob=>{
       if(!blob){status('Không tạo được hình PNG.');return}
       const url=win.URL.createObjectURL(blob),a=doc.createElement('a')
       a.href=url;a.download='tranh-dong-ho-cai-bang.png';doc.body.append(a);a.click();a.remove();win.setTimeout(()=>win.URL.revokeObjectURL(url),1000);status('Đã yêu cầu tải hình PNG.')
     },'image/png')
   }catch{status('Không tạo được hình PNG trên trình duyệt này.')}
 })
 update();renderShelf();status('Đã đặt ván vàng. Chấm mực lên ván để bắt đầu.')
}
if(typeof document!=='undefined')installDongHo()
