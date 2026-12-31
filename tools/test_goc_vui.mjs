import assert from 'node:assert/strict'
import {start,legal,move,choose} from '../assets/js/co-ganh.js'
import {payout} from '../assets/js/bau-cua.js'

assert.equal(payout([1,1],[0,2,3]),0)
assert.equal(payout([1,1],[1,2,1]),6)
assert.equal(payout([1,2,1],[1,1,1]),8)
assert.equal(payout([0,1,2],[0,1,2]),6)
const board=pieces=>({side:1,b:Object.assign(Array(25).fill(0),pieces),trap:null})
const four=move(board({7:-1,11:-1,13:-1,17:-1,18:1}),[18,12])
assert.deepEqual(four.ganh.sort((a,b)=>a-b),[7,11,13,17])
assert.deepEqual(move(board({0:-1,1:1,5:1,7:1}),[7,6]).vay,[0])
const trap=move(board({7:-1,11:1,13:1,12:1}),[12,17])
assert.equal(trap.trap,12)
assert.deepEqual(legal(trap),[[7,12]])
assert.equal(move(trap,[7,12]).ganh.length,2)
assert(!legal(board({1:1})).some(([,j])=>j===5))
for(let i=0;i<50;i++){
 let state=start()
 for(let n=0;n<80&&legal(state).length;n++){
  const moves=legal(state)
  const m=n%2?choose(state):moves[Math.floor(Math.random()*moves.length)]
  assert(moves.some(([a,z])=>a===m[0]&&z===m[1]))
  state=move(state,m)
  assert.equal(state.b.filter(Boolean).length,16)
 }
}

// Bẫy mở bắt buộc gánh ở cả ba mức.
for(const depth of [1,2,3]){
 assert.deepEqual(choose(trap,depth),[7,12])
 const state=start()
 const chooseOnce=choose(state,depth)
 assert(legal(state).some(m=>m.join()===chooseOnce.join()))
}
