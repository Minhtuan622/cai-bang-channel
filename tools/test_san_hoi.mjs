import assert from 'node:assert/strict'
import {layout,throwBall,strike,bindAimPointer,bindShotButton,directionText,targetText} from '../assets/js/san-hoi.js'
import test from 'node:test'

for(const wind of [-136,-102,-68,-34,0,34,68,102,136]){
  assert.deepEqual(throwBall(400-wind,200,wind,0),[740,340])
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

test('touch shot fires once even without click; native click, keyboard and canceled touch stay safe',()=>{
 let count=0,clock=100
 const button={disabled:false,getBoundingClientRect:()=>({left:10,top:20,right:100,bottom:70})}
 bindShotButton(button,()=>count++,()=>clock)
 const ev=(id,x=30,y=40,type='touch')=>({pointerId:id,pointerType:type,isPrimary:true,button:0,clientX:x,clientY:y,detail:1})
 // Browser trace: the touch down/up happens but click does not arrive.
 button.onpointerdown(ev(1));button.onpointerup(ev(1));button.onlostpointercapture(ev(1));assert.equal(count,1)
 // Immediate or delayed compatibility click is not another shot.
 clock+=380;button.onclick(ev(1));assert.equal(count,1)
 button.onpointerdown(ev(2));button.onpointerup(ev(2));clock+=200;button.onclick({...ev(2),pointerType:undefined});assert.equal(count,2)
 // A new touch with a real click works independently; mouse and keyboard remain usable.
 button.onpointerdown(ev(3));button.onpointerup(ev(3));button.onclick(ev(3));assert.equal(count,3)
 button.onpointerdown(ev(4,30,40,'mouse'));button.onclick(ev(4,30,40,'mouse'));assert.equal(count,4)
 button.onclick({detail:0,pointerType:'',clientX:0,clientY:0});assert.equal(count,5)
 // Scroll, slide out, canceled and secondary contacts must not initiate a shot.
 button.onpointerdown(ev(5));button.onpointermove(ev(5,60,40));button.onpointerup(ev(5,60,40));button.onclick(ev(5,60,40));assert.equal(count,5)
 button.onpointerdown(ev(6,93,40));button.onpointerup(ev(6,104,40));button.onclick(ev(6,104,40));assert.equal(count,5)
 button.onpointerdown(ev(7));button.onpointercancel(ev(7));button.onpointerup(ev(7));button.onclick(ev(7));assert.equal(count,5)
 button.onpointerdown({...ev(8),isPrimary:false});button.onpointerup(ev(8));button.onclick({...ev(8),isPrimary:false});assert.equal(count,5)
 button.disabled=true;button.onpointerdown(ev(9));button.onpointerup(ev(9));button.onclick(ev(9));assert.equal(count,5)
})


test('target descriptions report exact current geometry without wind compensation or predictions',()=>{
 assert.equal(directionText(-26),'Trái 26');assert.equal(directionText('0'),'Giữa');assert.equal(directionText(26),'Phải 26')
 assert.equal(targetText(true,{tx:378,ty:178,wind:34}),'Vị trí vòng trên sân: khoảng Trái 18, lực tương ứng 64%. Gió đẩy sang phải khoảng 8.5 đơn vị hướng. Vị trí này chưa bù gió.')
 assert.match(targetText(true,{tx:450,ty:230,wind:-68}),/Giữa, lực tương ứng 50%.*trái khoảng 17 đơn vị hướng/)
 assert.match(targetText(true,{tx:450,ty:230,wind:0}),/Lặng gió/)
 const coins=[{x:450,y:335},{x:378,y:95}];assert.equal(targetText(false,{coins}),'Vị trí 2 xu còn lại trên sân, xấp xỉ: xu 1, Giữa, lực tương ứng 22%; xu 2, Trái 18, lực tương ứng 86%.')
 assert.equal(targetText(false,{coins:coins.slice(1)}),'Vị trí 1 xu còn lại trên sân, xấp xỉ: xu 1, Trái 18, lực tương ứng 86%.')
 for(let offset=-18;offset<=18;offset++)assert.equal((targetText(false,{coins:layout(offset).map(([x,y])=>({x,y}))}).match(/xu \d+,/g)||[]).length,8)
})
