import test from 'node:test'
import assert from 'node:assert/strict'
import {heritage,memoryStore,noteLimit,mountHeritage} from '../assets/js/ky-uc-tuoi-tho.js'

const ids=['co-tuong','co-ganh','o-an-quan','bau-cua','danh-dao','nem-con']
test('six sourced cards distinguish documented practice from origins and house rules',()=>{
 assert.deepEqual(Object.keys(heritage).sort(),ids.slice().sort())
 for(const id of ids){
  const card=heritage[id]
  for(const field of ['name','object','place','fact','distinction','prompt'])assert.ok(card[field].length>6,id+' '+field)
  assert.ok(card.sources.length>=1)
  for(const {label,url} of card.sources){
   assert.equal(new URL(url).protocol,'https:')
   assert.ok(label.includes('·'))
  }
 }
 assert.match(heritage['o-an-quan'].fact,/mười viên sỏi/)
 assert.match(heritage['o-an-quan'].distinction,/năm dân/)
 assert.match(heritage['nem-con'].distinction,/không mô phỏng nghi lễ/)
 assert.match(heritage['bau-cua'].distinction,/không đổi tiền hay nhận thưởng/)
})
const fixture='Một viên sỏi trên bàn gỗ.'
function storageFixture(){
 const records=new Map([['cb-hoi-v1-o-an-quan','unrelated fixture']])
 const storage={getItem:key=>records.get(key)??null,setItem:(key,value)=>records.set(key,value),removeItem:key=>records.delete(key)}
 return {records,storage,store:memoryStore(()=>storage)}
}
test('only explicit save writes, isolated by game and unrelated storage untouched',()=>{
 const {records,store}=storageFixture()
 for(const id of ids)assert.deepEqual(store.read(id),{ok:true,text:''})
 for(const id of ids)assert.equal(store.save(id,' '+fixture+' '+id+' '),true)
 for(const id of ids)assert.deepEqual(store.read(id),{ok:true,text:fixture+' '+id})
 assert.equal(store.remove('o-an-quan'),true)
 assert.deepEqual(store.read('o-an-quan'),{ok:true,text:''})
 assert.equal(store.read('co-ganh').text,fixture+' co-ganh')
 assert.equal(records.get('cb-hoi-v1-o-an-quan'),'unrelated fixture')
 assert.equal(records.size,6)
})
test('rejects invalid games, blank, overlong, non-string; never removes unrelated data',()=>{
 const {records,store}=storageFixture()
 for(const id of ['__proto__','constructor','cb-hoi-v1-o-an-quan',undefined]){
  assert.equal(store.save(id,fixture),false)
  assert.equal(store.remove(id),false)
  assert.deepEqual(store.read(id),{ok:false,text:''})
 }
 for(const text of ['', '  \n','x'.repeat(noteLimit+1),null,3,{text:fixture}]){
  assert.equal(store.save('co-tuong',text),false)
 }
 assert.equal(records.size,1)
 assert.equal(store.save('co-tuong','x'.repeat(noteLimit)),true)
 assert.equal(store.read('co-tuong').text.length,noteLimit)
})
test('blocked storage and corrupted values do not eventually appear saved or deleted',()=>{
 const blocked=memoryStore(()=>{throw new Error('denied')})
 assert.deepEqual(blocked.read('co-tuong'),{ok:false,text:''})
 assert.equal(blocked.save('co-tuong',fixture),false)
 assert.equal(blocked.remove('co-tuong'),false)
 const {records,store}=storageFixture()
 records.set('cb-ky-uc-v1:co-tuong','x'.repeat(noteLimit+1))
 assert.deepEqual(store.read('co-tuong'),{ok:false,text:''})
 assert.equal(records.get('cb-ky-uc-v1:co-tuong').length,noteLimit+1)
 const partial=memoryStore(()=>({
  getItem:()=>fixture,setItem:()=>{throw new Error('Quota')},removeItem:()=>{throw new Error('denied')}
 }))
 assert.equal(partial.read('co-ganh').text,fixture)
 assert.equal(partial.save('co-ganh','draft'),false)
 assert.equal(partial.remove('co-ganh'),false)
})

