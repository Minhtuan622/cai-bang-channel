import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import {createHash} from 'node:crypto'
import {villageClock,villageLight,villageContext,installVillageAtmosphere} from '../assets/js/khong-khi-lang.js'
const utc=new Date('2026-12-31T17:05:00Z')
assert.deepEqual(villageClock(utc),{time:'00:05',hour:0})
assert.equal(villageLight(true,12),'toi')
const vnNoon=new Date('2026-12-31T05:05:00Z')
assert.equal(villageClock(vnNoon).time,'12:05')
assert.equal(villageContext({choice:'light',source:'manual'},true,vnNoon).lighting,'toi')
assert.equal(villageLight(false,0),'trua')
assert.equal(villageLight(false,5),'sang')
assert.equal(villageLight(false,10),'trua')
assert.equal(villageLight(false,17),'chieu')
assert.equal(villageLight(false,18),'trua')
const climate={choice:'rain',source:'manual',festival:{name:'Tết Nguyên đán',date:'Mùng 1',motif:'lantern',preview:true}}
assert.deepEqual(villageContext(climate,false,utc),{time:'00:05',lighting:'trua',effect:'rain',weather:'Mưa nhẹ',source:'Cảnh bạn chọn',festival:'Trang trí thử: Tết Nguyên đán · Mùng 1',weatherArt:'rain',festivalArt:'lantern'})
assert.equal(villageContext({...climate,source:'live'},false,utc).source,'Theo dữ liệu thời tiết Bình Long (Open-Meteo)')
assert.equal(villageContext({...climate,source:'season'},false,utc).source,'Cảnh ước lệ theo mùa và giờ Việt Nam')
assert.equal(villageContext({...climate,choice:'off'},false,utc).weatherArt,'')
assert.equal(villageContext({...climate,choice:'off'},false,utc).source,'Đã tắt hiệu ứng thời tiết')
assert.equal(villageContext({...climate,choice:'light'},true,utc).weather,'Ánh đom đóm')
assert.equal(villageContext({...climate,choice:'sky'},true,utc).weather,'Trăng sao')
assert.equal(villageContext({...climate,choice:'sky'},false,utc).effect,'off')
assert.equal(villageContext(climate,false,utc,true).weatherArt,'')
assert.equal(villageContext(climate,false,utc,true).festivalArt,'')
assert.equal(villageContext({...climate,festival:{...climate.festival,preview:false}},false,utc).festival,'Tết Nguyên đán · Mùng 1')
assert.equal(villageContext({...climate,festival:{...climate.festival,motif:'../unexpected'}},false,utc).festivalArt,'')
assert.equal(villageContext(undefined,false,utc).source,'Chưa có cảnh thời tiết')

// Drive the actual classic climate script in a deterministic local VM. No fetch,
// storage or clock dependencies beyond the synthetic controls below.
const source=readFileSync(new URL('../assets/js/le-hoi.js',import.meta.url),'utf8')
function harness({night=false,date='2026-06-03T08:00:00Z',values={},preview=null}={}){
 const fixed=Date.parse(date)
 class FixedDate extends Date{constructor(...args){super(...(args.length?args:[fixed]))}static now(){return fixed}}
 const memory=new Map(Object.entries(values)),session=new Map(preview?[['cb-fest-preview',preview]]:[])
 const storage=map=>({getItem:key=>map.get(key)??null,setItem:(k,v)=>map.set(k,String(v)),removeItem:key=>map.delete(key)})
 const listeners={},dispatches=[]
 const node=type=>({value:'',dataset:{},textContent:'',style:{setProperty(){},removeProperty(){}},add(option){if(!this.value)this.value=option.value},setAttribute(){},removeAttribute(){},append(){},prepend(){},querySelector(){return null}})
 const html=node('html');html.classList={contains:k=>k==='night'&&night}
 const doc={currentScript:{src:'http://localhost/assets/js/le-hoi.js'},body:node('body'),documentElement:html,querySelector:()=>null,querySelectorAll:()=>[],createElement:node,addEventListener(type,fn){(listeners[type]??=[]).push(fn)},dispatchEvent(event){dispatches.push(event.type);for(const fn of listeners[event.type]||[])fn(event)},hidden:false}
 let fetches=0
 const window={bangSaver:true,addEventListener(){},requestIdleCallback:null}
 const context={window,document:doc,Date:FixedDate,URL,location:{href:'http://localhost/hoi-lang.html'},Intl,Math,Number,JSON,Object,Array,Set,Promise,Option:class{constructor(label,value){this.value=value}},Image:class{},Event:class{constructor(type){this.type=type}},MutationObserver:class{observe(){}},localStorage:storage(memory),sessionStorage:storage(session),matchMedia:()=>({addEventListener(){}}),queueMicrotask(){},setTimeout(){},setInterval(){},fetch(){fetches++;throw Error('unexpected request')}}
 vm.runInNewContext(source,context)
 return {window,doc,dispatches,memory,fixed,fetches:()=>fetches}
}
const fixed=Date.parse('2026-06-03T08:00:00Z')
const cached=mode=>JSON.stringify({time:fixed-1000,mode})
let h=harness({values:{'cb-binh-long':cached('rain')}})
assert.equal(h.window.bangClimate.choice,'rain');assert.equal(h.window.bangClimate.source,'live');assert.equal(h.fetches(),0)
h=harness({values:{'cb-binh-long':cached('rain'),'bang-weather':'fog'}})
assert.equal(h.window.bangClimate.choice,'fog');assert.equal(h.window.bangClimate.source,'manual');assert.equal(h.fetches(),0)
h=harness({values:{'cb-binh-long':cached('rain'),'bang-weather':'off'}})
assert.equal(h.window.bangClimate.choice,'off');assert.equal(h.window.bangClimate.source,'manual');assert.equal(h.dispatches.filter(x=>x==='bang-village-context').length,1)
h=harness({values:{'cb-binh-long':JSON.stringify({time:fixed+1,mode:'fog'})}})
assert.equal(h.window.bangClimate.choice,'rain');assert.equal(h.window.bangClimate.source,'season')
h=harness({values:{'cb-binh-long':JSON.stringify({time:fixed-1800000,mode:'fog'})}})
assert.equal(h.window.bangClimate.source,'season')
h=harness({values:{'cb-binh-long':cached('bad'),'bang-weather':'sky'}})
assert.equal(h.window.bangClimate.choice,'rain');assert.equal(h.window.bangClimate.source,'season')
h=harness({night:true,values:{'cb-binh-long':cached('clear'),'bang-weather-night':'auto'}})
assert.equal(h.window.bangClimate.choice,'sky');assert.equal(h.window.bangClimate.source,'live')
h=harness({date:'2026-02-17T00:01:00Z'})
assert.equal(h.window.bangClimate.festival.name,'Tết Nguyên đán');assert.equal(h.window.bangClimate.festival.preview,false)
h=harness({preview:'moon'})
assert.equal(h.window.bangClimate.festival.name,'Tết Trung thu');assert.equal(h.window.bangClimate.festival.preview,true)
h=harness({values:{'cb-fest':'off'}})
assert.equal(h.window.bangClimate.festival,null)
// A weather cache becomes live without changing the visible weather; the new
// context event still announces updated provenance (old paint need not rerender).
h=harness();assert.equal(h.window.bangClimate.source,'season')
h.memory.set('cb-binh-long',cached('rain'));h.doc.dispatchEvent({type:'bang-choice'})
assert.equal(h.window.bangClimate.source,'live');assert.equal(h.dispatches.filter(x=>x==='bang-village-context').length,2)
assert.equal(h.fetches(),0)
console.log('Village context: clock, manual/live/season/off, night, event/preview, saver, invalid/future/stale cache, same-sky source transition passed.')

