import {DEFAULT_MOTIF,motifOf} from './dong-ho-motifs.js'
import {validPigment} from './dong-ho-ink.js'
// Mô phỏng định tính thao tác in mộc bản. Mỗi ô tích mực và lực chà độc lập.
export const WIDTH=720,HEIGHT=540,COLS=24,ROWS=18,CELLS=COLS*ROWS,CELL=30,LIMIT=24,MAX_WORKS=8
export const KEY='cb-dong-ho-v1',MOTIF=DEFAULT_MOTIF
export const PLATES=Object.freeze([
 Object.freeze({id:'vang',label:'Ván vàng',color:'#c9a34f'}),
 Object.freeze({id:'do',label:'Ván đỏ',color:'#ae4c38'}),
 Object.freeze({id:'luc',label:'Ván xanh',color:'#65785a'}),
 Object.freeze({id:'muc',label:'Ván nét đen',color:'#3e3028'})
])
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
const zero=()=>Array(CELLS).fill(0)
const plain=v=>!!v&&typeof v==='object'&&!Array.isArray(v)
const finite=Number.isFinite
const validId=v=>Number.isInteger(v)&&v>=1&&v<=99999
export function defaultSheet(motif=MOTIF){return {name:'',motif:motifOf(motif)?motif:MOTIF,impressions:[],pigment:null,ink:zero(),rub:zero(),dx:0,dy:0,stage:'ink'}}
export const plateOf=sheet=>PLATES[sheet.impressions.length]||null
export function validPalette(v){
 return Array.isArray(v)&&v.length===3&&[0,1,2].every(i=>Object.hasOwn(v,i)&&(v[i]===null||validPigment(PLATES[i].id,v[i])))
}
export function paletteOf(sheet){
 const colors=validPalette(sheet.planned)?[...sheet.planned]:[null,null,null]
 for(let i=0;i<Math.min(3,sheet.impressions.length);i++)colors[i]=sheet.impressions[i].pigment??null
 if(sheet.impressions.length<3)colors[sheet.impressions.length]=sheet.pigment??null
 return colors
}
export function sheetFromTemplate(motif,palette){
 if(!motifOf(motif)||!validPalette(palette))return null
 return {...defaultSheet(motif),planned:[...palette],pigment:palette[0]}
}
export function validCoverage(values){
 if(!Array.isArray(values)||values.length!==CELLS)return false
 for(let i=0;i<CELLS;i++){const v=values[i];if(!Object.hasOwn(values,i)||!Number.isInteger(v)||v<0||v>100)return false}
 return true
}
export function hasCoverage(values){return values.some(v=>v>0)}
export function choosePigment(sheet,pigment){
 const plate=plateOf(sheet)
 if(sheet.stage!=='ink'||!plate||plate.id==='muc'||hasCoverage(sheet.ink))return sheet
 if(pigment!==null&&!validPigment(plate.id,pigment))return sheet
 if(sheet.pigment===pigment)return sheet
 const next={...sheet,pigment}
 if(validPalette(sheet.planned)){next.planned=[...sheet.planned];next.planned[sheet.impressions.length]=pigment}
 return next
}
export function applyBrush(values,x,y,pressure=.6,radius=86){
 if(!validCoverage(values)||![x,y,pressure,radius].every(finite))return values
 if(x<0||x>WIDTH||y<0||y>HEIGHT)return values
 const strength=clamp(pressure,.2,1),r=clamp(radius,32,126)
 const next=[...values]
 for(let j=Math.max(0,Math.floor((y-r)/CELL));j<Math.min(ROWS,Math.ceil((y+r)/CELL));j++){
   for(let i=Math.max(0,Math.floor((x-r)/CELL));i<Math.min(COLS,Math.ceil((x+r)/CELL));i++){
     const d=Math.hypot(x-(i+.5)*CELL,y-(j+.5)*CELL)
     if(d>=r)continue
     // Mực/lực tích dần và đạt bão hòa, không cộng điểm, không mô phỏng số Newton.
     const t=1-d/r,falloff=t*t*(3-2*t),amount=Math.max(1,Math.round(95*strength*falloff))
     const at=j*COLS+i
     next[at]=clamp(next[at]+amount,0,100)
   }
 }
 return next
}
export function brushSheet(sheet,x,y,pressure,radius){
 if(sheet.stage!=='ink'&&sheet.stage!=='rub')return sheet
 const key=sheet.stage
 const v=applyBrush(sheet[key],x,y,pressure,radius)
 return v===sheet[key]?sheet:{...sheet,[key]:v}
}
export function brushLine(sheet,from,to,pressure,radius){
 if(![from.x,from.y,to.x,to.y].every(finite))return sheet
 const distance=Math.hypot(to.x-from.x,to.y-from.y)
 const count=Math.min(160,Math.max(1,Math.ceil(distance/22)))
 for(let i=1;i<=count;i++)sheet=brushSheet(sheet,from.x+(to.x-from.x)*i/count,from.y+(to.y-from.y)*i/count,pressure,radius)
 return sheet
}
export function placePaper(sheet){
 if(sheet.stage!=='ink'||!hasCoverage(sheet.ink)||!plateOf(sheet))return sheet
 return {...sheet,stage:'align',dx:0,dy:0,rub:zero()}
}
export function setRegistration(sheet,dx,dy){
 if(sheet.stage!=='align'||![dx,dy].every(finite))return sheet
 return {...sheet,dx:clamp(Math.round(dx),-LIMIT,LIMIT)||0,dy:clamp(Math.round(dy),-LIMIT,LIMIT)||0}
}
export const startRub=sheet=>sheet.stage==='align'?{...sheet,stage:'rub'}:sheet
export function mirrorCoverage(values){
 if(!validCoverage(values))return null
 return values.map((_,i)=>values[Math.floor(i/COLS)*COLS+COLS-1-i%COLS])
}
export function combineCoverage(ink,rub){
 if(!validCoverage(ink)||!validCoverage(rub))return null
 // Khi bóc giấy và xoay mặt trước lên, hình in đối xứng trái-phải với ván.
 return mirrorCoverage(ink.map((v,i)=>Math.round(v*rub[i]/100)))
}
export function peelPaper(sheet){
 const plate=plateOf(sheet)
 if(sheet.stage!=='rub'||!plate||!hasCoverage(sheet.rub))return sheet
 const coverage=combineCoverage(sheet.ink,sheet.rub)
 if(!coverage)return sheet
 const impression={plate:plate.id,dx:sheet.dx,dy:sheet.dy,coverage}
 if(validPigment(plate.id,sheet.pigment))impression.pigment=sheet.pigment
 const impressions=[...sheet.impressions,impression]
 return {...sheet,impressions,pigment:sheet.planned?.[impressions.length]??null,ink:zero(),rub:zero(),dx:0,dy:0,stage:impressions.length===PLATES.length?'done':'ink'}
}
export function redoPlate(sheet){
 if(sheet.stage==='done'||!plateOf(sheet))return sheet
 return {...sheet,ink:zero(),rub:zero(),dx:0,dy:0,stage:'ink'}
}
export function undoPeel(sheet){
 if(!sheet.impressions.length)return sheet
 const layers=sheet.impressions.slice(0,-1)
 return {...sheet,impressions:layers,pigment:sheet.impressions.at(-1).pigment??null,ink:zero(),rub:zero(),dx:0,dy:0,stage:'ink'}
}
export function validateImpression(item,index){
 if(!plain(item)||item.plate!==PLATES[index]?.id||![item.dx,item.dy].every(v=>Number.isInteger(v)&&Math.abs(v)<=LIMIT)||!validCoverage(item.coverage))return null
  const layer={plate:item.plate,dx:item.dx||0,dy:item.dy||0,coverage:[...item.coverage]}
 if(Object.hasOwn(item,'pigment')){
   if(!validPigment(item.plate,item.pigment))return null
   layer.pigment=item.pigment
 }
 return layer
}
export function validatePrint(p){
 if(!plain(p)||typeof p.name!=='string'||p.name.length>40||!motifOf(p.motif)||!Array.isArray(p.impressions)||p.impressions.length!==PLATES.length)return null
 const impressions=[]
 for(let i=0;i<p.impressions.length;i++){const layer=validateImpression(p.impressions[i],i);if(!layer)return null;impressions.push(layer)}
 return {name:p.name,motif:p.motif,impressions}
}
export function hasCustomPigments(print){return Array.isArray(print?.impressions)&&print.impressions.some(layer=>layer&&typeof layer==='object'&&Object.hasOwn(layer,'pigment'))}
export function finishedPrint(sheet){return sheet.stage==='done'?validatePrint(sheet):null}
export function readShelf(storage){
 if(!storage)return {status:'unavailable',raw:null,works:[]}
 try{
   const raw=storage.getItem(KEY)
   if(raw===null)return {status:'ok',raw,works:[]}
   const invalid={status:'invalid',raw,works:[]}
   if(typeof raw!=='string'||raw.length>100000)return invalid
   let book;try{book=JSON.parse(raw)}catch{return invalid}
   if(!plain(book)||![1,2].includes(book.v)||!Array.isArray(book.works)||book.works.length>MAX_WORKS)return invalid
   const ids=new Set(),works=[]
   for(const item of book.works){if(!plain(item)||!validId(item.id)||ids.has(item.id))return invalid;const print=validatePrint(item.print);if(!print||(book.v===1&&hasCustomPigments(print)))return invalid;ids.add(item.id);works.push({id:item.id,print})}
   return {status:'ok',raw,works}
 }catch{return {status:'unavailable',raw:null,works:[]}}
}
export function savePrint(shelf,print,id=null){
 const p=validatePrint(print)
 if(shelf.status!=='ok'||!p)return null
 if(id!==null){if(!shelf.works.some(x=>x.id===id))return null;return {id,works:shelf.works.map(x=>x.id===id?{id,print:p}:x)}}
 if(shelf.works.length>=MAX_WORKS)return null
 const ids=new Set(shelf.works.map(x=>x.id));let next=1;while(ids.has(next))next++
 return {id:next,works:[...shelf.works,{id:next,print:p}]}
}
export function writeShelf(storage,expected,works){
 if(!storage)return {status:'unavailable'}
 try{
   const current=readShelf(storage)
   if(current.raw!==expected)return {status:'conflict'}
   if(current.status!=='ok')return {status:current.status}
   if(!Array.isArray(works)||works.length>MAX_WORKS)return {status:'invalid'}
   const ids=new Set(),valid=[]
   for(const item of works){
     if(!plain(item)||!validId(item.id)||ids.has(item.id))return {status:'invalid'}
     const print=validatePrint(item.print);if(!print)return {status:'invalid'}
     ids.add(item.id);valid.push({id:item.id,print})
   }
   // v2 is sticky once any custom pigment is saved. A cached older app rejects
   // v2 rather than silently reading a v1 envelope and dropping pigment fields.
   const version=(expected!==null&&JSON.parse(expected).v===2)||valid.some(item=>hasCustomPigments(item.print))?2:1
   const raw=JSON.stringify({v:version,works:valid})
   if(storage.getItem(KEY)!==expected)return {status:'conflict'}
   if(raw.length>100000)return {status:'invalid'}
   storage.setItem(KEY,raw);return storage.getItem(KEY)===raw?{status:'ok',raw,works:valid}:{status:'unavailable'}
 }catch{return {status:'unavailable'}}
}
