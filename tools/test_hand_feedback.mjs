import test from 'node:test'
import assert from 'node:assert/strict'
import {start,move,moveFeedback,pitName} from '../assets/js/o-an-quan.js'
import {strike,layout,contactMotion,throwOutcome,throwBall} from '../assets/js/san-hoi.js'

function record(state,i,step){
  const frames=[]
  const end=move(state,i,step,(s,k,label,kind,points)=>frames.push([structuredClone(s),k,label,kind,points]))
  assert.deepEqual(end,move(state,i,step))
  return {frames,end}
}
test('stone feedback follows every real lift, landing and capture without changing game state',()=>{
  let state=start(),count=0,captures=0
  for(let seed=0;seed<16;seed++){
    state=start()
    for(let n=0;n<140&&!state.over;n++){
      const turn=state.turn
      const options=(turn?[1,2,3,4,5]:[11,10,9,8,7]).filter(i=>state.pits[i]>0)
      if(!options.length)break
      const previous=structuredClone(state)
      const {frames,end}=record(state,options[(seed*13+n*7)%options.length],(seed+n)%2?1:-1)
      assert.deepEqual(state,previous)
      let before=previous,lastLand=-1,total=0,actualCaptures=[]
      for(const [frame,i,label,kind,points] of frames){
        if(kind==='land'){
          assert.equal(frame.pits[i],before.pits[i]+1)
          assert.equal(frame.score[turn],before.score[turn])
          assert.equal(label,'Đang rải quân')
          lastLand=i
        }else if(kind==='lift'){
          assert(before.pits[i]>0)
          assert.equal(frame.pits[i],0)
        }else if(kind==='capture'){
          assert(points>0)
          assert.equal(points,before.pits[i]+(before.kings[i/6]?5:0))
          assert.equal(frame.score[turn]-before.score[turn],points)
          assert.equal(frame.pits[i],0)
          assert.equal(frame.kings[i/6]||false,false)
          total+=points
          actualCaptures.push(i)
          captures++
        }else assert.equal(kind,'refill')
        before=frame
      }
      const feedback=moveFeedback(frames)
      assert.equal(feedback.landed,lastLand)
      assert.equal(feedback.points,total)
      assert.deepEqual(feedback.captures,actualCaptures)
      assert(feedback.text.includes(pitName(lastLand)))
      assert.equal(feedback.text.includes('Không ăn quân'),total===0)
      state=end
      count++
    }
  }
  assert(count>200)
  assert(captures>50)
})

test('no capture cue or score is fabricated; exact pit names remain readable without audio or motion',()=>{
  const state=start()
  state.pits=Array(12).fill(0);state.pits[10]=1;state.pits[3]=2
  state.kings=[true,true]
  const noCapture=record(state,10,-1)
  assert.deepEqual(moveFeedback(noCapture.frames),{landed:9,captures:[],points:0,text:'Viên cuối: hàng dưới, ô 3 · Không ăn quân'})
  state.pits[8]=0;state.pits[7]=3
  const capture=record(state,10,-1)
  assert.deepEqual(moveFeedback(capture.frames).captures,[7])
  assert(moveFeedback(capture.frames).text.includes('Ăn 3 điểm tại hàng dưới, ô 5'))
  assert.equal(pitName(6),'quan phải')
})

test('throw outcome marker is exact endpoint, neutral on miss, same boundary and directional text',()=>{
  for(const wind of [-136,-102,-68,-34,0,34,68,102,136]){
    const target=[400,200]
    for(const [dx,dy] of [[0,0],[40,0],[41,0],[-55,0],[0,50],[0,-45],[30,30]]){
      const x=target[0]+dx-wind,y=target[1]+dy
      const result=throwOutcome(x,y,wind,...target)
      assert.deepEqual(result.point,throwBall(x,y,wind,1))
      assert.equal(result.hit,Math.hypot(dx,dy)<=40)
      assert.equal(result.message.includes('+1 điểm'),result.hit)
      if(!result.hit)assert.equal(result.message,Math.abs(dx)>Math.abs(dy)?(dx>0?'Lệch phải.':'Lệch trái.'):(dy>0?'Ném hơi thấp.':'Ném hơi cao.'))
    }
  }
})
test('coin motion is bounded and points outwards from exact collision frame, never a miss',()=>{
  let contacts=0
  for(let offset=-18;offset<=18;offset++){
    const coins=layout(offset).map(([x,y])=>({x,y}))
    assert.deepEqual(contactMotion(strike(450,420,coins),0),[0,0])
    for(const x of [190,260,340,450,520,640,710]){
      const shot=strike(x,40,coins)
      shot.hits.forEach((coin,i)=>{
        const [vx,vy]=contactMotion(shot,i)
        assert(Math.hypot(vx,vy)<=30.00001)
        const [px,py]=shot.frames.find(([, ,count])=>count>i)
        assert((coin.x-px)*vx+(coin.y-py)*vy>=0)
        contacts++
      })
      assert.deepEqual(contactMotion(shot,shot.hits.length),[0,0])
    }
  }
  assert(contacts>30)
})
