import assert from 'node:assert/strict'
import {test} from 'node:test'
import fs from 'node:fs'
import vm from 'node:vm'
import home from '../assets/js/tong-dan.js'
const now=Date.parse('2026-12-31T06:26:00Z')
const video=(id,date,extra={})=>({id,type:'video',title:id,date,video:'https://www.youtube.com/watch?v='+id,category:'Du lịch',text:'Thử',...extra})
const post=(id,date,extra={})=>({id,type:'post',title:id,date,text:'Thử',...extra})
const a=video('AAAAAAAAAAA','2026-12-29',{published:'2026-12-29T20:00:03+07:00',series:'Một chuyến đi'})
const b=video('BBBBBBBBBBB','2026-12-25',{series:'Một chuyến đi'})
const c=post('ky-su','2026-10-19',{series:'Một chuyến đi'})
const future=video('CCCCCCCCCCC','2026-12-31',{published:'2026-12-31T23:00:00+07:00'})
const invalid=video('DDDDDDDDDDD','2026-02-30')
const group={key:'du-ky-111111111111',name:'Một chuyến đi'}
const sched={type:'news',id:'ke-hoach',title:'Chuyến đi',category:'Chuyến đi',date:'2027-01-01',text:'Dự kiến'}
const notice={type:'news',id:'thong-bao',title:'Góp chuyện',text:'Mời góp chuyện'}
const fixture=[future,invalid,b,c,a,sched,notice]
const known=[a.id,b.id,c.id,future.id,invalid.id]

test('source dates validate and Vietnamese timezone does not turn a future publication into fresh content',()=>{
 assert.equal(home.today(Date.parse('2026-12-31T17:01:00Z')),'2027-01-01')
 assert.equal(home.displayDate(home.when(a)),'29/12/2026')
 assert.ok(Number.isNaN(home.parseDate('2026-02-30')))
 assert.ok(Number.isNaN(home.parseDate('2026-12-31T06:26:00')))
 assert.deepEqual(home.eligible(fixture,known,now).map(x=>x.id),[a.id,b.id,c.id])
 assert.deepEqual(home.eligible(fixture,[],now).map(x=>x.id),[a.id,b.id])
})
test('additional links include new dated writing, exclude featured, and remain capped',()=>{
 const ordered=home.eligible(fixture,known,now)
 assert.deepEqual(home.recents(ordered,a).map(x=>x.id),[b.id,c.id])
 assert.deepEqual(home.recents([a,b],a).map(x=>x.id),[b.id])
 assert.equal(home.recents([a],a).length,0)
})
test('curated books only use exact generated group keys backed by actual dated eligible records',()=>{
 const annual={'2026':{books:[group,{name:'Một chuyến đi',key:'../no'}, {name:'Không có',key:'du-ky-222222222222'}]},'2025':{books:[group]}}
 assert.deepEqual(home.topics([a,b,c],annual,now).map(x=>x.key),[group.key])
 assert.deepEqual(home.topics([a,future],annual,now),[])
 assert.deepEqual(home.topics([a,b],{},now),[])
 const source=[{...a,series:''},{...b,series:''}]
 const curated={'2026':{books:[group],rows:[a,b,{...future,series:'Một chuyến đi'},{...c,series:'Một chuyến đi'}]}}
 assert.deepEqual(home.topics(source,curated,now).map(x=>x.key),[group.key])
 assert.deepEqual(home.topics([source[0]],curated,now),[])
 assert.deepEqual(home.topics([{...source[0],series:'Tủ khác'},source[1]],curated,now),[])
})
test('resume uses actual local state/duration, no done or corrupted time, order by saved timestamp',()=>{
 const states={[a.id]:{time:45,done:false,at:now-100},[b.id]:{time:20,done:false,at:now-10},[future.id]:{time:4,at:now}}
 const read=id=>states[id],seconds=()=>120
 assert.deepEqual(home.resume(fixture,read,seconds,now).map(x=>[x.item.id,x.time,x.total,x.at]),[[b.id,20,120,now-10],[a.id,45,120,now-100]])
 states[b.id].done=true;states[a.id].time=Infinity
 assert.deepEqual(home.resume(fixture,read,seconds,now),[])
 states[a.id]={time:120,at:now};assert.deepEqual(home.resume(fixture,read,seconds,now),[])
 states[a.id]={time:45,at:now+1};assert.deepEqual(home.resume(fixture,read,()=>undefined,now).map(x=>[x.item.id,x.total,x.at]),[[a.id,null,0]])
 assert.deepEqual(home.resume(fixture,()=>{throw Error('storage blocked')},seconds,now),[])
})
test('scheduled records are plans, hidden and expired items excluded, undated notice not called new',()=>{
 const rows=[sched,notice,{...sched,id:'expired',date:'2026-12-30'},{...notice,id:'hidden',home:'0',date:'2026-12-31'},{...notice,id:'future',date:'2027-01-02'}]
 assert.deepEqual(home.news(rows,a,now).map(([x,label])=>[x.id,label]),[[sched.id,'Dự kiến · Chuyến đi · 01/01/2027'],[notice.id,'Cáo thị']])
 const latest={...notice,id:'dated',date:'2026-12-31'}
 assert.equal(home.news([...rows,latest],a,now)[1][1],'Cáo thị · 31/12/2026')
})