class Element{
 constructor(tag){this.tag=tag;this.children=[];this.parent=null;this.value='';this.textContent='';this.attributes={};this.listeners={};this.disabled=false;this.open=false}
 setAttribute(k,v){this.attributes[k]=v}
 append(...items){for(const item of items){item.parent=this;this.children.push(item)}}
 before(item){item.parent=this.parent;this.parent.children.splice(this.parent.children.indexOf(this),0,item)}
 addEventListener(k,fn){(this.listeners[k]??=[]).push(fn)}
 async trigger(k){for(const fn of this.listeners[k]??[])await fn()}
 querySelector(selector){
  return this.querySelectorAll(selector)[0]??null
 }
 querySelectorAll(selector){
  const matches=el=>selector.startsWith('.')?el.className?.split(' ').includes(selector.slice(1)):el.tag===selector
  return this.children.flatMap(el=>[...(matches(el)?[el]:[]),...el.querySelectorAll(selector)])
 }
 focus(){this.focused=true}
 select(){this.selected=true}
}
function harness(id,blocked=false){
 const {records,storage}=storageFixture(),copied=[]
 const dialog=new Element('dialog'),story=new Element('details')
 story.className='chu-hoi-tich';dialog.append(story)
 const doc={createElement:tag=>new Element(tag),defaultView:{localStorage:storage,navigator:{clipboard:{writeText:async text=>{
  if(blocked)throw new Error('No clipboard')
  copied.push(text)
 }}}}}
 const root={dataset:{san:id},ownerDocument:doc,querySelector:q=>q==='.chuyen-hoi.co-chu-hoi'?dialog:null}
 return {dialog,root,records,copied}
}
test('host dialog gains exactly one card and its real source links without changing original story',()=>{
 for(const id of ids){
  const {root,dialog}=harness(id)
  assert.equal(mountHeritage(root),true)
  assert.equal(mountHeritage(root),false)
  assert.equal(dialog.children[0].className,'ky-uc')
  assert.equal(dialog.children[1].className,'chu-hoi-tich')
  const links=dialog.querySelectorAll('a')
  assert.deepEqual(links.map(link=>link.href),heritage[id].sources.map(source=>source.url))
  assert.ok(links.every(link=>link.rel==='noopener noreferrer'&&link.target==='_blank'))
  assert.equal(dialog.querySelector('textarea').maxLength,noteLimit)
 }
 assert.equal(mountHeritage(null),false)
 assert.equal(mountHeritage(harness('__proto__').root),false)
})
test('typed notes are not stored until save; copy is user initiated; delete requires confirmation',async()=>{
 const {dialog,root,records,copied}=harness('o-an-quan')
 mountHeritage(root)
 const field=dialog.querySelector('textarea'),[save,copy,erase]=dialog.querySelectorAll('button')
 const key='cb-ky-uc-v1:o-an-quan'
 field.value=fixture
 await field.trigger('input')
 assert.equal(records.has(key),false)
 assert.equal(save.disabled,false)
 await save.trigger('click')
 assert.equal(records.get(key),fixture)
 assert.equal(save.disabled,true)
 assert.equal(copied.length,0)
 await copy.trigger('click')
 assert.deepEqual(copied,[fixture])
 await erase.trigger('click')
 assert.equal(records.get(key),fixture)
 assert.equal(erase.textContent,'Xác nhận xóa')
 await dialog.trigger('close')
 assert.equal(erase.textContent,'Xóa ghi chú')
 await erase.trigger('click')
 await erase.trigger('click')
 assert.equal(records.has(key),false)
 assert.equal(field.value,'')
 assert.equal(records.get('cb-hoi-v1-o-an-quan'),'unrelated fixture')
})
test('reopening a saved note reads only that game; failed clipboard selects text for manual copy',async()=>{
 const {dialog,root,records,copied}=harness('co-ganh',true)
 records.set('cb-ky-uc-v1:co-ganh',fixture)
 records.set('cb-ky-uc-v1:danh-dao','Khác')
 mountHeritage(root)
 const field=dialog.querySelector('textarea'),[save,copy]=dialog.querySelectorAll('button')
 assert.equal(field.value,fixture)
 assert.equal(save.disabled,true)
 await copy.trigger('click')
 assert.deepEqual(copied,[])
 assert.ok(field.focused&&field.selected)
 assert.equal(dialog.querySelector('.ky-uc-status').textContent,'Đã chọn nội dung. Dùng lệnh Sao chép trên thiết bị của bạn.')
})
