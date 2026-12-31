// Chạy bằng node tools/test_co_tuong.mjs
import assert from 'node:assert/strict'
import {start,legal,after,check,targets} from '../assets/js/co-tuong.js'

function count(b,side,depth){
  if(!depth)return 1
  return legal(b,side).reduce((sum,m)=>sum+count(after(b,m),-side,depth-1),0)
}
assert.deepEqual([1,2,3].map(d=>count(start(),1,d)),[44,1920,79666])
const board=pieces=>Object.assign(Array(90).fill(0),pieces)
// Chắn hai tướng, không được dời xe ra khỏi cột.
const pin=board({4:-1,85:1,40:5})
assert(!check(pin,1))
assert(check(after(pin,[40,41]),1))
assert(!legal(pin,1).some(([a,b])=>a===40&&b===41))
// Chân mã, mắt tượng, sông, ngòi pháo.
assert(!targets(board({82:4,73:7}),82).includes(65))
assert(!targets(board({83:3,75:7}),83).includes(67))
assert(!targets(board({47:3}),47).includes(31))
assert(targets(board({64:6,46:7,1:-4}),64).includes(1))
assert(!targets(board({64:6,46:7,19:-6,1:-4}),64).includes(1))
assert.deepEqual(targets(board({40:7}),40),[31,39,41])
// Hết nước đi và chiếu bí.
const stuck=board({4:-1,85:1,12:5,14:5,22:7})
assert(!check(stuck,-1))
assert.equal(legal(stuck,-1).length,0)
stuck[13]=5
assert(check(stuck,-1))
assert.equal(legal(stuck,-1).length,0)

import {puzzle,mates} from '../assets/js/co-tuong.js'
const unique=new Set()
for(let n=0;n<366;n++){
  const b=puzzle(n)
  assert(!check(b,1)&&!check(b,-1))
  assert.equal(mates(b).length,1)
  unique.add(b.join())
}
assert.equal(unique.size,366)
