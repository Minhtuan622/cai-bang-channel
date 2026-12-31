import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {PORCH_TO_HE_KEY,porchToHeSnapshot,readPorchToHe,writePorchToHe,porchToHeOptions,porchToHeCrop} from '../assets/js/goc-hoi-to-he.js'
import {defaultWork,addPiece,KEY as SHELF_KEY} from '../assets/js/to-he-core.js'
import {CORNER_KEY,defaultCorner,encodeCornerShare} from '../assets/js/goc-hoi-rieng.js'

function memory(entries={}){
 const data=new Map(Object.entries(entries)),writes=[]
 return {data,writes,getItem:k=>data.get(k)??null,setItem:(k,v)=>{writes.push(k);data.set(k,v)},removeItem:k=>{writes.push(k);data.delete(k)}}
}
const first=addPiece({...defaultWork(),name:'Tên riêng'},'son',360,300,60).work
const second=addPiece(first,'vang',400,350,25).work
function book(works=[]){return JSON.stringify({v:1,works})}
test('Tò he riêng là bản sao hình dạng, không giữ tên hoặc ID tác phẩm',()=>{
 const shelf=book([{id:19,work:{...second,personal:'secret'}}])
 const storage=memory({[SHELF_KEY]:shelf,[CORNER_KEY]:JSON.stringify(defaultCorner())})
 const options=porchToHeOptions(storage,null)
 assert.equal(options.selected,'none');assert.equal(options.choices[1].key,'saved-19')
 assert.match(options.choices[1].label,/Tên riêng/)
 assert.equal(options.choices[1].work.name,'')
 assert.equal(Object.hasOwn(options.choices[1].work,'personal'),false)
 assert.equal(porchToHeSnapshot(defaultWork()),null)
 assert.deepEqual(storage.writes,[])
 const raw=readPorchToHe(storage).raw
 const saved=writePorchToHe(storage,options.choices[1].work,raw)
 assert.equal(saved.status,'ok')
 assert.deepEqual(storage.writes,[PORCH_TO_HE_KEY])
 assert.equal(storage.getItem(SHELF_KEY),shelf)
 assert.equal(storage.getItem(CORNER_KEY),JSON.stringify(defaultCorner()))
 assert.doesNotMatch(storage.getItem(PORCH_TO_HE_KEY),/Tên riêng|secret|saved-19/)
 assert.equal(encodeCornerShare({...defaultCorner(),privateToHe:saved.work},false),encodeCornerShare(defaultCorner(),false))
 storage.data.set(SHELF_KEY,book([{id:19,work:first}]))
 const detached=porchToHeOptions(storage,saved.work)
 assert.equal(detached.selected,'snapshot')
 assert.deepEqual(detached.choices.at(-1).work,saved.work)
 storage.data.delete(SHELF_KEY)
 assert.deepEqual(readPorchToHe(storage).work,saved.work)
 assert.equal(porchToHeOptions(storage,saved.work).selected,'snapshot')
 assert.equal(writePorchToHe(storage,null,saved.raw).status,'ok')
 assert.equal(storage.getItem(PORCH_TO_HE_KEY),null)
})
test('Không ghi đè thay đổi khác tab, không ghi khi mới mở hoặc không hợp lệ',()=>{
 const storage=memory()
 const start=readPorchToHe(storage),placed=writePorchToHe(storage,first,start.raw)
 assert.equal(placed.status,'ok')
 assert.equal(writePorchToHe(storage,null,start.raw).status,'conflict')
 assert.equal(writePorchToHe(storage,{...first,pieces:[]},placed.raw).status,'invalid')
 assert.equal(storage.getItem(PORCH_TO_HE_KEY),placed.raw)
 storage.data.set(PORCH_TO_HE_KEY,'{broken')
 const invalid=readPorchToHe(storage)
 assert.equal(invalid.status,'invalid')
 assert.equal(storage.getItem(PORCH_TO_HE_KEY),'{broken')
 assert.equal(writePorchToHe(storage,second,invalid.raw).status,'ok')
 assert.equal(readPorchToHe(null).status,'unavailable')
 assert.equal(writePorchToHe(null,first,null).status,'unavailable')
 const blocked={getItem(){throw new Error('blocked')}}
 assert.equal(readPorchToHe(blocked).status,'unavailable')
 const silent={getItem(){return null},setItem(){}}
 assert.equal(writePorchToHe(silent,first,null).status,'unavailable')
})
test('Khung thu nhỏ giữ đủ bột, que và bóng, kể cả sát mép',()=>{
 assert.equal(porchToHeCrop(defaultWork()),null)
 const withStick=porchToHeCrop(first),without=porchToHeCrop({...first,stick:false})
 assert.ok(withStick.height>without.height)
 const edge=addPiece(defaultWork(),'son',0,600,100).work
 const b=porchToHeCrop(edge)
 assert.ok(b.width>0&&b.height>0&&b.x===0&&b.y+b.height===600)
})
test('Lớp tò he riêng nằm ngoài SVG dùng cho bưu thiếp',()=>{
 const page=readFileSync(new URL('../pages/goc-vui/goc-hoi-rieng.html',import.meta.url),'utf8')
 const scene=page.slice(page.indexOf('<svg id="corner-scene"'),page.indexOf('</svg>',page.indexOf('<svg id="corner-scene"')))
 assert.ok(!scene.includes('corner-tohe'))
 assert.match(page,/<canvas id="corner-tohe-art"[^>]*hidden/)
 assert.match(page,/<section id="corner-tohe-box"[^>]*hidden/)
 assert.match(page,/href="ganh-to-he.html"/)
 assert.match(page,/Tò he trang trí riêng không xuất hiện trong bưu thiếp/)
})
