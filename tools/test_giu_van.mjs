import {test} from 'node:test'
import assert from 'node:assert/strict'
import {validateGameSave,inspectSave,read,save,restoreBoard,discardInvalidSave} from '../assets/js/giu-van.js'
import {start as chessStart,legal as chessLegal,after as chessAfter} from '../assets/js/co-tuong.js'
import {start as ganhStart,legal as ganhLegal,move as ganhMove} from '../assets/js/co-ganh.js'
import {start as quanStart,move as quanMove} from '../assets/js/o-an-quan.js'
import {layout} from '../assets/js/san-hoi.js'
import {movesCode} from '../assets/js/ban-hoi.js'
const key=id=>'cb-hoi-v1-'+id
function storage(entries={}){
 const m=new Map(Object.entries(entries)),writes=[]
 return {m,writes,getItem:k=>m.get(k)??null,setItem(k,v){writes.push(k);m.set(k,v)},removeItem(k){writes.push(k);m.delete(k)}}
}
const envelope=(data,time=1830000000000,detail='Ván kiểm thử')=>JSON.stringify({time,data,detail})
const serialized=v=>JSON.parse(JSON.stringify(v))
function fixtures(){
 const b=chessStart(),m=chessLegal(b,1)[0]
 const g=ganhStart(),n=ganhLegal(g)[0]
 return {
  'co-tuong':{duo:true,history:[{b,side:1},{b:chessAfter(b,m),side:-1,move:m,note:'Nước hợp lệ'}]},
  'co-ganh':{duo:true,history:[g,ganhMove(g,n)]},
  'o-an-quan':{duo:true,state:quanMove(quanStart(),7,-1),last:'Lượt đã chốt',turns:[[7,0]]},
  'bau-cua':{balance:30,bets:[0,3],previous:[],result:''},
  'nem-con':{round:1,score:1,wind:-34,tx:345.2,ty:178.5,message:'Lọt vòng!',aim:'-10',power:'50'},
  'danh-dao':{round:1,score:2,wind:0,message:'Thu được 2 xu.',aim:'20',power:'100',coins:layout(0).slice(2)}
 }
}
test('Six current legal game saves round-trip exactly, including real engine-generated board turns',()=>{
 const s=storage(),f=fixtures()
 for(const [id,data] of Object.entries(f)){
   assert.equal(validateGameSave(id,data),true,id)
   assert.equal(save(id,data,'Ván đang chơi',s),true,id)
   const got=inspectSave(id,s)
   assert.equal(got.status,'ok');assert.deepEqual(got.item.data,serialized(data))
   assert.deepEqual(read(id,()=>true,s).data,serialized(data))
 }
 assert.deepEqual(restoreBoard('co-tuong',90,s),serialized(f['co-tuong']));assert.deepEqual(restoreBoard('co-ganh',25,s),serialized(f['co-ganh']))
 assert.equal(restoreBoard('co-tuong',25,s),undefined)
})
test('Legacy legal records retain optional history/display fields and real negative borrowing scores',()=>{
 const f=fixtures(),chess=f['co-tuong']
 const old={...chess,history:chess.history.map(({b,side})=>({b,side}))}
 assert.equal(validateGameSave('co-tuong',old),true)
 assert.equal(movesCode(old.history),null,'missing old move metadata should not throw or fabricate share code')
 assert.equal(validateGameSave('co-tuong',{...chess,history:chess.history.map(({move,...h})=>({...h,last:move}))}),true)
 const sequence=[[9,-1],[4,1],[9,-1],[3,-1],[11,1],[4,1],[9,-1],[2,1],[11,-1],[5,-1],[11,1],[2,-1],[11,-1],[1,1],[10,-1],[2,-1],[9,-1],[1,-1],[8,-1]]
 const state=sequence.reduce((s,[i,d])=>quanMove(s,i,d),quanStart())
 assert.deepEqual(state.score,[53,-5]);assert.equal(state.over,false)
 assert.equal(validateGameSave('o-an-quan',{duo:false,state}),true,'legal debt and legacy missing turn log allowed')
 const raw=JSON.stringify({time:1,data:old}),s=storage({[key('co-tuong')]:raw})
 assert.deepEqual(restoreBoard('co-tuong',90,s),serialized(old));assert.equal(s.getItem(key('co-tuong')),raw);assert.deepEqual(s.writes,[])
})
test('Reject out-of-range/out-of-count Cờ tướng pieces and invalid Cờ gánh pits or metadata',()=>{
 const f=fixtures(),chess=f['co-tuong'],ganh=f['co-ganh']
 const corrupt=(data,field,value)=>({...data,history:data.history.map((h,i)=>i===1?{...h,[field]:value}:h)})
 const b=chess.history[1].b.slice();b[30]=99
 assert.equal(validateGameSave('co-tuong',corrupt(chess,'b',b)),false)
 const noKing=chess.history[1].b.map(p=>p===1?0:p)
 assert.equal(validateGameSave('co-tuong',corrupt(chess,'b',noKing)),false)
 assert.equal(validateGameSave('co-tuong',corrupt(chess,'move',[2,90])),false)
 assert.equal(validateGameSave('co-tuong',corrupt(chess,'b',Array(90))),false)
 const wrong=ganh.history[1].b.slice();wrong[1]=2
 assert.equal(validateGameSave('co-ganh',corrupt(ganh,'b',wrong)),false)
 assert.equal(validateGameSave('co-ganh',corrupt(ganh,'last',[1,25])),false)
 assert.equal(validateGameSave('co-ganh',corrupt(ganh,'trap',25)),false)
 assert.equal(validateGameSave('co-ganh',corrupt(ganh,'ganh',[7,7])),false)
 assert.equal(validateGameSave('co-tuong',{duo:true,history:Array(12001).fill(chess.history[0])}),false)
})
test('Reject negative/missing/huge Ô ăn quan pits, terminal/empty-turn records, but debt points are not negative pits',()=>{
 const v=fixtures()['o-an-quan'],s=v.state
 for(const change of [
   {...s,pits:s.pits.map((p,i)=>i===3?-1:p)}, {...s,pits:Array(12)}, {...s,pits:s.pits.map((p,i)=>i===2?10001:p)},
   {...s,kings:[1,true]}, {...s,score:[0,'5']}, {...s,turn:2}, {...s,over:true},
   {...s,pits:s.pits.map((p,i)=>s.turn===1&&i>=1&&i<=5||s.turn===0&&i>=7?0:p)}
 ])assert.equal(validateGameSave('o-an-quan',{...v,state:change}),false)
})
test('Reject malformed point bets/dice and incomplete aim-game coordinates/round/score',()=>{
 const f=fixtures(),b=f['bau-cua'],n=f['nem-con'],d=f['danh-dao']
 for(const change of [{...b,balance:0},{...b,balance:Infinity},{...b,bets:['1']},{...b,bets:Array(2)},{...b,previous:[0,1]},{...b,previous:[0,1,6]}])assert.equal(validateGameSave('bau-cua',change),false)
 for(const change of [{...n,score:2},{...n,round:5},{...n,tx:Infinity},{...n,aim:'evil'}])assert.equal(validateGameSave('nem-con',change),false)
 for(const change of [{...d,round:6},{...d,score:8},{...d,coins:[[]]},{...d,coins:d.coins.map((c,i)=>i===0?[100,NaN]:c)},{...d,coins:d.coins.map(()=>[100,100])}])assert.equal(validateGameSave('danh-dao',change),false)
 assert.equal(validateGameSave('nem-con',{...n,aim:undefined,power:undefined}),true,'older valid round may omit sliders')
})
test('Invalid raw is neither resumed nor automatically removed or overwritten; only exact current invalid raw can be discarded',()=>{
 const f=fixtures(),bad={...f['o-an-quan'],state:{...f['o-an-quan'].state,pits:Array(12).fill(-1)}}
 const corrupt=envelope(bad,10),sentinel='unrelated saved value',s=storage({[key('o-an-quan')]:corrupt,[key('co-tuong')]:envelope(f['co-tuong']),['cb-xuong-dieu-v1']:sentinel})
 assert.equal(inspectSave('o-an-quan',s).status,'invalid');assert.equal(read('o-an-quan',()=>true,s),undefined)
 assert.equal(save('o-an-quan',null,undefined,s),false);assert.equal(save('o-an-quan',f['o-an-quan'],'Ván mới',s),false)
 assert.equal(s.getItem(key('o-an-quan')),corrupt);assert.deepEqual(s.writes,[])
 assert.equal(discardInvalidSave('o-an-quan','stale',s),false)
 assert.equal(discardInvalidSave('co-tuong',s.getItem(key('co-tuong')),s),false)
 assert.equal(discardInvalidSave('o-an-quan',corrupt,s),true)
 assert.equal(save('o-an-quan',f['o-an-quan'],'Ván mới',s),true)
 assert.equal(inspectSave('o-an-quan',s).status,'ok')
 assert.equal(s.getItem('cb-xuong-dieu-v1'),sentinel);assert.equal(s.getItem(key('co-tuong')),envelope(f['co-tuong']))
})
test('Malformed envelope, invalid time, overlarge raw and storage denial fail closed without changing anything',()=>{
 const f=fixtures(),s=storage({[key('co-tuong')]:'{bad'})
 assert.equal(inspectSave('co-tuong',s).status,'invalid');assert.equal(save('co-tuong',null,undefined,s),false)
 s.m.set(key('co-tuong'),envelope(f['co-tuong'],'yesterday'));assert.equal(inspectSave('co-tuong',s).status,'invalid')
 s.m.set(key('co-tuong'),'x'.repeat(5000001));assert.equal(inspectSave('co-tuong',s).status,'invalid')
 assert.deepEqual(s.writes,[])
 const blocked={getItem(){throw Error('denied')},setItem(){throw Error('denied')},removeItem(){throw Error('denied')}}
 assert.equal(inspectSave('co-tuong',blocked).status,'unavailable');assert.equal(read('co-tuong',()=>true,blocked),undefined)
 assert.equal(save('co-tuong',f['co-tuong'],'X',blocked),false);assert.equal(discardInvalidSave('co-tuong','bad',blocked),false)
})
