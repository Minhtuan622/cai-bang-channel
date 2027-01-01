import assert from 'node:assert/strict'
import {huyHieu,duongTham} from '../assets/js/hoi-lang-song.js'
import {tienDo} from '../assets/js/tro-nhanh.js'

assert.equal(huyHieu('co-tuong',{saved:{time:1},count:3}),'Đang chơi dở')
assert.equal(huyHieu('nhay-sap',{best:230,count:2}),'Kỷ lục 230')
assert.equal(huyHieu('nem-con',{best:4,count:1}),'Kỷ lục 4/5')
assert.equal(huyHieu('bau-cua',{best:44,count:1}),'Đã chơi')
assert.equal(huyHieu('co-ganh',{}),'')
for(let dich=0;dich<6;dich++){
  const duong=duongTham(6,dich)
  assert.equal(duong.at(-1).o,dich)
  assert.ok(duong.every(b=>b.o>=0&&b.o<6))
  assert.ok(duong.every((b,i)=>!i||b.cho>=duong[i-1].cho))
  assert.ok(duong.reduce((t,b)=>t+b.cho,0)<2000)
}
assert.equal(tienDo(300,[80,250,600]),50)
assert.equal(tienDo(900,[80,250,600]),100)
