import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {STORAGE_KEY,MAX_KITES,defaultKite,validateKite,encodeKiteDesign,decodeKiteDesign,kiteCardSvg,downloadKiteCard,downloadKiteCardSvg,KITE_CARD_WIDTH,KITE_CARD_HEIGHT,validateShelf,readShelf,writeShelf,saveKite,removeKite,kiteDrawing,renderKite,initialWind,initialFlight,flightAction,PHYSICS_DT,kitePhysicsParameters,initialPhysics,stepPhysics,advancePhysics,settlePhysics,physicsPose,tetherFeedback,installWorkshop} from '../assets/js/xuong-dieu.js'
const data=()=>new Map()
const fakeStorage=(map=data())=>({getItem:key=>map.get(key)??null,setItem:(key,value)=>map.set(key,value)})
const empty=()=>({v:1,kites:[],selectedId:null})
const named=(name='Diều gió')=>({...defaultKite(),name,shape:'swallow',primary:'jade',secondary:'indigo',pattern:'sun',tail:'double'})
test('valid preset fields only, optional name and stable exact design',()=>{
 assert.deepEqual(validateKite(defaultKite()),defaultKite());assert.deepEqual(validateKite(named()),named())
 for(const patch of [{name:'a'.repeat(41)},{name:' bad '},{name:'a\n'},{shape:['diamond']},{shape:{toString:null}},{shape:'constructor'},{primary:'url(evil)'},{primary:['red']},{secondary:['red']},{secondary:{toString:null}},{pattern:'<x>'},{tail:'other'},{id:'dieu-0'},{id:'dieu-13'}])assert.equal(validateKite({...named(),...patch}),null)
 assert.equal(validateKite(defaultKite(),true),null);assert.ok(validateKite({...named(),id:'dieu-1'},true))
})
test('create, select, edit exact saved ID without duplicates and reopen',()=>{
 const storage=fakeStorage(),first=readShelf(storage)
 assert.equal(first.status,'ok');assert.equal(first.raw,null)
 let book=saveKite(first.book,named());assert.equal(book.selectedId,'dieu-1');assert.equal(book.kites.length,1)
 let result=writeShelf(storage,book,first.raw);assert.equal(result.status,'ok')
 book=saveKite(result.book,{...result.book.kites[0],name:'Tên mới',tail:'ribbon'});assert.equal(book.kites.length,1);assert.equal(book.selectedId,'dieu-1')
 result=writeShelf(storage,book,result.raw);assert.equal(result.status,'ok')
 book=saveKite(result.book,{...defaultKite(),name:'Diều thứ hai'});assert.equal(book.selectedId,'dieu-2');assert.equal(book.kites.length,2)
 result=writeShelf(storage,book,result.raw);assert.equal(result.status,'ok');assert.deepEqual(readShelf(storage).book,book)
 assert.equal(saveKite(book,{...named(),id:'dieu-12'}),null)
})
test('capacity twelve, delete and reuse free ID; no unrelated changes',()=>{
 let book=empty();for(let i=0;i<MAX_KITES;i++)book=saveKite(book,named('Diều '+i))
 assert.equal(book.kites.length,MAX_KITES);assert.equal(saveKite(book,named('thừa')),null)
 assert.ok(saveKite(book,{...book.kites[0],name:'đổi'}));const prior=book.kites.filter(k=>k.id!=='dieu-12')
 book=removeKite(book,'dieu-12');assert.deepEqual(book.kites,prior);assert.equal(book.selectedId,'dieu-1')
 book=saveKite(book,named('mới'));assert.equal(book.selectedId,'dieu-12');assert.equal(book.kites.length,12)
 assert.equal(removeKite(book,'unknown'),null)
})
test('malformed/unknown/duplicate/oversized shelves and storage denial never overwritten',()=>{
 const cases=['{','null','[]',JSON.stringify({v:2,kites:[],selectedId:null}),JSON.stringify({v:1,kites:[{...named(),id:'dieu-1'},{...named(),id:'dieu-1'}],selectedId:'dieu-1'}),JSON.stringify({v:1,kites:[],selectedId:'dieu-1'}),'a'.repeat(21000)]
 for(const raw of cases){const map=new Map([[STORAGE_KEY,raw]]),storage=fakeStorage(map);assert.equal(readShelf(storage).status,'invalid');assert.equal(writeShelf(storage,empty(),raw).status,'invalid');assert.equal(map.get(STORAGE_KEY),raw)}
 const blocked={getItem(){throw Error('denied')},setItem(){assert.fail('must not write')}}
 assert.equal(readShelf(blocked).status,'unavailable');assert.equal(writeShelf(blocked,empty(),null).status,'unavailable')
 const rejected={getItem:()=>null,setItem(){throw Error('quota')}};assert.equal(writeShelf(rejected,empty(),null).status,'unavailable')
})
test('compare-before-write rejects changed tab, only dedicated local key written',()=>{
 const storage=fakeStorage(),a=readShelf(storage),b=readShelf(storage)
 storage.setItem('cb-so-hoi-co-tuong','untouched');storage.setItem('cb-hoi-v1-nem-con','untouched')
 const first=saveKite(a.book,named('A'));assert.equal(writeShelf(storage,first,a.raw).status,'ok')
 assert.equal(writeShelf(storage,saveKite(b.book,named('B')),b.raw).status,'conflict')
 assert.equal(readShelf(storage).book.kites[0].name,'A')
 assert.equal(storage.getItem('cb-so-hoi-co-tuong'),'untouched');assert.equal(storage.getItem('cb-hoi-v1-nem-con'),'untouched')
})
test('every shape/pattern/tail can render, exact same drawing inputs except name/id',()=>{
 for(const shape of ['diamond','swallow','delta'])for(const pattern of ['plain','halves','chevron','sun'])for(const tail of ['bows','ribbon','double','none']){
  const d={...named(),shape,pattern,tail},drawing=kiteDrawing(d);assert.ok(drawing.body)
  assert.deepEqual(kiteDrawing({...d,id:'dieu-2',name:'Tên khác'}),drawing)
  assert.equal(drawing.tail.length>0,tail!=='none')
 }
 assert.notDeepEqual(kiteDrawing(named()),kiteDrawing({...named(),primary:'red'}))
 assert.equal(kiteDrawing({...named(),shape:'bad'}),null)
})
test('wind seed is simulation only; stale or future cache and blocked storage fall back',()=>{
 const now=10000000,storage=fakeStorage();assert.equal(initialWind(storage,false,now).strength,2)
 storage.setItem('cb-binh-long',JSON.stringify({time:now-10,mode:'wind'}));assert.equal(initialWind(storage,false,now).strength,3)
 storage.setItem('bang-weather','fog');assert.equal(initialWind(storage,false,now).strength,1)
 storage.setItem('bang-weather','off');assert.equal(initialWind(storage,false,now).strength,2)
 storage.setItem('bang-weather','auto');storage.setItem('cb-binh-long',JSON.stringify({time:now+1,mode:'wind'}));assert.equal(initialWind(storage,false,now).strength,2)
 storage.setItem('bang-weather-night','wind');assert.equal(initialWind(storage,true,now).strength,3)
 assert.equal(initialWind(undefined,false,now).strength,2)
})
const params=kitePhysicsParameters(named())
function simulate(p,c,a=params,seconds=20){for(let i=0;i<Math.round(seconds/PHYSICS_DT);i++)p=stepPhysics(p,c,a);return p}
test('physics: gravity when apparent wind is low, slack no tension, taut unilateral projection, bounded reel',()=>{
 const c=initialFlight(2),p=initialPhysics(named(),c)
 const first=stepPhysics(p,c,params);assert.equal(first.tension,0);assert.ok(physicsPose(first).slack>0&&physicsPose(first).sag>0)
 const lowWind={...p,z:3,vz:0,vx:4.85};assert.ok(stepPhysics(lowWind,c,params).vz<0)
 const taut={...p,x:p.length*.6,z:p.length*.8,vx:6,vz:8};const next=stepPhysics(taut,c,params)
 assert.ok(Math.hypot(next.x,next.z)<=next.length+1e-8);assert.ok((next.x*next.vx+next.z*next.vz)/next.length<=1e-7);assert.ok(next.tension>0)
 const out=stepPhysics(p,flightAction(c,'line',100),params),inside=stepPhysics(p,flightAction(c,'line',10),params)
 assert.ok(Math.abs(out.length-p.length-2.6*PHYSICS_DT)<1e-10);assert.ok(Math.abs(p.length-inside.length-2.6*PHYSICS_DT)<1e-10)
 assert.equal(flightAction(c,'line',999).line,100);assert.equal(flightAction(c,'line',-999).line,10);assert.equal(flightAction(c,'steer',NaN).steer,0)
})
test('physics: stronger wind lifts and tensions, steering inertia, reversed wind, extra tail damping',()=>{
 const breeze=initialFlight(1),strong=initialFlight(3),p=initialPhysics(named(),breeze)
 const low=simulate(p,breeze),high=simulate(initialPhysics(named(),strong),strong)
 assert.ok(high.z>low.z);assert.ok(high.tension>low.tension)
 const right=simulate(initialPhysics(named(),strong),flightAction(strong,'steer',100));const left=simulate(initialPhysics(named(),strong),flightAction(strong,'steer',-100));assert.ok(right.x>left.x)
 const reversed=simulate(initialPhysics(named(),strong),flightAction(strong,'dir',-1));assert.ok(reversed.x<0&&high.x>0)
 const input=flightAction(strong,'steer',100),p1=stepPhysics(high,input,params);assert.ok(Math.abs(p1.angle-high.angle)<2);assert.ok(Math.abs(p1.x-high.x)<.2)
 const light=kitePhysicsParameters({...named(),tail:'none'}),heavy=kitePhysicsParameters({...named(),tail:'double'});assert.ok(heavy.mass>light.mass&&heavy.rotation>light.rotation&&heavy.damping>light.damping)
 const deflect={...high,angle:35,angularVelocity:20};const lightStep=stepPhysics(deflect,strong,light),heavyStep=stepPhysics(deflect,strong,heavy);assert.ok(heavyStep.angularVelocity<lightStep.angularVelocity)
})
test('physics: fixed-step reproducibility across 30/60/120Hz and bounded long-gap resume',()=>{
 const c=initialFlight(2),p=initialPhysics(named(),c)
 const run=hz=>{let physics=p,accumulator=0,steps=0;for(let i=0;i<10*hz;i++){const next=advancePhysics(physics,c,params,accumulator,1/hz);({physics,accumulator}=next);steps+=next.steps}return {physics,steps}}
 assert.deepEqual(run(30),run(60));assert.deepEqual(run(60),run(120));assert.equal(run(60).steps,1200)
 const gap=advancePhysics(p,c,params,0,50);assert.equal(gap.steps,12);assert.ok(gap.physics.time<=.1000001)
 assert.equal(advancePhysics(p,c,params,0,NaN).steps,0)
})
test('physics: every shape/tail, wind, direction, line and steering extreme stays bounded and finite',()=>{
 for(const shape of ['diamond','swallow','delta'])for(const tail of ['none','bows','ribbon','double'])for(const wind of [1,2,3])for(const dir of [-1,1])for(const line of [10,100])for(const steer of [-100,0,100]){
  const kite={...named(),shape,tail},a=kitePhysicsParameters(kite),c={...initialFlight(wind,dir),line,steer};let p=initialPhysics(kite,c)
  for(let i=0;i<1200;i++){
   p=stepPhysics(p,c,a);assert.ok([p.x,p.z,p.vx,p.vz,p.tension,p.length,p.angle,p.angularVelocity,p.tailAngle,p.tailVelocity].every(Number.isFinite))
   assert.ok(p.z>=0&&Math.hypot(p.x,p.z)<=p.length+1e-7&&Math.hypot(p.vx,p.vz)<=13.1&&p.tension>=0&&Math.abs(p.tailAngle)<=45)
   if(Math.hypot(p.x,p.z)<p.length-1e-5)assert.equal(p.tension,0)
  }
  const pose=physicsPose(p),radius=170*.46;assert.ok(pose.x-radius>0&&pose.x+radius<800&&pose.y-radius>0&&pose.y+radius<440)
 }
})
test('physics: explicit landing depowers and reels to ground, reset restores controls, no scoring/timer',()=>{
 const c={...initialFlight(3,-1),line:100},p=simulate(initialPhysics(named(),c),c)
 const landing=flightAction(c,'land');assert.equal(landing.status,'landing')
 for(const action of ['line','wind','dir','steer','land'])assert.equal(flightAction(landing,action,100),landing)
 const first=stepPhysics(p,landing,params);assert.ok(Math.abs(first.length-p.length+4.5*PHYSICS_DT)<1e-10)
 const land=settlePhysics(p,landing,params);assert.equal(land.status,'landed');assert.equal(land.z,0);assert.equal(land.tension,0)
 assert.equal(stepPhysics(land,landing,params),land);const pose=physicsPose(land);assert.ok(pose.y+170*.46<440)
 assert.deepEqual(flightAction(landing,'reset'),initialFlight(3,-1));assert.deepEqual(settlePhysics(p,c,params),settlePhysics(p,c,params))
})
// DOM doubles exercise the actual UI adapter; they are not real browser evidence.
function ui({map=new Map(),storage=fakeStorage(map),reduced=true,confirm=()=>true,clipboard,downloads}={}){
 const ids=['kite-workshop','kite-flight','kite-name','kite-shape','kite-primary','kite-secondary','kite-pattern','kite-tail','kite-saved','kite-save','kite-new','kite-delete','kite-launch','kite-count','kite-share-open','kite-share-panel','kite-share-code','kite-share-copy','kite-share-status','kite-card-download','kite-card-svg','kite-card-status','kite-receive-open','kite-receive-panel','kite-import-code','kite-import-check','kite-import-result','kite-import-preview','kite-import-caption','kite-import-fly','kite-import-remix','kite-import-status','kite-remix-back','kite-remix-note','kite-preview','kite-preview-caption','kite-status','kite-heading','flight-heading','flight-kite','flight-line','flight-steer','flight-wind','flight-wind-dir','flight-line-value','flight-steer-value','flight-wind-source','flight-reel-in','flight-reel-out','flight-left','flight-right','flight-land','flight-reset','flight-edit','flight-feedback','flight-metrics','flight-tether-state','flight-load','flight-load-value','flight-pause','flight-name','flight-wind-arrow','flight-scene','flight-string']
 let doc,focus,raf=0,frames=new Map();const listeners={}
 const make=(tag,id='')=>({tagName:tag,id,children:[],attributes:{},events:{},ownerDocument:doc,value:'',hidden:['kite-flight','kite-share-panel','kite-receive-panel','kite-import-result','kite-remix-back','kite-remix-note','kite-card-svg'].includes(id),disabled:false,textContent:'',append(...nodes){this.children.push(...nodes)},replaceChildren(...nodes){this.children=nodes},setAttribute(k,v){this.attributes[k]=String(v)},getAttribute(k){return this.attributes[k]??null},querySelector(q){return q==='[data-tail-anchor]'?this.children.find(n=>n.getAttribute('data-tail-anchor')!==null)||null:null},addEventListener(k,fn){this.events[k]=fn},focus(){focus=id},select(){this.selected=true},getBoundingClientRect(){return {left:0,width:800}},fire(event='click',props={}){if(!this.disabled)return this.events[event]?.({currentTarget:this,isPrimary:true,button:0,clientX:400,...props})}})
 const nodes=new Map();doc={querySelector:()=>({}),getElementById:id=>nodes.get(id),createElement:tag=>downloads&&['canvas','a'].includes(tag)?downloads.doc.createElement(tag):make(tag),body:downloads?.doc.body,createElementNS:(_,tag)=>make(tag),documentElement:{classList:{contains:()=>false}},hidden:false,addEventListener(k,fn){listeners[k]=fn}}
 for(const id of ids)nodes.set(id,make('node',id))
 const media={matches:reduced,addEventListener(){}}
 const win={...downloads?.win,localStorage:storage,confirm,navigator:{clipboard},matchMedia:()=>media,addEventListener(k,fn){listeners[k]=fn},requestAnimationFrame(fn){frames.set(++raf,fn);return raf},cancelAnimationFrame(id){frames.delete(id)}}
 installWorkshop(doc,win)
 const node=id=>nodes.get(id);const shape=node('kite-shape')
 return {node,map,storage,doc,shape,focus:()=>focus,frames,listeners,advance(time){const pending=[...frames.values()];frames.clear();for(const fn of pending)fn(time)},change(id,value,event='change'){const n=node(id);n.value=value;n.fire(event)}}
}
function svgDescription(node){return {tag:node.tagName,attributes:Object.fromEntries(Object.entries(node.attributes).filter(([k])=>!(k==='transform'&&node.attributes['data-tail-anchor']!==undefined)).map(([k,v])=>[k,v.replace(/kite-clip-(kite-preview|flight-kite|kite-import-preview)/g,'clip')])),children:node.children.map(svgDescription)}}
test('actual UI save/edit/select and same SVG in field, native controls, land/reset/return',()=>{
 const app=ui();app.change('kite-name','Mây làng','input');app.change('kite-shape','swallow');app.change('kite-primary','jade');app.change('kite-tail','double');app.node('kite-save').fire()
 assert.equal(readShelf(app.storage).book.kites[0].name,'Mây làng');const kite=readShelf(app.storage).book.kites[0]
 const before=app.node('kite-preview').children.map(svgDescription);app.node('kite-launch').fire();assert.equal(app.node('kite-workshop').hidden,true);assert.equal(app.focus(),'flight-heading')
 assert.deepEqual(app.node('flight-kite').children.map(svgDescription),before)
 assert.match(app.node('flight-kite').querySelector('[data-tail-anchor]').getAttribute('transform'),/^rotate\(/)
 const original=app.node('flight-kite').attributes.transform;app.node('flight-reel-out').fire();assert.notEqual(app.node('flight-kite').attributes.transform,original)
 app.change('flight-steer','-80','input');app.node('flight-land').fire();assert.ok(app.node('flight-line').disabled);assert.match(app.node('flight-feedback').textContent,/đã hạ/)
 app.node('flight-reset').fire();assert.equal(app.node('flight-line').disabled,false);app.node('flight-edit').fire();assert.equal(app.focus(),'kite-heading');assert.equal(app.node('kite-shape').value,kite.shape)
 app.node('kite-new').fire();app.change('kite-name','Diều mới','input');app.node('kite-save').fire();assert.equal(readShelf(app.storage).book.kites.length,2)
 app.change('kite-saved',kite.id);assert.equal(app.node('kite-name').value,kite.name);app.node('kite-delete').fire();assert.equal(readShelf(app.storage).book.kites.length,1)
})
test('actual UI continuous fixed-step flight, pause freezes, resume and return cancel; reduced motion static',()=>{
 const app=ui({reduced:false});app.node('kite-launch').fire();assert.equal(app.frames.size,1)
 let old=app.node('flight-kite').attributes.transform;app.advance(16);assert.notEqual(app.node('flight-kite').attributes.transform,old)
 for(let i=2;i<120;i++)app.advance(i*16)
 assert.equal(app.frames.size,1);old=app.node('flight-kite').attributes.transform;app.node('flight-pause').fire();assert.equal(app.frames.size,0);app.advance(2000);assert.equal(app.node('flight-kite').attributes.transform,old)
 app.node('flight-pause').fire();assert.equal(app.frames.size,1);app.node('flight-right').fire();app.advance(2016);assert.notEqual(app.node('flight-kite').attributes.transform,old)
 app.node('flight-edit').fire();assert.equal(app.frames.size,0)
 const reduced=ui();reduced.node('kite-launch').fire();assert.equal(reduced.frames.size,0);assert.match(reduced.node('flight-metrics').textContent,/Cao/)
})
test('actual UI malformed storage does not overwrite, unsaved creation still flies',()=>{
 const map=new Map([[STORAGE_KEY,'unreadable']]);const app=ui({map});assert.equal(app.node('kite-save').disabled,true);app.change('kite-shape','delta');app.node('kite-launch').fire();assert.equal(app.node('kite-flight').hidden,false);assert.equal(map.get(STORAGE_KEY),'unreadable')
})
if(process.argv.includes('--built'))test('actual built route, nine map links, unchanged six scored games and versioned assets',()=>{
 const built=p=>readFileSync(new URL('../_site/'+p,import.meta.url),'utf8'),html=built('xuong-dieu.html'),map=built('hoi-lang.html')
 for(const p of ['assets/js/xuong-dieu.js','assets/css/xuong-dieu.css'])assert.ok(html.includes(p+'?v='+createHash('sha256').update(built(p)).digest('hex').slice(0,12)))
 const places=[...map.matchAll(/class="diem-hoi d[1-9]" href="([^"]+)"( data-van)?/g)]
 assert.equal(places.length,9)
 assert.equal(new Set(places.map(m=>m[1])).size,9)
 assert.equal(places.filter(m=>m[2]).length,6)
 for(const entry of ['ganh-to-he','xuong-dieu','goc-hoi-rieng'])assert.ok(places.some(m=>m[1]===entry+'.html'&&!m[2]))
 assert.equal(places.filter(m=>m[1]==='xuong-dieu.html').length,1);assert.equal((map.match(/href="xuong-dieu.html"/g)||[]).length,2);assert.match(html,/href="hoi-lang.html"/)
 for(const id of ['flight-line','flight-steer'])assert.match(html,new RegExp(`id="${id}" type="range"`))
 assert.ok(!html.includes('assets/js/am-canh.js')&&!html.includes('assets/js/le-hoi.js')&&!html.includes('assets/js/lu-khach.js'))
 for(const id of ['flight-tether-state','flight-load','flight-load-value','kite-share-open','kite-receive-open','kite-share-panel','kite-share-code','kite-share-copy','kite-card-download','kite-card-svg','kite-card-status','kite-receive-panel','kite-import-code','kite-import-check','kite-import-result','kite-import-preview','kite-import-fly','kite-import-remix','kite-remix-back'])assert.equal((html.match(new RegExp('id=\"'+id+'\"','g'))||[]).length,1)
 assert.match(html,/id="kite-share-code" type="text" readonly/);assert.match(html,/id="kite-import-code" type="text" /);assert.doesNotMatch(html,/<input[^>]*id="kite-import-code"[^>]*maxlength/)
})

test('actual UI visibility/page lifecycle stops background frames and does not catch up wall time',()=>{
 const app=ui({reduced:false});app.node('kite-launch').fire();app.advance(16);const before=app.node('flight-kite').attributes.transform;app.doc.hidden=true;app.listeners.visibilitychange();assert.equal(app.frames.size,0);app.advance(500000);assert.equal(app.node('flight-kite').attributes.transform,before)
 app.doc.hidden=false;app.listeners.visibilitychange();assert.equal(app.frames.size,1);app.advance(500016);assert.notEqual(app.node('flight-kite').attributes.transform,before);app.listeners.pagehide();assert.equal(app.frames.size,0);app.listeners.pageshow();assert.equal(app.frames.size,1)
})
test('actual UI dirty cancellation and changed-tab guard preserve the authoritative saved shelf',()=>{
 const app=ui({confirm:()=>false});app.change('kite-name','Diều A','input');app.node('kite-save').fire();app.change('kite-name','Bản chưa lưu','input');app.node('kite-new').fire();assert.equal(app.node('kite-name').value,'Bản chưa lưu');app.node('kite-delete').fire();assert.equal(readShelf(app.storage).book.kites.length,1)
 const prior=readShelf(app.storage),other=saveKite(prior.book,named('Tab khác'));assert.equal(writeShelf(app.storage,other,prior.raw).status,'ok');app.listeners.storage({key:STORAGE_KEY});assert.equal(app.node('kite-save').disabled,true);assert.equal(app.node('kite-name').value,'Bản chưa lưu');assert.equal(readShelf(app.storage).book.kites.length,2)
})

test('CD1 canonical round-trip: all 1728 possible visual/physical preset combinations, no collisions',()=>{
 const codes=new Set();for(const shape of ['diamond','swallow','delta'])for(const primary of ['red','mustard','indigo','jade','paper','ink'])for(const secondary of ['red','mustard','indigo','jade','paper','ink'])for(const pattern of ['plain','halves','chevron','sun'])for(const tail of ['bows','ribbon','double','none']){
  const design={id:null,name:'',shape,primary,secondary,pattern,tail};const code=encodeKiteDesign(design);assert.match(code,/^CD1-[0-9]{5}-[0-9]{2}$/);assert.equal(code.length,12);assert.ok(!codes.has(code));codes.add(code);assert.deepEqual(decodeKiteDesign(code),design);assert.deepEqual(kitePhysicsParameters(decodeKiteDesign(code)),kitePhysicsParameters(design))
 }assert.equal(codes.size,1728)
})
test('CD1 encodes only five visual presets, never names, IDs, extra metadata or history',()=>{
 const original={...named('Private name'),id:'dieu-9',history:['secret'],team:'private',location:'secret'};const code=encodeKiteDesign(original)
 const other={...original,name:'Different',id:'dieu-1',history:[],team:'other'};assert.equal(encodeKiteDesign(other),code)
 const isolated={shape:original.shape,primary:original.primary,secondary:original.secondary,pattern:original.pattern,tail:original.tail};Object.defineProperty(isolated,'name',{get(){assert.fail('name read')}});Object.defineProperty(isolated,'id',{get(){assert.fail('id read')}});assert.equal(encodeKiteDesign(isolated),code)
 assert.deepEqual(Object.keys(decodeKiteDesign(code)),['id','name','shape','primary','secondary','pattern','tail']);assert.equal(decodeKiteDesign(code).id,null);assert.equal(decodeKiteDesign(code).name,'')
 for(const value of [null,[],{},Object.create(isolated),{...isolated,shape:['diamond']},{...isolated,primary:'__proto__'},{...isolated,secondary:1}])assert.equal(encodeKiteDesign(value),null)
})
test('CD1 parser rejects malformed versions, overlimit, unknown presets and single-digit copying mistakes',()=>{
 const code=encodeKiteDesign(named()),check=digits=>String([...digits].reduce((sum,digit)=>(sum*17+Number(digit)+1)%97,1)).padStart(2,'0')
 assert.deepEqual(decodeKiteDesign(' \t'+code+'\r\n'),decodeKiteDesign(code))
 for(const value of [null,1,{},['CD1-00000-00'],'',code.toLowerCase(),code.replace('CD1','CD2'),code+'!',code+'\u00a0',code.replace('-',' -'),'https://x/'+code,'<svg>'+code,code+'x'.repeat(65),' '.repeat(60)+code,code.slice(0,-1),code+'0','CD1-99999-'+check('99999'),'CD1-30000-'+check('30000'),'CD1-06000-'+check('06000'),'CD1-00440-'+check('00440'),'CD1-00004-'+check('00004')])assert.equal(decodeKiteDesign(value),null)
 for(const i of [4,5,6,7,8,10,11])for(let j=0;j<=9;j++)if(String(j)!==code[i])assert.equal(decodeKiteDesign(code.slice(0,i)+j+code.slice(i+1)),null)
})
test('actual UI share updates exact current draft, explicit clipboard copy and accessible fallback',async()=>{
 const copied=[],app=ui({clipboard:{writeText:async code=>{copied.push(code)}}});app.change('kite-name','Không gửi tên','input');app.change('kite-shape','swallow');app.node('kite-share-open').fire();const initial=app.node('kite-share-code').value;assert.equal(copied.length,0)
 assert.match(initial,/^CD1-/);app.change('kite-primary','jade');const code=app.node('kite-share-code').value;assert.notEqual(initial,code);await app.node('kite-share-copy').fire();assert.deepEqual(copied,[code]);assert.equal(app.map.has(STORAGE_KEY),false)
 assert.match(app.node('kite-share-status').textContent,/Đã chép/);const fallback=ui({clipboard:{writeText:async()=>{throw Error('denied')}}});fallback.node('kite-share-open').fire();await fallback.node('kite-share-copy').fire();assert.equal(fallback.node('kite-share-code').selected,true);assert.equal(fallback.focus(),'kite-share-code');assert.match(fallback.node('kite-share-status').textContent,/sao chép/)
})
test('actual UI valid preview and try-flight preserve existing unsaved draft and saved bytes; invalid clears only preview',()=>{
 const app=ui();app.change('kite-name','Mẫu gốc','input');app.node('kite-save').fire();const saved=app.map.get(STORAGE_KEY);app.change('kite-name','Gốc chưa lưu','input');const original=app.node('kite-preview').children.map(svgDescription)
 app.node('kite-receive-open').fire();app.change('kite-import-code','bad','input');app.node('kite-import-check').fire();assert.equal(app.node('kite-import-result').hidden,true);assert.equal(app.node('kite-name').value,'Gốc chưa lưu');assert.equal(app.map.get(STORAGE_KEY),saved)
 const code=encodeKiteDesign(named());app.change('kite-import-code',code+' '.repeat(52)+'junk','input');app.node('kite-import-check').fire();assert.equal(app.node('kite-import-result').hidden,true);assert.match(app.node('kite-import-status').textContent,/quá dài/);assert.equal(app.map.get(STORAGE_KEY),saved);app.change('kite-import-code',code,'input');app.node('kite-import-check').fire();assert.equal(app.node('kite-import-result').hidden,false);assert.equal(app.map.get(STORAGE_KEY),saved);assert.deepEqual(app.node('kite-preview').children.map(svgDescription),original)
 const received=app.node('kite-import-preview').children.map(svgDescription);app.node('kite-import-fly').fire();assert.equal(app.node('kite-flight').hidden,false);assert.deepEqual(app.node('flight-kite').children.map(svgDescription),received);assert.equal(app.map.get(STORAGE_KEY),saved)
 app.node('flight-edit').fire();assert.equal(app.focus(),'kite-import-fly');assert.equal(app.node('kite-name').value,'Gốc chưa lưu');assert.deepEqual(app.node('kite-preview').children.map(svgDescription),original)
 app.change('kite-import-code','invalid','input');assert.equal(app.node('kite-import-result').hidden,true);app.node('kite-import-fly').fire();assert.equal(app.node('kite-flight').hidden,true)
 // A field change without an input event also cannot launch stale previous preview.
 app.change('kite-import-code',code,'input');app.node('kite-import-check').fire();app.node('kite-import-code').value='wrong';app.node('kite-import-fly').fire();assert.equal(app.node('kite-flight').hidden,true);assert.equal(app.node('kite-import-result').hidden,true);assert.equal(app.map.get(STORAGE_KEY),saved)
})
test('actual UI remix starts neutral separate draft, saves distinct copy and restores previous unsaved design',()=>{
 const app=ui();app.change('kite-name','Gốc đã lưu','input');app.node('kite-save').fire();const originalSaved=readShelf(app.storage).book.kites[0],raw=app.map.get(STORAGE_KEY);app.change('kite-name','Gốc còn sửa','input');app.change('kite-tail','ribbon');
 app.node('kite-receive-open').fire();app.change('kite-import-code',encodeKiteDesign(named('Không đưa sang')),'input');app.node('kite-import-check').fire();app.node('kite-import-remix').fire();assert.equal(app.node('kite-name').value,'');assert.equal(app.node('kite-shape').value,'swallow');assert.equal(app.node('kite-saved').value,'');assert.equal(app.node('kite-saved').disabled,true);assert.equal(app.node('kite-remix-back').hidden,false);assert.equal(app.map.get(STORAGE_KEY),raw)
 app.change('kite-name','Bản của tôi','input');app.change('kite-pattern','chevron');app.node('kite-save').fire();const book=readShelf(app.storage).book;assert.equal(book.kites.length,2);assert.deepEqual(book.kites[0],originalSaved);assert.notEqual(book.kites[1].id,originalSaved.id);assert.equal(book.kites[1].name,'Bản của tôi');assert.equal(book.kites[1].pattern,'chevron')
 app.node('kite-remix-back').fire();assert.equal(app.node('kite-name').value,'Gốc còn sửa');assert.equal(app.node('kite-tail').value,'ribbon');assert.equal(app.node('kite-remix-back').hidden,true);assert.equal(app.node('kite-saved').disabled,false);assert.deepEqual(readShelf(app.storage).book,book)
})
test('actual UI remix decline, full/invalid shelf and changed tab preserve authoritative records',()=>{
 const app=ui({confirm:()=>false});app.change('kite-name','Mẫu đang sửa','input');app.node('kite-receive-open').fire();app.change('kite-import-code',encodeKiteDesign(named()),'input');app.node('kite-import-check').fire();app.node('kite-import-remix').fire();app.node('kite-remix-back').fire();assert.equal(app.node('kite-remix-back').hidden,false);assert.equal(app.node('kite-name').value,'');assert.equal(app.map.has(STORAGE_KEY),false)
 let full=empty();for(let i=0;i<MAX_KITES;i++)full=saveKite(full,named('Diều '+i));const raw=JSON.stringify(full),filled=ui({map:new Map([[STORAGE_KEY,raw]])});filled.node('kite-receive-open').fire();filled.change('kite-import-code',encodeKiteDesign(named()),'input');filled.node('kite-import-check').fire();filled.node('kite-import-remix').fire();assert.equal(filled.node('kite-save').disabled,true);assert.equal(filled.map.get(STORAGE_KEY),raw);filled.node('kite-launch').fire();assert.equal(filled.node('kite-flight').hidden,false)
 const malformed=ui({map:new Map([[STORAGE_KEY,'bad']])});malformed.node('kite-receive-open').fire();malformed.change('kite-import-code',encodeKiteDesign(named()),'input');malformed.node('kite-import-check').fire();malformed.node('kite-import-remix').fire();assert.equal(malformed.node('kite-save').disabled,true);assert.equal(malformed.map.get(STORAGE_KEY),'bad')
 const conflict=ui();conflict.node('kite-receive-open').fire();conflict.change('kite-import-code',encodeKiteDesign(named()),'input');conflict.node('kite-import-check').fire();conflict.node('kite-import-remix').fire();const external=saveKite(empty(),named('Tab khác'));writeShelf(conflict.storage,external,null);conflict.listeners.storage({key:STORAGE_KEY});assert.equal(conflict.node('kite-save').disabled,true);assert.deepEqual(readShelf(conflict.storage).book,external)
})

// Read the known deterministic XML fixture (not production parsing).
function cardTree(svg){
 const stack=[],roots=[];for(const token of svg.match(/<[^>]+>/g)||[]){
  if(token.startsWith('</')){stack.pop();continue}
  const match=/^<([A-Za-z][\w:-]*)([^>]*)>/.exec(token);if(!match)continue
  const node={tag:match[1],attributes:Object.fromEntries([...match[2].matchAll(/([\w:-]+)="([^"]*)"/g)].map(m=>[m[1],m[2]])),children:[]};(stack.length?stack.at(-1).children:roots).push(node);if(!token.endsWith('/>'))stack.push(node)
 }return roots[0]
}
const findId=(node,id)=>node.attributes.id===id?node:node.children.map(child=>findId(child,id)).find(Boolean)
function normalizeCardNode(node){return {tag:node.tag,attributes:Object.fromEntries(Object.entries(node.attributes).map(([k,v])=>[k,v.replace(/card-kite-clip/g,'clip')])),children:node.children.map(normalizeCardNode)}}
test('postcard: all 1728 exact canonical visual designs, no name/id and no external XML resources',()=>{
 let n=0;for(const shape of ['diamond','swallow','delta'])for(const primary of ['red','mustard','indigo','jade','paper','ink'])for(const secondary of ['red','mustard','indigo','jade','paper','ink'])for(const pattern of ['plain','halves','chevron','sun'])for(const tail of ['bows','ribbon','double','none']){
  const value={shape,primary,secondary,pattern,tail};Object.defineProperty(value,'name',{get(){assert.fail('private name read')}});Object.defineProperty(value,'id',{get(){assert.fail('local id read')}})
  const code=encodeKiteDesign(value),svg=kiteCardSvg(value),root=cardTree(svg),group=findId(root,'kite-card-design')
  assert.equal(root.attributes.width,String(KITE_CARD_WIDTH));assert.equal(root.attributes.height,String(KITE_CARD_HEIGHT));assert.equal(root.attributes.viewBox,'0 0 1200 800');assert.ok(svg.includes('id="kite-card-code"')&&svg.includes('>'+code+'</text>'))
  assert.ok(group.children.length===4);const drawing=kiteDrawing(decodeKiteDesign(code));assert.equal(group.children[1].children[0].attributes.d,drawing.body);assert.equal(group.children[1].children[0].attributes.fill,drawing.fill);assert.equal(group.children[0].children.length,drawing.tail.length);assert.equal(group.children[0].attributes['data-tail-anchor'],String(drawing.tailAnchor))
  assert.doesNotMatch(svg,/<(?:script|foreignObject|image|iframe)\b|\b(?:href|onload|onclick)=|url\((?!#)/i);n++
 }assert.equal(n,1728)
 const malicious={...named('<script>&private'),id:'dieu-8',history:'personal-history'};assert.equal(kiteCardSvg(malicious),kiteCardSvg(named()));assert.doesNotMatch(kiteCardSvg(malicious),/private|personal-history|dieu-8|&private/);assert.equal(kiteCardSvg({...named(),shape:'<svg onload="x"/>'}),null)
})
test('postcard: actual SVG semantic tree matches workshop renderer including all tail/pattern paths',()=>{
 const app=ui();for(const shape of ['diamond','swallow','delta'])for(const pattern of ['plain','halves','chevron','sun'])for(const tail of ['none','bows','ribbon','double']){
  app.change('kite-shape',shape);app.change('kite-pattern',pattern);app.change('kite-tail',tail);app.change('kite-primary','jade');app.change('kite-secondary','indigo')
  const group=findId(cardTree(kiteCardSvg({...named(),shape,pattern,tail})), 'kite-card-design');assert.deepEqual(group.children.map(normalizeCardNode),app.node('kite-preview').children.slice(1).map(svgDescription))
 }
})
function mockDownload({canvas=true,image='load',png='ok',click='ok',download=true}={}){
 const blobs=new Map(),revoked=[],requested=[],removed=[],draws=[],timers=new Map();let seq=0,timer=0
 const URL={createObjectURL(blob){const key='blob:local-'+(++seq);blobs.set(key,blob);return key},revokeObjectURL(key){revoked.push(key)}}
 class Image{set src(value){assert.ok(blobs.has(value));if(image==='load')this.onload?.();else if(image==='error')this.onerror?.()}}
 const win={Blob,URL,Image,setTimeout(fn,ms){timers.set(++timer,{fn,ms});return timer},clearTimeout(id){timers.delete(id)}}
 const doc={body:{append(node){node.attached=true}},createElement(tag){if(tag==='canvas')return {getContext(){return canvas?{drawImage(...args){draws.push(args.slice(1))}}:null},toBlob(done){if(png==='ok')done(new Blob(['fake-png'],{type:'image/png'}));else if(png==='null')done(null);else if(png==='bad')done(new Blob(['x'],{type:'text/plain'}))}};const a={hidden:false,href:'',attached:false,click(){assert.equal(this.attached,true);if(click==='fail')throw Error('blocked');requested.push({url:this.href,filename:this.download})},remove(){removed.push(this.href);this.attached=false}};if(download)a.download='';return a}}
 const flush=ms=>{for(const [id,t] of [...timers])if(t.ms===ms){timers.delete(id);t.fn()}}
 return {doc,win,blobs,revoked,requested,removed,draws,timers,flush}
}
test('postcard downloaded PNG uses exact local dimensions, requests once, cleans source/anchor/download URL',async()=>{
 const runtime=mockDownload(),value=named('Private name'),result=await downloadKiteCard(value,runtime);const code=encodeKiteDesign(value)
 assert.deepEqual(result,{status:'png',filename:'thiep-dieu-'+code+'.png'});assert.deepEqual(runtime.draws,[[0,0,1200,800]]);assert.equal(runtime.requested.length,1);assert.equal(runtime.removed.length,1);assert.equal(runtime.blobs.size,2);assert.equal(runtime.revoked.length,1);assert.equal(runtime.blobs.get(runtime.requested[0].url).type,'image/png');assert.match(await runtime.blobs.get(runtime.revoked[0]).text(),new RegExp(code));runtime.flush(1000);assert.equal(runtime.revoked.length,2);assert.equal(runtime.timers.size,0)
})
test('postcard local SVG fallback for unsupported canvas/image/null or wrong PNG; explicit SVG no image conversion',async()=>{
 for(const cfg of [{canvas:false},{image:'error'},{png:'null'},{png:'bad'}]){const runtime=mockDownload(cfg),result=await downloadKiteCard(named(),runtime);assert.equal(result.status,'svg');assert.match(result.filename,/\.svg$/);assert.equal(runtime.requested.length,1);assert.match(await runtime.blobs.get(runtime.requested[0].url).text(),/id="kite-card-code"/);runtime.flush(1000);assert.equal(runtime.revoked.length,runtime.blobs.size);assert.equal(runtime.timers.size,0)}
 const runtime=mockDownload(),result=downloadKiteCardSvg(named(),runtime);assert.equal(result.status,'svg');assert.equal(runtime.draws.length,0);assert.equal(runtime.blobs.size,1);runtime.flush(1000);assert.equal(runtime.revoked.length,1)
})
test('postcard timeout and blocked download fail closed, no leak, invalid designs create no blob',async()=>{
 const slow=mockDownload({image:'stall'}),pending=downloadKiteCard(named(),slow);slow.flush(5000);const result=await pending;assert.equal(result.status,'svg');slow.flush(1000);assert.equal(slow.revoked.length,slow.blobs.size)
 const slowPng=mockDownload({png:'stall'}),pendingPng=downloadKiteCard(named(),slowPng);await Promise.resolve();slowPng.flush(5000);assert.equal((await pendingPng).status,'svg');slowPng.flush(1000);assert.equal(slowPng.revoked.length,slowPng.blobs.size)
 const blocked=mockDownload({click:'fail'});assert.equal((await downloadKiteCard(named(),blocked)).status,'unavailable');assert.equal(blocked.requested.length,0);assert.equal(blocked.revoked.length,blocked.blobs.size);assert.equal(blocked.removed.length,1)
 const invalid=mockDownload();assert.equal((await downloadKiteCard({...named(),shape:'bad'},invalid)).status,'invalid');assert.equal(invalid.blobs.size,0);assert.equal(downloadKiteCardSvg({},invalid).status,'invalid')
 const unsupported=mockDownload({download:false});assert.equal((await downloadKiteCard(named(),unsupported)).status,'unavailable');assert.equal(unsupported.revoked.length,unsupported.blobs.size)
})
test('actual UI postcard explicit only; download status, current code and shelf/draft remain unchanged',async()=>{
 const runtime=mockDownload(),app=ui({downloads:runtime});app.change('kite-name','Tên riêng','input');app.change('kite-shape','delta');app.node('kite-save').fire();const raw=app.map.get(STORAGE_KEY);app.change('kite-tail','double');const prior=app.node('kite-preview').children.map(svgDescription);app.node('kite-share-open').fire();assert.equal(runtime.blobs.size,0);const code=app.node('kite-share-code').value
 await app.node('kite-card-download').fire();assert.equal(runtime.requested.length,1);assert.ok(runtime.requested[0].filename.includes(code));assert.match(app.node('kite-card-status').textContent,/yêu cầu tải/);assert.equal(app.node('kite-card-svg').hidden,false);assert.equal(app.map.get(STORAGE_KEY),raw);assert.deepEqual(app.node('kite-preview').children.map(svgDescription),prior)
 app.node('kite-card-svg').fire();assert.equal(runtime.requested.length,2);assert.match(runtime.requested[1].filename,/\.svg$/);assert.equal(app.map.get(STORAGE_KEY),raw);runtime.flush(1000);assert.equal(runtime.revoked.length,runtime.blobs.size)
})

test('tether feedback: taut path exactly matches kite endpoint, load monotonic, slack no false tension',()=>{
 const base={x:6,z:8,length:10,tension:0,status:'flying',windDirection:1}
 const near=tetherFeedback(base),taut=tetherFeedback({...base,tension:5}),strong=tetherFeedback({...base,tension:20})
 assert.equal(near.path,'M400 360L454.00 292.00');assert.equal(taut.path,near.path);assert.equal(taut.control,null);assert.equal(taut.slack,0);assert.equal(near.state,'near');assert.equal(taut.state,'taut');assert.equal(near.load,0);assert.ok(strong.load>taut.load&&taut.load>0&&strong.load<100)
 const slack=tetherFeedback({...base,length:12,tension:99});assert.equal(slack.state,'slack');assert.equal(slack.force,0);assert.equal(slack.load,0);assert.equal(slack.slack,2);assert.match(slack.path,/^M400 360Q.*454\.00 292\.00$/);assert.ok(slack.renderedLength>slack.direct&&slack.renderedLength<=slack.targetLength+.1)
 const landed=tetherFeedback({...base,x:0,z:0,length:.8,status:'landed',tension:50});assert.equal(landed.state,'landed');assert.equal(landed.load,0);assert.equal(landed.control,null)
 assert.equal(tetherFeedback({x:NaN,z:0,length:1,tension:0}),null);assert.equal(tetherFeedback({...base,length:5}),null);assert.equal(tetherFeedback({...base,z:-2}),null)
})
test('tether feedback: length fit monotonic, bounded controls, continuous vertical wind bow, all actual projected endpoints',()=>{
 const p={x:0,z:9,length:9,tension:0,status:'flying',windDirection:1};let previous=0
 for(const extra of [.03,.1,.5,1,2,5,10,19]){const v=tetherFeedback({...p,length:p.length+extra});assert.ok(v.control.x>400&&v.control.y>=12&&v.control.y<=424);assert.ok(v.renderedLength>=previous);assert.ok(v.renderedLength<=v.targetLength+.1);assert.ok(v.control.x>=20&&v.control.x<=780);previous=v.renderedLength}
 const right=tetherFeedback({...p,length:12}),left=tetherFeedback({...p,length:12,windDirection:-1});assert.ok(right.control.x>400&&left.control.x<400);assert.ok(Math.abs(right.renderedLength-left.renderedLength)<.0001)
 for(const dir of [-1,1]){const a=tetherFeedback({...p,x:-.01,length:12,windDirection:dir}),b=tetherFeedback({...p,x:.01,length:12,windDirection:dir});assert.ok(Math.abs(a.control.x-b.control.x)<2);assert.ok(Math.abs(a.control.y-b.control.y)<2)}
 // Independent red witness: previous hard near-vertical cutoff jumped 218 px.
 const a=tetherFeedback({...p,x:-1.40,z:10,length:20}),b=tetherFeedback({...p,x:-1.45,z:10,length:20});assert.ok(Math.hypot(a.control.x-b.control.x,a.control.y-b.control.y)<5)
 const kite=named(),params=kitePhysicsParameters(kite);for(const wind of [1,2,3])for(const dir of [-1,1])for(const line of [10,45,100])for(const steer of [-100,0,100]){const c={...initialFlight(wind,dir),line,steer};let state=initialPhysics(kite,c);for(let i=0;i<800;i++){state=stepPhysics(state,c,params);const t=tetherFeedback(state);assert.ok(t);assert.ok(t.end.x>=148-1e-6&&t.end.x<=652+1e-6&&t.end.y>=122-1e-6&&t.end.y<=360);assert.ok(t.load>=0&&t.load<=100);if(t.control){assert.ok(t.control.x>=20&&t.control.x<=780&&t.control.y>=12&&t.control.y<=424);assert.ok(t.renderedLength+1e-5>=t.direct&&t.renderedLength<=t.targetLength+.1);assert.equal(t.load,0)}else assert.match(t.path,/^M400 360L/)}}
})
test('actual UI tether labels target vs actual, accessible range values, pause freezes wind/path and queued setting',()=>{
 const app=ui({reduced:false});app.node('kite-launch').fire();app.advance(16);assert.match(app.node('flight-metrics').textContent,/Dây thực .* m/);assert.match(app.node('flight-line').getAttribute('aria-valuetext'),/m mục tiêu/);assert.equal(app.node('flight-steer').getAttribute('aria-valuetext'),'Giữa');assert.match(app.node('flight-tether-state').textContent,/Dây chùng/);assert.equal(app.node('flight-load').value,0);assert.match(app.node('flight-load').getAttribute('aria-valuetext'),/tương đối/)
 app.node('flight-pause').fire();const arrow=app.node('flight-wind-arrow').attributes.transform,path=app.node('flight-string').attributes.d,metrics=app.node('flight-metrics').textContent
 app.change('flight-wind-dir','-1');app.change('flight-line','100','input');app.change('flight-steer','-40','input');assert.equal(app.node('flight-wind-arrow').attributes.transform,arrow);assert.equal(app.node('flight-string').attributes.d,path);assert.equal(app.node('flight-metrics').textContent,metrics);assert.match(app.node('flight-line-value').textContent,/28\.0 m/);assert.equal(app.node('flight-steer').getAttribute('aria-valuetext'),'Trái 40%');assert.match(app.node('flight-feedback').textContent,/Thiết lập mới sẽ áp dụng khi tiếp tục/);assert.equal(app.frames.size,0)
 app.node('flight-pause').fire();app.advance(32);assert.notEqual(app.node('flight-wind-arrow').attributes.transform,arrow);assert.equal(app.frames.size,1);app.node('flight-edit').fire();assert.equal(app.frames.size,0)
 const reduced=ui();reduced.node('kite-launch').fire();assert.equal(reduced.frames.size,0);assert.match(reduced.node('flight-tether-state').textContent,/Dây/);reduced.node('flight-land').fire();assert.match(reduced.node('flight-tether-state').textContent,/Đã hạ/);assert.equal(reduced.node('flight-load').value,0);assert.equal(reduced.node('flight-line').disabled,true);reduced.node('flight-reset').fire();assert.equal(reduced.node('flight-line').disabled,false);assert.equal(reduced.frames.size,0)
})

test('bản giảm chuyển động mở ở trên đồng với diều đã lên cao',()=>{
 const app=ui()
 for(const action of ['kite-launch','flight-reset']){
  if(action==='flight-reset')app.node('flight-land').fire()
  app.node(action).fire()
  const height=app.node('flight-metrics').textContent.match(/^Cao ([\d.]+) m/)
  assert.ok(height&&Number(height[1])>0)
 }
 assert.equal(app.frames.size,0)
})
