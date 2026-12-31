import test from 'node:test'
import assert from 'node:assert/strict'
import {encodeKiteDesign,decodeKiteDesign,defaultKite,kiteDrawing,saveKite,validateShelf} from '../assets/js/xuong-dieu.js'
const shapes=['diamond','swallow','delta'],colors=['red','mustard','indigo','jade','paper','ink'],patterns=['plain','halves','chevron','sun'],tails=['bows','ribbon','double','none']
test('all valid designs have unique bounded canonical portable codes, independent of local identity',()=>{
 const seen=new Set()
 for(const shape of shapes)for(const primary of colors)for(const secondary of colors)for(const pattern of patterns)for(const tail of tails){
  const design={id:null,name:'',shape,primary,secondary,pattern,tail}
  const code=encodeKiteDesign({...design,id:'dieu-11',name:'Private sample QA',history:['local'],member:'local'})
  assert.match(code,/^CD1-[0-9]{5}-[0-9]{2}$/)
  assert.equal(seen.has(code),false)
  seen.add(code)
  assert.deepEqual(decodeKiteDesign(code),design)
  assert.deepEqual(kiteDrawing(decodeKiteDesign(code)),kiteDrawing(design))
  assert.equal(encodeKiteDesign(decodeKiteDesign(code)),code)
  assert.equal(encodeKiteDesign({...design,id:'dieu-1',name:'Different'}),code)
 }
 assert.equal(seen.size,1728)
})
test('decode strictly rejects noncanonical, malformed, and oversized values; accepts bounded outer whitespace',()=>{
 const code=encodeKiteDesign(defaultKite())
 assert.deepEqual(decodeKiteDesign('  '+code+'\n'),decodeKiteDesign(code))
 for(const bad of [null,undefined,{},[],1,true,'',code.toLowerCase(),code.replace('CD1','CD2'),code+'!',code.repeat(20),' '.repeat(65)+code,code.slice(0,-1),code.replace('-',':')]){
  assert.equal(decodeKiteDesign(bad),null)
 }
 for(let i=0;i<code.length;i++)if(/[0-9]/.test(code[i])){
  for(const digit of '0123456789')if(digit!==code[i]){
   const changed=code.slice(0,i)+digit+code.slice(i+1)
   assert.equal(decodeKiteDesign(changed),null)
  }
 }
})
test('neutral imported draft saves as separate local creation, never overwrites previous or full shelf',()=>{
 const original={...defaultKite(),name:'Local prior'}
 const source=saveKite({v:1,kites:[],selectedId:null},original)
 const draft=decodeKiteDesign(encodeKiteDesign({...original,id:'dieu-1',name:'Other user'}))
 assert.equal(draft.id,null);assert.equal(draft.name,'')
 const next=saveKite(source,draft)
 assert.deepEqual(next.kites[0],source.kites[0]);assert.notEqual(next.kites[1].id,source.kites[0].id)
 assert.equal(source.kites.length,1)
 let full=source
 for(let n=1;n<12;n++)full=saveKite(full,original)
 assert.ok(validateShelf(full));assert.equal(saveKite(full,draft),null)
 assert.equal(full.kites.length,12)
})
