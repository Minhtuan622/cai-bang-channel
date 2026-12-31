import test from 'node:test'
import assert from 'node:assert/strict'
import {defaultKite,kitePhysicsParameters,initialFlight,initialPhysics,flightAction,stepPhysics,advancePhysics,settlePhysics,physicsPose,PHYSICS_DT} from '../assets/js/xuong-dieu.js'

const EPS=1e-7
const near=(a,b,tol=EPS)=>assert.ok(Math.abs(a-b)<=tol,`${a} vs ${b}`)
const controls=initialFlight(2,1)
const kite={...defaultKite(),shape:'diamond',tail:'double'}
const params=kitePhysicsParameters(kite)

test('fixed 1/120 step is independent of 30/60/120 rendered frames under identical input changes',()=>{
 near(PHYSICS_DT,1/120,1e-12)
 function run(fps){
  let p=initialPhysics(kite,controls),accumulator=0,steps=0
  const schedule=[controls,{...controls,line:100,steer:80},{...controls,wind:3,dir:-1,steer:-100},{...controls,line:10},{...controls,line:60,wind:1,dir:1}]
  for(const c of schedule)for(let frame=0;frame<fps;frame++){
   const next=advancePhysics(p,c,params,accumulator,1/fps)
   p=next.physics;accumulator=next.accumulator;steps+=next.steps
  }
  return {p,steps}
 }
 const expected=run(120)
 assert.equal(expected.steps,600)
 assert.deepEqual(run(30),expected)
 assert.deepEqual(run(60),expected)
 near(expected.p.time,5)
 const start=initialPhysics(kite,controls)
 const catchup=advancePhysics(start,controls,params,0,60)
 assert.equal(catchup.steps,12);near(catchup.physics.time,.1);assert.ok(catchup.accumulator<=PHYSICS_DT)
})

test('isolated gravity, apparent-wind drag and lift produce the correct acceleration directions',()=>{
 const c={...controls,line:100}
 const start={...initialPhysics(kite,c),x:0,z:8,vx:0,vz:0}
 // Disable the aerodynamic area and damping ONLY in this isolated force test.
 // The actual user presets still use nonzero area and damping below.
 const gravity=stepPhysics(start,c,{...params,area:0,damping:0})
 near(gravity.vz,-9.81*PHYSICS_DT,1e-9);near(gravity.vx,0);near(gravity.tension,0)
 assert.ok(gravity.z<start.z)
 const dragOnly={...params,lift:0,damping:0}
 const fromRest=stepPhysics(start,c,dragOnly)
 const towardLeft=stepPhysics(start,{...c,dir:-1},dragOnly)
 assert.ok(fromRest.vx>0&&towardLeft.vx<0)
 const fast={...start,vx:10}
 const relativeDrag=stepPhysics(fast,c,dragOnly)
 assert.ok(relativeDrag.vx<10,'Kite faster than apparent wind must experience opposing drag')
 const lifted=stepPhysics(start,c,params)
 assert.ok(lifted.vz>fromRest.vz&&lifted.vz>0,'Actual nonzero lift must oppose gravity with enough wind')
 assert.deepEqual(start,{...initialPhysics(kite,c),x:0,z:8,vx:0,vz:0},'Stepper cannot mutate caller state')
})

test('unilateral line constraint: taut pulls inward, slack exerts no tension, reel rates bounded',()=>{
 const c={...controls,line:28}
 const p={...initialPhysics(kite,c),x:10,z:0,vx:5,vz:0}
 const taut=stepPhysics(p,c,params)
 assert.ok(Math.hypot(taut.x,taut.z)<=taut.length+EPS)
 assert.ok(taut.tension>0)
 const radial=(taut.vx*taut.x+taut.vz*taut.z)/Math.hypot(taut.x,taut.z)
 assert.ok(radial<=EPS)
 const slack={...p,x:2,z:2,vx:-1,vz:0}
 const free=stepPhysics(slack,c,params)
 assert.ok(Math.hypot(free.x,free.z)<free.length-1)
 assert.equal(free.tension,0)
 for(const target of [10,100]){
  const changed=stepPhysics(slack,{...c,line:target},params)
  assert.ok(Math.abs(changed.length-slack.length)<=2.6*PHYSICS_DT+EPS)
  assert.equal(Math.sign(changed.length-slack.length),Math.sign(target-28))
 }
 const landing=stepPhysics(slack,flightAction(c,'land'),params)
 assert.ok(landing.length<slack.length)
 assert.ok(slack.length-landing.length<=4.5*PHYSICS_DT+EPS)
})

test('tail changes real rotational damping in the simulated motion, not just rendering',()=>{
 const values={}
 for(const tail of ['none','bows','ribbon','double']){
  const k={...kite,tail},a=kitePhysicsParameters(k)
  let p={...initialPhysics(k,controls),x:0,z:6,angle:0,angularVelocity:70}
  let angularTravel=0
  for(let n=0;n<120;n++){
   p=stepPhysics(p,controls,a);angularTravel+=Math.abs(p.angularVelocity)
  }
  values[tail]={rotation:a.rotation,meanAbsAngularVelocity:angularTravel/120}
 }
 assert.ok(values.double.rotation>values.none.rotation)
 assert.ok(values.double.meanAbsAngularVelocity<values.none.meanAbsAngularVelocity)
 console.log('Tail disturbance, simulated mean |angular velocity|:',JSON.stringify(values))
})