// Synthetic DOM smoke: run the actual installer without a runtime browser.
// The scene's existing first child remains first and the readout sits outside it.
function ui(game){
 const events={},windowEvents={}
 const make=tag=>({tagName:tag,className:'',dataset:{},children:[],attributes:{},style:{properties:{},setProperty(k,v){this.properties[k]=v}},setAttribute(k,v){this.attributes[k]=v},append(...nodes){this.children.push(...nodes)},after(node){this.afterNode=node},before(node){this.beforeNode=node}})
 const stage=make(game?'bai':'tranh-hoi');stage.append(make('svg'))
 const header=make(game?'dinh':'khung-hoi'),main=make('main')
 main.querySelector=q=>q==='.khong-khi-lang'?(header.afterNode||header.beforeNode):q==='.tranh-hoi,.nen-san,#bai'?stage:header
 main.matches=()=>game
 globalThis.document={querySelector:()=>main,createElement:make,documentElement:{classList:{contains:()=>true}},addEventListener(k,fn){events[k]=fn}}
 globalThis.window={bangClimate:{choice:'sky',source:'live'},addEventListener(k,fn){windowEvents[k]=fn}}
 installVillageAtmosphere()
 const bar=game?header.afterNode:header.beforeNode
 assert.equal(bar.className,'khong-khi-lang');assert.equal(bar.attributes['aria-label'],'Không khí hội làng')
 assert.match(bar.children[0].textContent,/Giờ làng .*Việt Nam.*cảnh đêm/i)
 assert.match(bar.children[1].textContent,/Trăng sao.*Open-Meteo/)
 assert.equal(stage.children[0].tagName,'svg');assert.equal(stage.children[1].attributes['aria-hidden'],'true')
 globalThis.window.bangClimate={choice:'off',source:'manual'};events['bang-village-context']()
 assert.equal(stage.children[1].hidden,true);assert.match(bar.children[1].textContent,/Đã tắt/)
 installVillageAtmosphere();assert.equal(stage.children.length,2)
 delete globalThis.document;delete globalThis.window
}
ui(true);ui(false)
console.log('Synthetic game/map DOM installs without replacing any active targets; toggles and idempotence passed.')

if(process.argv.includes('--built')){
 const built=path=>readFileSync(new URL('../_site/'+path,import.meta.url),'utf8')
 const version=path=>createHash('sha256').update(built(path)).digest('hex').slice(0,12)
 const css='assets/css/khong-khi-lang.css',js='assets/js/'
 for(const game of ['hoi-lang','co-tuong','co-ganh','o-an-quan','bau-cua','nem-con','danh-dao']){
  const html=built(game+'.html');assert.ok(html.includes(css+'?v='+version(css)))
  assert.ok(html.includes('assets/js/le-hoi.js?v='+version(js+'le-hoi.js')))
  if(['nem-con','danh-dao'].includes(game))assert.match(html,/<div id="bai">\s*<svg viewBox="0 0 900 580"/)
 }
 assert.ok(!built('goc-vui.html').includes(css))
 assert.ok(built(js+'canh-hoi.js').includes("./khong-khi-lang.js?v="+version(js+'khong-khi-lang.js')))
 assert.ok(built(js+'ban-hoi.js').includes("./canh-hoi.js?v="+version(js+'canh-hoi.js')))
 assert.ok(built(js+'hoi-lang.js').includes("./canh-hoi.js?v="+version(js+'canh-hoi.js')))
 console.log('All seven built entry pages, exact hashed dependencies, standing SVG contract passed.')
}
