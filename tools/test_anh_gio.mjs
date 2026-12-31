import test from 'node:test'
import assert from 'node:assert/strict'
import {shelfThumbnails} from '../assets/js/anh-gio.js'

function mock(){
 const observers=[]
 class IntersectionObserver{
  constructor(callback,options){this.callback=callback;this.options=options;this.targets=new Set();this.disconnected=false;observers.push(this)}
  observe(el){this.targets.add(el)} unobserve(el){this.targets.delete(el)}
  disconnect(){this.disconnected=true;this.targets.clear()}
  emit(...entries){this.callback(entries,this)}
 }
 return {win:{IntersectionObserver},observers}
}
const target=()=>({isConnected:true})
const entry=(el,isIntersecting=true)=>({target:el,isIntersecting})
test('Only near-viewport thumbnails render once, even with duplicate notifications',()=>{
 const {win,observers}=mock(),shelf=shelfThumbnails(win),a=target(),b=target(),calls=[]
 shelf.add(a,()=>calls.push('a'));shelf.add(b,()=>calls.push('b'))
 assert.deepEqual(calls,[]);assert.equal(observers.length,1);assert.equal(observers[0].options.rootMargin,'240px')
 observers[0].emit(entry(a,false),entry(b,false));assert.deepEqual(calls,[])
 observers[0].emit(entry(a),entry(a));assert.deepEqual(calls,['a']);assert.equal(observers[0].targets.has(a),false)
 observers[0].emit(entry(b));assert.deepEqual(calls,['a','b'])
})
test('Rerender cancels queued callbacks; removed canvases do not draw',()=>{
 const {win,observers}=mock(),shelf=shelfThumbnails(win),a=target(),b=target(),calls=[]
 shelf.add(a,()=>calls.push('stale'));shelf.reset()
 assert.equal(observers[0].disconnected,true)
 shelf.add(a,()=>calls.push('new'));shelf.add(b,()=>calls.push('removed'))
 observers[0].emit(entry(a));assert.deepEqual(calls,[])
 b.isConnected=false
 observers[1].emit(entry(b),entry(a));assert.deepEqual(calls,['new'])
 assert.equal(observers[1].targets.size,0)
})
test('No observer or failure to observe preserves eager rendering',()=>{
 for(const win of [{},{IntersectionObserver:class{constructor(){throw Error('unsupported')}}},{IntersectionObserver:class{observe(){throw Error('unsupported')}disconnect(){}}}]){
  const calls=[],shelf=shelfThumbnails(win)
  shelf.add(target(),()=>calls.push(1));shelf.add(target(),()=>calls.push(2))
  assert.deepEqual(calls,[1,2]);shelf.reset()
 }
})
