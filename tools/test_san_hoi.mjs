import assert from 'node:assert/strict'
import {layout,throwBall,strike} from '../assets/js/san-hoi.js'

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