// Execute the actual classic-script homepage entry points with DOM test doubles; not a browser.
async function run(records,ids=known,annual={'2026':{books:[group]}}){
 let doc
 class El{
  constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.attributes={};this.textContent='';this.hidden=true;const names=new Set();this.classList={add:x=>names.add(x),contains:x=>names.has(x)}}
  append(x){x.parent=this;this.children.push(x)}
  replaceChildren(){if(this.contains(doc.activeElement))doc.activeElement=doc.body;this.children=[]}
  contains(x){return x===this||this.children.some(y=>y.contains(x))}
  querySelectorAll(tag){return this.children.flatMap(x=>[...(x.tag===tag?[x]:[]),...x.querySelectorAll(tag)])}
  querySelector(tag){return this.querySelectorAll(tag)[0]||null}
  closest(tag){return this.tag===tag?this:this.parent?.closest(tag)}
  setAttribute(key,value){this.attributes[key]=value}
  focus(){doc.activeElement=this}
 }
 const body=new El('body'),main=new El('main'),listeners={},watch={};body.append(main)
 const sections={};for(const id of ['chuyen-moi','tin-moi','xem-tiep','nam-ay','chu-de']){const n=new El('section');n.id=id;sections[id]=n;main.append(n)}
 doc={body,activeElement:body,documentElement:new El('html'),createElement:tag=>new El(tag),getElementById:id=>sections[id]||main.querySelectorAll('h2').find(x=>x.id===id)||null,querySelector:x=>x==='main'?main:null,querySelectorAll:()=>[],addEventListener(){}}
 const payload={'data/content.json':records,'chuyen/index.json':ids,'data/thong-ke.json':{videos:{[a.id]:{seconds:120}}},'data/so-nam.json':annual}
 const window={bangPlayer:{fmt:t=>String(t),badges(){}},addEventListener:(event,cb)=>{(listeners[event]??=[]).push(cb)}}
 const context=vm.createContext({window,document:doc,fetch:async key=>({ok:true,json:async()=>payload[key]}),localStorage:{getItem:key=>watch[key]||null},Date:class extends Date{constructor(...args){super(...(args.length?args:[now]))}static now(){return now}},MutationObserver:class{observe(){}},console})
 for(const file of ['tong-dan.js','channel.js','xem-lai.js'])vm.runInContext(fs.readFileSync(new URL('../assets/js/'+file,import.meta.url),'utf8'),context)
 listeners.DOMContentLoaded[0]()
 await new Promise(resolve=>setImmediate(resolve));await new Promise(resolve=>setImmediate(resolve))
 return {sections,watch,listeners,doc}
}

test('actual homepage entry renders top video, dated post, plan and generated topics without duplicated featured link',async()=>{
 const {sections,watch,listeners,doc}=await run(fixture)
 assert.equal(sections['chuyen-moi'].hidden,false)
 assert.equal(sections['chuyen-moi'].querySelector('h2').textContent,a.title)
 assert.match(sections['chuyen-moi'].querySelectorAll('p')[0].textContent,/29\/12\/2026/)
 const recent=sections['chuyen-moi'].querySelectorAll('ul')[0].querySelectorAll('a')
 assert.deepEqual(recent.map(x=>x.href),['chuyen/'+b.id+'.html','chuyen/'+c.id+'.html'])
 assert.match(sections['tin-moi'].querySelector('p').textContent,/Dự kiến/)
 assert.equal(sections['chu-de'].querySelector('a').href,'chuyen/'+group.key+'.html')
 assert.equal(sections['xem-tiep'].hidden,true)
 watch['cb-watch-'+a.id]=JSON.stringify({time:45,at:now-100,done:false})
 listeners.storage[0]({key:'cb-watch-'+a.id})
 assert.equal(sections['xem-tiep'].hidden,false)
 assert.match(sections['xem-tiep'].querySelector('small').textContent,/45 \/ 120/)
 let resumed=sections['xem-tiep'].querySelector('a');resumed.focus()
 watch['cb-watch-'+a.id]=JSON.stringify({time:60,at:now-10,done:false})
 listeners.storage[0]({key:'cb-watch-'+a.id})
 assert.equal(doc.activeElement,sections['xem-tiep'].querySelector('a'))
 watch['cb-watch-'+a.id]=JSON.stringify({time:0,at:now,done:true})
 listeners.storage[0]({key:'cb-watch-'+a.id})
 assert.equal(sections['xem-tiep'].hidden,true)
 assert.equal(doc.activeElement,sections['chuyen-moi'].querySelector('a'))
})
test('actual entry renders dated posts when no video, and a usable video when story index is unavailable',async()=>{
 const posts=await run([c,future],known,{})
 assert.equal(posts.sections['chuyen-moi'].querySelector('h2').textContent,'Những chuyện gần đây')
 assert.equal(posts.sections['chuyen-moi'].querySelector('a').href,'chuyen/'+c.id+'.html')
 const noIndex=await run([a,b,c],[],{})
 assert.equal(noIndex.sections['chuyen-moi'].querySelector('h2').textContent,a.title)
 const links=noIndex.sections['chuyen-moi'].querySelectorAll('a')
 assert.ok(links.some(x=>x.href===b.video))
 assert.equal(noIndex.sections['chu-de'].hidden,true)
})
