import {test} from 'node:test'
import assert from 'node:assert/strict'
import {DRAFT_KEY,MAX_DRAFT_RAW,validateDraftSheet,readDraft,writeDraft,removeDraft} from '../assets/js/dong-ho-draft.js'
import {KEY,CELLS,PLATES,validCoverage,defaultSheet,choosePigment,brushSheet,placePaper,setRegistration,startRub,peelPaper,finishedPrint} from '../assets/js/dong-ho-core.js'
import {MOTIF_IDS} from '../assets/js/dong-ho-motifs.js'
const pureStorage=(initial={})=>{const data=new Map(Object.entries(initial)),writes=[];return {data,writes,getItem:k=>data.get(k)??null,setItem:(k,v)=>{writes.push(k);data.set(k,v)},removeItem:k=>{writes.push(k);data.delete(k)}}}
function round(s){
 s=brushSheet(s,200,240,.8,90);s=placePaper(s);s=setRegistration(s,8,-4);s=startRub(s);s=brushSheet(s,240,240,.6,60);return peelPaper(s)
}
test('Default off and read-only: empty or existing draft reads never create or update records',()=>{
 const s=pureStorage(),empty=readDraft(s);assert.deepEqual(empty,{status:'ok',raw:null,sheet:null});assert.deepEqual(s.writes,[])
 let saved=writeDraft(s,empty.raw,defaultSheet('ca-rong'));assert.equal(saved.status,'ok');assert.deepEqual(s.writes,[DRAFT_KEY])
 assert.deepEqual(readDraft(s).sheet,defaultSheet('ca-rong'))
 saved=writeDraft(s,saved.raw,saved.sheet);assert.equal(saved.status,'ok');assert.deepEqual(s.writes,[DRAFT_KEY],'unchanged sheet must not write again')
})
test('Exact all six motifs at ink, align, rub and done, including custom pigment and alignment',()=>{
 const storage=pureStorage()
 let expected=null
 for(const motif of MOTIF_IDS){
   let sheet=defaultSheet(motif)
   for(let i=0;i<4;i++){
     if(i<3)sheet=choosePigment(sheet,'cham')
     const states=[sheet]
     sheet=brushSheet(sheet,100,230,.7,75);states.push(sheet)
     sheet=placePaper(sheet);sheet=setRegistration(sheet,i+5,-7);states.push(sheet)
     sheet=startRub(sheet);states.push(sheet);sheet=brushSheet(sheet,190,280,.45,75);states.push(sheet)
     sheet=peelPaper(sheet);states.push(sheet)
     for(const state of states){
       assert.deepEqual(validateDraftSheet(state),state)
       const result=writeDraft(storage,expected,state);assert.equal(result.status,'ok');assert.ok(result.raw.length<MAX_DRAFT_RAW)
       assert.deepEqual(readDraft(storage).sheet,state);expected=result.raw
     }
   }
   assert.deepEqual(finishedPrint(readDraft(storage).sheet),finishedPrint(sheet))
 }
})
test('Reject contradictory stage counts, coverage, offsets, black pigment, unknown motif and malformed name',()=>{
 const fresh=defaultSheet(),inked=brushSheet(fresh,120,120,.6,70),aligned=placePaper(inked),rub=startRub(aligned)
 const complete=PLATES.reduce(s=>round(s),fresh)
 assert.ok(validateDraftSheet(complete))
 for(const invalid of [
   {...fresh,stage:'done'}, {...complete,stage:'rub'}, {...fresh,motif:'__proto__'}, {...fresh,motif:'missing'}, {...fresh,name:'x'.repeat(41)},
   {...fresh,pigment:['cham']}, {...fresh,pigment:'url(evil)'}, {...fresh,dx:1},
   {...fresh,ink:Array(CELLS).fill(NaN)}, {...fresh,rub:Array(CELLS).fill(1)}, {...fresh,impressions:[{}]},
   {...aligned,ink:fresh.ink}, {...aligned,rub:Array(CELLS).fill(1)}, {...aligned,dx:25}, {...aligned,dy:.2},
   {...rub,ink:fresh.ink}, {...complete,pigment:'cham'}, {...complete,ink:inked.ink}, {...complete,dx:1},
   {...PLATES.slice(0,3).reduce(s=>round(s),fresh),pigment:'cham'}
 ])assert.equal(validateDraftSheet(invalid),null)
})
test('Dense own cells only: reject sparse/inherited ink, rub and impression coverage before writing',()=>{
 const empty=defaultSheet(),sparse=Array(CELLS),missing=Array(CELLS).fill(0);delete missing[90]
 const inherited=Array(CELLS);Object.setPrototypeOf(inherited,Array(CELLS).fill(0))
 for(const x of [sparse,missing,inherited]){
   assert.equal(validCoverage(x),false);assert.equal(validateDraftSheet({...empty,ink:x}),null);assert.equal(validateDraftSheet({...empty,rub:x}),null)
 }
 const once=round(empty),broken={...once,impressions:[{...once.impressions[0],coverage:sparse}]}
 assert.equal(validateDraftSheet(broken),null)
 const s=pureStorage();assert.equal(writeDraft(s,null,broken).status,'invalid');assert.deepEqual(s.writes,[])
})
test('Reject stale writes/removals across tabs, and invalid records cannot be silently overwritten',()=>{
 const s=pureStorage(),initial=readDraft(s),first=writeDraft(s,initial.raw,defaultSheet())
 const next=writeDraft(s,first.raw,choosePigment(first.sheet,'cham'))
 assert.equal(next.status,'ok')
 assert.equal(writeDraft(s,first.raw,defaultSheet('sen-no')).status,'conflict')
 assert.equal(removeDraft(s,first.raw).status,'conflict')
 assert.deepEqual(readDraft(s).sheet,next.sheet)
 assert.equal(removeDraft(s,next.raw).status,'ok');assert.equal(readDraft(s).raw,null)
 s.data.set(DRAFT_KEY,'{bad')
 const invalid=readDraft(s);assert.equal(invalid.status,'invalid')
 assert.equal(writeDraft(s,invalid.raw,defaultSheet()).status,'invalid')
 assert.equal(s.getItem(DRAFT_KEY),'{bad')
 assert.equal(removeDraft(s,invalid.raw).status,'ok')
})
test('Storage denied or silent failures do not report a saved draft; malformed and oversized versions fail closed',()=>{
 const unavailable={getItem(){throw Error('denied')}}
 assert.equal(readDraft(unavailable).status,'unavailable')
 assert.equal(writeDraft(unavailable,null,defaultSheet()).status,'unavailable')
 assert.equal(removeDraft(unavailable,null).status,'unavailable')
 const silent={getItem:()=>null,setItem(){}}
 assert.equal(writeDraft(silent,null,defaultSheet()).status,'unavailable')
 const raw='x'.repeat(MAX_DRAFT_RAW+1),s=pureStorage({[DRAFT_KEY]:raw})
 assert.equal(readDraft(s).status,'invalid')
 s.data.set(DRAFT_KEY,JSON.stringify({v:2,sheet:defaultSheet()}));assert.equal(readDraft(s).status,'invalid');assert.deepEqual(s.writes,[])
})
test('Recovery has no saved ID, tracking timestamps, porch data or extra fields; no shelf or GH1 writes',()=>{
 const sentinel={ [KEY]:'saved shelf untouched','cb-goc-hoi-dong-ho-v2':'porch untouched','cb-goc-hoi-rieng-v1':'layout untouched' }
 const s=pureStorage(sentinel),extra={...defaultSheet(),savedId:9,private:'do not keep',lastSeen:123}
 const res=writeDraft(s,null,extra)
 assert.equal(res.status,'ok');assert.deepEqual(res.sheet,defaultSheet())
 assert.equal(res.raw.includes('savedId'),false);assert.equal(res.raw.includes('lastSeen'),false)
 assert.equal(removeDraft(s,res.raw).status,'ok')
 for(const [key,value] of Object.entries(sentinel))assert.equal(s.getItem(key),value)
 assert.deepEqual(s.writes,[DRAFT_KEY,DRAFT_KEY])
})
