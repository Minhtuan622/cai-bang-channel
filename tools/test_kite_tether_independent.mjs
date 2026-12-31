import test from 'node:test'
import assert from 'node:assert/strict'
import {tetherFeedback,defaultKite,kitePhysicsParameters,initialFlight,initialPhysics,stepPhysics,flightAction} from '../assets/js/xuong-dieu.js'
const sample=(value={})=>({x:6,z:8,length:10,tension:4,status:'flying',windDirection:1,...value})
function actualArc(end,control){
 if(!control)return Math.hypot(end.x-400,end.y-360)
 let x=400,y=360,total=0
 for(let i=1;i<=256;i++){const t=i/256,u=1-t,nx=u*u*400+2*u*t*control.x+t*t*end.x,ny=u*u*360+2*u*t*control.y+t*t*end.y;total+=Math.hypot(nx-x,ny-y);x=nx;y=ny}
 return total
}
test('taut straight, near/slack and landed feedback distinguish actual load without fake strength',()=>{
 const tight=tetherFeedback(sample())
 assert.equal(tight.state,'taut');assert.equal(tight.straight,true);assert.equal(tight.load,50);assert.equal(tight.control,null)
 assert.equal(tight.path,'M400 360L454.00 292.00')
 const near=tetherFeedback(sample({length:10.01,tension:0}))
 assert.equal(near.state,'near');assert.equal(near.load,0);assert.match(near.path,/L/)
 const slack=tetherFeedback(sample({length:12,tension:9}))
 assert.equal(slack.state,'slack');assert.equal(slack.force,0);assert.equal(slack.load,0);assert.match(slack.path,/Q/)
 const landed=tetherFeedback(sample({x:0,z:0,length:.8,tension:9,status:'landed'}))
 assert.equal(landed.state,'landed');assert.equal(landed.load,0);assert.equal(landed.straight,true)
 const loads=[0,.1,1,4,20,160].map(tension=>tetherFeedback(sample({tension})).load)
 assert.ok(loads.every((v,i)=>v>=0&&v<=100&&(!i||v>=loads[i-1])))
 for(const invalid of [null,{},sample({x:NaN}),sample({length:-1})])assert.equal(tetherFeedback(invalid),null)
})
test('additional slack yields nondecreasing bounded curve length, preserves projected endpoints',()=>{
 let prior=0
 for(const length of [10,10.01,10.03,10.1,11,12,16,20,28]){
  const t=tetherFeedback(sample({length,tension:0}))
  assert.deepEqual(t.end,{x:454,y:292})
  assert.ok(t.renderedLength>=prior-1e-8)
  assert.ok(t.renderedLength<=t.targetLength+.1)
  assert.ok(Math.abs(actualArc(t.end,t.control)-t.renderedLength)<.5)
  if(t.control)assert.ok(t.control.x>=20&&t.control.x<=780&&t.control.y>=12&&t.control.y<=424)
  prior=t.renderedLength
 }
 const verticalLeft=tetherFeedback(sample({x:0,z:10,length:20,windDirection:-1,tension:0}))
 const verticalRight=tetherFeedback(sample({x:0,z:10,length:20,windDirection:1,tension:0}))
 assert.ok(verticalLeft.control.x<400&&verticalRight.control.x>400)
})
test('near-vertical bow avoids a discontinuous side flip for a tiny position change',()=>{
 const a=tetherFeedback(sample({x:-1.4,z:10,length:20,tension:0,windDirection:1}))
 const b=tetherFeedback(sample({x:-1.45,z:10,length:20,tension:0,windDirection:1}))
 assert.ok(Math.hypot(a.control.x-b.control.x,a.control.y-b.control.y)<20,'Tiny 5cm model displacement must not cause a large visual bow jump')
})
test('actual fixed-step states produce finite, bounded tether geometry and slack/force feedback',()=>{
 let checked=0,maxError=0,maxControl=0
 for(const shape of ['diamond','swallow','delta'])for(const tail of ['none','bows','ribbon','double'])for(const wind of [1,2,3])for(const dir of [-1,1])for(const line of [10,100])for(const steer of [-100,0,100]){
  const kite={...defaultKite(),shape,tail},params=kitePhysicsParameters(kite),c={...initialFlight(wind,dir),line,steer}
  let p=initialPhysics(kite,c)
  for(let n=0;n<360;n++){
   p=stepPhysics(p,n<180?c:{...c,line:110-line,dir:-dir,steer:-steer},params)
   if(n%15)continue
   const t=tetherFeedback(p);checked++
   assert.ok(t&&[t.distance,t.slack,t.force,t.load,t.direct,t.targetLength,t.renderedLength,t.width].every(Number.isFinite))
   assert.ok(t.load>=0&&t.load<=100&&t.width>=1.4&&t.width<=2.2+1e-8)
   assert.ok(t.end.x>=20&&t.end.x<=780&&t.end.y>=12&&t.end.y<=424)
   assert.ok(t.renderedLength>=t.direct-1e-7&&t.renderedLength<=t.targetLength+.1)
   if(t.state==='slack'){assert.equal(t.load,0);assert.ok(t.control)}
   else {assert.equal(t.control,null);assert.ok(t.straight)}
   if(t.control){assert.ok(t.control.x>=20-1e-8&&t.control.x<=780+1e-8&&t.control.y>=12-1e-8&&t.control.y<=424+1e-8);maxControl=Math.max(maxControl,Math.hypot(t.control.x-400,t.control.y-360))}
   const error=Math.abs(actualArc(t.end,t.control)-t.renderedLength);maxError=Math.max(maxError,error)
   assert.ok(error<.75)
  }
 }
 assert.equal(checked,10368)
 console.log('Tether sample measurements',JSON.stringify({checked,maxError,maxControl}))
})
test('actual wind direction is a physics state, not a queued control while paused',()=>{
 const kite=defaultKite(),params=kitePhysicsParameters(kite),c=initialFlight(2,1)
 const p=initialPhysics(kite,c),queued=flightAction(c,'dir',-1)
 assert.equal(p.windDirection,1);assert.equal(queued.dir,-1)
 assert.deepEqual(tetherFeedback(p),tetherFeedback(p))
 const next=stepPhysics(p,queued,params)
 assert.equal(next.windDirection,-1);assert.equal(p.windDirection,1)
})
