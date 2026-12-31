import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
const base=new URL(process.env.BASE_URL||'http://127.0.0.1:8787')
assert.ok(['127.0.0.1','[::1]','localhost'].includes(base.hostname)&&base.protocol==='http:'&&!base.username&&!base.password&&base.pathname==='/','Loopback QA only')
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright')
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{})})
const out=resolve(process.env.ARTIFACT_DIR||'_qa-browser-results');mkdirSync(out,{recursive:true})
const report=[],key='cb-to-he-v1',sentinel={'cb-xuong-dieu-v1':'synthetic untouched kite','cb-goc-hoi-rieng-v1':'synthetic untouched porch','cb-so-hoi-co-tuong':'synthetic existing game'}
const dimensions=[[1280,900],[768,1024],[390,844],[320,740]]
const shelf=page=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)||'null'),key)
const draft=async page=>(await shelf(page)).works[0].work
const spread=p=>Math.max(...p.r)-Math.min(...p.r)
try{
 for(const [width,height] of dimensions){
   const row={width,height},touch=width<500
   const context=await browser.newContext({viewport:{width,height},hasTouch:touch,colorScheme:'light',reducedMotion:'reduce',serviceWorkers:'block',acceptDownloads:true})
   await context.route('**/*',route=>{let allowed=false;try{allowed=new URL(route.request().url()).origin===base.origin}catch{}return allowed?route.continue():route.abort()})
   await context.addInitScript(({sentinel})=>{if(location.origin==='null')return;localStorage.setItem('bang-night','false');for(const [k,v] of Object.entries(sentinel))localStorage.setItem(k,v)}, {sentinel})
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(8000)
   const activate=loc=>touch?loc.tap():loc.click()
   const canvas=page.locator('#tohe-canvas')
   const point=async(x,y)=>{await canvas.scrollIntoViewIfNeeded();const r=await canvas.boundingBox();return {x:r.x+x*r.width/720,y:r.y+y*r.height/600}}
   const drag=async(x,y,xx,yy)=>{
     const a=await point(x,y),b=await point(xx,yy)
     if(touch){
       const cdp=await context.newCDPSession(page)
       await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...a,id:1,radiusX:2,radiusY:2,force:.5}]})
       for(let n=1;n<=12;n++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:a.x+(b.x-a.x)*n/12,y:a.y+(b.y-a.y)*n/12,id:1,radiusX:2,radiusY:2,force:.5}]})
       await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach()
     }else{await page.mouse.move(a.x,a.y);await page.mouse.down();await page.mouse.move(b.x,b.y,{steps:12});await page.mouse.up()}
   }
   const save=async()=>{await activate(page.locator('#tohe-save'));await page.waitForFunction(()=>document.getElementById('tohe-status')?.textContent.includes('Đã lưu tò he'))}
   try{
     await page.goto(new URL('hoi-lang.html',base).href,{waitUntil:'domcontentloaded'})
     await activate(page.locator('.the-hoi a[href="ganh-to-he.html"]'))
     await canvas.waitFor({state:'visible'})
     await page.waitForFunction(()=>document.getElementById('tohe-status')?.textContent.includes('Mặt bàn đã sẵn sàng'))
     assert.equal(await page.locator('#tohe-pieces').textContent(),'0 / 18 khối')
     assert.equal(await shelf(page),null)
     await activate(page.locator(width>560?'[data-bowl="son"]':'#tohe-add'));assert.equal(await page.locator('#tohe-pieces').textContent(),'1 / 18 khối')
     assert.equal(await shelf(page),null)
     await drag(400,300,463,300)
     await save()
     let w=await draft(page);assert.ok(spread(w.pieces[0])>15,'drag must deform contour')
     row.pulledSpread=spread(w.pieces[0])
     const pulled=[...w.pieces[0].r]
     await activate(page.locator('#tohe-undo'));await save();assert.ok(spread((await draft(page)).pieces[0])<.001)
     await activate(page.locator('#tohe-redo'));await save();assert.deepEqual((await draft(page)).pieces[0].r,pulled)
     await activate(page.locator('[data-tool="roll"]'));await drag(385,300,330,325);await save()
     w=await draft(page);row.rolledSpread=spread(w.pieces[0]);assert.ok(row.rolledSpread<row.pulledSpread)
     await activate(page.locator('[data-tool="press"]'));await drag(353,294,378,310);await save()
     assert.ok((await draft(page)).pieces[0].marks.length>0)
     await activate(page.locator('[data-color="vang"]'));await activate(page.locator('#tohe-add'))
     await page.locator('#tohe-piece-select').selectOption('2')
     await activate(page.locator('[data-tool="move"]'));await canvas.focus();await canvas.press('ArrowLeft');await canvas.press('ArrowUp')
     await page.locator('#tohe-name').fill('Bông hoa thử nghiệm')
     await save();w=await draft(page);assert.equal(w.name,'Bông hoa thử nghiệm');assert.equal(w.pieces.length,2);assert.equal(w.pieces[1].color,'vang')
     assert.ok(w.pieces[1].x<440)
     row.pieces=w.pieces.length;row.marks=w.pieces[0].marks.length
     await page.locator('.tohe-scene').screenshot({path:resolve(out,'to-he-day-'+width+'.png')})
     assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'no horizontal overflow')
     await activate(page.locator('[aria-controls="hanh-trang"]'));await activate(page.locator('#theme'));await page.waitForFunction(()=>document.documentElement.classList.contains('night'))
     await page.locator('.tohe-scene').screenshot({path:resolve(out,'to-he-night-'+width+'.png')})
     const night=await page.locator('.tohe-scene').evaluate(e=>getComputedStyle(e).backgroundImage);assert.match(night,/to-he-ban-dem/)
     assert.deepEqual(await page.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)])),Object.keys(sentinel)),sentinel)
     await page.reload({waitUntil:'domcontentloaded'});await page.locator('.tohe-card h3').waitFor({state:'visible'})
     assert.equal(await page.locator('.tohe-card h3').first().textContent(),'Bông hoa thử nghiệm')
     await activate(page.locator('.tohe-card button').first());assert.equal(await page.locator('#tohe-pieces').textContent(),'2 / 18 khối')
     const [dl]=await Promise.all([page.waitForEvent('download'),activate(page.locator('#tohe-download'))])
     assert.equal(dl.suggestedFilename(),'to-he-cai-bang.png')
     assert.deepEqual(await page.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)])),Object.keys(sentinel)),sentinel)
     assert.deepEqual(errors,[])
     row.ok=true
   }catch(e){row.error=e.stack||String(e);process.exitCode=1;await page.screenshot({path:resolve(out,'to-he-fail-'+width+'.png'),fullPage:true}).catch(()=>{})}
   finally{report.push(row);await context.close()}
 }
}finally{await browser.close();writeFileSync(resolve(out,'to-he-report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2))}
