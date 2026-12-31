import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {CORNER_KEY,SAMPLE_KITE,CORNER_OPTIONS,defaultCorner,validateCorner,readCorner,writeCorner,cornerKites,cornerKiteThread,encodeCornerShare,decodeCornerShare} from '../assets/js/goc-hoi-rieng.js'
import {cornerAssetPath} from '../assets/js/goc-hoi-thiep.js'
import {STORAGE_KEY,defaultKite,encodeKiteDesign} from '../assets/js/xuong-dieu.js'
function memory(entries={}){
 const data=new Map(Object.entries(entries)),writes=[]
 return {data,writes,getItem:k=>data.get(k)??null,setItem:(k,v)=>{writes.push(k);data.set(k,v)}}
}
test('Every supported furnishing combination validates without retaining unknown fields',()=>{
 for(const lamp of Object.keys(CORNER_OPTIONS.lamp))for(const mat of Object.keys(CORNER_OPTIONS.mat))for(const furniture of Object.keys(CORNER_OPTIONS.furniture)){
  const valid={...defaultCorner(),lamp,mat,furniture}
  assert.deepEqual(validateCorner({...valid,memberName:'Not part of layout',history:['private']}),valid)
 }
 assert.equal(validateCorner({...defaultCorner(),kite:''}).kite,'')
 assert.equal(validateCorner({...defaultCorner(),kite:'CD1-00000-00'}),null)
 assert.equal(validateCorner({...defaultCorner(),kite:SAMPLE_KITE+' '}),null)
 for(const key of ['lamp','mat','furniture']){
  assert.equal(validateCorner({...defaultCorner(),[key]:'__proto__'}),null)
  assert.equal(validateCorner({...defaultCorner(),[key]:'<script>alert(1)</script>'}),null)
 }
 assert.equal(validateCorner({...defaultCorner(),v:2}),null)
})
test('Preview reads never write and saved corner persists without touching workshop',()=>{
 const storage=memory({[STORAGE_KEY]:'{"v":1,"selectedId":null,"kites":[]}'})
 const {layout,raw,status}=readCorner(storage)
 assert.equal(status,'ok');assert.deepEqual(layout,defaultCorner());assert.equal(raw,null)
 const originalShelf=storage.getItem(STORAGE_KEY)
 const draft={...layout,lamp:'paper',mat:'indigo',furniture:'flowers',kite:''}
 assert.equal(validateCorner(draft).mat,'indigo')
 assert.deepEqual(readCorner(storage).layout,defaultCorner())
 assert.deepEqual(storage.writes,[])
 const result=writeCorner(storage,draft,raw)
 assert.equal(result.status,'ok');assert.deepEqual(readCorner(storage).layout,draft)
 assert.deepEqual(storage.writes,[CORNER_KEY]);assert.equal(storage.getItem(STORAGE_KEY),originalShelf)
})
test('Invalid save, unavailable storage and stale writers do not overwrite the other layout',()=>{
 const storage=memory()
 const start=readCorner(storage)
 const next={...start.layout,lamp:'oil'}
 assert.equal(writeCorner(storage,next,start.raw).status,'ok')
 const prior=storage.getItem(CORNER_KEY)
 assert.equal(writeCorner(storage,{...start.layout,mat:'brick'},start.raw).status,'conflict')
 assert.equal(writeCorner(storage,{...start.layout,mat:'wrong'},prior).status,'invalid')
 assert.equal(storage.getItem(CORNER_KEY),prior)
 const blocked={getItem(){throw new Error('blocked')},setItem(){throw new Error('blocked')}}
 assert.equal(readCorner(blocked).status,'unavailable')
 assert.equal(writeCorner(blocked,next,null).status,'unavailable')
 const silent={getItem(){return null},setItem(){}}
 assert.equal(writeCorner(silent,next,null).status,'unavailable')
})
test('Corrupt data is kept unless explicitly replaced with a valid layout',()=>{
 const storage=memory({[CORNER_KEY]:'{broken'})
 const original=readCorner(storage)
 assert.equal(original.status,'invalid')
 assert.equal(writeCorner(storage,defaultCorner(),original.raw).status,'invalid')
 assert.equal(storage.getItem(CORNER_KEY),'{broken')
 assert.equal(writeCorner(storage,defaultCorner(),original.raw,true).status,'ok')
 assert.deepEqual(readCorner(storage).layout,defaultCorner())
})
test('Saved workshop kite is a visual snapshot: only presets retained after source edit/deletion',()=>{
 const kite={...defaultKite(),id:'dieu-1',name:'Mẫu riêng thử nghiệm',shape:'swallow',primary:'indigo',pattern:'sun',tail:'ribbon'}
 const storage=memory({[STORAGE_KEY]:JSON.stringify({v:1,kites:[kite],selectedId:kite.id})})
 const code=encodeKiteDesign(kite),list=cornerKites(storage,'')
 assert.equal(list.count,1)
 assert.equal(list.options[2].code,code)
 assert.match(list.options[2].label,/Mẫu riêng thử nghiệm/)
 assert.deepEqual(storage.writes,[])
 const committed=writeCorner(storage,{...defaultCorner(),kite:code},null)
 assert.equal(committed.status,'ok')
 assert.doesNotMatch(storage.getItem(CORNER_KEY),/Mẫu riêng|dieu-1|selectedId|kites/)
 storage.data.set(STORAGE_KEY,JSON.stringify({v:1,kites:[],selectedId:null}))
 assert.equal(readCorner(storage).layout.kite,code)
 const detached=cornerKites(storage,code).options.at(-1)
 assert.deepEqual(detached,{code,label:'Mẫu đang treo · không còn trong giỏ'})
 assert.deepEqual(storage.writes,[CORNER_KEY])
})
test('Unavailable, malformed and duplicate workshop designs render valid menu without rewriting it',()=>{
 const storage=memory({[STORAGE_KEY]:'bad'})
 assert.equal(cornerKites(storage,'').status,'invalid');assert.equal(cornerKites(storage,'').options.length,2)
 const a={...defaultKite(),id:'dieu-1',name:'Một'},b={...a,id:'dieu-2',name:'Hai'}
 storage.data.set(STORAGE_KEY,JSON.stringify({v:1,kites:[a,b],selectedId:a.id}))
 assert.equal(cornerKites(storage,'').count,2)
 assert.equal(cornerKites(storage,'').options.length,2)
 assert.deepEqual(storage.writes,[])
})
test('Scene contains all removable furnishings, honest local disclaimer, and direct entry',()=>{
 const page=readFileSync(new URL('../pages/goc-vui/goc-hoi-rieng.html',import.meta.url),'utf8')
 for(const [group,options] of Object.entries(CORNER_OPTIONS))for(const key of Object.keys(options)){
  assert.ok(page.includes('value="'+key+'"'))
  if(group!=='mat'&&key!=='none')assert.ok(page.includes('data-corner-'+group+'="'+key+'"'))
  if(group==='mat')assert.ok(page.includes('id="corner-mat-'+key+'"'))
 }
 assert.match(page,/role="status"/);assert.match(page,/không tải lên hoặc sửa giỏ diều/)
 const hall=readFileSync(new URL('../pages/goc-vui/hoi-lang.html',import.meta.url),'utf8')
 assert.equal((hall.match(/class="diem-hoi d9" href="goc-hoi-rieng.html"/g)||[]).length,1)
 assert.equal(hall.split('href="goc-hoi-rieng.html"').length-1,2)
})

