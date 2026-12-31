// Xưởng diều: thiết kế và mô phỏng cục bộ, không có điểm hay đồng hồ đếm ngược.
export const STORAGE_KEY='cb-xuong-dieu-v1',MAX_KITES=12
const colors=Object.freeze({red:'#a93e31',mustard:'#dbad4c',indigo:'#354e70',jade:'#4b8572',paper:'#f5dfb4',ink:'#694636'})
const shapes=Object.freeze({diamond:{path:'M0 -72L66 -8L0 72L-66 -8Z',tail:72,label:'Hình thoi'},swallow:{path:'M0 -48Q-53 -77 -86 -36L-63 31L0 10L63 31L86 -36Q53 -77 0 -48Z',tail:10,label:'Cánh én'},delta:{path:'M0 -73L85 46L0 25L-85 46Z',tail:25,label:'Cánh tam giác'}})
const patterns=['plain','halves','chevron','sun'],tails=['bows','ribbon','double','none']
const fields=['name','shape','primary','secondary','pattern','tail']
const validId=id=>typeof id==='string'&&/^dieu-(?:[1-9]|1[0-2])$/.test(id)
const validName=name=>typeof name==='string'&&name.length<=40&&name===name.trim()&&!/[\u0000-\u001f\u007f]/.test(name)
export function defaultKite(){return {id:null,name:'',shape:'diamond',primary:'red',secondary:'mustard',pattern:'halves',tail:'bows'}}
export function validateKite(value,saved=false){
 if(!value||typeof value!=='object'||Array.isArray(value)||!(saved?validId(value.id):value.id===null||validId(value.id))||!validName(value.name)||typeof value.shape!=='string'||typeof value.primary!=='string'||typeof value.secondary!=='string'||!Object.hasOwn(shapes,value.shape)||!Object.hasOwn(colors,value.primary)||!Object.hasOwn(colors,value.secondary)||!patterns.includes(value.pattern)||!tails.includes(value.tail))return null
 return Object.fromEntries(['id',...fields].map(key=>[key,value[key]]))
}
// CD1 is a permanent, fixed-order format. It contains five preset indexes only.
// The two decimal check digits detect ordinary copying mistakes, not identity/authenticity.
const SHARE_FIELDS=Object.freeze(['shape','primary','secondary','pattern','tail'])
const SHARE_PRESETS=Object.freeze([
 Object.freeze(['diamond','swallow','delta']),
 Object.freeze(['red','mustard','indigo','jade','paper','ink']),
 Object.freeze(['red','mustard','indigo','jade','paper','ink']),
 Object.freeze(['plain','halves','chevron','sun']),
 Object.freeze(['bows','ribbon','double','none'])
])
const shareCheck=digits=>String([...digits].reduce((sum,digit)=>(sum*17+Number(digit)+1)%97,1)).padStart(2,'0')
export function encodeKiteDesign(value){
 if(!value||typeof value!=='object'||Array.isArray(value))return null
 const indexes=SHARE_FIELDS.map((key,index)=>Object.hasOwn(value,key)?SHARE_PRESETS[index].indexOf(value[key]):-1)
 if(indexes.some(index=>index<0))return null
 const digits=indexes.join('')
 return 'CD1-'+digits+'-'+shareCheck(digits)
}
export function decodeKiteDesign(raw){
 if(typeof raw!=='string'||raw.length>64)return null
 const code=raw.replace(/^[ \t\r\n]+|[ \t\r\n]+$/g,'')
 const match=/^CD1-([0-9]{5})-([0-9]{2})$/.exec(code)
 if(!match||shareCheck(match[1])!==match[2])return null
 const selected=[...match[1]].map((digit,index)=>SHARE_PRESETS[index][Number(digit)])
 if(selected.some(value=>value===undefined))return null
 const design=validateKite({id:null,name:'',...Object.fromEntries(SHARE_FIELDS.map((key,index)=>[key,selected[index]]))})
 return design&&encodeKiteDesign(design)===code?design:null
}
export function validateShelf(value){
 if(!value||value.v!==1||!Array.isArray(value.kites)||value.kites.length>MAX_KITES)return null
 const kites=value.kites.map(k=>validateKite(k,true))
 if(kites.some(k=>!k)||new Set(kites.map(k=>k.id)).size!==kites.length||!(value.selectedId===null||kites.some(k=>k.id===value.selectedId))||(!kites.length&&value.selectedId!==null))return null
 return {v:1,kites,selectedId:value.selectedId}
}
const emptyShelf=()=>({v:1,kites:[],selectedId:null})
export function readShelf(storage){
 try{
  const raw=storage.getItem(STORAGE_KEY)
  if(raw===null)return {book:emptyShelf(),status:'ok',raw}
  if(typeof raw!=='string'||raw.length>20000)return {book:emptyShelf(),status:'invalid',raw}
  let book
  try{book=validateShelf(JSON.parse(raw))}catch{}
  return book?{book,status:'ok',raw}:{book:emptyShelf(),status:'invalid',raw}
 }catch{return {book:emptyShelf(),status:'unavailable',raw:null}}
}
export function writeShelf(storage,book,expectedRaw){
 const valid=validateShelf(book)
 if(!valid)return {status:'invalid'}
 try{
  // Không ghi đè dữ liệu hỏng hoặc bản đã đổi ở tab khác mà mình chưa đọc.
  const prior=readShelf(storage)
  if(prior.status!=='ok')return {status:prior.status}
  if(prior.raw!==expectedRaw)return {status:'conflict'}
  const raw=JSON.stringify(valid)
  storage.setItem(STORAGE_KEY,raw)
  if(storage.getItem(STORAGE_KEY)!==raw)return {status:'unavailable'}
  return {status:'ok',raw,book:valid}
 }catch{return {status:'unavailable'}}
}
export function saveKite(book,draft){
 book=validateShelf(book);draft=validateKite(draft)
 if(!book||!draft)return null
 const kites=book.kites.slice(),index=kites.findIndex(k=>k.id===draft.id)
 if(index<0){
  if(draft.id!==null||kites.length>=MAX_KITES)return null
  const id=Array.from({length:MAX_KITES},(_,i)=>'dieu-'+(i+1)).find(id=>!kites.some(k=>k.id===id))
  draft={...draft,id};kites.push(draft)
 }else kites[index]=draft
 return {v:1,kites,selectedId:draft.id}
}
export function removeKite(book,id){
 book=validateShelf(book)
 if(!book||!book.kites.some(k=>k.id===id))return null
 const kites=book.kites.filter(k=>k.id!==id)
 return {v:1,kites,selectedId:book.selectedId===id?(kites[0]?.id??null):book.selectedId}
}
// The exact same data-driven SVG description is used in the workshop and field.
export function kiteDrawing(value){
 const kite=validateKite(value)
 if(!kite)return null
 const shape=shapes[kite.shape],a=colors[kite.primary],b=colors[kite.secondary],y=shape.tail
 const parts=[]
 if(kite.pattern==='halves')parts.push({tag:'path',d:'M0 -100H100V100H0Z',fill:b})
 if(kite.pattern==='chevron')parts.push({tag:'path',d:'M-100 -42L0 10L100 -42V-10L0 42L-100 -10Z M-100 35L0 87L100 35V62L0 114L-100 62Z',fill:b})
 if(kite.pattern==='sun')parts.push({tag:'circle',cx:0,cy:-7,r:29,fill:b},{tag:'circle',cx:0,cy:-7,r:20,fill:a})
 const tail=[]
 if(kite.tail==='bows'||kite.tail==='ribbon'){
  tail.push({tag:'path',d:`M0 ${y}Q-23 ${y+25} 2 ${y+45}T0 ${y+96}`,fill:'none',stroke:b,'stroke-width':kite.tail==='ribbon'?7:3,'stroke-linecap':'round'})
  if(kite.tail==='bows')for(const [x,dy] of [[-8,24],[2,51],[5,78]])tail.push({tag:'path',d:`M${x} ${y+dy}l-14 -8v16l14 -8 14 -8v16Z`,fill:b,stroke:'#68422e','stroke-width':.75})
 }
 if(kite.tail==='double')for(const side of [-1,1])tail.push({tag:'path',d:`M0 ${y}Q${side*21} ${y+27} ${side*13} ${y+48}T${side*22} ${y+88}`,fill:'none',stroke:side===1?a:b,'stroke-width':5,'stroke-linecap':'round'})
 return {body:shape.path,fill:a,parts,tail,tailAnchor:y,label:shape.label}
}
const SVG='http://www.w3.org/2000/svg'
function svgNode(doc,tag,attrs={}){const node=doc.createElementNS(SVG,tag);for(const [k,v] of Object.entries(attrs))node.setAttribute(k,String(v));return node}
// Cùng một bộ nét in cho bàn làm diều, bản nhận, ngoài đồng và thiệp.
function inkLines(body){
 const stroke=(d,color,width,opacity)=>({tag:'path',d,fill:'none',stroke:color,'stroke-width':width,'stroke-opacity':opacity,'stroke-linecap':'round'})
 return [
  stroke(body,'#572d17',12,.42),stroke(body,'#ffe4a2',8,.92),stroke(body,'#4b2617',5,.73),
  stroke('M-88 -8Q0 -18 88 -8M0 -86V80','#56371d',2.8,.7),
  stroke('M-88 -9Q0 -19 88 -9M-.7 -84V80','#f8d791',1,.95),
  stroke('M-82 -36L0 -13L82 -36M-70 47L0 -13L70 47','#fff0b6',1.2,.42),
  stroke('M-6 -17L6 -10M-6 -10L6 -17M-3 -9H3M-3 -18H3','#442414',1.5,.95),
  stroke('M-5 -16L5 -11M-5 -11L5 -16','#ffde96',.8,1)
 ]
}
export function renderKite(target,kite){
 const draw=kiteDrawing(kite)
 if(!draw)return false
 const doc=target.ownerDocument,clipId='kite-clip-'+target.id
 const defs=svgNode(doc,'defs'),clip=svgNode(doc,'clipPath',{id:clipId})
 clip.append(svgNode(doc,'path',{d:draw.body}));defs.append(clip)
 const skin=svgNode(doc,'g',{'clip-path':`url(#${clipId})`})
 skin.append(svgNode(doc,'path',{d:draw.body,fill:draw.fill}))
 for(const {tag,...attrs} of draw.parts)skin.append(svgNode(doc,tag,attrs))
 const details=svgNode(doc,'g',{'clip-path':`url(#${clipId})`})
 details.append(...inkLines(draw.body).map(({tag,...attrs})=>svgNode(doc,tag,attrs)))
 const outline=svgNode(doc,'path',{d:draw.body,fill:'none',stroke:'#68422e','stroke-width':2.5,'stroke-linejoin':'round'})
 const tail=svgNode(doc,'g',{'data-tail-anchor':draw.tailAnchor})
 tail.append(...draw.tail.map(({tag,...attrs})=>svgNode(doc,tag,attrs)))
 target.replaceChildren(defs,tail,skin,details,outline)
 return true
}
// Thiệp diều: chỉ lấy thiết kế đã mã hóa, không đọc tên/mã lưu/dữ liệu giỏ.
export const KITE_CARD_WIDTH=1200,KITE_CARD_HEIGHT=800
const escapeXml=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]))
const cardAttrs=new Set(['d','fill','stroke','stroke-width','stroke-linecap','stroke-linejoin','stroke-opacity','cx','cy','r'])
function cardNode({tag,...attrs}){
 if(!['path','circle'].includes(tag)||Object.keys(attrs).some(key=>!cardAttrs.has(key)))return ''
 return '<'+tag+Object.entries(attrs).map(([key,value])=>' '+key+'="'+escapeXml(value)+'"').join('')+'/>'
}
export function kiteCardSvg(value){
 const code=encodeKiteDesign(value),design=decodeKiteDesign(code),draw=design&&kiteDrawing(design)
 if(!draw)return null
 const body=escapeXml(draw.body),fill=escapeXml(draw.fill),label=escapeXml(code)
 const parts=draw.parts.map(cardNode).join(''),tail=draw.tail.map(cardNode).join('')
 return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800" viewBox="0 0 1200 800" role="img" aria-labelledby="card-title card-desc">
<title id="card-title">Thiệp diều · Cái Bang Channel</title><desc id="card-desc">Thiệp mẫu diều và mã ${label} để bạn tự nhập vào Xưởng diều.</desc>
<defs><linearGradient id="card-paper" x2="0" y2="1"><stop stop-color="#f9f0d9"/><stop offset="1" stop-color="#e8d5ac"/></linearGradient><linearGradient id="card-sky" x2="0" y2="1"><stop stop-color="#c8d6d0"/><stop offset="1" stop-color="#f7dfae"/></linearGradient><clipPath id="card-field-clip"><rect x="72" y="162" width="516" height="505" rx="4"/></clipPath><clipPath id="card-kite-clip"><path d="${body}"/></clipPath></defs>
<rect width="1200" height="800" fill="url(#card-paper)"/><rect x="24" y="24" width="1152" height="752" rx="3" fill="none" stroke="#76502e" stroke-width="2"/><rect x="33" y="33" width="1134" height="734" rx="2" fill="none" stroke="#ac8858"/>
<g fill="#402c20"><text x="72" y="77" font-family="Arial,sans-serif" font-size="19" letter-spacing="3">CÁI BANG CHANNEL  ·  HỘI LÀNG</text><text x="68" y="137" font-family="Georgia,serif" font-size="64" font-weight="700">Thiệp diều</text></g>
<path d="M641 125H1128" stroke="#a58150" stroke-width="1"/><g transform="translate(1082 56)"><rect width="46" height="46" rx="1" fill="#9d3d2e" transform="rotate(5 23 23)"/><rect x="4" y="4" width="38" height="38" fill="none" stroke="#f4dfb9" transform="rotate(5 23 23)"/><text x="23" y="19" text-anchor="middle" fill="#fff0d0" font-family="Georgia,serif" font-size="12" font-weight="700">Cái</text><text x="23" y="33" text-anchor="middle" fill="#fff0d0" font-family="Georgia,serif" font-size="12" font-weight="700">Bang</text></g>
<g clip-path="url(#card-field-clip)"><rect x="72" y="162" width="516" height="505" fill="url(#card-sky)"/><circle cx="495" cy="239" r="43" fill="#f6dfa8"/><path d="M72 382Q130 305 218 373T368 359Q455 287 588 385V667H72Z" fill="#899e88"/><path d="M72 445Q161 379 275 432T454 417Q522 376 588 426V667H72Z" fill="#6f8a69"/><path d="M72 500Q188 453 319 504T588 482V667H72Z" fill="#bba963"/><path d="M72 551Q190 518 326 558T588 544M72 611Q214 571 357 615T588 604" fill="none" stroke="#897b47" stroke-width="2" opacity=".65"/><path d="M330 300Q367 429 494 650" fill="none" stroke="#59462d" stroke-width="2" opacity=".75"/>
<g id="kite-card-design" transform="translate(330 300) scale(1.7)"><g data-tail-anchor="${draw.tailAnchor}">${tail}</g><g clip-path="url(#card-kite-clip)"><path d="${body}" fill="${fill}"/>${parts}</g><g clip-path="url(#card-kite-clip)">${inkLines(draw.body).map(cardNode).join("")}</g><path d="${body}" fill="none" stroke="#68422e" stroke-width="2.5" stroke-linejoin="round"/></g></g>
<rect x="72" y="162" width="516" height="505" rx="4" fill="none" stroke="#88633c" stroke-width="2"/>
<g fill="#402c20"><text x="640" y="196" font-family="Georgia,serif" font-size="31" font-weight="700">Một cánh diều,</text><text x="640" y="234" font-family="Georgia,serif" font-size="31" font-weight="700">một khoảng trời.</text><path d="M640 262H1128" stroke="#b48b57" stroke-width="1"/>
<text x="640" y="303" font-family="Arial,sans-serif" font-size="17" letter-spacing="3" font-weight="700">MÃ MẪU DIỀU</text><rect x="640" y="323" width="488" height="91" rx="3" fill="#f8edcf" stroke="#987040" stroke-width="1.5"/><text id="kite-card-code" x="884" y="379" text-anchor="middle" font-family="monospace" font-size="43" letter-spacing="1.2" font-weight="700">${label}</text>
<text x="640" y="461" font-family="Arial,sans-serif" font-size="20" font-weight="700">Thử thả chiếc diều này</text><text x="640" y="497" font-family="Arial,sans-serif" font-size="19">1. Mở Hội làng → Xưởng diều.</text><text x="640" y="531" font-family="Arial,sans-serif" font-size="19">2. Chọn Nhận mẫu từ bạn.</text><text x="640" y="565" font-family="Arial,sans-serif" font-size="19">3. Dán mã, xem mẫu và thả thử.</text><text x="640" y="618" font-family="Arial,sans-serif" font-size="16" fill="#705132">Chỉ chia sẻ thiết kế, không kèm tên hay dữ liệu giỏ.</text></g>
<path d="M72 694H1128" stroke="#a58150" stroke-width="1"/><text x="72" y="731" font-family="Georgia,serif" font-size="23" fill="#6f482b">Hẹn gặp nhau ở cánh đồng Hội làng.</text><text x="1128" y="729" text-anchor="end" font-family="Arial,sans-serif" font-size="16" letter-spacing="2" fill="#76502e">XƯỞNG DIỀU</text>
</svg>`
}
// Local conversion only. Never assert that a file was written: an anchor click
// requests a download, which the browser is free to block or route elsewhere.
function cardDeadline(win,work){
 return new Promise(resolve=>{
  let finished=false,timer
  const done=result=>{if(finished)return;finished=true;if(timer!==undefined)win.clearTimeout(timer);resolve(result)}
  timer=win.setTimeout(()=>done(null),5000)
  try{work(done)}catch{done(null)}
 })
}
async function cardPng(svgBlob,doc,win){
 let url
 try{
  const canvas=doc.createElement('canvas');canvas.width=KITE_CARD_WIDTH;canvas.height=KITE_CARD_HEIGHT
  const ctx=canvas.getContext?.('2d')
  if(!ctx||typeof canvas.toBlob!=='function'||typeof win.Image!=='function')return null
  url=win.URL.createObjectURL(svgBlob)
  const image=new win.Image()
  const loaded=await cardDeadline(win,done=>{image.onload=()=>done(true);image.onerror=()=>done(null);image.src=url})
  image.onload=image.onerror=null
  if(!loaded)return null
  ctx.drawImage(image,0,0,KITE_CARD_WIDTH,KITE_CARD_HEIGHT)
  const png=await cardDeadline(win,done=>canvas.toBlob(done,'image/png'))
  return png&&png.type==='image/png'&&png.size>0?png:null
 }catch{return null}
 finally{if(url)try{win.URL.revokeObjectURL(url)}catch{}}
}
function requestCardDownload(blob,filename,doc,win){
 let url,anchor,requested=false
 const revoke=()=>{if(url)try{win.URL.revokeObjectURL(url)}catch{}}
 try{
  anchor=doc.createElement('a')
  if(!('download' in anchor))return false
  url=win.URL.createObjectURL(blob);anchor.href=url;anchor.download=filename;anchor.hidden=true
  doc.body.append(anchor);anchor.click();requested=true;return true
 }catch{return false}
 finally{
  try{anchor?.remove()}catch{}
  if(requested){try{win.setTimeout(revoke,1000)}catch{revoke()}}else revoke()
 }
}
function cardSource(value,win){
 const code=encodeKiteDesign(value),design=decodeKiteDesign(code),svg=design&&kiteCardSvg(design)
 if(!svg||!code)return null
 return {blob:new win.Blob([svg],{type:'image/svg+xml;charset=utf-8'}),filename:'thiep-dieu-'+code}
}
export function downloadKiteCardSvg(value,{doc=globalThis.document,win=globalThis.window}={}){
 try{
  const source=cardSource(value,win);if(!source)return {status:'invalid'}
  const filename=source.filename+'.svg'
  return requestCardDownload(source.blob,filename,doc,win)?{status:'svg',filename}:{status:'unavailable'}
 }catch{return {status:'unavailable'}}
}
export async function downloadKiteCard(value,{doc=globalThis.document,win=globalThis.window}={}){
 try{
  const source=cardSource(value,win);if(!source)return {status:'invalid'}
  const png=await cardPng(source.blob,doc,win)
  const filename=source.filename+(png?'.png':'.svg')
  return requestCardDownload(png||source.blob,filename,doc,win)?{status:png?'png':'svg',filename}:{status:'unavailable'}
 }catch{return {status:'unavailable'}}
}
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v))
const bounded=(v,min,max,fallback)=>Number.isFinite(v)?clamp(Math.round(v),min,max):fallback
export function initialWind(storage,night=false,now=Date.now()){
 try{
  const manual=storage.getItem(night?'bang-weather-night':'bang-weather')
  if(manual==='wind')return {strength:3,source:'Cảnh gió bạn đã chọn; vẫn là gió mô phỏng.'}
  if(manual==='rain'||manual==='fog')return {strength:1,source:'Cảnh trời bạn đã chọn; vẫn là gió mô phỏng.'}
  if(manual&&manual!=='auto')return {strength:2,source:'Gió mô phỏng, không phải gió thực tế.'}
  const data=JSON.parse(storage.getItem('cb-binh-long'))
  if(data&&Number.isFinite(data.time)&&now>=data.time&&now-data.time<1800000&&['wind','rain','fog','clear','cloud'].includes(data.mode))return {strength:data.mode==='wind'?3:['rain','fog'].includes(data.mode)?1:2,source:'Gợi ý từ cảnh thời tiết đã lưu; đây vẫn là gió mô phỏng.'}
 }catch{}
 return {strength:2,source:'Gió mô phỏng, không phải gió thực tế.'}
}
export function initialFlight(wind=2,dir=1){return {line:45,steer:0,wind:bounded(wind,1,3,2),dir:dir===-1?-1:1,status:'flying'}}
export function flightAction(state,action,value){
 if(action==='reset')return initialFlight(state.wind,state.dir)
 if(state.status!=='flying')return state
 if(action==='land')return {...state,status:'landing'}
 if(action==='line')return {...state,line:bounded(value,10,100,state.line)}
 if(action==='steer')return {...state,steer:bounded(value,-100,100,state.steer)}
 if(action==='wind')return {...state,wind:bounded(value,1,3,state.wind)}
 if(action==='dir')return {...state,dir:value===-1?-1:value===1?1:state.dir}
 return state
}

// Mô hình 2D định tính (m, s, N), không phải dự báo khí động học đã đo thực tế.
export const PHYSICS_DT=1/120
const AIR=1.2,G=9.81,MAX_FRAME=.1
const kiteAero={diamond:{mass:.11,area:.40,lift:.94,drag:.29},swallow:{mass:.12,area:.45,lift:1.02,drag:.26},delta:{mass:.10,area:.50,lift:.92,drag:.24}}
const tailAero={none:{mass:0,damping:.10,rotation:1.1},bows:{mass:.025,damping:.36,rotation:2.8},ribbon:{mass:.035,damping:.48,rotation:3.7},double:{mass:.045,damping:.64,rotation:4.8}}
export function kitePhysicsParameters(kite){
 const valid=validateKite(kite)
 if(!valid)return null
 const body=kiteAero[valid.shape],tail=tailAero[valid.tail]
 return {...body,mass:body.mass+tail.mass,tailMass:tail.mass,drag:body.drag+tail.mass*1.5,damping:tail.damping,rotation:tail.rotation}
}
const lineLength=line=>3+clamp(line,10,100)*.25
export function initialPhysics(kite,controls){
 if(!kitePhysicsParameters(kite))return null
 return {x:0,z:.35,vx:0,vz:1.1,length:lineLength(controls.line),tension:0,angle:0,angularVelocity:0,tailAngle:0,tailVelocity:0,time:0,status:'flying',windSpeed:0,windDirection:controls.dir}
}
// Một bước luôn là 1/120 giây. Lực cản và nâng theo gió tương đối, trọng lực
// không biến mất khi dây chùng. Chiều dài dây thay đổi với tốc độ có giới hạn.
export function stepPhysics(p,c,a){
 if(p.status==='landed')return p
 const dt=PHYSICS_DT,landing=c.status==='landing'||p.status==='landing',time=p.time+dt
 const desiredLength=landing?.8:lineLength(c.line),rateLimit=landing?4.5:2.6
 const length=p.length+clamp(desiredLength-p.length,-rateLimit*dt,rateLimit*dt),rate=(length-p.length)/dt
 const windSpeed=clamp([0,3.2,4.8,6.4][c.wind]+.28*Math.sin(time*.9)+.17*Math.sin(time*2.1+.3),.5,7.2)
 const ux=c.dir*windSpeed-p.vx,uz=-p.vz,speed=Math.hypot(ux,uz),steer=landing?0:c.steer/100
 const pressure=.5*AIR*speed*speed*a.area
 const lift=pressure*(landing?.025:a.lift*(1-.16*Math.abs(steer))),drag=pressure*(landing?a.drag+.15:a.drag)
 const inv=speed>1e-6?1/speed:0,sign=ux<0?-1:1
 let ax=(drag*ux*inv-lift*uz*inv*sign+lift*steer*.48)/a.mass-a.damping*p.vx
 let az=(drag*uz*inv+lift*Math.abs(ux)*inv)/a.mass-G-a.damping*p.vz
 // Bounded virtual forces keep the simple model stable even under extreme input.
 const accel=Math.hypot(ax,az);if(accel>65){ax*=65/accel;az*=65/accel}
 let vx=p.vx+ax*dt,vz=p.vz+az*dt
 const velocity=Math.hypot(vx,vz);if(velocity>13){vx*=13/velocity;vz*=13/velocity}
 let x=p.x+vx*dt,z=p.z+vz*dt
 if(z<0){z=0;vz=Math.max(0,vz);vx*=Math.exp(-5*dt)}
 // Căng dây một chiều: dây chỉ kéo vào khi chạm giới hạn, không đẩy khi chùng.
 // Vận tốc hướng ra không thể vượt tốc độ nhả dây; thu dây kéo vào đúng tốc độ.
 let tension=0,dist=Math.hypot(x,z)
 if(dist>0&&dist>=length-1e-8){
  const nx=x/dist,nz=z/dist
  if(dist>length){x=nx*length;z=nz*length}
  const radial=vx*nx+vz*nz,excess=radial-rate
  if(excess>0){vx-=excess*nx;vz-=excess*nz;tension=a.mass*excess/dt}
 }
 // Mô hình lắc theo hướng kéo và luồng gió; đuôi tăng giảm chấn của góc xoay.
 const goal=landing?0:clamp(steer*28+c.dir*(windSpeed-3)*3+vx*2.2,-43,43)
 let angularVelocity=clamp(p.angularVelocity+((goal-p.angle)*11-a.rotation*p.angularVelocity)*dt,-100,100)
 let angle=clamp(p.angle+angularVelocity*dt,-45,45)
 if(Math.abs(angle)===45&&angle*angularVelocity>0)angularVelocity=0
 // Đuôi giấy mềm trễ hơn thân diều, rủ theo trọng lực và lệch theo gió tương đối.
 const tailGoal=landing?0:clamp(-ux*3.3-vx*.8-angle*.55,-45,45)
 const tailSpring=9/(1+a.tailMass*12),tailDamp=2.2+a.damping*2.5
 let tailVelocity=clamp(p.tailVelocity+((tailGoal-p.tailAngle)*tailSpring-tailDamp*p.tailVelocity)*dt,-90,90)
 let tailAngle=clamp(p.tailAngle+tailVelocity*dt,-45,45)
 if(Math.abs(tailAngle)===45&&tailAngle*tailVelocity>0)tailVelocity=0
 let status=landing?'landing':'flying'
 if(landing&&z<.025&&length<=.801){status='landed';z=0;x=0;vx=vz=0;angle=angularVelocity=tailAngle=tailVelocity=tension=0}
 return {x,z,vx,vz,length,tension,angle,angularVelocity,tailAngle,tailVelocity,time,status,windSpeed,windDirection:c.dir}
}
export function advancePhysics(physics,controls,params,accumulator,elapsed){
 let pending=clamp(Number.isFinite(accumulator)?accumulator:0,0,PHYSICS_DT)+clamp(Number.isFinite(elapsed)?elapsed:0,0,MAX_FRAME),steps=0
 while(pending+1e-10>=PHYSICS_DT&&steps<12&&physics.status!=='landed'){
  physics=stepPhysics(physics,controls,params);pending-=PHYSICS_DT;steps++
 }
 return {physics,accumulator:physics.status==='landed'?0:clamp(pending,0,PHYSICS_DT),steps}
}
// Cảnh tĩnh khi giảm chuyển động: tiến mô hình bằng cùng bước thời gian,
// không chạy vòng nền, cho thấy một tư thế sau khi gió/dây đã ổn định.
export function settlePhysics(physics,controls,params){
 const limit=controls.status==='landing'?12*120:5*120
 for(let i=0;i<limit&&physics.status!=='landed';i++)physics=stepPhysics(physics,controls,params)
 return physics
}
export function physicsPose(p){
 const distance=Math.hypot(p.x,p.z),slack=Math.max(0,p.length-distance)
 return {x:400+p.x*9,y:360-p.z*8.5,angle:p.angle,tailAngle:p.tailAngle,altitude:p.z,tension:p.tension,slack,sag:clamp(slack*5.5,0,55)}
}
// Chiếu dây minh họa theo độ dài còn chùng. Đường thẳng khi dây đã căng;
// đường cong bậc hai khi chùng, khớp chiều dài ước tính trong giới hạn khung.
// Không thêm lực hoặc thay đổi mô hình 2D bên trên.
const ROPE_ANCHOR=Object.freeze({x:400,y:360}),ROPE_BOUNDS=Object.freeze({left:20,right:780,top:12,bottom:424})
function ropeArcLength(start,end,control){
 let px=start.x,py=start.y,total=0
 for(let i=1;i<=16;i++){
  const t=i/16,u=1-t,x=u*u*start.x+2*u*t*control.x+t*t*end.x,y=u*u*start.y+2*u*t*control.y+t*t*end.y
  total+=Math.hypot(x-px,y-py);px=x;py=y
 }
 return total
}
export function tetherFeedback(physics){
 if(!physics||![physics.x,physics.z,physics.length,physics.tension].every(Number.isFinite)||physics.length<0)return null
 const start=ROPE_ANCHOR,end={x:400+physics.x*9,y:360-physics.z*8.5},direction=physics.windDirection===-1?-1:1
 const dx=end.x-start.x,dy=end.y-start.y,direct=Math.hypot(dx,dy),distance=Math.hypot(physics.x,physics.z)
 if(physics.z<0||physics.length>28.000001||distance>physics.length+1e-6)return null
 const slack=Math.max(0,physics.length-distance),landed=physics.status==='landed',straight=landed||slack<=.02
 // Chỉ báo tương đối, không phải phần trăm sức chịu lực của dây thật.
 const force=straight&&!landed?Math.max(0,physics.tension):0
 const load=Math.round(100*force/(force+4)),state=landed?'landed':!straight?'slack':force>.1?'taut':'near'
 const targetLength=direct+(landed?0:slack*8.5)
 let control=null,renderedLength=direct,path=`M400 360L${end.x.toFixed(2)} ${end.y.toFixed(2)}`
 if(!straight){
  // Vector pháp tuyến hướng xuống do trọng lực. Khi dây gần thẳng đứng,
  // nhánh võng ngang theo hướng gió đang mô phỏng (không phải lựa chọn đang chờ).
  let nx,ny
  if(direct<1){nx=direction*.6;ny=.8}
  else{
   nx=-dy/direct;ny=dx/direct
   if(ny<0){nx=-nx;ny=-ny}
   // Blend continuously into a wind/downward bow near vertical; no side flip.
   const gravityWeight=clamp(Math.abs(dx)/direct*2,0,1)
   nx=nx*gravityWeight+direction*.6*(1-gravityWeight);ny=ny*gravityWeight+.8*(1-gravityWeight)
   const normalLength=Math.hypot(nx,ny);nx/=normalLength;ny/=normalLength
  }
  const mid={x:(start.x+end.x)/2,y:(start.y+end.y)/2}
  const xLimit=nx>1e-6?(ROPE_BOUNDS.right-mid.x)/nx:nx<-1e-6?(ROPE_BOUNDS.left-mid.x)/nx:Infinity
  const yLimit=ny>1e-6?(ROPE_BOUNDS.bottom-mid.y)/ny:ny<-1e-6?(ROPE_BOUNDS.top-mid.y)/ny:Infinity
  const point=amount=>({x:mid.x+nx*amount,y:mid.y+ny*amount})
  let lo=0,hi=Math.max(0,Math.min(110,xLimit,yLimit))
  const maxLength=ropeArcLength(start,end,point(hi))
  if(maxLength>targetLength){for(let i=0;i<12;i++){const m=(lo+hi)/2;if(ropeArcLength(start,end,point(m))<targetLength)lo=m;else hi=m}}
  control=point(hi);renderedLength=ropeArcLength(start,end,control)
  path=`M400 360Q${control.x.toFixed(2)} ${control.y.toFixed(2)} ${end.x.toFixed(2)} ${end.y.toFixed(2)}`
 }
 return {path,control,end,distance,slack,force,load,state,straight,direct,targetLength,renderedLength,width:1.4+load*.008}
}
function displayName(kite){return kite.name||'Diều không tên'}

export function installWorkshop(doc=document,win=window){
 const root=doc.querySelector('.xuong-dieu');if(!root)return
 const get=id=>doc.getElementById(id),workshop=get('kite-workshop'),flight=get('kite-flight')
 let storage;try{storage=win.localStorage}catch{}
 let loaded=readShelf(storage),book=loaded.book,draft={...(book.kites.find(k=>k.id===book.selectedId)||defaultKite())},dirty=false
 let imported=null,remixParent=null
 const sharePanel=get('kite-share-panel'),receivePanel=get('kite-receive-panel'),shareCode=get('kite-share-code'),importCode=get('kite-import-code'),importResult=get('kite-import-result')
 const fieldsMap=Object.fromEntries(fields.map(key=>[key,get('kite-'+key)])),saved=get('kite-saved'),info=get('kite-status')
 const statuses={invalid:'Giỏ diều có dữ liệu không hợp lệ; chưa ghi đè. Bạn vẫn có thể làm và thả diều.',unavailable:'Trình duyệt chưa cho phép lưu. Bạn vẫn có thể làm và thả diều.',conflict:'Giỏ diều vừa thay đổi ở một tab khác. Hãy tải lại trang trước khi lưu tiếp.'}
 const setStatus=text=>{info.textContent=text}
 function reflectShelf(){
  const first=doc.createElement('option');first.value='';first.textContent=book.kites.length?'— Diều mới —':'Chưa có diều đã lưu'
  saved.replaceChildren(first,...book.kites.map((k,index)=>{const option=doc.createElement('option');option.value=k.id;option.textContent=(index+1)+'. '+displayName(k)+' · '+shapes[k.shape].label;return option}))
  saved.value=draft.id??'';get('kite-count').textContent=book.kites.length+'/'+MAX_KITES+' chiếc'+(book.kites.length===MAX_KITES?' · Giỏ đầy, xóa một chiếc để thêm diều mới.':'')
  saved.disabled=!!remixParent;get('kite-new').disabled=!!remixParent
  get('kite-delete').disabled=!!remixParent||loaded.status!=='ok'||!draft.id||!book.kites.some(k=>k.id===draft.id)
  get('kite-remix-back').hidden=!remixParent;get('kite-remix-note').hidden=!remixParent
  get('kite-import-remix').disabled=!!remixParent
  get('kite-save').disabled=loaded.status!=='ok'||(!draft.id&&book.kites.length>=MAX_KITES)
 }
 function reflectDraft(updateInputs=true){
  if(updateInputs)for(const key of fields)fieldsMap[key].value=draft[key]
  renderKite(get('kite-preview'),draft)
  get('kite-preview-caption').textContent=displayName(draft)+' · '+shapes[draft.shape].label
  reflectShelf()
  if(!sharePanel.hidden)refreshShareCode()
 }
 function refreshShareCode(){
  const next=encodeKiteDesign(draft)||''
  if(shareCode.value!==next){shareCode.value=next;get('kite-share-status').textContent='';get('kite-card-status').textContent='';get('kite-card-svg').hidden=true}
 }
 function showSharePanel(which){
  sharePanel.hidden=which!=='share';receivePanel.hidden=which!=='receive'
  get('kite-share-open').setAttribute('aria-expanded',String(!sharePanel.hidden));get('kite-receive-open').setAttribute('aria-expanded',String(!receivePanel.hidden))
  if(which==='share'){refreshShareCode();shareCode.focus()}
  if(which==='receive')importCode.focus()
 }
 function clearImport(){
  imported=null;importResult.hidden=true;get('kite-import-preview').replaceChildren();get('kite-import-status').textContent=''
 }
 function confirmDirty(){return !dirty||win.confirm('Bản chỉnh sửa chưa được lưu. Bỏ thay đổi này?')}
 function persist(next){
  const result=writeShelf(storage,next,loaded.raw)
  if(result.status!=='ok'){
   loaded={...loaded,status:result.status};setStatus(statuses[result.status]||statuses.invalid);reflectShelf();return false
  }
  loaded=result;book=result.book;return true
 }
 function choose(id){
  if(remixParent)return
  if(!confirmDirty()){saved.value=draft.id??'';return}
  const next=id?book.kites.find(k=>k.id===id):defaultKite();if(!next)return
  if(loaded.status==='ok'&&book.selectedId!==(next.id??null)&&!persist({...book,selectedId:next.id??null}))return
  draft={...next};dirty=false;reflectDraft();setStatus(loaded.status==='ok'?'':statuses[loaded.status])
 }
 for(const key of fields){fieldsMap[key].addEventListener(key==='name'?'input':'change',()=>{
  const value=key==='name'?fieldsMap[key].value.replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,40):fieldsMap[key].value
  const candidate=validateKite({...draft,[key]:value})
  if(!candidate)return
  if(candidate[key]!==draft[key])dirty=true
  draft=candidate;reflectDraft(false);setStatus(loaded.status==='ok'?'Bản xem trước đã cập nhật · Chưa lưu thay đổi.':statuses[loaded.status])
 })}
 saved.addEventListener('change',()=>choose(saved.value))
 get('kite-new').addEventListener('click',()=>choose(''))
 get('kite-save').addEventListener('click',()=>{
  const next=saveKite(book,draft)
  if(!next){setStatus('Giỏ đã đủ 12 chiếc. Xóa một chiếc cũ để lưu thêm.');return}
  if(!persist(next))return
  draft={...book.kites.find(k=>k.id===book.selectedId)};dirty=false;reflectDraft();setStatus('Đã lưu '+displayName(draft)+' trên trình duyệt này.')
 })
 get('kite-delete').addEventListener('click',()=>{
  if(remixParent)return
  const prior=book.kites.find(k=>k.id===draft.id),next=prior&&removeKite(book,prior.id)
  if(!next||!win.confirm('Xóa '+displayName(prior)+' khỏi giỏ diều?'))return
  if(!persist(next))return
  draft={...(book.kites.find(k=>k.id===book.selectedId)||defaultKite())};dirty=false;reflectDraft();setStatus('Đã xóa chiếc diều đã chọn.')
 })
 win.addEventListener('storage',event=>{
  if(event.key!==null&&event.key!==STORAGE_KEY)return
  const next=readShelf(storage)
  if(next.raw===loaded.raw&&next.status===loaded.status)return
  if(dirty||remixParent||!flight.hidden){loaded={...loaded,status:'conflict'};reflectShelf();setStatus(statuses.conflict);return}
  loaded=next;book=next.book;draft={...(book.kites.find(k=>k.id===book.selectedId)||defaultKite())};reflectDraft();setStatus(next.status==='ok'?'Giỏ diều đã cập nhật.':statuses[next.status])
 })
 const controlIds=['flight-line','flight-steer','flight-wind','flight-wind-dir','flight-reel-in','flight-reel-out','flight-left','flight-right','flight-land']
 let state,flightDesign,params,physics,frame=0,last=0,accumulator=0,paused=false,lastMetrics=-1,flightReturn='kite-heading'
 const reduced=win.matchMedia('(prefers-reduced-motion: reduce)')
 function staticMotion(){return reduced.matches||doc.documentElement.classList.contains('still')||typeof win.requestAnimationFrame!=='function'}
 function stopFrame(){if(frame){win.cancelAnimationFrame?.(frame);frame=0}last=0;accumulator=0}
 function drawPose(force=false){
  const {x,y,angle,tailAngle,altitude}=physicsPose(physics),tether=tetherFeedback(physics)
  if(!tether)return
  get('flight-kite').setAttribute('transform',`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${angle.toFixed(2)}) scale(.46)`)
  const tail=get('flight-kite').querySelector?.('[data-tail-anchor]')
  if(tail)tail.setAttribute('transform',`rotate(${tailAngle.toFixed(2)} 0 ${tail.getAttribute('data-tail-anchor')})`)
  get('flight-wind-arrow').setAttribute('transform',`translate(70 40) scale(${physics.windDirection*(.8+physics.windSpeed*.07)} 1)`)
  get('flight-string').setAttribute('d',tether.path)
  get('flight-string').setAttribute('visibility',physics.status==='landed'?'hidden':'visible')
  get('flight-string').setAttribute('stroke-width',String(tether.width))
  if(force||physics.time-lastMetrics>=.25){
   const length=physics.length.toFixed(1),height=altitude.toFixed(1),wind=physics.windDirection<0?'trái':'phải'
   const tetherText={landed:'Đã hạ diều · không kéo dây',slack:'Dây chùng · dư '+tether.slack.toFixed(2)+' m',near:'Dây gần căng · lực kéo rất nhẹ',taut:'Dây căng · đang kéo'}[tether.state]
   get('flight-metrics').textContent=physics.status==='landed'?'Diều đã xuống đất.':`Cao ${height} m · Dây thực ${length} m · Gió ${physics.windSpeed.toFixed(1)} m/s sang ${wind}`
   get('flight-tether-state').textContent=tetherText
   get('flight-load').value=tether.load;get('flight-load').setAttribute('aria-valuetext',`${tether.load} trên 100, mức lực kéo mô phỏng tương đối`);get('flight-load-value').textContent=tether.load+'/100'
   get('flight-scene').setAttribute('aria-label',displayName(flightDesign)+' · '+get('flight-metrics').textContent+' · '+tetherText+' · Các số đo mô phỏng')
   lastMetrics=physics.time
  }
 }
 function animation(now){
  frame=0
  if(flight.hidden||doc.hidden||paused||staticMotion()){last=0;accumulator=0;return}
  const elapsed=last?(now-last)/1000:1/60;last=now
  const result=advancePhysics(physics,state,params,accumulator,elapsed)
  physics=result.physics;accumulator=result.accumulator
  drawPose()
  if(physics.status==='landed'){state={...state,status:'landed'};stopFrame();drawPose(true);reflectFlight(false);return}
  frame=win.requestAnimationFrame(animation)
 }
 function runMotion(){
  if(doc.hidden||flight.hidden||paused){stopFrame();drawPose(true);return}
  if(staticMotion()){
   stopFrame();physics=settlePhysics(physics,state,params)
   if(physics.status==='landed')state={...state,status:'landed'}
   drawPose(true);return
  }
  drawPose(true)
  if(!frame&&physics.status!=='landed')frame=win.requestAnimationFrame(animation)
 }
 function reflectFlight(update=true){
  if(update)runMotion()
  const landed=state.status==='landed',landing=state.status==='landing'
  for(const id of controlIds)get(id).disabled=landed||landing
  get('flight-pause').disabled=landed;get('flight-pause').textContent=paused?'Tiếp tục':'Tạm dừng';get('flight-pause').setAttribute('aria-pressed',String(paused))
  get('flight-line').value=String(state.line);get('flight-steer').value=String(state.steer);get('flight-wind').value=String(state.wind);get('flight-wind-dir').value=String(state.dir)
  const targetText=lineLength(state.line).toFixed(1)+' m',steerText=state.steer===0?'Giữa':(state.steer<0?'Trái ':'Phải ')+Math.abs(state.steer)+'%'
  get('flight-line-value').textContent=targetText;get('flight-line').setAttribute('aria-valuetext',targetText+' mục tiêu');get('flight-steer-value').textContent=steerText;get('flight-steer').setAttribute('aria-valuetext',steerText)
  get('flight-feedback').textContent=landed?'Diều đã hạ xuống. Bạn có thể thả lại hoặc về xưởng.':paused?'Đã tạm dừng mô phỏng. Thiết lập mới sẽ áp dụng khi tiếp tục.':landing?'Đang thu dây và hạ diều…':`Đang thả · Đã chọn gió ${['','nhẹ','vừa','mạnh'][state.wind]} sang ${state.dir===1?'phải':'trái'}`
 }
 function act(action,value){
  if(!state)return
  state=flightAction(state,action,value)
  if(action==='reset'){paused=false;stopFrame();physics=airborne();lastMetrics=-1}
  if(action==='land'){paused=false;stopFrame()}
  reflectFlight()
 }
 // Vào cảnh khi diều vừa đón gió, dây còn chùng nhẹ trước khi căng.
 function airborne(){
  const start=initialPhysics(flightDesign,state)
  return {...start,x:state.dir*.76*start.length,z:.6*start.length}
 }
 function launchDesign(design,received=false){
  const valid=validateKite(design);if(!valid)return
  flightReturn=received?'kite-import-fly':'kite-heading'
  flightDesign={...valid};renderKite(get('flight-kite'),flightDesign);get('flight-name').textContent=received?'Mẫu diều nhận được · Đang thả thử':displayName(flightDesign)+' · Diều do bạn làm'
  const wind=initialWind(storage,doc.documentElement.classList.contains('night'));get('flight-wind-source').textContent=wind.source
  state=initialFlight(wind.strength);params=kitePhysicsParameters(flightDesign);physics=airborne();paused=false;lastMetrics=-1;stopFrame();workshop.hidden=true;flight.hidden=false;reflectFlight();get('flight-heading').focus()
 }
 get('kite-launch').addEventListener('click',()=>launchDesign(draft))
 get('kite-share-open').addEventListener('click',()=>showSharePanel(sharePanel.hidden?'share':null))
 get('kite-receive-open').addEventListener('click',()=>showSharePanel(receivePanel.hidden?'receive':null))
 get('kite-card-download').addEventListener('click',async()=>{
  const button=get('kite-card-download'),fallback=get('kite-card-svg'),status=get('kite-card-status'),snapshot={...draft}
  button.disabled=true;fallback.disabled=true;status.textContent='Đang tạo thiệp diều…'
  try{
   const result=await downloadKiteCard(snapshot,{doc,win})
   status.textContent=result.status==='png'?'Thiệp PNG đã được tạo. Trình duyệt đã nhận yêu cầu tải.':result.status==='svg'?'Không chuyển được PNG. Trình duyệt đã nhận yêu cầu tải bản SVG.':'Chưa thể yêu cầu tải thiệp. Bạn có thể thử bản SVG hoặc chép mã.'
   if(encodeKiteDesign(draft)!==encodeKiteDesign(snapshot)&&['png','svg'].includes(result.status))status.textContent+=' Thiệp dùng mẫu lúc bạn bấm tải.'
   fallback.hidden=false
  }finally{button.disabled=false;fallback.disabled=false}
 })
 get('kite-card-svg').addEventListener('click',()=>{
  const result=downloadKiteCardSvg(draft,{doc,win})
  get('kite-card-status').textContent=result.status==='svg'?'Trình duyệt đã nhận yêu cầu tải bản SVG của mẫu hiện tại.':'Chưa thể yêu cầu tải thiệp. Mã mẫu vẫn có thể chép.'
 })
 get('kite-share-copy').addEventListener('click',async()=>{
  const code=shareCode.value;if(!code)return
  try{
   await win.navigator.clipboard.writeText(code)
   if(shareCode.value===code&&!sharePanel.hidden)get('kite-share-status').textContent='Đã chép mã. Bạn tự chọn người để gửi.'
  }catch{
   if(shareCode.value!==code||sharePanel.hidden)return
   shareCode.focus();shareCode.select()
   get('kite-share-status').textContent='Hãy sao chép mã đã chọn bằng bàn phím hoặc menu sao chép của thiết bị.'
  }
 })
 importCode.addEventListener('input',clearImport)
 get('kite-import-check').addEventListener('click',()=>{
  clearImport()
  const candidate=decodeKiteDesign(importCode.value)
  if(!candidate){get('kite-import-status').textContent=importCode.value.length>64?'Mã quá dài. Hãy dán đúng mã CD1 gồm 12 ký tự. Mẫu đang làm không thay đổi.':'Mã không hợp lệ. Hãy kiểm tra lại mã CD1 nhận được. Mẫu đang làm không thay đổi.';return}
  imported=candidate;renderKite(get('kite-import-preview'),imported);get('kite-import-caption').textContent=shapes[imported.shape].label+' · Mẫu nhận được'
  importResult.hidden=false;get('kite-import-remix').disabled=!!remixParent
  get('kite-import-status').textContent=remixParent?'Mẫu hợp lệ. Bạn có thể thả thử, hoặc quay lại mẫu trước khi tạo bản phối khác.':'Mẫu hợp lệ. Chưa lưu gì vào giỏ diều của bạn.'
 })
 function acceptedImport(){
  if(!imported||importResult.hidden)return null
  const checked=decodeKiteDesign(importCode.value)
  if(!checked||encodeKiteDesign(checked)!==encodeKiteDesign(imported)){clearImport();get('kite-import-status').textContent='Mã đã đổi. Hãy xem lại mẫu trước khi thả hoặc phối.';return null}
  return imported
 }
 get('kite-import-fly').addEventListener('click',()=>{const accepted=acceptedImport();if(accepted)launchDesign(accepted,true)})
 get('kite-import-remix').addEventListener('click',()=>{
  const accepted=acceptedImport();if(!accepted||remixParent)return
  remixParent={draft:{...draft},dirty};draft={...accepted};dirty=true;showSharePanel(null);reflectDraft()
  setStatus('Đây là bản phối mới, chưa lưu. Mẫu trước được giữ tạm trong phiên này.'+(loaded.status==='ok'?'':' '+statuses[loaded.status]));get('kite-heading').focus()
 })
 get('kite-remix-back').addEventListener('click',()=>{
  if(!remixParent||!confirmDirty())return
  const prior=remixParent;remixParent=null;draft=prior.draft;dirty=prior.dirty;reflectDraft()
  setStatus(loaded.status==='ok'?'Đã về mẫu trước.'+(dirty?' Mẫu này còn thay đổi chưa lưu.':''):statuses[loaded.status]);get('kite-heading').focus()
 })
 for(const key of ['line','steer','wind','dir']){
  const el=get('flight-'+(key==='dir'?'wind-dir':key));el.addEventListener(key==='line'||key==='steer'?'input':'change',()=>{if(key==='wind'||key==='dir')get('flight-wind-source').textContent='Gió mô phỏng do bạn chọn.';act(key,Number(el.value))})
 }
 for(const [id,action,delta] of [['flight-reel-in','line',-10],['flight-reel-out','line',10],['flight-left','steer',-15],['flight-right','steer',15]])get(id).addEventListener('click',()=>act(action,state[action]+delta))
 get('flight-land').addEventListener('click',()=>act('land'))
 get('flight-reset').addEventListener('click',()=>act('reset'))
 get('flight-pause').addEventListener('click',()=>{if(!state||state.status==='landed')return;paused=!paused;stopFrame();reflectFlight()})
 get('flight-edit').addEventListener('click',()=>{stopFrame();flight.hidden=true;workshop.hidden=false;get(flightReturn).focus()})
 get('flight-scene').addEventListener('pointerup',event=>{if(!state||state.status!=='flying'||!event.isPrimary||event.button!==0)return;const r=event.currentTarget.getBoundingClientRect();if(r.width>0)act('steer',(event.clientX-r.left)/r.width*200-100)})
 function finishMotion(){if(!state||flight.hidden)return;stopFrame();reflectFlight()}
 reduced.addEventListener?.('change',finishMotion);doc.addEventListener('visibilitychange',finishMotion);win.addEventListener('pagehide',stopFrame);win.addEventListener('pageshow',finishMotion)
 reflectDraft();if(loaded.status!=='ok')setStatus(statuses[loaded.status])
}
if(typeof document!=='undefined')installWorkshop()
