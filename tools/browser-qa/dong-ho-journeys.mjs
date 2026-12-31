import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {defaultCorner,encodeCornerShare} from '../../assets/js/goc-hoi-rieng.js'
const base=new URL(process.env.BASE_URL||'http://127.0.0.1:8787')
assert.ok(['127.0.0.1','[::1]','localhost'].includes(base.hostname)&&base.protocol==='http:'&&!base.username&&!base.password&&base.pathname==='/','Loopback QA only')
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright')
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{})})
const out=resolve(process.env.ARTIFACT_DIR||'_qa-browser-results');mkdirSync(out,{recursive:true})
const key='cb-dong-ho-v1',draftKey='cb-dong-ho-draft-v1',report=[],dimensions=[[1280,900],[768,1024],[390,844],[320,740]]
const sentinels={'cb-to-he-v1':'synthetic untouched tohe','cb-xuong-dieu-v1':'synthetic untouched kite','cb-goc-hoi-rieng-v1':'synthetic untouched porch','cb-so-hoi-co-tuong':'synthetic untouched game'}
const record=page=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)||'null'),key)
const draftRaw=page=>page.evaluate(k=>localStorage.getItem(k),draftKey)
const porchKeys=['cb-goc-hoi-dong-ho-v1','cb-goc-hoi-dong-ho-v2']
const porchRaw=page=>page.evaluate(keys=>keys.map(key=>localStorage.getItem(key)),porchKeys)
try{
 for(const [width,height] of dimensions){
   const motif=width===1280||width===390?'ca-rong':'chim-sen',other=motif==='ca-rong'?'doi-chim':'sen-no'
   const name=motif==='ca-rong'?'Cá và rong thử nghiệm':'Chim bên sen thử nghiệm'
   const custom=width===1280||width===320
   const row={width,height,motif,custom},touch=width<500
   const context=await browser.newContext({viewport:{width,height},hasTouch:touch,colorScheme:'light',reducedMotion:'reduce',serviceWorkers:'block',acceptDownloads:true})
   await context.route('**/*',route=>{let allowed=false;try{allowed=new URL(route.request().url()).origin===base.origin}catch{}return allowed?route.continue():route.abort()})
   await context.addInitScript(({sentinels})=>{if(location.origin==='null')return;if(!sessionStorage.getItem('dh-qa-seed')){for(const [k,v] of Object.entries(sentinels))localStorage.setItem(k,v);sessionStorage.setItem('dh-qa-seed','1')}localStorage.setItem('bang-night','false')},{sentinels})
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(10000)
   // One CDP input session per page: do not detach after a gesture and mix
   // independent touchscreen helpers. These are real trusted touch events.
   const input=touch?await context.newCDPSession(page):null
   await page.addInitScript(()=>{
     const trace=[];window.__dhQaTrace=trace
     for(const type of ['pointerdown','pointerup','pointercancel','gotpointercapture','lostpointercapture','touchstart','touchend','touchcancel','mousedown','mouseup','click']){
       document.addEventListener(type,e=>{
         const target=e.target
         const item={type,target:target?.id||target?.tagName,clientX:e.clientX??null,clientY:e.clientY??null,pointerId:e.pointerId??null,pointerType:e.pointerType??null,primary:e.isPrimary??null,captured:!!target?.hasPointerCapture?.(e.pointerId),touches:e.touches?.length??null,stage:document.getElementById('dh-canvas')?.dataset.stage??null,scrollY:window.scrollY,trusted:e.isTrusted}
         queueMicrotask(()=>{item.prevented=e.defaultPrevented})
         trace.push(item);if(trace.length>200)trace.shift()
       },true)
     }
   })
   const canvas=page.locator('#dh-canvas')
   const activate=async loc=>{
     if(!touch)return loc.click()
     await loc.scrollIntoViewIfNeeded()
     await loc.evaluate(e=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
     const hit=await loc.evaluate(e=>{
       const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,target=document.elementFromPoint(x,y)
       return {x,y,ok:target===e||e.contains(target),target:target?.id||target?.tagName}
     })
     assert.ok(hit.ok,'touch tap target is obscured by '+hit.target)
     await input.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:hit.x,y:hit.y,id:1,radiusX:2,radiusY:2,force:.5}]})
     await input.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
   }
   const rejectedTouch=async(loc,cancel=false)=>{
     await loc.scrollIntoViewIfNeeded()
     const box=await loc.boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2
     assert.ok(await loc.evaluate((e,p)=>e.contains(document.elementFromPoint(p.x,p.y)),{x,y}),'rejected touch still starts on the button')
     await input.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1,radiusX:2,radiusY:2,force:.5}]})
     if(cancel)await input.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]})
     else{
       await input.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+28,y,id:1,radiusX:2,radiusY:2,force:.5}]})
       await input.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y,id:1,radiusX:2,radiusY:2,force:.5}]})
       await input.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
     }
     await loc.evaluate(e=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
     assert.equal(await canvas.getAttribute('data-stage'),'ink','canceled/swiping touch must not advance the stage')
   }
   const stage=async expected=>{
     await page.waitForFunction(value=>document.getElementById('dh-canvas')?.dataset.stage===value,expected)
     assert.equal(await canvas.getAttribute('data-stage'),expected)
   }
   const point=async(x,y)=>{await canvas.scrollIntoViewIfNeeded();const r=await canvas.boundingBox();return {x:r.x+x*r.width/720,y:r.y+y*r.height/540}}
   const drag=async(x,y,xx,yy)=>{
     const a=await point(x,y),b=await point(xx,yy)
     if(touch){
       const hit=await canvas.evaluate((e,p)=>document.elementFromPoint(p.x,p.y)===e,a)
       assert.ok(hit,'touch drag does not start on the block')
       await input.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...a,id:1,radiusX:2,radiusY:2,force:.5}]})
       for(let n=1;n<=12;n++)await input.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:a.x+(b.x-a.x)*n/12,y:a.y+(b.y-a.y)*n/12,id:1,radiusX:2,radiusY:2,force:.5}]})
       await input.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
     }else{await page.mouse.move(a.x,a.y);await page.mouse.down();await page.mouse.move(b.x,b.y,{steps:12});await page.mouse.up()}
   }
   try{
     // The direct menu entry from Tổng đàn is at most two actions.
     await page.goto(base.href,{waitUntil:'domcontentloaded'})
     await activate(page.locator('[aria-controls="giang-ho"]'))
     await page.locator('#giang-ho a[href="phuong-in-dong-ho.html"]').waitFor({state:'visible'})
     await activate(page.locator('#giang-ho a[href="phuong-in-dong-ho.html"]'))
     await canvas.waitFor({state:'visible'})
     // The actual Hội làng route is a text entry, not a false tenth hotspot.
     await page.goto(new URL('hoi-lang.html',base).href,{waitUntil:'domcontentloaded'})
     assert.equal(await page.locator('.diem-hoi').count(),9)
     await activate(page.locator('.the-hoi a[href="phuong-in-dong-ho.html"]'))
     await page.waitForFunction(()=>document.getElementById('dh-status')?.textContent.includes('Đã đặt ván vàng'))
     await page.waitForFunction(()=>document.getElementById('dh-preview')?.getContext('2d').getImageData(10,10,1,1).data[3]>0)
     assert.equal(await page.locator('#dh-place').isDisabled(),true)
     assert.equal(await record(page),null)
     assert.equal(await page.locator('#dh-porch-link').isVisible(),false)
     assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'no horizontal overflow')
     const cards=page.locator('#dh-motif-list button')
     assert.equal(await cards.count(),6)
     const thumbnails=await cards.locator('canvas').evaluateAll(items=>items.map(c=>c.toDataURL()))
     assert.equal(new Set(thumbnails).size,6,'all thumbnails render different actual plates')
     const choose=async id=>{await activate(page.locator('#dh-motif-list button[data-motif="'+id+'"]'));await page.waitForFunction(expected=>document.getElementById('dh-canvas')?.dataset.motif===expected,id)}
     // Switch before using ink and verify that the actual carved plate changes.
     const initialPlate=await canvas.evaluate(c=>c.toDataURL())
     await choose(other)
     await page.waitForFunction(before=>document.getElementById('dh-canvas')?.toDataURL()!==before,initialPlate)
     await choose(motif)
     assert.equal(await page.locator('#dh-motif-list button[aria-pressed="true"]').getAttribute('data-motif'),motif)
     assert.equal(await page.locator('#dh-place').isDisabled(),true)
     row.motifs=thumbnails.length

     const palettePixels=()=>page.locator('#dh-ink-preview').evaluate(c=>c.toDataURL())
     const originalPalette=await palettePixels()
     const chooseInk=async id=>{
       await activate(page.locator('#dh-ink-options button[data-pigment="'+id+'"]'))
       await page.waitForFunction(expected=>document.getElementById('dh-canvas')?.dataset.pigment===expected,id)
       assert.equal(await page.locator('#dh-ink-options button[aria-pressed="true"]').getAttribute('data-pigment'),id)
     }
     assert.equal(await page.locator('#dh-ink-options button').count(),9)
     await chooseInk('cham')
     assert.notEqual(await palettePixels(),originalPalette,'ideal preview uses selected pigment')
     await chooseInk('default')
     assert.equal(await palettePixels(),originalPalette,'explicit original restores exact default preview')
     if(custom)await chooseInk('cham')
     assert.equal(await draftRaw(page),null,'choosing motif and pigment does not write a draft by default')
     assert.equal(await page.locator('#dh-draft-toggle').getAttribute('aria-pressed'),'false')
     await activate(page.locator('#dh-draft-toggle'))
     await page.waitForFunction(()=>document.getElementById('dh-draft-toggle')?.getAttribute('aria-pressed')==='true')
     assert.ok(await draftRaw(page),'explicit opt-in starts local draft')
     assert.equal(await record(page),null)
     const resumeAfterReload=async state=>{
       // Remove transient cursor overlay before comparing the exact rendered pixels.
       await page.locator(state==='ink'?'#dh-place':'#dh-peel').focus()
       await canvas.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
       const raw=await draftRaw(page),before=JSON.parse(raw).sheet
       assert.equal(before.stage,state);assert.equal(before.motif,motif)
       const board=await canvas.evaluate(c=>c.toDataURL()),preview=await page.locator('#dh-preview').evaluate(c=>c.toDataURL()),ideal=await palettePixels()
       await page.reload({waitUntil:'domcontentloaded'})
       await page.locator('#dh-draft-resume').waitFor({state:'visible'})
       assert.equal(await page.locator('#dh-draft-toggle').getAttribute('aria-pressed'),'false')
       assert.equal(await canvas.getAttribute('data-stage'),'ink','reload must not silently restore')
       assert.equal(await draftRaw(page),raw,'read-only reload cannot rewrite draft')
       assert.equal(await record(page),null)
       await activate(page.locator('#dh-draft-resume'))
       await page.waitForFunction(()=>document.getElementById('dh-draft-toggle')?.getAttribute('aria-pressed')==='true')
       await stage(state)
       assert.equal(await canvas.getAttribute('data-motif'),before.motif)
       assert.equal(await canvas.getAttribute('data-pigment'),before.pigment??'default')
       assert.equal(await draftRaw(page),raw,'resume must preserve exact stage data')
       await page.waitForFunction(before=>document.getElementById('dh-canvas')?.toDataURL()===before,board)
       await page.waitForFunction(before=>document.getElementById('dh-preview')?.toDataURL()===before,preview)
       assert.equal(await palettePixels(),ideal)
       assert.equal(await record(page),null)
       row[state+'Recovery']=true
     }
     const firstImage=await page.locator('#dh-preview').evaluate(c=>c.toDataURL())
     for(let i=0;i<4;i++){
       assert.equal(await canvas.getAttribute('data-stage'),'ink')
       assert.equal(await page.locator('#dh-plate-list li[aria-current="step"]').count(),1)
       assert.match(await page.locator('#dh-stage-caption').textContent(),[ /Ván vàng/,/Ván đỏ/,/Ván xanh/,/Ván nét đen/][i])
       if(i===1&&custom)await chooseInk('son-gach')
       if(i===3){
         assert.equal(await page.locator('#dh-ink-options').isVisible(),false)
         assert.match(await page.locator('#dh-ink-status').textContent(),/Bản nét đen được giữ nguyên/)
       }

       if(i===0){
         // Intentional partial inking; keyboard equivalent must also deposit ink.
         await canvas.focus();await canvas.press('Space')
         await drag(220,225,485,225)
       }else{
         for(const y of [140,240,340,430])await drag(85,y,635,y)
       }
       assert.equal(await page.locator('#dh-place').isDisabled(),false)
       if(i<3)assert.ok((await page.locator('#dh-ink-options button').evaluateAll(items=>items.every(b=>b.disabled))),'color locked after inking')
       if(i===0){
         // Dismissing an unsaved switch preserves the current ink and selected motif.
         let asked=false
         page.once('dialog',async d=>{asked=true;await d.dismiss()})
         await activate(page.locator('#dh-motif-list button[data-motif="'+other+'"]'))
         assert.equal(asked,true)
         assert.equal(await canvas.getAttribute('data-motif'),motif)
         assert.equal(await page.locator('#dh-place').isDisabled(),false)
         const draftBeforeSwitch=await draftRaw(page)
         // A confirmed switch pauses recovery, retaining the previous draft
         // until explicit Continue or Forget rather than automatically replacing it.
         page.once('dialog',d=>d.accept())
         await activate(page.locator('#dh-motif-list button[data-motif="'+other+'"]'))
         await page.waitForFunction(expected=>document.getElementById('dh-canvas')?.dataset.motif===expected,other)
         assert.equal(await page.locator('#dh-draft-toggle').getAttribute('aria-pressed'),'false')
         assert.equal(await draftRaw(page),draftBeforeSwitch)
         await activate(page.locator('#dh-draft-resume'))
         await page.waitForFunction(expected=>document.getElementById('dh-canvas')?.dataset.motif===expected,motif)
         assert.equal(await draftRaw(page),draftBeforeSwitch)
         await resumeAfterReload('ink')
       }
       if(touch&&i===0){await rejectedTouch(page.locator('#dh-place'));await rejectedTouch(page.locator('#dh-place'),true)}
       await activate(page.locator('#dh-place'))
       await stage('align')
       if(i===1){
         await activate(page.locator('[data-align="right"]'))
         await page.waitForFunction(()=>document.getElementById('dh-offset')?.textContent.includes('ngang +4 · dọc 0'))
         await activate(page.locator('[data-align="right"]'))
         await page.waitForFunction(()=>document.getElementById('dh-offset')?.textContent.includes('ngang +8 · dọc 0'))
         await activate(page.locator('[data-align="up"]'))
         await page.waitForFunction(()=>document.getElementById('dh-offset')?.textContent.includes('ngang +8 · dọc +4'))
         assert.match(await page.locator('#dh-offset').textContent(),/ngang \+8 · dọc \+4/)
         await page.locator('.dh-board').screenshot({path:resolve(out,'dong-ho-align-'+width+'.png')})
       }else if(i===0){
         await activate(page.locator('[data-align="right"]'))
         await page.waitForFunction(()=>document.getElementById('dh-offset')?.textContent.includes('ngang +4 · dọc 0'))
         // Even after a handled touch pointerup, native keyboard activation must remain intact.
         await page.locator('#dh-center').focus();await page.locator('#dh-center').press('Enter')
         await page.waitForFunction(()=>document.getElementById('dh-offset')?.textContent.includes('ngang 0 · dọc 0'))
       }else await activate(page.locator('#dh-center'))
       await activate(page.locator('#dh-rub'))
       await stage('rub')
       assert.equal(await page.locator('#dh-peel').isDisabled(),true)
       if(i===0)await drag(235,225,375,225)
       else for(const y of [140,240,340,430])await drag(85,y,635,y)
       assert.equal(await page.locator('#dh-peel').isDisabled(),false)
       if(i===1){
         await resumeAfterReload('rub')
         const pending=JSON.parse(await draftRaw(page)).sheet
         assert.equal(pending.dx,8);assert.equal(pending.dy,4)
         assert.ok(pending.ink.some(x=>x>0)&&pending.rub.some(x=>x>0))
         assert.equal(pending.impressions.length,1)
         // Pausing is not deletion and explicit Continue re-enables the same draft.
         const raw=await draftRaw(page)
         await activate(page.locator('#dh-draft-toggle'))
         assert.equal(await page.locator('#dh-draft-toggle').getAttribute('aria-pressed'),'false')
         assert.equal(await draftRaw(page),raw)
         await activate(page.locator('#dh-draft-resume'))
         assert.equal(await page.locator('#dh-draft-toggle').getAttribute('aria-pressed'),'true')
         assert.equal(await draftRaw(page),raw)
       }
       await activate(page.locator('#dh-peel'))
       await stage(i===3?'done':'ink')
       if(i===0){
         await page.waitForFunction(before=>document.getElementById('dh-preview')?.toDataURL()!==before,firstImage)
         await page.locator('.dh-print').screenshot({path:resolve(out,'dong-ho-first-layer-'+width+'.png')})
       }
       assert.equal(await record(page),null)
     }
     assert.equal(await canvas.getAttribute('data-stage'),'done')
     await page.locator('#dh-name').fill(name)
     assert.equal(JSON.parse(await draftRaw(page)).sheet.name,name)
     assert.equal(JSON.parse(await draftRaw(page)).sheet.stage,'done')
     assert.equal(await record(page),null)
     assert.equal(await page.locator('#dh-porch-link').isVisible(),false)
     await page.locator('.dh-print').screenshot({path:resolve(out,'dong-ho-final-'+width+'.png')})
     await activate(page.locator('#dh-save'));await page.waitForFunction(()=>document.getElementById('dh-status')?.textContent.includes('Đã lưu bản in'))
     const saved=await record(page);assert.equal(saved.works.length,1)
     assert.equal(await page.locator('#dh-porch-link').isVisible(),true)
     assert.equal(await page.locator('#dh-porch-link').getAttribute('href'),'goc-hoi-rieng.html#corner-print-box')
     assert.equal(page.url(),new URL('phuong-in-dong-ho.html',base).href)
     assert.deepEqual(await porchRaw(page),[null,null],'shelf save cannot auto-hang or alter porch')
     assert.equal(await draftRaw(page),null,'explicit successful shelf save clears only active draft')
     assert.equal(await page.locator('#dh-draft-toggle').getAttribute('aria-pressed'),'false')
     assert.equal(saved.v,custom?2:1)
     assert.equal(saved.works[0].print.name,name)
     assert.equal(saved.works[0].print.motif,motif)
     const layers=saved.works[0].print.impressions
     assert.deepEqual(layers.map(x=>x.plate),['vang','do','luc','muc'])
     assert.deepEqual(layers.map(x=>x.pigment),custom?['cham','son-gach',undefined,undefined]:[undefined,undefined,undefined,undefined])
     assert.equal(Object.hasOwn(layers[3],'pigment'),false)

     assert.equal(layers[1].dx,8);assert.equal(layers[1].dy,4)
     assert.ok(layers[0].coverage.some(x=>x>0));assert.ok(layers[0].coverage.some(x=>x===0))
     // Physical block cell (x=255,y=225) is outside the initial keyboard dab.
     // Its mirrored print cell must receive ink and rubbing from the real drag.
     assert.ok(layers[0].coverage[7*24+15]>0,'actual drag transferred ink outside keyboard dab')
     row.firstCoverage=layers[0].coverage.filter(x=>x>0).length;row.layers=layers.length
     const savedPixels=await page.locator('#dh-preview').evaluate(c=>c.toDataURL()),savedPalette=await palettePixels()
     const [download]=await Promise.all([page.waitForEvent('download'),activate(page.locator('#dh-download'))])
     assert.equal(download.suggestedFilename(),'tranh-dong-ho-cai-bang.png')
     const png=readFileSync(await download.path()).toString('base64')
     const pngPixels=await page.evaluate(async b64=>{
       const bytes=Uint8Array.from(atob(b64),x=>x.charCodeAt(0)),bitmap=await createImageBitmap(new Blob([bytes],{type:'image/png'}))
       const c=document.createElement('canvas');c.width=bitmap.width;c.height=bitmap.height;c.getContext('2d').drawImage(bitmap,0,0);bitmap.close();return c.toDataURL()
     },png)
     assert.equal(pngPixels,savedPixels,'exported PNG preserves exact chosen inks')
     assert.deepEqual(await page.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)])),Object.keys(sentinels)),sentinels)
     await activate(page.locator('#dh-motif-list button[data-motif="'+other+'"]'))
     await stage('ink')
     assert.equal(await canvas.getAttribute('data-motif'),other)
     assert.equal(await canvas.getAttribute('data-pigment'),'default')
     assert.equal(await page.locator('#dh-porch-link').isVisible(),false)
     assert.deepEqual(await record(page),saved,'switching must not overwrite saved print')
     assert.equal(await draftRaw(page),null)
     await page.reload({waitUntil:'domcontentloaded'});await page.locator('.dh-card h3').waitFor({state:'visible'})
     await activate(page.locator('.dh-card button').first());assert.equal(await canvas.getAttribute('data-stage'),'done')
     assert.equal(await page.locator('#dh-name').inputValue(),name)
     assert.equal(await page.locator('#dh-porch-link').isVisible(),false,'opening an existing print is not a successful save')
     assert.equal(await canvas.getAttribute('data-motif'),motif)
     await page.waitForFunction(expected=>document.getElementById('dh-preview')?.toDataURL()===expected,savedPixels)
     assert.equal(await palettePixels(),savedPalette)
     assert.deepEqual(await record(page),saved)
     if(width===1280){
       // Another tab opts into recovery of the same completed saved work.
       // Saving this passive tab must not delete that tab's identical record.
       const secondPage=await context.newPage()
       await secondPage.goto(new URL('phuong-in-dong-ho.html',base).href,{waitUntil:'domcontentloaded'})
       await secondPage.locator('.dh-card button').first().click()
       await secondPage.locator('#dh-draft-toggle').click()
       await secondPage.waitForFunction(k=>localStorage.getItem(k)!==null,draftKey)
       await page.locator('#dh-draft-resume').waitFor({state:'visible'})
       const passive=await draftRaw(page)
       await activate(page.locator('#dh-save'))
       assert.equal(await draftRaw(page),passive,'passive same-state save must not delete another tab draft')
       await secondPage.close()
       page.once('dialog',d=>d.accept())
       await activate(page.locator('#dh-draft-forget'))
       assert.equal(await draftRaw(page),null);assert.equal(await canvas.getAttribute('data-stage'),'done')
       row.passiveOwnership=true
     }
     assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'no horizontal overflow after reopen')
     // A failed shelf write must not expose a shortcut, even if a prior save succeeded.
     await page.evaluate(key=>{
       const original=Storage.prototype.setItem
       window.__dhQaRestoreShelfWrite=()=>{Storage.prototype.setItem=original}
       Storage.prototype.setItem=function(k,v){if(k===key)throw new DOMException('Synthetic denied','QuotaExceededError');return original.call(this,k,v)}
     },key)
     await activate(page.locator('#dh-save'))
     await page.waitForFunction(()=>document.getElementById('dh-status')?.textContent.includes('Không lưu được'))
     assert.equal(await page.locator('#dh-porch-link').isVisible(),false)
     assert.deepEqual(await record(page),saved)
     assert.deepEqual(await porchRaw(page),[null,null])
     await page.evaluate(()=>window.__dhQaRestoreShelfWrite())
     await activate(page.locator('#dh-save'))
     await page.waitForFunction(()=>document.getElementById('dh-status')?.textContent.includes('Đã lưu bản in'))
     const shortcut=page.locator('#dh-porch-link')
     await shortcut.waitFor({state:'visible'})
     assert.equal(page.url(),new URL('phuong-in-dong-ho.html',base).href,'save never navigates by itself or leaks a touch click into the shortcut')
     assert.equal(await shortcut.getAttribute('href'),'goc-hoi-rieng.html#corner-print-box')
     assert.deepEqual(await porchRaw(page),[null,null])
     if(touch)await activate(shortcut)
     else{await shortcut.focus();await shortcut.press('Enter')}
     await page.waitForURL(new URL('goc-hoi-rieng.html#corner-print-box',base).href)
     // The section begins hidden in source HTML; hydration reveals it and
     // explicitly focuses the heading, then normal Tab reaches the existing select.
     await page.waitForFunction(()=>{
       const heading=document.getElementById('corner-print-title'),chooser=document.getElementById('corner-print'),box=document.getElementById('corner-print-box')
       if(!heading||!chooser||!box||box.hidden||document.activeElement!==heading)return false
       const h=heading.getBoundingClientRect(),c=chooser.getBoundingClientRect()
       return h.top>=-2&&h.bottom<=innerHeight+2&&c.top>=-2&&c.bottom<=innerHeight+2
     })
     assert.equal(await page.locator('#corner-print-box').isVisible(),true)
     assert.equal(await page.locator('#corner-print').inputValue(),'none')
     assert.ok((await page.locator('#corner-print option').allTextContents()).some(text=>text.includes(name)))
     assert.equal(await page.locator('#corner-print-save').isDisabled(),true)
     assert.equal(await page.locator('#corner-print-art').isVisible(),false)
     assert.deepEqual(await porchRaw(page),[null,null],'deep link only points to chooser; never selects or auto-hangs')
     assert.deepEqual(await record(page),saved)
     await page.keyboard.press('Tab')
     assert.equal(await page.evaluate(()=>document.activeElement?.id),'corner-print')
     const guestURL=new URL('goc-hoi-rieng.html#goc='+encodeCornerShare(defaultCorner(),false),base).href
     await page.goto(guestURL,{waitUntil:'domcontentloaded'})
     await page.locator('#corner-visit-banner').waitFor({state:'visible'})
     assert.equal(await page.locator('#corner-print-box').isVisible(),false)
     assert.equal(await page.locator('#corner-print option').count(),0)
     assert.equal(await page.locator('#corner-print-art').isVisible(),false)
     assert.notEqual(await page.evaluate(()=>document.activeElement?.id),'corner-print-title')
     await page.goto(new URL('goc-hoi-rieng.html',base).href,{waitUntil:'domcontentloaded'})
     await page.locator('#corner-print-box').waitFor({state:'visible'})
     assert.notEqual(await page.evaluate(()=>document.activeElement?.id),'corner-print-title','ordinary own porch navigation keeps normal focus')
     assert.deepEqual(await porchRaw(page),[null,null])
     row.porchShortcut=true
     // Manual template import: only known motif and ordered three inks, no
     // identity or actual print coverage. A pending recovery cannot be replaced.
     await page.goto(new URL('phuong-in-dong-ho.html',base).href,{waitUntil:'domcontentloaded'})
     await page.locator('#dh-motif-list button').first().waitFor()
     await activate(page.locator('#dh-draft-toggle'))
     await canvas.focus();await canvas.press('Space')
     const pendingBeforeTemplate=await draftRaw(page)
     assert.ok(JSON.parse(pendingBeforeTemplate).sheet.ink.some(x=>x>0))
     await page.locator('.dh-template summary').focus();await page.locator('.dh-template summary').press('Enter')
     const inputCode=page.locator('#dh-template-input'),code='DH1.doi-chim.408'
     await inputCode.fill(code+'\n');await activate(page.locator('#dh-template-check'))
     assert.equal(await page.locator('#dh-template-apply').isDisabled(),true)
     await inputCode.fill(code);await activate(page.locator('#dh-template-check'))
     await page.locator('#dh-template-proof').waitFor({state:'visible'})
     assert.match(await page.locator('#dh-template-caption').textContent(),/Chàm.*Đỏ nguyên bản.*Tím mận.*Nét đen/)
     const proofPixels=await page.locator('#dh-template-preview').evaluate(c=>c.toDataURL())
     assert.deepEqual(await record(page),saved);assert.equal(await draftRaw(page),pendingBeforeTemplate)
     page.once('dialog',d=>d.dismiss());await activate(page.locator('#dh-template-apply'))
     assert.equal(await canvas.getAttribute('data-motif'),'chim-sen');assert.equal(await draftRaw(page),pendingBeforeTemplate)
     page.once('dialog',d=>d.accept());await activate(page.locator('#dh-template-apply'))
     await page.waitForFunction(()=>document.getElementById('dh-canvas')?.dataset.motif==='doi-chim')
     assert.equal(await canvas.getAttribute('data-pigment'),'cham');assert.equal(await page.locator('#dh-template-code').inputValue(),code)
     assert.equal(await page.locator('#dh-ink-preview').evaluate(c=>c.toDataURL()),proofPixels)
     assert.deepEqual(await record(page),saved);assert.equal(await draftRaw(page),pendingBeforeTemplate)
     assert.equal(await page.locator('#dh-draft-toggle').getAttribute('aria-pressed'),'false')
     assert.equal(await page.locator('#dh-place').isDisabled(),true)
     await activate(page.locator('#dh-template-copy'))
     await page.waitForFunction(()=>/Đã sao chép|Đã chọn mã/.test(document.getElementById('dh-template-status')?.textContent||''))
     page.once('dialog',d=>d.accept());await activate(page.locator('#dh-draft-forget'))
     await page.waitForFunction(k=>localStorage.getItem(k)===null,draftKey)
     await activate(page.locator('#dh-draft-toggle'))
     assert.equal(JSON.parse(await draftRaw(page)).v,2)
     assert.deepEqual(JSON.parse(await draftRaw(page)).sheet.planned,['cham',null,'tim-man'])
     for(let i=0;i<4;i++){
       assert.equal(await canvas.getAttribute('data-pigment'),['cham','default','tim-man','default'][i])
       await canvas.focus();await canvas.press('Space');assert.equal(await page.locator('#dh-place').isDisabled(),false)
       await activate(page.locator('#dh-place'));await stage('align');await activate(page.locator('#dh-rub'));await stage('rub')
       await canvas.focus();await canvas.press('Space');await activate(page.locator('#dh-peel'));await stage(i===3?'done':'ink')
       if(i===0){
         const transferred=await draftRaw(page);await page.reload({waitUntil:'domcontentloaded'})
         assert.equal(await draftRaw(page),transferred);await activate(page.locator('#dh-draft-resume'))
         await page.waitForFunction(()=>document.getElementById('dh-canvas')?.dataset.motif==='doi-chim')
         assert.equal(await draftRaw(page),transferred);assert.equal(await page.locator('#dh-template-code').inputValue(),code)
       }
     }
     await page.locator('#dh-name').fill('Bản in từ mẫu trao');await activate(page.locator('#dh-save'))
     await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)||'null')?.works.length===2,key)
     const newShelf=await record(page);assert.deepEqual(newShelf.works[0],saved.works[0]);assert.deepEqual(newShelf.works[1].print.impressions.map(l=>l.pigment??null),['cham',null,'tim-man',null]);assert.equal(Object.hasOwn(newShelf.works[1].print,'planned'),false)
     assert.equal(await draftRaw(page),null);assert.deepEqual(await porchRaw(page),[null,null]);row.template=true
     assert.deepEqual(errors,[]);row.ok=true
   }catch(e){row.error=e.stack||String(e);row.events=await page.evaluate(()=>window.__dhQaTrace||[]).catch(()=>[]);process.exitCode=1;await page.screenshot({path:resolve(out,'dong-ho-fail-'+width+'.png'),fullPage:true}).catch(()=>{})}
   finally{report.push(row);await context.close()}
 }
}finally{await browser.close();writeFileSync(resolve(out,'dong-ho-report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2))}