test('The hanging thread reaches the exact upper anchor for every kite shape',()=>{
 for(const [shape,top] of Object.entries({diamond:-72,swallow:-48,delta:-73})){
  const actual=cornerKiteThread(shape).match(/ ([0-9.]+) ([0-9.]+)$/).slice(1).map(Number)
  const radians=-7*Math.PI/180
  assert.ok(Math.abs(actual[0]-(118-top*Math.sin(radians)*.80))<.1)
  assert.ok(Math.abs(actual[1]-(105+top*Math.cos(radians)*.80))<.1)
 }
 assert.equal(cornerKiteThread('invalid'),'')
})

test('Shared porch snapshots preserve all furnishing choices, scene and exact kite design',()=>{
 const codes=new Set()
 for(const lamp of Object.keys(CORNER_OPTIONS.lamp))for(const mat of Object.keys(CORNER_OPTIONS.mat))for(const furniture of Object.keys(CORNER_OPTIONS.furniture))for(const night of [false,true])for(const kite of ['',SAMPLE_KITE,encodeKiteDesign({...defaultKite(),shape:'swallow',primary:'jade'})]){
  const layout={v:1,lamp,mat,furniture,kite},code=encodeCornerShare({...layout,name:'not shared',id:'do-not-share'},night)
  assert.deepEqual(decodeCornerShare(code),{layout,night})
  assert.deepEqual(decodeCornerShare('https://minhtuan622.github.io/cai-bang-channel/goc-hoi-rieng.html#goc='+code),{layout,night})
  assert.ok(!code.includes('not shared')&&!code.includes('do-not-share'))
  codes.add(code)
 }
 assert.equal(codes.size,288)
})
test('Corrupt or arbitrary input cannot become a share or a postcard image',()=>{
 const code=encodeCornerShare(defaultCorner(),false)
 assert.equal(decodeCornerShare(code.slice(0,-1)+(code.endsWith('0')?'1':'0')),null)
 for(const raw of ['GH1-9999-NONE-10','<script>alert(1)</script>','x'.repeat(401),{},'https://example.com/other.html#goc='+code,'https://example.com/goc-hoi-rieng.html#goc='+code+'#extra',code+'--'])assert.equal(decodeCornerShare(raw),null)
 assert.equal(encodeCornerShare({...defaultCorner(),lamp:'unknown'}),null)
 assert.equal(cornerAssetPath('assets/img/san/goc-hoi/v2/am-tra.webp'),'assets/img/san/goc-hoi/v2/am-tra.webp')
 for(const path of ['https://example.org/image.webp','assets/img/san/goc-hoi/v2/../private.webp','assets/img/san/goc-hoi/v2/am-tra.webp?x=1','data:image/webp;base64,abc','assets/img/san/goc-hoi/v2/not-real.webp'])assert.equal(cornerAssetPath(path),null)
})
