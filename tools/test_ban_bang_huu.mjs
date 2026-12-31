import {test} from 'node:test'
import assert from 'node:assert/strict'
import {turnCode,readTurnCode} from '../assets/js/ban-bang-huu.js'
import {handoffRules as ganh,legal as ganhMoves} from '../assets/js/co-ganh.js'
import {handoffRules as tuong,legal as tuongMoves} from '../assets/js/co-tuong.js'
import {handoffRules as oaq} from '../assets/js/o-an-quan.js'

const rulesByGame={cg:ganh,ct:tuong,oaq}
const generators={
  cg:s=>ganhMoves(s),
  ct:s=>tuongMoves(s.b,s.side),
  oaq:s=>Array.from({length:12},(_,i)=>[[i,0],[i,1]]).flat().filter(m=>oaq.legal(s,m))
}
for(const [key,rules] of Object.entries(rulesByGame)){
  test(key+' · legal replay reproduces full history, not an asserted board',()=>{
    let visits=0
    for(let n=0;n<10;n++){
      const history=[rules.start()],turns=[]
      for(let i=0;i<25&&!rules.ended(history);i++){
        const options=generators[key](history.at(-1))
        const m=options[(n*7+i*13)%options.length]
        const next=rules.advance(history.at(-1),m)
        if(rules.ended([...history,next]))break
        turns.push(m);history.push(next)
        const code=turnCode(key,turns)
        assert.match(code,/^CB2-(OAQ|CG|CT)-[0-9a-z]+$/)
        const decoded=readTurnCode(code,key,rules)
        assert.deepEqual(decoded,{history,turns})
        assert(!JSON.stringify(decoded).includes('counted'))
        ++visits
      }
    }
    assert(visits>20)
  })
  test(key+' · empty invite, invalid move, wrong game, malformed data and max length',()=>{
    const empty=turnCode(key,[])
    assert.deepEqual(readTurnCode(empty,key,rules),{history:[rules.start()],turns:[]})
    const foreign=Object.keys(rulesByGame).find(x=>x!==key)
    assert.equal(readTurnCode(turnCode(foreign,[]),key,rules),null)
    for(const text of [null,42,'','CB1-'+key+'-0000',empty+'000',empty+'zzzz',empty+'0000',empty+'<script>',empty+'0000'.repeat(501),empty+' '.repeat(2016)])assert.equal(readTurnCode(text,key,rules),null)
    assert.equal(turnCode(key,Array(501).fill([1,2])),null)
    assert.equal(turnCode(key,[[90,0]]),null)
    assert.equal(turnCode(key,[[-1,0]]),null)
    assert.equal(turnCode(key,[[1.5,0]]),null)
    assert.equal(turnCode(key,[[1]]),null)
  })
}
test('threefold repetition is not bypassed by transferring only the final board',()=>{
  const cycles={cg:[[14,13],[0,6],[13,14],[6,0]],ct:[[64,65],[0,9],[65,64],[9,0]]}
  for(const [key,cycle] of Object.entries(cycles)){
    const rules=rulesByGame[key]
    assert(readTurnCode(turnCode(key,cycle),key,rules))
    assert.equal(readTurnCode(turnCode(key,[...cycle,...cycle]),key,rules),null)
    assert.equal(readTurnCode(turnCode(key,[...cycle,...cycle,cycle[0]]),key,rules),null)
  }
})
test('Ô ăn quan rejects completion as well as the wrong side and invalid direction',()=>{
  const sequence=[[7,0],[3,1],[11,0],[1,1]]
  assert(readTurnCode(turnCode('oaq',sequence.slice(0,3)),'oaq',oaq))
  assert.equal(readTurnCode(turnCode('oaq',sequence),'oaq',oaq),null)
  assert.equal(readTurnCode(turnCode('oaq',[[1,1]]),'oaq',oaq),null)
  assert.equal(readTurnCode(turnCode('oaq',[[7,2]]),'oaq',oaq),null)
})
