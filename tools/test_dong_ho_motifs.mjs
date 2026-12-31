import {test} from 'node:test'
import assert from 'node:assert/strict'
import {MOTIFS,MOTIF_IDS,DEFAULT_MOTIF,motifOf} from '../assets/js/dong-ho-motifs.js'
import {KEY,CELLS,PLATES,defaultSheet,brushSheet,placePaper,startRub,peelPaper,finishedPrint,validatePrint,readShelf,savePrint,writeShelf} from '../assets/js/dong-ho-core.js'
import {porchPrintSnapshot} from '../assets/js/goc-hoi-dong-ho.js'
const plateIds=PLATES.map(p=>p.id)
const buildPrint=(motif,name='')=>{
 let sheet={...defaultSheet(motif),name}
 for(const p of PLATES){
   sheet=brushSheet(sheet,240,240,.8,100);sheet=placePaper(sheet);sheet=startRub(sheet);sheet=brushSheet(sheet,240,240,.8,100);sheet=peelPaper(sheet)
 }
 return finishedPrint(sheet)
}
const storage=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)}}
test('Sáu mẫu tự thiết kế có bốn mặt ván khác nhau, không phải chỉ đổi màu hoặc nhãn',()=>{
 assert.equal(MOTIF_IDS.length,6)
 assert.equal(MOTIF_IDS[0],DEFAULT_MOTIF);assert.equal(DEFAULT_MOTIF,'chim-sen')
 assert.ok(Object.isFrozen(MOTIFS));assert.ok(Object.isFrozen(MOTIFS['chim-sen'].fill.vang))
 for(const id of MOTIF_IDS){
   const v=motifOf(id);assert.ok(v.label&&v.blurb)
   assert.deepEqual(Object.keys(v.colors),plateIds)
   assert.ok(Object.values(v.colors).every(c=>/^#[\da-f]{6}$/i.test(c)))
   for(const plate of plateIds){
     assert.ok(v.fill[plate].length+v.line[plate].length>0)
     assert.ok([...v.fill[plate],...v.line[plate]].every(s=>typeof s==='string'&&s.startsWith('M')))
   }
 }
 for(const plate of plateIds){
   const masks=MOTIF_IDS.map(id=>JSON.stringify([MOTIFS[id].fill[plate],MOTIFS[id].line[plate],plate==='muc'?MOTIFS[id].dots:[]]))
   assert.equal(new Set(masks).size,MOTIF_IDS.length,'different geometry on '+plate)
 }
})
test('Tất cả mẫu dùng chung bốn lượt in và bảo toàn chính xác mẫu khi lưu',()=>{
 const shelfStorage=storage();let shelf=readShelf(shelfStorage)
 for(const id of MOTIF_IDS){
   const p=buildPrint(id,'Bản thử '+id)
   assert.equal(p.motif,id);assert.equal(p.impressions.length,4)
   assert.deepEqual(p.impressions.map(x=>x.plate),plateIds)
   assert.ok(p.impressions.every(x=>x.coverage.length===CELLS))
   const saved=savePrint(shelf,p)
   shelf=writeShelf(shelfStorage,shelf.raw,saved.works);assert.equal(shelf.status,'ok')
   assert.equal(readShelf(shelfStorage).works.at(-1).print.motif,id)
   const porch=porchPrintSnapshot(p);assert.equal(porch.motif,id);assert.equal(porch.name,'')
   assert.deepEqual(porch.impressions,p.impressions)
 }
 assert.deepEqual(readShelf(shelfStorage).works.map(x=>x.print.motif),MOTIF_IDS)
})
test('Giỏ v1 Chim bên sen được đọc nguyên vẹn và giữ cả khi lưu mẫu mới',()=>{
 const s=storage(),legacy=buildPrint('chim-sen','Bản v1 cũ')
 const raw=JSON.stringify({v:1,works:[{id:6,print:legacy}]})
 s.setItem(KEY,raw)
 const old=readShelf(s)
 assert.equal(old.status,'ok');assert.deepEqual(old.works,[{id:6,print:legacy}]);assert.equal(s.getItem(KEY),raw)
 const next=savePrint(old,buildPrint('ca-rong','Cá sau cập nhật'))
 const updated=writeShelf(s,old.raw,next.works)
 assert.equal(updated.status,'ok');assert.deepEqual(readShelf(s).works[0],old.works[0])
 assert.equal(readShelf(s).works[1].print.motif,'ca-rong')
 assert.equal(JSON.parse(s.getItem(KEY)).v,1)
})
test('Mẫu lạ bị từ chối ở bản lưu/hiên, mặc định chỉ dùng cho tờ mới',()=>{
 const p=buildPrint('chim-sen')
 for(const bad of ['unknown','__proto__','constructor',['chim-sen'],null]){
   assert.equal(motifOf(bad),null);assert.equal(validatePrint({...p,motif:bad}),null);assert.equal(porchPrintSnapshot({...p,motif:bad}),null)
   assert.equal(defaultSheet(bad).motif,'chim-sen')
 }
})
