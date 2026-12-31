import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'

const base=new URL(process.env.BASE_URL||'http://127.0.0.1:8787')
assert.ok(['127.0.0.1','[::1]','localhost'].includes(base.hostname)&&base.protocol==='http:'&&!base.username&&!base.password&&base.pathname==='/','Loopback QA only')
const require=createRequire(import.meta.url)
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright')
const dimensions=[[1280,900],[768,1024],[390,844]]
const resultDir=resolve(process.env.ARTIFACT_DIR||'_qa-browser-results')
mkdirSync(resultDir,{recursive:true})
const key='cb-xuong-dieu-v1'
const games=['co-tuong','co-ganh','o-an-quan','bau-cua','nem-con','danh-dao']
// Synthetic unrelated records are byte-for-byte sentinels, never actual user data.
const markers=Object.fromEntries(games.flatMap(id=>[
 ['cb-hoi-v1-'+id,JSON.stringify({time:1,data:{synthetic:true},detail:'Fixture QA'})],
 ['cb-so-hoi-'+id,JSON.stringify({count:1,win:0,loss:0,tie:['nem-con','danh-dao'].includes(id)?0:1,duo:0,best:0})]
]))
const fields=['name','shape','primary','secondary','pattern','tail']
const custom={shape:'delta',primary:'jade',secondary:'red',pattern:'sun',tail:'double'}
const browser=await chromium.launch({headless:true})
const report=[]
async function session(width,height,problem,motion=false){
 const ctx=await browser.newContext({viewport:{width,height},hasTouch:width<500,reducedMotion:motion?'no-preference':'reduce',colorScheme:'light',serviceWorkers:'block'})
 await ctx.route('**/*',route=>{
  let allowed=false
  try{allowed=new URL(route.request().url()).origin===base.origin}catch{}
  return allowed?route.continue():route.abort()
 })
 await ctx.addInitScript(({markers,key,problem,motion})=>{
  if(location.origin==='null')return
  if(sessionStorage.getItem('kite-qa-seeded')!=='yes'){
   sessionStorage.setItem('kite-qa-seeded','yes')
   for(const [k,v] of Object.entries(markers))localStorage.setItem(k,v)
   if(problem==='malformed')localStorage.setItem(key,'{malformed')
   if(problem==='invalid')localStorage.setItem(key,JSON.stringify({v:1,kites:[{id:'bad',name:'<img src=x>',shape:'not-a-shape',primary:'bad',secondary:'bad',pattern:'bad',tail:'bad'}],selectedId:'bad'}))
  }
  localStorage.setItem('bang-night','false')
  localStorage.setItem('cb-motion',motion?'on':'off')
  if(problem==='denied'||problem==='write-denied'){
   const get=Storage.prototype.getItem,set=Storage.prototype.setItem
   if(problem==='denied')Storage.prototype.getItem=function(k){if(this===localStorage&&k===key)throw new DOMException('Synthetic blocked','SecurityError');return get.call(this,k)}
   Storage.prototype.setItem=function(k,v){if(this===localStorage&&k===key)throw new DOMException('Synthetic blocked','QuotaExceededError');return set.call(this,k,v)}
  }
 },{markers,key,problem,motion})
 const page=await ctx.newPage()
 await page.clock.setFixedTime(new Date('2026-06-03T08:05:00Z'))
 page.setDefaultTimeout(10000)
 const errors=[]
 page.on('pageerror',error=>errors.push(error.message))
 return {ctx,page,errors,activate:loc=>width<500?loc.tap():loc.click()}
}
const record=page=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)||'null'),key)
const snapshot=page=>page.evaluate(fields=>Object.fromEntries(fields.map(field=>[field,document.getElementById('kite-'+field).value])),fields)
const unaffected=async page=>assert.deepEqual(await page.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)])),Object.keys(markers)),markers)
async function choose(page,field){
 await page.locator('#kite-'+field).selectOption(custom[field])
}
async function openFromMap(page,activate){
 await page.goto(new URL('hoi-lang.html',base).href,{waitUntil:'domcontentloaded'})
 await page.locator('#dau-trien-count').waitFor({state:'visible'})
 assert.equal(await page.locator('#dau-trien-count').textContent(),'6/6 dấu triện')
 await activate(page.locator('.the-hoi a[href="xuong-dieu.html"]'))
 await page.locator('#kite-name').waitFor({state:'visible'})
}
// The design's same path/pattern/fill/tail geometry is rendered in both
// places. Normalize only the per-SVG clip ID and physical tail pose.
const drawing=(page,selector)=>page.locator(selector).evaluate(e=>{
 const copy=e.cloneNode(true)
 copy.querySelector('[data-tail-anchor]')?.removeAttribute('transform')
 return copy.innerHTML.replaceAll('kite-clip-flight-kite','kite-clip-kite-preview')
})
const preview=page=>drawing(page,'#kite-preview')
const flightDesign=page=>drawing(page,'#flight-kite')
const flightPosition=page=>page.evaluate(()=>[document.getElementById('flight-kite').getAttribute('transform'),document.getElementById('flight-string').getAttribute('d')])
const overflow=page=>page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)
try{
 for(const [width,height] of dimensions){
  const row={width,height}
  const {ctx,page,errors,activate}=await session(width,height)
  const id='kite-'+width+'x'+height
  try{
   await openFromMap(page,activate)
   await unaffected(page)
   await page.locator('#kite-name').fill('Diều mây QA')
   for(const field of fields.slice(1))await choose(page,field)
   const expected=await snapshot(page)
   const originalPreview=await preview(page)
   assert.equal(expected.name,'Diều mây QA')
   assert.equal(await overflow(page),0)
   await activate(page.locator('#kite-save'))
   const saved=await record(page)
   assert.equal(saved.v,1)
   assert.equal(saved.kites.length,1)
   assert.equal(saved.selectedId,saved.kites[0].id)
   for(const field of fields)assert.equal(saved.kites[0][field],expected[field])
   await activate(page.locator('#kite-save'))
   assert.deepEqual(await record(page),saved,'Saving the same design must not duplicate it')
   await page.reload({waitUntil:'domcontentloaded'})
   await page.locator('#kite-name').waitFor()
   assert.deepEqual(await snapshot(page),expected)
   assert.equal(await preview(page),originalPreview)
   // A second saved creation cannot replace the first. Select it back by its real shelf option.
   await activate(page.locator('#kite-new'))
   await page.locator('#kite-name').fill('Diều thứ hai QA')
   await page.locator('#kite-shape').selectOption('swallow')
   await activate(page.locator('#kite-save'))
   const two=await record(page)
   assert.equal(two.kites.length,2)
   assert.deepEqual(two.kites.find(k=>k.id===saved.selectedId),saved.kites[0])
   await page.locator('#kite-saved').selectOption(saved.selectedId)
   const selected=await record(page)
   assert.equal(selected.selectedId,saved.selectedId)
   assert.deepEqual(await snapshot(page),expected)
   assert.equal(await preview(page),originalPreview)
   await page.reload({waitUntil:'domcontentloaded'})
   await page.locator('#kite-name').waitFor({state:'visible'})
   assert.deepEqual(await snapshot(page),expected)
   assert.deepEqual(await record(page),selected)
   await page.locator('#kite-preview-art').screenshot({path:resolve(resultDir,id+'-design.png'),animations:'disabled'})
   await activate(page.locator('#kite-launch'))
   await page.locator('#kite-flight').waitFor({state:'visible'})
   const design=await flightDesign(page)
   // The renderer uses one unique clip ID per SVG group, all shape/path/colors/tail markup must otherwise match.
   assert.equal(design,originalPreview,'The exact personal kite must be rendered in flight')
   assert.equal(await page.locator('#flight-heading').evaluate(e=>e===document.activeElement),true)
   const initialPosition=await flightPosition(page)
   const slider=page.locator('#flight-steer')
   const oldValue=await slider.inputValue()
   await slider.focus()
   await slider.press('ArrowRight')
   assert.notEqual(await slider.inputValue(),oldValue)
   await activate(page.locator('#flight-reel-out'))
   await activate(page.locator('#flight-left'))
   const scene=page.locator('#flight-scene')
   await scene.scrollIntoViewIfNeeded()
   const rect=await scene.boundingBox()
   assert.ok(rect?.width>100&&rect?.height>50)
   const previousSteer=await slider.inputValue()
   const position={x:rect.width*.8,y:rect.height*.25}
   if(width<500)await scene.tap({position})
   else await scene.click({position})
   assert.notEqual(await slider.inputValue(),previousSteer)
   await page.waitForFunction(before=>document.getElementById('flight-kite').getAttribute('transform')!==before[0]||document.getElementById('flight-string').getAttribute('d')!==before[1],initialPosition)
   assert.equal(await flightDesign(page),design)
   assert.equal(await overflow(page),0)
   await page.locator('#kite-flight').screenshot({path:resolve(resultDir,id+'-flight.png'),animations:'disabled'})
   await activate(page.locator('#flight-land'))
   await page.waitForFunction(()=>/Diều đã hạ xuống/.test(document.getElementById('flight-feedback').textContent),null,{timeout:20000})
   assert.equal(await page.locator('#flight-steer').isDisabled(),true)
   assert.equal(await page.locator('#flight-reel-out').isDisabled(),true)
   assert.match(await page.locator('#flight-feedback').textContent(),/Diều đã hạ xuống/)
   await activate(page.locator('#flight-reset'))
   await page.waitForFunction(()=>!document.getElementById('flight-steer').disabled)
   assert.equal(await flightDesign(page),design)
   await activate(page.locator('#flight-edit'))
   await page.locator('#kite-name').waitFor({state:'visible'})
   assert.deepEqual(await snapshot(page),expected)
   assert.equal(await preview(page),originalPreview)
   assert.deepEqual(await record(page),selected)
   assert.equal(await page.locator('#kite-heading').evaluate(e=>e===document.activeElement),true)
   // Explicitly deleting the synthetic second creation must leave the first.
   const other=selected.kites.find(k=>k.id!==saved.selectedId)
   await page.locator('#kite-saved').selectOption(other.id)
   page.once('dialog',dialog=>dialog.accept())
   await activate(page.locator('#kite-delete'))
   assert.deepEqual((await record(page)).kites,[saved.kites[0]])
   assert.equal((await record(page)).selectedId,saved.selectedId)
   assert.deepEqual(await snapshot(page),expected)
   await activate(page.locator('.dieu-dau > a[href="hoi-lang.html"]'))
   await page.locator('#dau-trien-count').waitFor({state:'visible'})
   assert.equal(await page.locator('#dau-trien-count').textContent(),'6/6 dấu triện')
   await unaffected(page)
   assert.deepEqual(errors,[])
   row.ok=true
  }catch(error){
   row.ok=false;row.error=String(error);row.pageErrors=errors
   try{await page.screenshot({path:resolve(resultDir,id+'-failure.png'),animations:'disabled'})}catch{}
  }finally{
   report.push(row);console.log(JSON.stringify(row));await ctx.close()
  }
 }
 for(const problem of ['malformed','invalid','denied','write-denied']){
  const {ctx,page,errors,activate}=await session(390,844,problem)
  const row={problem}
  try{
   await page.goto(new URL('xuong-dieu.html',base).href,{waitUntil:'domcontentloaded'})
   await page.locator('#kite-name').waitFor()
   const raw=problem==='denied'?null:await page.evaluate(key=>localStorage.getItem(key),key)
   await page.locator('#kite-name').fill('Diều mới QA')
   if(problem==='write-denied')await activate(page.locator('#kite-save'))
   assert.equal(await page.locator('#kite-save').isDisabled(),true)
   assert.match(await page.locator('#kite-status').textContent(),problem.includes('denied')?/chưa cho phép lưu/:/không hợp lệ; chưa ghi đè/)
   assert.equal(await page.locator('#kite-count').textContent(),'0/12 chiếc')
   if(problem!=='denied')assert.equal(await page.evaluate(key=>localStorage.getItem(key),key),raw)
   const sketch=await preview(page)
   await activate(page.locator('#kite-launch'))
   await page.locator('#kite-flight').waitFor({state:'visible'})
   assert.equal(await page.locator('#flight-name').textContent(),'Diều mới QA · Diều do bạn làm')
   assert.equal(await flightDesign(page),sketch)
   await unaffected(page)
   assert.deepEqual(errors,[])
   row.ok=true
  }catch(error){row.ok=false;row.error=String(error);row.pageErrors=errors}
  finally{report.push(row);console.log(JSON.stringify(row));await ctx.close()}
 }
 // Separate ordinary-motion context: actual rendered intermediate poses
 // after user input. This is a browser motion diagnostic, not a physics proof.
 {
  const {ctx,page,errors,activate}=await session(1280,900,undefined,true)
  const row={ordinaryMotion:true}
  const samples=async()=>page.evaluate(()=>new Promise(resolve=>{
   const poses=[]
   const tick=time=>{
    poses.push({time,transform:document.getElementById('flight-kite').getAttribute('transform'),tail:document.querySelector('#flight-kite [data-tail-anchor]')?.getAttribute('transform')??null,tether:document.getElementById('flight-string').getAttribute('d')})
    if(poses.length>=24)resolve(poses)
    else requestAnimationFrame(tick)
   }
   requestAnimationFrame(tick)
  }))
  try{
   await page.goto(new URL('xuong-dieu.html',base).href,{waitUntil:'domcontentloaded'})
   await page.locator('#kite-name').waitFor()
   await page.locator('#kite-name').fill('Diều động QA')
   for(const field of fields.slice(1))await choose(page,field)
   await activate(page.locator('#kite-save'))
   const saved=await record(page),sketch=await preview(page)
   await activate(page.locator('#kite-launch'))
   await page.locator('#kite-flight').waitFor({state:'visible'})
   assert.equal(await page.locator('html').evaluate(e=>e.classList.contains('still')),false)
   assert.match(await page.locator('#flight-line').getAttribute('aria-valuetext'),/m mục tiêu/)
   assert.ok(await page.locator('#flight-steer').getAttribute('aria-valuetext'))
   assert.equal(await page.locator('#flight-load').evaluate(e=>e.tagName),'METER')
   assert.equal(await page.locator('#flight-metrics').getAttribute('aria-live'),'off')
   assert.match(await page.locator('#flight-load').getAttribute('aria-valuetext'),/mô phỏng tương đối/)
   assert.ok((await page.locator('#flight-tether-state').textContent()).trim().length>0)
   const before=await page.locator('#flight-line').inputValue()
   await activate(page.locator('#flight-reel-out'))
   await activate(page.locator('#flight-right'))
   assert.notEqual(await page.locator('#flight-line').inputValue(),before)
   row.motionSamples=await samples()
   assert.ok(new Set(row.motionSamples.map(p=>p.transform)).size>=4,'No multi-frame motion observed')
   assert.ok(row.motionSamples.every(p=>p.transform&&p.tail&&p.tether&&!/NaN|Infinity/.test(p.transform+p.tail+p.tether)))
   assert.ok(new Set(row.motionSamples.map(p=>p.tail)).size>=2,'No moving tail pose observed')
   assert.match(await page.locator('#flight-scene').getAttribute('aria-label'),/mô phỏng/)
   assert.equal(await flightDesign(page),sketch)
   await activate(page.locator('#flight-pause'))
   assert.equal(await page.locator('#flight-pause').getAttribute('aria-pressed'),'true')
   const paused=await samples()
   assert.equal(new Set(paused.map(p=>p.transform+'|'+p.tail+'|'+p.tether)).size,1,'Paused flight kept moving')
   const actualTether=()=>page.evaluate(()=>({
    arrow:document.getElementById('flight-wind-arrow').getAttribute('transform'),
    path:document.getElementById('flight-string').getAttribute('d'),
    metrics:document.getElementById('flight-metrics').textContent,
    state:document.getElementById('flight-tether-state').textContent,
    load:document.getElementById('flight-load').value
   }))
   const frozen=await actualTether(),targetBefore=await page.locator('#flight-line').getAttribute('aria-valuetext')
   await page.locator('#flight-wind-dir').selectOption('-1')
   await activate(page.locator('#flight-reel-in'))
   assert.notEqual(await page.locator('#flight-line').getAttribute('aria-valuetext'),targetBefore)
   assert.deepEqual(await actualTether(),frozen,'Queued controls must not change actual frozen wind/tether')
   assert.match(await page.locator('#flight-feedback').textContent(),/áp dụng khi tiếp tục/)
   await activate(page.locator('#flight-pause'))
   assert.equal(await page.locator('#flight-pause').getAttribute('aria-pressed'),'false')
   await activate(page.locator('#flight-left'))
   await page.waitForFunction(()=>document.getElementById('flight-wind-arrow').getAttribute('transform').includes('scale(-'))
   await page.waitForFunction(()=>document.getElementById('flight-metrics').textContent.includes('sang trái'))
   assert.notEqual((await actualTether()).arrow,frozen.arrow)
   const resumed=await samples()
   assert.ok(new Set(resumed.map(p=>p.transform)).size>=4,'Resumed flight did not move')
   await page.locator('#flight-scene').screenshot({path:resolve(resultDir,'kite-normal-motion.png'),animations:'disabled'})
   await activate(page.locator('#flight-land'))
   await page.waitForFunction(()=>/Diều đã hạ xuống/.test(document.getElementById('flight-feedback').textContent),null,{timeout:20000})
   assert.equal(await page.locator('#flight-load').evaluate(e=>e.value),0)
   assert.match(await page.locator('#flight-tether-state').textContent(),/Đã hạ diều/)
   assert.equal(await page.locator('#flight-string').getAttribute('visibility'),'hidden')
   assert.equal(await page.locator('#flight-line').isDisabled(),true)
   await activate(page.locator('#flight-edit'))
   await page.locator('#kite-workshop').waitFor({state:'visible'})
   const stopped=await samples()
   assert.equal(new Set(stopped.map(p=>p.transform+'|'+p.tail+'|'+p.tether)).size,1,'Animation continued after returning to workshop')
   assert.deepEqual(await record(page),saved)
   await unaffected(page)
   assert.deepEqual(errors,[])
   row.ok=true
  }catch(error){row.ok=false;row.error=String(error);row.pageErrors=errors}
  finally{report.push(row);console.log(JSON.stringify(row));await ctx.close()}
 }
 // Two isolated browser contexts: user-initiated code transfer, preview,
 // try flight, and separate remix save without sharing local identities.
 for(const [width,height] of dimensions){
  const sender=await session(width,height),receiver=await session(width,height)
  const row={shareRemix:true,width,height}
  try{
   const sp=sender.page,rp=receiver.page
   await sp.addInitScript(()=>{
    window.__qaClipboardWrites=[]
    Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>{window.__qaClipboardWrites.push(text)}}})
   })
   await sp.goto(new URL('xuong-dieu.html',base).href,{waitUntil:'domcontentloaded'})
   await sp.locator('#kite-name').fill('Sender private QA')
   for(const field of fields.slice(1))await choose(sp,field)
   await sender.activate(sp.locator('#kite-save'))
   const senderShelf=await record(sp)
   await sender.activate(sp.locator('#kite-share-open'))
   const code=await sp.locator('#kite-share-code').inputValue()
   assert.match(code,/^CD1-[0-9]{5}-[0-9]{2}$/)
   assert.deepEqual(await sp.evaluate(()=>window.__qaClipboardWrites),[])
   await sender.activate(sp.locator('#kite-share-copy'))
   await sp.waitForFunction(()=>window.__qaClipboardWrites.length===1)
   assert.deepEqual(await sp.evaluate(()=>window.__qaClipboardWrites),[code])
   // Tie the downloaded postcard to the exact code transferred in this same
   // isolated sender/recipient journey; dedicated mobile case covers fallback.
   if(width===1280){
    const [card]=await Promise.all([sp.waitForEvent('download'),sender.activate(sp.locator('#kite-card-download'))])
    assert.equal(await card.failure(),null)
    assert.equal(card.suggestedFilename(),'thiep-dieu-'+code+'.png')
    assert.deepEqual([...readFileSync(await card.path()).subarray(0,8)],[137,80,78,71,13,10,26,10])
    assert.deepEqual(await sp.evaluate(()=>window.__qaClipboardWrites),[code])
   }
   assert.deepEqual(await record(sp),senderShelf)
   await rp.goto(new URL('xuong-dieu.html',base).href,{waitUntil:'domcontentloaded'})
   await rp.locator('#kite-name').fill('Receiver original QA')
   await receiver.activate(rp.locator('#kite-save'))
   const receiverShelf=await record(rp)
   await rp.locator('#kite-name').fill('Receiver unsaved QA')
   const oldDraft=await snapshot(rp)
   await receiver.activate(rp.locator('#kite-receive-open'))
   await rp.locator('#kite-import-code').fill('not-a-design')
   await receiver.activate(rp.locator('#kite-import-check'))
   assert.deepEqual(await snapshot(rp),oldDraft)
   assert.deepEqual(await record(rp),receiverShelf)
   assert.equal(await rp.locator('#kite-import-result').isVisible(),false)
   const oversized=code+' '.repeat(52)+'x'
   await rp.locator('#kite-import-code').fill(oversized)
   assert.equal(await rp.locator('#kite-import-code').inputValue(),oversized)
   await receiver.activate(rp.locator('#kite-import-check'))
   assert.equal(await rp.locator('#kite-import-result').isVisible(),false)
   assert.deepEqual(await snapshot(rp),oldDraft)
   assert.deepEqual(await record(rp),receiverShelf)
   // Single check digit typo retains valid-looking format but must be rejected.
   const typo=code.slice(0,-1)+((Number(code.at(-1))+1)%10)
   await rp.locator('#kite-import-code').fill(typo)
   await receiver.activate(rp.locator('#kite-import-check'))
   assert.equal(await rp.locator('#kite-import-result').isVisible(),false)
   assert.deepEqual(await snapshot(rp),oldDraft)
   assert.deepEqual(await record(rp),receiverShelf)
   await rp.locator('#kite-import-code').fill(code)
   assert.deepEqual(await snapshot(rp),oldDraft)
   await receiver.activate(rp.locator('#kite-import-check'))
   await rp.locator('#kite-import-result').waitFor({state:'visible'})
   assert.deepEqual(await snapshot(rp),oldDraft)
   assert.deepEqual(await record(rp),receiverShelf)
   const imported=await drawing(rp,'#kite-import-preview')
   assert.equal(imported.replaceAll('kite-clip-kite-import-preview','kite-clip-kite-preview'),await preview(sp))
   await receiver.activate(rp.locator('#kite-import-fly'))
   await rp.locator('#kite-flight').waitFor({state:'visible'})
   assert.equal(await flightDesign(rp),await preview(sp))
   assert.deepEqual(await record(rp),receiverShelf)
   await receiver.activate(rp.locator('#flight-edit'))
   await rp.locator('#kite-workshop').waitFor({state:'visible'})
   assert.deepEqual(await snapshot(rp),oldDraft)
   await receiver.activate(rp.locator('#kite-import-remix'))
   assert.deepEqual(await snapshot(rp),{name:'',...custom})
   assert.deepEqual(await record(rp),receiverShelf)
   rp.once('dialog',dialog=>dialog.dismiss())
   await receiver.activate(rp.locator('#kite-remix-back'))
   assert.deepEqual(await snapshot(rp),{name:'',...custom})
   assert.deepEqual(await record(rp),receiverShelf)
   rp.once('dialog',dialog=>dialog.accept())
   await receiver.activate(rp.locator('#kite-remix-back'))
   assert.deepEqual(await snapshot(rp),oldDraft)
   assert.deepEqual(await record(rp),receiverShelf)
   await receiver.activate(rp.locator('#kite-receive-open'))
   await rp.locator('#kite-import-code').fill('invalid')
   assert.equal(await rp.locator('#kite-import-result').isVisible(),false)
   await rp.locator('#kite-import-code').fill(code)
   await receiver.activate(rp.locator('#kite-import-check'))
   await receiver.activate(rp.locator('#kite-import-remix'))
   await rp.locator('#kite-name').fill('Remixed QA')
   await receiver.activate(rp.locator('#kite-save'))
   const saved=await record(rp)
   assert.equal(saved.kites.length,2)
   assert.deepEqual(saved.kites[0],receiverShelf.kites[0])
   assert.notEqual(saved.kites[1].id,receiverShelf.kites[0].id)
   assert.equal(saved.kites[1].name,'Remixed QA')
   for(const [field,value] of Object.entries(custom))assert.equal(saved.kites[1][field],value)
   assert.deepEqual(await record(sp),senderShelf)
   await unaffected(sp);await unaffected(rp)
   await rp.reload({waitUntil:'domcontentloaded'})
   assert.deepEqual(await snapshot(rp),{name:'Remixed QA',...custom})
   assert.deepEqual(await record(rp),saved)
   assert.equal(await overflow(rp),0)
   assert.deepEqual(sender.errors,[]);assert.deepEqual(receiver.errors,[])
   row.ok=true
  }catch(error){row.ok=false;row.error=String(error);row.pageErrors=[...sender.errors,...receiver.errors]}
  finally{report.push(row);console.log(JSON.stringify(row));await sender.ctx.close();await receiver.ctx.close()}
 }
 // Explicit local postcard download, using only a synthetic named design.
 {
  const {ctx,page,errors,activate}=await session(390,844)
  const row={postcardDownload:true}
  const observed=[]
  page.on('download',download=>observed.push(download))
  try{
   await page.addInitScript(()=>{
    window.__qaPostcardClipboard=[]
    Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>{window.__qaPostcardClipboard.push(text)}}})
   })
   await page.goto(new URL('xuong-dieu.html',base).href,{waitUntil:'domcontentloaded'})
   await page.locator('#kite-name').fill('Private design QA')
   for(const field of fields.slice(1))await choose(page,field)
   await activate(page.locator('#kite-save'))
   const saved=await record(page)
   const before=await snapshot(page)
   await activate(page.locator('#kite-share-open'))
   const code=await page.locator('#kite-share-code').inputValue()
   assert.match(code,/^CD1-[0-9]{5}-[0-9]{2}$/)
   assert.equal(observed.length,0,'Opening share panel must not automatically download')
   const [png]=await Promise.all([page.waitForEvent('download'),activate(page.locator('#kite-card-download'))])
   assert.equal(await png.failure(),null)
   assert.equal(png.suggestedFilename(),'thiep-dieu-'+code+'.png')
   assert.ok(!png.suggestedFilename().includes('Private'))
   const bytes=readFileSync(await png.path())
   assert.deepEqual([...bytes.subarray(0,8)],[137,80,78,71,13,10,26,10])
   assert.equal(bytes.toString('ascii',12,16),'IHDR')
   assert.equal(bytes.readUInt32BE(16),1200)
   assert.equal(bytes.readUInt32BE(20),800)
   assert.deepEqual(await record(page),saved)
   assert.deepEqual(await snapshot(page),before)
   // Force the documented local SVG fallback without changing app or shelf.
   await page.evaluate(()=>{HTMLCanvasElement.prototype.toBlob=function(callback){callback(null)}})
   const [svg]=await Promise.all([page.waitForEvent('download'),activate(page.locator('#kite-card-download'))])
   assert.equal(await svg.failure(),null)
   assert.equal(svg.suggestedFilename(),'thiep-dieu-'+code+'.svg')
   const text=readFileSync(await svg.path(),'utf8')
   assert.ok(text.includes(code))
   assert.ok(!text.includes('Private design QA')&&!text.includes(saved.selectedId))
   assert.match(text,/viewBox="0 0 1200 800"/)
   assert.ok(!/<(?:script|foreignObject|image|iframe)\b/i.test(text))
   assert.deepEqual(await snapshot(page),before)
   assert.deepEqual(await record(page),saved)
   await unaffected(page)
   assert.deepEqual(errors,[])
   assert.equal(observed.length,2)
   assert.deepEqual(await page.evaluate(()=>window.__qaPostcardClipboard),[])
   row.ok=true
  }catch(error){row.ok=false;row.error=String(error);row.pageErrors=errors}
  finally{report.push(row);console.log(JSON.stringify(row));await ctx.close()}
 }
}finally{await browser.close()}
const result={passed:report.filter(row=>row.ok).length,total:12,results:report}
writeFileSync(resolve(resultDir,'kite-report.json'),JSON.stringify(result,null,2))
console.log(JSON.stringify({passed:result.passed,total:result.total}))
if(result.passed!==result.total)process.exitCode=1
