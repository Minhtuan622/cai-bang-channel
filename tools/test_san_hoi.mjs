import assert from 'node:assert/strict'
import {layout,throwBall,strike,bindAimPointer} from '../assets/js/san-hoi.js'
import test from 'node:test'

for(const wind of [-136,-102,-68,-34,0,34,68,102,136]){
  assert.deepEqual(throwBall(400-wind,200,wind,0),[450,490])
  assert.deepEqual(throwBall(400-wind,200,wind,1),[400,200])
}
for(let offset=-18;offset<=18;offset++){
  let coins=layout(offset).map(([x,y])=>({x,y}))
  assert.equal(strike(450,420,coins).hits.length,0)
  for(const d of [-148+offset,148+offset]){
    const x=450+4*Math.round(d*470/264/4)
    const {hits}=strike(x,40,coins)
    assert.equal(hits.length,2)
    coins=coins.filter(c=>!hits.includes(c))
  }
  for(let i=0;i<4;i++){
    const {x,y}=coins.at(-1)
    const {hits}=strike(450+4*Math.round((x-450)/4),420-3.8*Math.round((420-y)/3.8),coins)
    coins=coins.filter(c=>!hits.includes(c))
  }
  assert.equal(coins.length,0)
}

test('primary aiming pointer releases on up/cancel without stealing another gesture',()=>{
 let active=null, enabled=true
 const moved=[], released=[]
 const field={setPointerCapture(id){active=id},hasPointerCapture(id){return active===id},releasePointerCapture(id){released.push(id);active=null}}
 bindAimPointer(field,()=>enabled,e=>moved.push([e.pointerId,e.clientX]))
 const ev=(id,x=10,primary=true)=>({pointerId:id,clientX:x,isPrimary:primary,button:0})
 field.onpointerdown(ev(7,10));field.onpointermove(ev(7,30));field.onpointermove(ev(9,40));field.onpointerdown(ev(9,50,false))
 assert.deepEqual(moved,[[7,10],[7,30]])
 field.onpointerup(ev(9));assert.equal(active,7)
 field.onpointerup(ev(7));assert.equal(active,null);assert.deepEqual(released,[7]);field.onpointermove(ev(7,99));assert.equal(moved.length,2)
 field.onpointerdown(ev(8,40));field.onpointercancel(ev(8));assert.deepEqual(released,[7,8]);assert.equal(active,null)
 field.onpointerdown(ev(11,20));field.onlostpointercapture(ev(8));field.onpointermove(ev(11,30));assert.deepEqual(moved.at(-1),[11,30]);active=null;field.onlostpointercapture(ev(11));field.onpointermove(ev(11,80));assert.deepEqual(moved.at(-1),[11,30]);
 enabled=false;field.onpointerdown(ev(12));assert.equal(active,null)
})
