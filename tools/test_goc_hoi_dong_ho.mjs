import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {PORCH_PRINT_KEY,porchPrintSnapshot,readPorchPrint,writePorchPrint,porchPrintOptions} from '../assets/js/goc-hoi-dong-ho.js'
import {KEY as PRINT_KEY} from '../assets/js/dong-ho-core.js'
import {PORCH_TO_HE_KEY} from '../assets/js/goc-hoi-to-he.js'
import {CORNER_KEY,defaultCorner,encodeCornerShare} from '../assets/js/goc-hoi-rieng.js'
function memory(entries={}){
 const data=new Map(Object.entries(entries)),writes=[]
 return {data,writes,getItem:k=>data.get(k)??null,setItem:(k,v)=>{writes.push(k);data.set(k,v)},removeItem:k=>{writes.push(k);data.delete(k)}}
}
const print=(position=0)=>({name:'Tên riêng bản in',motif:'chim-sen',impressions:['vang','do','luc','muc'].map((plate,index)=>({plate,dx:index?position:0,dy:-position,coverage:Array(432).fill(70+index*5)}))})
const shelf=works=>JSON.stringify({v:1,works})
test('Bản in trên hiên là bản sao bỏ tên và ID; không lẫn với tò he hay bố cục',()=>{
 const original=shelf([{id:17,print:{...print(),secret:'không lưu'}}])
 const corner=defaultCorner(),storage=memory({[PRINT_KEY]:original,[PORCH_TO_HE_KEY]:'unchanged tohe',[CORNER_KEY]:JSON.stringify(corner)})
 const options=porchPrintOptions(storage,null)
 assert.equal(options.selected,'none');assert.equal(options.choices[1].key,'saved-17');assert.equal(options.count,1)
 assert.match(options.choices[1].label,/Tên riêng/)
 assert.equal(options.choices[1].print.name,'')
 assert.equal(Object.hasOwn(options.choices[1].print,'secret'),false)
 assert.deepEqual(storage.writes,[])
 const snapshot=writePorchPrint(storage,options.choices[1].print,null)
 assert.equal(snapshot.status,'ok')
 assert.deepEqual(storage.writes,[PORCH_PRINT_KEY])
 assert.equal(storage.getItem(PRINT_KEY),original)
 assert.equal(storage.getItem(CORNER_KEY),JSON.stringify(corner))
 assert.equal(storage.getItem(PORCH_TO_HE_KEY),'unchanged tohe')
 assert.doesNotMatch(storage.getItem(PORCH_PRINT_KEY),/Tên riêng|secret|saved-17/)
 assert.equal(encodeCornerShare({...corner,privatePrint:snapshot.print},false),encodeCornerShare(corner,false))
 storage.data.set(PRINT_KEY,shelf([{id:17,print:print(7)}]))
 assert.equal(porchPrintOptions(storage,snapshot.print).selected,'snapshot')
 storage.data.delete(PRINT_KEY)
 assert.deepEqual(readPorchPrint(storage).print,snapshot.print)
 assert.equal(porchPrintOptions(storage,snapshot.print).selected,'snapshot')
 assert.equal(writePorchPrint(storage,null,snapshot.raw).status,'ok')
 assert.equal(storage.getItem(PORCH_PRINT_KEY),null)
})
test('Chỉ chấp nhận bản in đủ bốn lớp, giới hạn dữ liệu và phủ mực hợp lệ',()=>{
 const valid=print()
 assert.ok(porchPrintSnapshot(valid))
 for(const invalid of [null,{...valid,impressions:[]},{...valid,impressions:valid.impressions.slice(0,3)},
  {...valid,impressions:[...valid.impressions].reverse()},
  {...valid,impressions:valid.impressions.map((l,i)=>i===0?{...l,dx:25}:l)},
  {...valid,impressions:valid.impressions.map((l,i)=>i===0?{...l,coverage:Array(432).fill(101)}:l)},
  {...valid,motif:'unknown'}])assert.equal(porchPrintSnapshot(invalid),null)
 const storage=memory({[PORCH_PRINT_KEY]:'x'.repeat(64001)})
 assert.equal(readPorchPrint(storage).status,'invalid')
 assert.deepEqual(storage.writes,[])
})
test('Không ghi đè ở tab cũ, không ghi khi đọc hoặc hỏng dữ liệu',()=>{
 const storage=memory()
 const start=readPorchPrint(storage),placed=writePorchPrint(storage,print(),start.raw)
 assert.equal(placed.status,'ok')
 assert.equal(writePorchPrint(storage,null,start.raw).status,'conflict')
 assert.equal(writePorchPrint(storage,{...print(),impressions:[]},placed.raw).status,'invalid')
 assert.equal(storage.getItem(PORCH_PRINT_KEY),placed.raw)
 storage.data.set(PORCH_PRINT_KEY,'{broken')
 const invalid=readPorchPrint(storage)
 assert.equal(invalid.status,'invalid');assert.equal(storage.getItem(PORCH_PRINT_KEY),'{broken')
 assert.equal(writePorchPrint(storage,print(4),invalid.raw).status,'ok')
 assert.equal(readPorchPrint(null).status,'unavailable')
 assert.equal(writePorchPrint(null,print(),null).status,'unavailable')
 const silent={getItem(){return null},setItem(){}}
 assert.equal(writePorchPrint(silent,print(),null).status,'unavailable')
})
test('Tranh riêng không nằm trong SVG chia sẻ, liên kết về phường in rõ ràng',()=>{
 const page=readFileSync(new URL('../pages/goc-vui/goc-hoi-rieng.html',import.meta.url),'utf8')
 const scene=page.slice(page.indexOf('<svg id="corner-scene"'),page.indexOf('</svg>',page.indexOf('<svg id="corner-scene"')))
 assert.ok(!scene.includes('corner-print')&&!scene.includes('corner-tohe'))
 assert.match(page,/<canvas id="corner-print-art"[^>]*hidden/)
 assert.match(page,/<section id="corner-print-box"[^>]*hidden/)
 assert.match(page,/href="phuong-in-dong-ho.html"/)
 assert.match(page,/bản in riêng cũng vậy/)
})
