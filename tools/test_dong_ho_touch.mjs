import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createTouchActivation,TAP_MOVE,COMPAT_WINDOW} from '../assets/js/dong-ho-touch.js'
const button={},other={},scroll={x:0,y:100}
const event=(patch={})=>({isTrusted:true,pointerType:'touch',pointerId:7,isPrimary:true,button:0,clientX:60,clientY:90,detail:1,...patch})
test('Một lần chạm tĩnh hợp lệ kích hoạt một hành động kể cả khi không có click hệ trình duyệt',()=>{
 const g=createTouchActivation(),e=event()
 g.down(e,button,scroll)
 assert.equal(g.up(e,button,scroll,true,100),button)
 assert.equal(g.up(e,button,scroll,true,101),null)
 assert.equal(g.suppressClick(e,120),true)
 // A retargeted native compatibility click at the same location is suppressed too.
 assert.equal(g.suppressClick(e,121),true)
})
test('Một lần chạm thật kế tiếp không bị nhầm với compatibility click trước',()=>{
 const g=createTouchActivation(),a=event(),b=event({pointerId:8})
 g.down(a,button,scroll);assert.equal(g.up(a,button,scroll,true,10),button)
 g.down(b,button,scroll);assert.equal(g.suppressClick(a,15),false)
 assert.equal(g.up(b,button,scroll,true,20),button)
 assert.equal(g.suppressClick(b,22),true)
})
test('Giữ click bàn phím, công nghệ trợ năng, chuột và click không trùng thời điểm/tọa độ',()=>{
 const g=createTouchActivation(),e=event()
 g.down(e,button,scroll);g.up(e,button,scroll,true,10)
 assert.equal(g.suppressClick(event({detail:0,pointerType:''}),15),false)
 assert.equal(g.suppressClick(event({pointerType:'mouse',sourceCapabilities:{firesTouchEvents:false}}),15),false)
 assert.equal(g.suppressClick(event({isTrusted:false}),15),false)
 assert.equal(g.suppressClick(event({clientY:200}),15),false)
 assert.equal(g.suppressClick(event({pointerId:99}),15),false)
 assert.equal(g.suppressClick(e,10+COMPAT_WINDOW+1),false)
 g.down(event({pointerType:'mouse'}),button,scroll);assert.equal(g.up(event({pointerType:'mouse'}),button,scroll,true,22),null)
})
test('Vuốt ra xa rồi quay về không tính là chạm nút, ngăn click sau cú vuốt',()=>{
 const g=createTouchActivation(),e=event()
 g.down(e,button,scroll)
 g.move(event({clientX:60+TAP_MOVE+1}),scroll)
 g.move(e,scroll)
 assert.equal(g.up(e,button,scroll,true,100),null)
 assert.equal(g.suppressClick(e,120),true)
})
test('Từ chối cuộn trang, nhả ngoài nút hoặc chuyển sang nút khác',()=>{
 const e=event(),g=createTouchActivation()
 g.down(e,button,scroll);g.scrolled();assert.equal(g.up(e,button,scroll,true,100),null)
 g.down(e,button,scroll);assert.equal(g.up(e,button,{x:0,y:140},true,120),null)
 g.down(e,button,scroll);assert.equal(g.up(e,button,scroll,false,140),null)
 g.down(e,button,scroll);assert.equal(g.up(e,other,scroll,true,160),null)
})
test('Hủy con trỏ, mất capture, nút bị tắt hoặc nhiều ngón tay không chạy callback',()=>{
 const e=event(),g=createTouchActivation(),secondary=event({isPrimary:false,pointerId:8})
 g.down(e,button,scroll);g.cancel(e,10);assert.equal(g.up(e,button,scroll,true,20),null)
 assert.equal(g.suppressClick(e,25),true)
 g.down(e,null,scroll);assert.equal(g.up(e,null,scroll,false,30),null)
 g.down(e,button,scroll);g.down(secondary,button,scroll);assert.equal(g.up(e,button,scroll,true,40),null)
 g.down(e,button,scroll);assert.equal(g.up(e,null,scroll,false,50),null)
})
