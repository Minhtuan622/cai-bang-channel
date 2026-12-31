import {test} from 'node:test'
import assert from 'node:assert/strict'
import {INKS,INK_IDS,validPigment,inkFor} from '../assets/js/dong-ho-ink.js'
import {MOTIF_IDS,motifOf} from '../assets/js/dong-ho-motifs.js'
import {KEY,CELLS,PLATES,defaultSheet,choosePigment,brushSheet,placePaper,startRub,peelPaper,redoPlate,undoPeel,finishedPrint,validatePrint,readShelf,savePrint,writeShelf} from '../assets/js/dong-ho-core.js'
import {PORCH_PRINT_KEY,PORCH_PRINT_KEY_V2,porchPrintSnapshot,readPorchPrint,writePorchPrint} from '../assets/js/goc-hoi-dong-ho.js'
const plateIds=PLATES.map(p=>p.id)
const storage=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)}}
function finishPlate(s){
 s=brushSheet(s,240,240,.8,100);s=placePaper(s);s=startRub(s);s=brushSheet(s,240,240,.8,100)
 return peelPaper(s)
}
function print(motif,selected=[]){
 let sheet=defaultSheet(motif)
 for(let i=0;i<4;i++){if(selected[i])sheet=choosePigment(sheet,selected[i]);sheet=finishPlate(sheet)}
 return finishedPrint(sheet)
}
test('Curated ink palette is allowlisted, immutable, distinct colors; black never customized',()=>{
 assert.equal(INK_IDS.length,8);assert.ok(Object.isFrozen(INKS))
 assert.equal(new Set(INK_IDS.map(id=>INKS[id].color)).size,8)
 for(const id of INK_IDS){
   assert.ok(/^[\da-f]{6}$/i.test(INKS[id].color.slice(1)));assert.ok(Object.isFrozen(INKS[id]))
   for(const p of plateIds.slice(0,3))assert.equal(validPigment(p,id),true)
   assert.equal(validPigment('muc',id),false)
 }
 for(const id of ['red','url(evil)','constructor','__proto__',null,['cham']])assert.equal(validPigment('vang',id),false)
 for(const motif of MOTIF_IDS)for(const plate of plateIds){
   assert.equal(inkFor(motif,plate).color,motifOf(motif).colors[plate])
   assert.equal(inkFor(motif,plate,'cham').color,plate==='muc'?motifOf(motif).colors[plate]:INKS.cham.color)
 }
})
test('Choice can change before inking, is locked after touching ink, and retained on wash',()=>{
 let s=defaultSheet('ca-rong')
 assert.equal(s.pigment,null)
 s=choosePigment(s,'son-gach');assert.equal(s.pigment,'son-gach')
 s=choosePigment(s,null);assert.equal(s.pigment,null)
 s=choosePigment(s,'cham');assert.equal(s.pigment,'cham')
 s=brushSheet(s,200,220,.8,86);assert.equal(choosePigment(s,'xanh-lam'),s)
 s=placePaper(s);assert.equal(choosePigment(s,null),s)
 s=startRub(s);assert.equal(choosePigment(s,'tim-man'),s)
 s=redoPlate(s);assert.equal(s.pigment,'cham');assert.equal(s.stage,'ink');assert.ok(s.ink.every(x=>x===0))
 s=choosePigment(s,'tim-man');assert.equal(s.pigment,'tim-man')
})
test('Each peel captures only selected pigment; subsequent plates cannot recolor earlier impressions; undo restores last ink',()=>{
 let s=defaultSheet('chim-sen')
 s=finishPlate(choosePigment(s,'cham'))
 assert.equal(s.impressions[0].pigment,'cham');assert.equal(s.pigment,null)
 s=finishPlate(choosePigment(s,'xanh-reu'))
 assert.equal(s.impressions[0].pigment,'cham');assert.equal(s.impressions[1].pigment,'xanh-reu')
 s=undoPeel(s);assert.equal(s.pigment,'xanh-reu');assert.equal(s.impressions.length,1)
 s=finishPlate(s);s=finishPlate(s)
 assert.equal(s.impressions[1].pigment,'xanh-reu');assert.equal(Object.hasOwn(s.impressions[2],'pigment'),false)
 assert.equal(choosePigment(s,'hong-dat'),s,'black cannot change')
 s=finishPlate(s);const p=finishedPrint(s)
 assert.equal(Object.hasOwn(p.impressions[3],'pigment'),false)
 assert.deepEqual(p.impressions.map(x=>x.plate),plateIds)
 assert.equal(defaultSheet('chim-sen').pigment,null)
})
test('Valid pigments preserve exact coverage/offset and survive v1 shelf + private porch',()=>{
 const a=print('ca-rong'),b=print('ca-rong',['cham','xanh-lam','tim-man'])
 assert.deepEqual(a.impressions.map(x=>x.coverage),b.impressions.map(x=>x.coverage))
 assert.deepEqual(a.impressions.map(x=>[x.dx,x.dy]),b.impressions.map(x=>[x.dx,x.dy]))
 assert.deepEqual(b.impressions.map(x=>x.pigment),['cham','xanh-lam','tim-man',undefined])
 assert.deepEqual(validatePrint(b),b)
 const s=storage(),old=JSON.stringify({v:1,works:[{id:1,print:a}]});s.setItem(KEY,old)
 const shelf=readShelf(s);assert.equal(shelf.raw,old);assert.deepEqual(shelf.works[0].print,a)
 const next=savePrint(shelf,{...b,name:'Tên riêng'}),written=writeShelf(s,shelf.raw,next.works)
 assert.equal(written.status,'ok');assert.equal(JSON.parse(written.raw).v,2);assert.deepEqual(readShelf(s).works[0].print,a)
 assert.deepEqual(readShelf(s).works[1].print.impressions,b.impressions)
 const porch=porchPrintSnapshot({...b,name:'Tên riêng',id:123});assert.equal(porch.name,'');assert.equal(porch.id,undefined);assert.deepEqual(porch.impressions,b.impressions)
 const oldPorch=porchPrintSnapshot(a);assert.ok(oldPorch.impressions.every(x=>!Object.hasOwn(x,'pigment')))
})
test('Malformed/unknown/per-black colors are rejected rather than falling back or being propagated',()=>{
 const original=print('chim-sen')
 for(const invalid of [null,[],['cham'],{},'constructor','__proto__','red','url(evil)','#000000']){
   const p={...original,impressions:[{...original.impressions[0],pigment:invalid},...original.impressions.slice(1)]}
   assert.equal(validatePrint(p),null);assert.equal(porchPrintSnapshot(p),null)
 }
 const black={...original,impressions:[...original.impressions.slice(0,3),{...original.impressions[3],pigment:'cham'}]}
 assert.equal(validatePrint(black),null);assert.equal(porchPrintSnapshot(black),null)
 const s=storage();s.setItem(KEY,JSON.stringify({v:1,works:[{id:1,print:black}]}));assert.equal(readShelf(s).status,'invalid')
})

