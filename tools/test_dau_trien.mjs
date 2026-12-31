import assert from 'node:assert/strict'
import test from 'node:test'
import {derivePassport,readPassport} from '../assets/js/dau-trien.js'
import {finish} from '../assets/js/so-hoi.js'
import {save} from '../assets/js/giu-van.js'

const row=(overrides={})=>({count:1,win:0,loss:0,tie:1,duo:0,best:0,...overrides})
const skill=(best,count=1)=>row({count,tie:0,best})
const ids=['co-tuong','o-an-quan','co-ganh','nem-con','danh-dao','bau-cua']
const store=()=>{
 const entries=new Map()
 return {entries,getItem:key=>entries.get(key)??null,setItem:(key,value)=>entries.set(key,value),removeItem:key=>entries.delete(key)}
}
test('A new traveler sees all six available stamps, none awarded',()=>{
 const book=derivePassport()
 assert.deepEqual(book.stamps.map(s=>s.id),ids)
 assert.equal(book.count,0)
 assert.equal(book.milestones.every(item=>!item.earned&&item.value===0),true)
})
test('Actual completed game writes grant exactly one stamp per game without a new store',()=>{
 const storage=globalThis.localStorage=store()
 finish('co-tuong','loss','Thua')
 finish('o-an-quan','tie','Hòa')
 finish('co-ganh','win','Hai người',0,true)
 finish('nem-con','score','Lọt vòng',5)
 finish('danh-dao','score','Thu đủ xu',8)
 finish('bau-cua','loss','Hết điểm',0)
 const first=readPassport(storage)
 assert.equal(first.count,6)
 assert.ok(first.milestones.every(item=>item.earned))
 assert.equal(storage.entries.size,6)
 const before=[...storage.entries]
 assert.deepEqual(readPassport(storage),first)
 assert.deepEqual([...storage.entries],before)
 finish('co-tuong','win','Thắng')
 finish('bau-cua','win','Điểm ảo',300)
 assert.deepEqual(readPassport(storage),first)
})
test('Saved unfinished ván, erased resume and reload do not award a stamp',()=>{
 const storage=globalThis.localStorage=store()
 save('co-tuong',{history:[{}]},'Ván dở')
 assert.equal(readPassport(storage).count,0)
 save('co-tuong',null)
 assert.equal(readPassport(storage).count,0)
 finish('co-tuong','tie','Hòa')
 assert.equal(readPassport(storage).count,1)
 assert.equal(readPassport(storage).count,1)
})
test('Legacy aggregate records, zero skill score, two players and all outcomes count once',()=>{
 const records={'co-tuong':row({count:8,win:1,tie:2,loss:3,duo:2}),'o-an-quan':row({duo:1,tie:0}),'co-ganh':row({tie:0,loss:1}),'nem-con':skill(0),'danh-dao':skill(3),'bau-cua':row({best:300})}
 const book=derivePassport(records)
 assert.equal(book.count,6)
 assert.deepEqual(book.milestones.map(item=>item.earned),[true,false,true])
 assert.equal(book.milestones[1].value,0)
})
test('Skill milestone waits for both perfect results and impossible scores fail closed',()=>{
 assert.equal(derivePassport({'nem-con':skill(5),'danh-dao':skill(7)}).milestones[1].value,1)
 assert.equal(derivePassport({'nem-con':skill(5),'danh-dao':skill(8)}).milestones[1].earned,true)
 const bad=derivePassport({'nem-con':skill(6),'danh-dao':skill(9)})
 assert.equal(bad.count,0)
 assert.deepEqual(bad.invalid,['nem-con','danh-dao'])
})
test('Bầu cua neutral first play only, never rewards point totals, outcomes or repeat play',()=>{
 const base=derivePassport({'bau-cua':row()})
 for(const alternative of [row({win:1,tie:0,best:900}),row({tie:0,loss:1,best:0}),row({count:99,win:29,loss:50,tie:20,best:3000})]){
  assert.deepEqual(derivePassport({'bau-cua':alternative}),base)
 }
 assert.equal(base.count,1)
 assert.equal(base.milestones.every(item=>!item.earned),true)
})
test('Malformed or inconsistent aggregate records fail closed without affecting valid records',()=>{
 const corrupt=[null,[],{},row({count:0}),row({count:-1}),row({count:1.5}),row({win:1}),row({best:1}),row({duo:2}),row({count:Number.MAX_SAFE_INTEGER+1}),row({count:'1'}),Object.create(row())]
 for(const value of corrupt){
  const book=derivePassport({'co-tuong':value,'co-ganh':row()})
  assert.equal(book.count,1)
  assert.deepEqual(book.invalid,['co-tuong'])
 }
})
test('Storage unavailable, malformed JSON, and storage deletion cannot fabricate stamps',()=>{
 const storage=store()
 storage.setItem('cb-so-hoi-co-tuong','{')
 storage.setItem('cb-so-hoi-co-ganh',JSON.stringify(row()))
 assert.deepEqual(readPassport(storage).invalid,['co-tuong'])
 assert.equal(readPassport(storage).count,1)
 storage.removeItem('cb-so-hoi-co-ganh')
 assert.equal(readPassport(storage).count,0)
 assert.equal(readPassport({getItem(){throw new Error('blocked')}}).unavailable,true)
})
