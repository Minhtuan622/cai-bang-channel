import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {defaultWork,addPiece,validateWork,PALETTE,MAX_PIECES} from '../../assets/js/to-he-core.js'
import {PLATES,CELLS,validatePrint} from '../../assets/js/dong-ho-core.js'
import {MOTIF_IDS} from '../../assets/js/dong-ho-motifs.js'

const base=new URL(process.env.BASE_URL||'http://127.0.0.1:8787')
assert.ok(['127.0.0.1','[::1]','localhost'].includes(base.hostname)&&base.protocol==='http:'&&!base.username&&!base.password&&base.pathname==='/','Loopback QA only')
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright')
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{})})
const out=resolve(process.env.ARTIFACT_DIR||'_qa-browser-results');mkdirSync(out,{recursive:true})
const makeToHe=i=>{
 let work=defaultWork()
 for(let j=0;j<MAX_PIECES;j++)work=addPiece(work,Object.keys(PALETTE)[(j+i)%Object.keys(PALETTE).length],80+(j%6)*110,90+Math.floor(j/6)*190,34).work
 return validateWork({...work,name:'Tò he QA '+i})
}
const makeDongHo=i=>validatePrint({name:'Bản in QA '+i,motif:MOTIF_IDS[i%MOTIF_IDS.length],
 impressions:PLATES.map((p,j)=>({plate:p.id,dx:i-j,dy:j-i,coverage:Array.from({length:CELLS},(_,k)=>(k+i*j+j)%5?80:40)}))})
