import {WIDTH,HEIGHT,COLS,ROWS,CELL,PLATES,mirrorCoverage} from './dong-ho-core.js'
import {motifOf} from './dong-ho-motifs.js'
import {inkFor} from './dong-ho-ink.js'
const TAU=Math.PI*2
let paths
function path(s){if(!paths)paths=new Map();if(!paths.has(s))paths.set(s,new Path2D(s));return paths.get(s)}
function plate(ctx,motif,id,fill=undefined,outline=undefined){
 const design=motifOf(motif)
 if(!design)return
 fill=fill??design.colors[id];outline=outline??fill
 ctx.fillStyle=fill;ctx.strokeStyle=outline;ctx.lineCap='round';ctx.lineJoin='round'
 for(const s of design.fill[id])ctx.fill(path(s))
 ctx.lineWidth=id==='muc'?5:5.8
 for(const s of design.line[id])ctx.stroke(path(s))
 if(id==='muc'){
   for(const {x,y,r,shine} of design.dots){
     ctx.fillStyle=fill;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill()
     if(shine){ctx.beginPath();ctx.arc(x-1.5,y-1.2,1.3,0,TAU);ctx.fillStyle='#efdfa8';ctx.fill()}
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
function maskPlate(ctx,layer,motif){
 const pigment=layer.pigment??null
 const parent=ctx.canvas.ownerDocument||ctx.canvas
 let cache=coverageCache.get(parent);if(!cache){cache=new WeakMap();coverageCache.set(parent,cache)}
 const cached=cache.get(layer.coverage);if(cached&&cached.plate===layer.plate&&cached.motif===motif&&cached.pigment===pigment)return cached.canvas
 const c=makeCanvas(ctx),g=c.getContext('2d'),m=makeCanvas(ctx),mask=m.getContext('2d')
 if(!g||!mask)return null
 // Keep it matte: ink is laid on paper only where both ink and rubbing have acted.
 for(let j=0;j<ROWS;j++)for(let i=0;i<COLS;i++){
   const opacity=layer.coverage[j*COLS+i]/100
   if(opacity){mask.fillStyle='rgba(255,255,255,'+opacity+')';mask.fillRect(i*CELL,j*CELL,CELL,CELL)}
 }
 let source=plateCache.get(parent);if(!source){source=new Map();plateCache.set(parent,source)}
  const cacheKey=motif+':'+layer.plate+':'+(pigment??'default')
 let sourcePlate=source.get(cacheKey)
 if(!sourcePlate){
   sourcePlate=makeCanvas(ctx);const paint=sourcePlate.getContext('2d')
   plate(paint,motif,layer.plate,inkFor(motif,layer.plate,pigment)?.color);source.set(cacheKey,sourcePlate)
 }else{source.delete(cacheKey);source.set(cacheKey,sourcePlate)}
 // Keep the pigment-mask cache bounded even when many motif/color pairs are tried.
 if(source.size>24)source.delete(source.keys().next().value)
 g.drawImage(sourcePlate,0,0)
 g.globalCompositeOperation='destination-in'
 if('filter' in g)g.filter='blur(4px)'
 g.drawImage(m,0,0)
 if('filter' in g)g.filter='none'
 g.globalCompositeOperation='source-over'
 cache.set(layer.coverage,{plate:layer.plate,motif,pigment,canvas:c});return c
}
function renderLayer(ctx,layer,motif){
 const c=maskPlate(ctx,layer,motif)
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
 for(const layer of print.impressions||[])renderLayer(ctx,layer,print.motif)
 ctx.restore()
}
// Small selection thumbnails use the exact plate geometry, not unrelated images.
export function renderMotifPreview(ctx,id,pigments={}){
 const design=motifOf(id)
 if(!design)return
 ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height)
 ctx.save();ctx.scale(ctx.canvas.width/WIDTH,ctx.canvas.height/HEIGHT);paper(ctx)
 for(const {id:plateId} of PLATES){ctx.globalAlpha=plateId==='muc'?.95:.91;plate(ctx,id,plateId,inkFor(id,plateId,pigments[plateId])?.color)}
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
   plate(ctx,sheet.motif,id,'#d4bb83','#d4bb83');ctx.shadowColor='transparent';ctx.shadowBlur=0;ctx.shadowOffsetX=0;ctx.shadowOffsetY=0
   renderLayer(ctx,{plate:id,dx:0,dy:0,coverage:mirrorCoverage(sheet.ink),pigment:sheet.pigment},sheet.motif)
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