test('physical tail pose lags the body and responds over multiple fixed steps',()=>{
 let p=initialPhysics(kite,controls)
 const trace=[]
 for(let n=0;n<240;n++){
  const c=n<60?controls:{...controls,dir:-1,steer:100}
  p=stepPhysics(p,c,params)
  trace.push([p.angle,p.tailAngle,p.tailVelocity])
 }
 assert.ok(trace.some(([body,tail])=>Math.abs(body-tail)>1))
 assert.ok(trace.some(([,tail])=>Math.abs(tail)>1))
 assert.ok(trace.every(([,tail,velocity])=>Math.abs(tail)<=45&&Math.abs(velocity)<=90))
})

test('gusts evolve with simulation time deterministically, not wall-clock randomness',()=>{
 function run(){
  let p=initialPhysics(kite,controls)
  const winds=[]
  for(let n=0;n<600;n++){p=stepPhysics(p,controls,params);winds.push(p.windSpeed)}
  return {winds,p}
 }
 const first=run();assert.deepEqual(run(),first)
 assert.ok(Math.max(...first.winds)-Math.min(...first.winds)>.1)
})

test('432 legal extreme profiles: finite bounded trajectories, changed controls, landing and reset',()=>{
 const stats={profiles:0,steps:0,maxSpeed:0,maxTension:0,maxLandingSeconds:0,minX:Infinity,maxX:-Infinity,minY:Infinity,maxY:-Infinity}
 const maxArtworkRadius=79.55 // conservative radius for scaled .46 SVG incl. maximum diamond tail/stroke
 function check(p){
  stats.steps++
  assert.ok(Object.values(p).filter(v=>typeof v==='number').every(Number.isFinite))
  const speed=Math.hypot(p.vx,p.vz),distance=Math.hypot(p.x,p.z)
  assert.ok(speed<=13+EPS)
  assert.ok(p.z>=0&&p.tension>=0&&distance<=p.length+EPS)
  assert.ok(Math.abs(p.angle)<=45&&Math.abs(p.angularVelocity)<=100&&Math.abs(p.tailAngle)<=45&&Math.abs(p.tailVelocity)<=90)
  if(distance<p.length-1e-6)assert.equal(p.tension,0)
  const pose=physicsPose(p)
  assert.ok(Object.values(pose).every(Number.isFinite))
  assert.ok(pose.slack>=0&&pose.sag>=0&&pose.sag<=55)
  assert.ok(pose.x-maxArtworkRadius>=0&&pose.x+maxArtworkRadius<=800)
  assert.ok(pose.y-maxArtworkRadius>=0&&pose.y+maxArtworkRadius<=440)
  stats.maxSpeed=Math.max(stats.maxSpeed,speed);stats.maxTension=Math.max(stats.maxTension,p.tension)
  stats.minX=Math.min(stats.minX,pose.x);stats.maxX=Math.max(stats.maxX,pose.x)
  stats.minY=Math.min(stats.minY,pose.y);stats.maxY=Math.max(stats.maxY,pose.y)
 }
 for(const shape of ['diamond','swallow','delta'])for(const tail of ['none','bows','ribbon','double'])for(const wind of [1,2,3])for(const dir of [-1,1])for(const line of [10,100])for(const steer of [-100,0,100]){
  stats.profiles++
  const k={...kite,shape,tail},a=kitePhysicsParameters(k),c={...initialFlight(wind,dir),line,steer}
  const changed={...c,line:110-c.line,steer:-c.steer,dir:-c.dir}
  let p=initialPhysics(k,c)
  for(let n=0;n<1200;n++){
   const previous=p
   p=stepPhysics(p,n<600?c:changed,a);check(p)
   assert.ok(Math.abs(p.length-previous.length)<=2.6*PHYSICS_DT+EPS)
  }
  const landing=flightAction(changed,'land')
  let n=0
  while(p.status!=='landed'&&n<12*120){
   const previous=p
   p=stepPhysics(p,landing,a);n++;check(p)
   assert.ok(Math.abs(p.length-previous.length)<=4.5*PHYSICS_DT+EPS)
  }
  assert.equal(p.status,'landed')
  assert.equal(p.z,0);assert.equal(p.vz,0);assert.equal(p.tension,0);assert.equal(p.tailAngle,0);assert.equal(p.tailVelocity,0)
  assert.equal(stepPhysics(p,changed,a),p)
  assert.equal(flightAction(landing,'steer',100),landing)
  stats.maxLandingSeconds=Math.max(stats.maxLandingSeconds,n/120)
  const reset=flightAction(landing,'reset')
  assert.equal(reset.status,'flying')
  assert.equal(initialPhysics(k,reset).time,0)
 }
 assert.equal(stats.profiles,432)
 console.log('Synthetic extreme simulation measurements:',JSON.stringify(stats))
})

test('reduced-motion settling reuses fixed-step physics and terminal landing, reproducibly',()=>{
 const p=initialPhysics(kite,controls)
 const settled=settlePhysics(p,controls,params)
 let expected=p
 for(let n=0;n<5*120;n++)expected=stepPhysics(expected,controls,params)
 assert.deepEqual(settled,expected)
 const land=flightAction(controls,'land')
 const terminal=settlePhysics(settled,land,params)
 assert.equal(terminal.status,'landed')
 assert.equal(terminal.z,0)
 assert.deepEqual(settlePhysics(settled,land,params),terminal)
})