const cases=[
 {page:'ganh-to-he',key:'cb-to-he-v1',card:'.tohe-card',count:'#tohe-shelf-count',status:'#tohe-status',ready:'Mặt bàn đã sẵn sàng',name:'#tohe-name',field:'work',label:'Tò he',renderer:'to-he-ve.js',render:'renderWork',w:720,h:600,works:Array.from({length:8},(_,i)=>({id:i+1,work:makeToHe(i+1)}))},
 {page:'phuong-in-dong-ho',key:'cb-dong-ho-v1',card:'.dh-card',count:'#dh-shelf-count',status:'#dh-status',ready:'Đã đặt ván vàng',name:'#dh-name',field:'print',label:'Bản in',renderer:'dong-ho-ve.js',render:'renderPrint',w:720,h:540,works:Array.from({length:8},(_,i)=>({id:i+1,print:makeDongHo(i+1)}))}
]
assert.ok(cases.every(c=>c.works.every(item=>item[c.field])))
const report=[]
try{
 for(const c of cases)for(const [width,height,fallback] of [[320,740,false],[390,844,false],[1280,900,false],[390,844,true]]){
  const context=await browser.newContext({viewport:{width,height},hasTouch:width<500,reducedMotion:'reduce',serviceWorkers:'block'})
  await context.route('**/*',route=>{let local=false;try{local=new URL(route.request().url()).origin===base.origin}catch{}return local?route.continue():route.abort()})
  await context.addInitScript(({key,works,label,fallback})=>{
   if(location.origin==='null')return
   localStorage.setItem('bang-night','false')
   localStorage.setItem(key,JSON.stringify({v:1,works}))
   if(fallback)delete window.IntersectionObserver
   const native=HTMLCanvasElement.prototype.getContext,seen=new Map()
   window.__shelfCanvasCalls=seen
   window.__nativeCanvasContext=native
   HTMLCanvasElement.prototype.getContext=function(...args){
    if(this.getAttribute('role')==='img'&&this.getAttribute('aria-label')?.startsWith(label+' '))seen.set(this,(seen.get(this)||0)+1)
    return native.apply(this,args)
   }
  },{key:c.key,works:c.works,label:c.label,fallback})
  const page=await context.newPage(),errors=[]
  page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept())
  const cards=page.locator(c.card),images=cards.locator('canvas')
  const row={workshop:c.page,width,height,fallback}
  const input=width<500?await context.newCDPSession(page):null
  const activate=async loc=>{
   if(!input)return loc.click()
   await loc.scrollIntoViewIfNeeded()
   await loc.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
   const point=await loc.evaluate(el=>{
    const b=el.getBoundingClientRect(),x=b.left+b.width/2,y=b.top+b.height/2
    return {x,y,ok:el.contains(document.elementFromPoint(x,y))}
   })
   assert.ok(point.ok,'touch button must be hittable')
   await input.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:point.x,y:point.y,id:1,radiusX:2,radiusY:2,force:.5}]})
   await input.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  }
  try{
   await page.goto(new URL(c.page+'.html',base).href,{waitUntil:'domcontentloaded'})
   await page.waitForFunction(({id,ready})=>document.querySelector(id)?.textContent.includes(ready),{id:c.status,ready:c.ready})
   assert.equal(await cards.count(),8)
   assert.match(await page.locator(c.count).textContent(),/8 \/ 8/)
   assert.equal(await cards.getByRole('button',{name:/^Mở/}).count(),8)
   assert.equal(await cards.getByRole('button',{name:/^Xóa/}).count(),8)
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r)))))
   const cold=await images.evaluateAll(items=>items.map(el=>({count:window.__shelfCanvasCalls.get(el)||0,near:el.getBoundingClientRect().top<innerHeight+240&&el.getBoundingClientRect().bottom>-240,top:el.getBoundingClientRect().top})))
   row.cold=cold
   if(fallback){
    assert.equal(await page.evaluate(()=>typeof IntersectionObserver),'undefined')
    assert.ok(cold.every(x=>x.count===1))
   }else{
    assert.ok(cold.some(x=>!x.near),'synthetic shelf must extend outside near viewport')
    assert.ok(cold.filter(x=>!x.near).every(x=>x.count===0),'offscreen canvases must not acquire a context')
    if(width<500)assert.ok(cold.every(x=>x.count===0),'entire mobile shelf must be deferred')
   }
   for(let i=0;i<8;i++){
    const image=images.nth(i);await image.scrollIntoViewIfNeeded()
    await page.waitForFunction(el=>window.__shelfCanvasCalls.get(el)===1,await image.elementHandle())
   }
   assert.deepEqual(await images.evaluateAll(items=>items.map(el=>window.__shelfCanvasCalls.get(el))),Array(8).fill(1))
   // Render the original functions eagerly into equivalent full-resolution
   // canvases and compare SHA-256 of actual RGBA, not compressed screenshots.
   row.hashes=await page.evaluate(async c=>{
    const { [c.render]:render }=await import(new URL('assets/js/'+c.renderer,location.href))
    const native=window.__nativeCanvasContext,all=[...document.querySelectorAll(c.card+' canvas')]
    const hash=async (canvas)=>{
     const pixels=native.call(canvas,'2d').getImageData(0,0,canvas.width,canvas.height).data
     return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',pixels)),v=>v.toString(16).padStart(2,'0')).join('')
    }
    const hashes=[]
    for(let i=0;i<all.length;i++){
     const actual=all[i],eager=document.createElement('canvas');eager.width=c.w;eager.height=c.h
     if(actual.width!==c.w||actual.height!==c.h)throw Error('thumbnail resolution changed')
     render(native.call(eager,'2d'),c.works[i][c.field])
     hashes.push([await hash(actual),await hash(eager)])
     eager.width=0;eager.height=0
    }
    return hashes
   },c)
   assert.ok(row.hashes.every(([actual,eager])=>actual===eager),'all full-resolution RGBA hashes equal eager renderer')
   assert.ok(new Set(row.hashes.map(x=>x[0])).size>1)
   await activate(cards.first().getByRole('button',{name:/^Mở/}))
   assert.equal(await page.locator(c.name).inputValue(),c.works[0][c.field].name)
   await activate(cards.nth(1).getByRole('button',{name:/^Mở/}))
   assert.equal(await page.locator(c.name).inputValue(),c.works[1][c.field].name)
   await activate(cards.first().getByRole('button',{name:/^Xóa/}))
   assert.equal(await cards.count(),7)
   assert.equal(await page.locator(c.name).inputValue(),c.works[1][c.field].name)
   const persisted=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).works,c.key)
   assert.deepEqual(persisted,c.works.slice(1))
   for(let i=0;i<7;i++){
    const image=images.nth(i);await image.scrollIntoViewIfNeeded()
    await page.waitForFunction(el=>window.__shelfCanvasCalls.get(el)===1,await image.elementHandle())
   }
   assert.deepEqual(await images.evaluateAll(items=>items.map(el=>window.__shelfCanvasCalls.get(el))),Array(7).fill(1))
   assert.deepEqual(errors,[])
   row.ok=true
  }catch(e){row.error=e.stack||String(e);process.exitCode=1}
  finally{report.push(row);await context.close()}
 }
}finally{await browser.close();writeFileSync(resolve(out,'lazy-shelves-report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2))}
