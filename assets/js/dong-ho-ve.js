import {WIDTH,HEIGHT,COLS,ROWS,CELL,PLATES,mirrorCoverage} from './dong-ho-core.js'
/* Họa tiết minh họa mới "Chim bên sen", không sao chép tranh bảo tàng.
   Các nét và mảng dùng chung tọa độ để sai lệch đăng ký hiện ra thật. */
const BIRD='M236 321Q190 305 185 267Q187 232 230 219Q276 202 335 221Q346 171 385 146Q431 118 463 153Q489 183 467 212Q445 239 422 234Q439 302 387 339Q307 391 236 321Z'
const WING='M231 265Q284 230 356 251Q385 265 366 295Q310 346 237 307Q220 288 231 265Z'
const LEAF='M408 389Q471 333 570 370Q527 431 438 421Z'
const LEAF2='M181 408Q113 351 55 389Q83 443 178 436Z'
const PETALS='M188 390Q151 381 134 342Q164 345 192 369Q183 333 206 298Q223 330 218 369Q251 337 281 346Q268 386 225 398Z'
const TAIL='M220 261Q166 205 83 226Q119 261 171 278Q112 260 69 288Q146 325 218 294Z'
const CREST='M383 147Q389 108 406 112Q421 116 414 147Q443 111 458 128Q469 142 444 159Z'
const BEAK='M467 175L514 191L463 208Z'
const SUN='M572 63A38 38 0 1 1 571.9 63Z'
const STEM='M209 390Q196 440 205 472M443 415Q412 452 371 469'
const FEET='M327 349L319 393L291 403M319 393L337 404M361 340L360 386L338 397M360 386L380 398'
const WATER='M54 462Q106 454 162 465M261 458Q299 453 340 462M458 455Q524 449 620 460M83 484Q151 477 202 487M368 487Q445 479 516 487'
const VEINS='M137 410Q156 418 180 430M438 421Q477 394 536 380M211 380L202 335M201 380L161 359M218 383L251 359'
const WINGLINES='M242 273Q286 263 341 266M247 287Q294 287 343 278M262 301Q302 310 336 292'
const DETAILS='M413 172Q429 160 447 167M420 212Q432 218 443 212M90 238Q138 242 184 268M86 289Q134 282 185 292'
const FILL={
 vang:[BIRD,SUN,BEAK],do:[WING,CREST,PETALS],luc:[TAIL,LEAF,LEAF2],muc:[]
}
const LINE={
 vang:[],do:[],luc:[STEM],muc:[BIRD,WING,TAIL,CREST,BEAK,SUN,LEAF,LEAF2,PETALS,STEM,FEET,WATER,VEINS,WINGLINES,DETAILS]
}
const TAU=Math.PI*2
let paths
function path(s){if(!paths)paths=new Map();if(!paths.has(s))paths.set(s,new Path2D(s));return paths.get(s)}
function color(id){return PLATES.find(p=>p.id===id)?.color||'#3e3028'}
function plate(ctx,id,fill=color(id),outline=fill){
 ctx.fillStyle=fill;ctx.strokeStyle=outline;ctx.lineCap='round';ctx.lineJoin='round'
 for(const s of FILL[id])ctx.fill(path(s))
 ctx.lineWidth=id==='muc'?5:5.8
 for(const s of LINE[id])ctx.stroke(path(s))
 if(id==='muc'){
   ctx.beginPath();ctx.arc(436,183,5.7,0,TAU);ctx.fill()
   ctx.beginPath();ctx.arc(434.5,181.8,1.3,0,TAU);ctx.fillStyle='#efdfa8';ctx.fill()
   ctx.fillStyle=fill
   for(const [x,y] of [[570,190],[585,210],[561,226],[116,124],[133,143],[103,152]]){
     ctx.beginPath();ctx.arc(x,y,2.8,0,TAU);ctx.fill()
   }
 }
}
const makeCanvas=ctx=>{
 const doc=ctx.canvas.ownerDocument
 const c=doc?doc.createElement('canvas'):new OffscreenCanvas(WIDTH,HEIGHT)
 c.width=WIDTH;c.height=HEIGHT;return c
}
const patternCache=new WeakMap()
function texture(ctx,kind){
 // deterministic paper/wood grain, shared by work views, no remote textures
 const key=ctx.canvas.ownerDocument||ctx.canvas
 let set=patternCache.get(key)
 if(!set){set={};patternCache.set(key,set)}
 if(set[kind])return set[kind]
 const c=makeCanvas(ctx),g=c.getContext('2d')
 if(!g)return null
 const isWood=kind==='wood'
 g.fillStyle=isWood?'#9e7850':kind==='back'?'#f0e2bf':'#e9d6a6';g.fillRect(0,0,WIDTH,HEIGHT)
 let seed=5811;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 for(let j=0;j<(isWood?280:1100);j++){
   const x=rand()*WIDTH,y=rand()*HEIGHT
   g.fillStyle=isWood?'rgba(67,37,20,.06)':j%3?'rgba(91,62,26,.065)':'rgba(255,255,236,.23)'
   g.fillRect(x,y,isWood?10+rand()*85:1+rand()*5,isWood?.6+rand()*2:.4+rand()*1.3)
 }
 set[kind]=c;return c
}
const coverageCache=new WeakMap()
const plateCache=new WeakMap()
function maskPlate(ctx,layer){
 const parent=ctx.canvas.ownerDocument||ctx.canvas
 let cache=coverageCache.get(parent);if(!cache){cache=new WeakMap();coverageCache.set(parent,cache)}
 const cached=cache.get(layer.coverage);if(cached&&cached.plate===layer.plate)return cached.canvas
 const c=makeCanvas(ctx),g=c.getContext('2d'),m=makeCanvas(ctx),mask=m.getContext('2d')
 if(!g||!mask)return null
 // Keep it matte: ink is laid on paper only where both ink and rubbing have acted.
 for(let j=0;j<ROWS;j++)for(let i=0;i<COLS;i++){
   const opacity=layer.coverage[j*COLS+i]/100
   if(opacity){mask.fillStyle='rgba(255,255,255,'+opacity+')';mask.fillRect(i*CELL,j*CELL,CELL,CELL)}
 }
 let source=plateCache.get(parent);if(!source){source={};plateCache.set(parent,source)}
 let pigment=source[layer.plate]
 if(!pigment){pigment=makeCanvas(ctx);const paint=pigment.getContext('2d');plate(paint,layer.plate);source[layer.plate]=pigment}
 g.drawImage(pigment,0,0)
 g.globalCompositeOperation='destination-in'
 if('filter' in g)g.filter='blur(4px)'
 g.drawImage(m,0,0)
 if('filter' in g)g.filter='none'
 g.globalCompositeOperation='source-over'
 cache.set(layer.coverage,{plate:layer.plate,canvas:c});return c
}
function renderLayer(ctx,layer){
 const c=maskPlate(ctx,layer)
 if(!c)return
 ctx.save();ctx.globalAlpha=layer.plate==='muc'?.95:.91;ctx.drawImage(c,layer.dx,layer.dy);ctx.restore()
}
function paper(ctx,back=false){
 const t=texture(ctx,back?'back':'paper')
 if(t)ctx.drawImage(t,0,0)
 else{ctx.fillStyle='#ead9ae';ctx.fillRect(0,0,WIDTH,HEIGHT)}
 ctx.save();ctx.strokeStyle='rgba(112,76,34,.38)';ctx.lineWidth=1.5;ctx.strokeRect(4,4,WIDTH-8,HEIGHT-8);ctx.restore()
}
export function renderPrint(ctx,print,{paper:showPaper=true}={}){
 ctx.clearRect(0,0,WIDTH,HEIGHT)
 if(showPaper)paper(ctx)
 ctx.save();ctx.beginPath();ctx.rect(5,5,WIDTH-10,HEIGHT-10);ctx.clip()
 for(const layer of print.impressions||[])renderLayer(ctx,layer)
 ctx.restore()
}
function registration(ctx,dx,dy){
 // A paper edge can be displaced; marks remain stationary on the block.
 ctx.save()
 ctx.strokeStyle='#f0dfbc';ctx.lineWidth=2;ctx.setLineDash([5,5]);ctx.strokeRect(30,30,WIDTH-60,HEIGHT-60)
 ctx.setLineDash([]);ctx.strokeStyle='#8c4328';ctx.lineWidth=2
 for(const [x,y] of [[30,30],[WIDTH-30,30],[30,HEIGHT-30],[WIDTH-30,HEIGHT-30]]){
   ctx.beginPath();ctx.moveTo(x-12,y);ctx.lineTo(x+12,y);ctx.moveTo(x,y-12);ctx.lineTo(x,y+12);ctx.stroke()
 }
 ctx.strokeStyle='#214e47';ctx.lineWidth=2.4;ctx.strokeRect(30+dx,30-dy,WIDTH-60,HEIGHT-60)
 ctx.restore()
}
function heat(ctx,values,color){
 for(let j=0;j<ROWS;j++)for(let i=0;i<COLS;i++){
   const v=values[j*COLS+i]/100
   if(!v)continue
   ctx.fillStyle='rgba('+color+','+(v*.28)+')'
   ctx.fillRect(i*CELL,j*CELL,CELL,CELL)
 }
}
export function renderBoard(ctx,sheet,{cursor=null,radius=86}={}){
 ctx.clearRect(0,0,WIDTH,HEIGHT)
 if(sheet.stage==='done'){renderPrint(ctx,sheet);return}
 const id=PLATES[sheet.impressions.length]?.id
 if(!id)return
 if(sheet.stage==='ink'||sheet.stage==='align'){
   const wood=texture(ctx,'wood')
   if(wood)ctx.drawImage(wood,0,0)
   else{ctx.fillStyle='#9e7850';ctx.fillRect(0,0,WIDTH,HEIGHT)}
   ctx.save();ctx.strokeStyle='rgba(50,26,14,.45)';ctx.lineWidth=10;ctx.strokeRect(5,5,WIDTH-10,HEIGHT-10)
   // Raised motif represented in pale carved wood beneath the ink.
   ctx.shadowColor='rgba(57,32,14,.28)';ctx.shadowBlur=3;ctx.shadowOffsetX=2;ctx.shadowOffsetY=3
   ctx.translate(WIDTH,0);ctx.scale(-1,1)
   plate(ctx,id,'#d4bb83','#d4bb83');ctx.shadowColor='transparent';ctx.shadowBlur=0;ctx.shadowOffsetX=0;ctx.shadowOffsetY=0
   renderLayer(ctx,{plate:id,dx:0,dy:0,coverage:mirrorCoverage(sheet.ink)})
   ctx.restore()
   if(sheet.stage==='align'){
     ctx.save();ctx.globalAlpha=.68;ctx.translate(sheet.dx,-sheet.dy);paper(ctx,true);ctx.restore()
     registration(ctx,sheet.dx,sheet.dy)
   }
 }else if(sheet.stage==='rub'){
   const wood=texture(ctx,'wood')
   if(wood)ctx.drawImage(wood,0,0)
   ctx.save();ctx.translate(sheet.dx,-sheet.dy);paper(ctx,true);ctx.restore()
   ctx.save();ctx.beginPath();ctx.rect(sheet.dx,-sheet.dy,WIDTH,HEIGHT);ctx.clip()
   heat(ctx,sheet.rub,'128,77,38');ctx.restore()
 }
 if(cursor&&['ink','rub'].includes(sheet.stage)){
   ctx.save();ctx.lineWidth=2;ctx.setLineDash([6,4]);ctx.strokeStyle=sheet.stage==='ink'?'#e8d7a5':'#7e5835'
   ctx.beginPath();ctx.arc(cursor.x,cursor.y,radius,0,TAU);ctx.stroke();ctx.restore()
 }
}