// Relevant previous-release behavior: only v1 is readable; its whitelist omitted pigment.
// Old save requires an ok shelf and old writer compares raw bytes before writing.
function oldReadShelf(s){
 const raw=s.getItem(KEY)
 try{
   const data=JSON.parse(raw)
   if(data?.v!==1)return {status:'invalid',raw,works:[]}
   return {status:'ok',raw,works:data.works.map(item=>({id:item.id,print:{...item.print,impressions:item.print.impressions.map(({plate,dx,dy,coverage})=>({plate,dx,dy,coverage}))}}))}
 }catch{return {status:'invalid',raw,works:[]}}
}
function oldWriteShelf(s,expected,works){
 if(s.getItem(KEY)!==expected)return 'conflict'
 s.setItem(KEY,JSON.stringify({v:1,works}));return 'ok'
}
function oldWritePorch(s,expected,print){
 if(s.getItem(PORCH_PRINT_KEY)!==expected)return 'conflict'
 if(print===null)s.removeItem(PORCH_PRINT_KEY)
 else s.setItem(PORCH_PRINT_KEY,JSON.stringify({v:1,print}))
 return 'ok'
}
test('v2 shelf blocks cached v1 reader/writer from dropping pigments; version stays v2 without custom records',()=>{
 const s=storage(),legacy=print('chim-sen'),custom=print('ca-rong',['cham'])
 s.setItem(KEY,JSON.stringify({v:1,works:[{id:1,print:legacy}]}))
 const old=oldReadShelf(s),before=readShelf(s),next=savePrint(before,custom)
 const written=writeShelf(s,before.raw,next.works)
 assert.equal(JSON.parse(written.raw).v,2)
 assert.equal(oldWriteShelf(s,old.raw,old.works),'conflict')
 const after=oldReadShelf(s);assert.equal(after.status,'invalid');assert.equal(after.works.length,0)
 assert.deepEqual(readShelf(s).works[1].print,custom)
 const removed=writeShelf(s,written.raw,[{id:1,print:legacy}])
 assert.equal(JSON.parse(removed.raw).v,2);assert.equal(oldReadShelf(s).status,'invalid')
 assert.equal(writeShelf(s,removed.raw,[]).status,'ok');assert.equal(JSON.parse(s.getItem(KEY)).v,2)
})
test('Private custom v2 stays authoritative when stale old porch writes/removes legacy key, including tombstone',()=>{
 const s=storage(),legacy=print('chim-sen'),custom=print('ca-rong',['cham'])
 const before=writePorchPrint(s,legacy,null);assert.equal(before.status,'ok');assert.equal(s.getItem(PORCH_PRINT_KEY_V2),null)
 const promoted=writePorchPrint(s,custom,before.raw);assert.equal(promoted.status,'ok')
 assert.equal(JSON.parse(s.getItem(PORCH_PRINT_KEY_V2)).v,2);assert.equal(s.getItem(PORCH_PRINT_KEY),before.raw)
 assert.equal(oldWritePorch(s,before.raw,null),'ok')
 assert.equal(readPorchPrint(s).raw,promoted.raw);assert.deepEqual(readPorchPrint(s).print,porchPrintSnapshot(custom))
 assert.equal(oldWritePorch(s,null,porchPrintSnapshot(legacy)),'ok')
 assert.equal(readPorchPrint(s).print.impressions[0].pigment,'cham')
 assert.equal(writePorchPrint(s,null,before.raw).status,'conflict')
 const cleared=writePorchPrint(s,null,promoted.raw)
 assert.deepEqual(JSON.parse(cleared.raw),{v:2,print:null});assert.equal(readPorchPrint(s).print,null)
 assert.equal(oldWritePorch(s,s.getItem(PORCH_PRINT_KEY),porchPrintSnapshot(legacy)),'ok')
 assert.equal(readPorchPrint(s).print,null)
 const placed=writePorchPrint(s,legacy,cleared.raw)
 assert.equal(JSON.parse(placed.raw).v,2);assert.deepEqual(readPorchPrint(s).print,porchPrintSnapshot(legacy))
})
