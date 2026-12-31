// Nút in nhận thao tác chạm hợp lệ trực tiếp; vẫn giữ click chuẩn của chuột,
// bàn phím và công nghệ trợ năng. Không mô phỏng hoặc phát click.
export const TAP_MOVE=10,TAP_SCROLL=2,COMPAT_WINDOW=800
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const at=e=>({x:e.clientX,y:e.clientY})
const compatible=(e,guard,now)=>{
 if(!guard||!e.isTrusted||e.detail===0||now<guard.time||now-guard.time>COMPAT_WINDOW)return false
 if(e.pointerType&&e.pointerType!=='touch'&&e.sourceCapabilities?.firesTouchEvents!==true)return false
 if(e.sourceCapabilities?.firesTouchEvents===false&&e.pointerType!=='touch')return false
 if(e.pointerType==='touch'&&e.pointerId>0&&e.pointerId!==guard.id)return false
 return distance(at(e),guard.point)<=TAP_MOVE
}
export function createTouchActivation(){
 let pending=null,compat=null
 function violates(e,scroll){
   return distance(at(e),pending.point)>TAP_MOVE||distance(scroll,pending.scroll)>TAP_SCROLL
 }
 function suppress(e,now){
   compat={id:pending.id,time:now,point:Number.isFinite(e?.clientX)&&Number.isFinite(e?.clientY)?at(e):pending.point}
 }
 return {
   down(e,button,scroll){
     if(!e.isTrusted)return
     // A new physical pointerdown identifies a distinct input, never its predecessor's click.
     compat=null
     if(pending){
       if(!e.isPrimary){pending.invalid=true;return}
       pending=null
     }
     if(e.pointerType!=='touch'||!e.isPrimary||e.button!==0||!button)return
     pending={id:e.pointerId,button,point:at(e),scroll,invalid:false}
   },
   move(e,scroll){if(pending&&e.pointerId===pending.id&&violates(e,scroll))pending.invalid=true},
   scrolled(scroll){if(pending&&(!scroll||distance(scroll,pending.scroll)>TAP_SCROLL))pending.invalid=true},
   cancel(e,now){if(pending&&e.pointerId===pending.id){suppress(e,now);pending=null}},
   up(e,button,scroll,inside,now){
     if(!e.isTrusted||!pending||e.pointerType!=='touch'||e.pointerId!==pending.id)return null
     // Suppress a possible browser compatibility click even after a rejected swipe.
     suppress(e,now)
     const valid=!pending.invalid&&e.isPrimary&&e.button===0&&button===pending.button&&inside&&!violates(e,scroll)
     const result=valid?pending.button:null
     pending=null
     return result
   },
   suppressClick(e,now){return compatible(e,compat,now)}
 }
}
export function bindWorkshopButtons(root,win=window){
 const guard=createTouchActivation(),actions=new WeakMap(),doc=root.ownerDocument
 const scroll=()=>({x:win.scrollX,y:win.scrollY}),now=()=>win.performance.now()
 const buttonFrom=target=>{
   const button=target?.closest?.('button')
   return button&&root.contains(button)&&actions.has(button)&&!button.disabled&&!button.closest('[hidden]')?button:null
 }
 root.addEventListener('pointerdown',e=>guard.down(e,buttonFrom(e.target),scroll()),true)
 root.addEventListener('pointermove',e=>guard.move(e,scroll()),true)
 root.addEventListener('pointercancel',e=>guard.cancel(e,now()),true)
 root.addEventListener('lostpointercapture',e=>guard.cancel(e,now()),true)
 win.addEventListener('scroll',e=>guard.scrolled(e.target===win||e.target===doc?scroll():null),{capture:true,passive:true})
 root.addEventListener('pointerup',e=>{
   const target=buttonFrom(e.target),hit=buttonFrom(doc.elementFromPoint(e.clientX,e.clientY))
   const button=guard.up(e,target,scroll(),target!==null&&target===hit,now())
   // Real user pointerup activation runs the same callback as native click.
   if(button&&button.isConnected&&!button.disabled)actions.get(button)?.()
 },true)
 function suppress(e){
   if(!guard.suppressClick(e,now()))return false
   e.preventDefault();e.stopImmediatePropagation();return true
 }
 // A stage change can hide/reposition a button before the compatibility click.
 // Catch even a retargeted click on a newly revealed control.
 root.addEventListener('click',suppress,true)
 return (button,action)=>{
   actions.set(button,action)
   button.addEventListener('click',e=>{
     if(!suppress(e)&&!button.disabled&&button.isConnected)action()
   })
 }
}
