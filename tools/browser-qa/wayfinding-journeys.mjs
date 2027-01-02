import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'

const base=new URL(process.env.BASE_URL||'http://127.0.0.1:8787')
assert.ok(['127.0.0.1','[::1]','localhost'].includes(base.hostname)&&base.protocol==='http:'&&!base.username&&!base.password&&base.pathname==='/','Loopback QA only')
const require=createRequire(import.meta.url)
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright')
const out=resolve(process.env.ARTIFACT_DIR||'_qa-browser-results')
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({headless:true})
const sizes=[[320,740],[390,844],[768,1024],[1280,900]]
const groups=[
 ['Dừng chân',['goc-hoi-rieng']],
 ['Tự tay làm',['xuong-dieu','ganh-to-he','phuong-in-dong-ho']],
 ['Chơi một ván',['co-tuong','co-ganh','o-an-quan','bau-cua','danh-dao','nem-con']],
 ['Đua kỷ lục',['nhay-sap','danh-du','rong-ran']]
]
const destinations=groups.flatMap(g=>g[1])
const rows=[]
try{
 for(const [width,height] of sizes)for(const javaScriptEnabled of [false,true]){
  const context=await browser.newContext({viewport:{width,height},hasTouch:width<500,javaScriptEnabled,reducedMotion:'reduce',serviceWorkers:'block'})
  await context.route('**/*',route=>{
   let local=false
   try{local=new URL(route.request().url()).origin===base.origin}catch{}
   return local?route.continue():route.abort()
  })
  // Synthetic daytime only; no state needed to find or activate guide links.
  if(javaScriptEnabled)await context.addInitScript(()=>{
   localStorage.setItem('bang-night','false')
   localStorage.setItem('cb-motion','off')
   localStorage.setItem('bang-weather','rain')
  })
  const page=await context.newPage()
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const village=new URL('hoi-lang.html',base).href
  await page.goto(village,{waitUntil:'domcontentloaded'})
  // A reading-first visitor can find the existing exhibit without playing a game.
  const readingLink=page.getByRole('link',{name:'Vì sao màu đỏ trên tranh khác màu đỏ trong tò he?'})
  assert.equal(await page.locator('.loi-doc-moi').innerText(),'Ghé đọc chuyện nghề hoặc tự tay làm đồ thủ công.')
  if(javaScriptEnabled)await page.waitForFunction(()=>document.querySelector('.loi-chao').textContent!=='Chọn một trò trên tranh hoặc thử vận may với một lá thăm.')
  else assert.equal(await page.locator('.loi-chao').innerText(),'Chọn một trò trên tranh hoặc thử vận may với một lá thăm.')
  const readingExhibit=page.locator('#sac-do'),readingSummary=readingExhibit.locator('summary')
  const readingBounds=await readingLink.boundingBox()
  assert.ok(readingBounds&&readingBounds.x>=0&&readingBounds.x+readingBounds.width<=width+1&&readingBounds.height>=44)
  if(width<500){
   await readingLink.tap()
  }else{
   await page.locator('.dau-hoi a').focus()
   await page.keyboard.press('Tab')
   assert.equal(await readingLink.evaluate(a=>a===document.activeElement&&a.matches(':focus-visible')),true)
   await page.keyboard.press('Enter')
  }
  await page.waitForURL(village+'#sac-do')
  await page.waitForFunction(()=>{
   const r=document.querySelector('#sac-do summary').getBoundingClientRect()
   return r.top>=0&&r.bottom<=innerHeight
  })
  assert.equal(await readingExhibit.evaluate(d=>d.open),false)
  if(width<500)await readingSummary.tap()
  else{
   if(!await readingSummary.evaluate(a=>a===document.activeElement))await page.keyboard.press('Tab')
   assert.equal(await readingSummary.evaluate(a=>a===document.activeElement),true)
   await page.keyboard.press('Enter')
  }
  assert.equal(await readingExhibit.evaluate(d=>d.open),true)
  assert.match(await readingExhibit.locator('.vat-lieu-cap').innerText(),/Tranh Đông Hồ/)
  assert.match(await readingExhibit.locator('.vat-lieu-cap').innerText(),/Nặn tò he/)
  await page.goBack()
  assert.equal(page.url(),village)
  // Reset the independent guide and exhibit checks below.
  await page.goto(village,{waitUntil:'domcontentloaded'})
  const guide=page.getByRole('navigation',{name:'Lối ghé làng'})
  await guide.waitFor({state:'visible'})
  const links=guide.getByRole('link')
  assert.equal(await links.count(),13)
  assert.equal(await page.locator('.ban-hoi .diem-hoi').count(),9)
  assert.equal(await page.locator('.ban-hoi .diem-hoi[data-van]').count(),6)
  assert.deepEqual(await guide.locator('h3').allTextContents(),groups.map(g=>g[0]))
  assert.deepEqual(await links.evaluateAll(links=>links.map(a=>a.getAttribute('href'))),destinations.map(id=>id+'.html'))
  for(let i=0;i<13;i++){
   const loc=links.nth(i)
   const box=await loc.boundingBox()
   assert.ok(box&&box.x>=-1&&box.x+box.width<=width+1&&box.width>=44&&box.height>=44,JSON.stringify({width,i,box}))
   assert.ok(await loc.evaluate(a=>a.scrollWidth<=a.clientWidth+1))
   assert.ok(await loc.isVisible())
  }
  // Sequential keyboard navigation from the first to the tenth guide link.
  await links.first().focus()
  for(let i=0;i<13;i++){
   assert.equal(await links.nth(i).evaluate(a=>a===document.activeElement),true)
   if(i>0)assert.ok(await links.nth(i).evaluate(a=>{
    const s=getComputedStyle(a)
    return a.matches(':focus-visible')&&s.outlineStyle!=='none'&&parseFloat(s.outlineWidth)>=2
   }))
   if(i<12)await page.keyboard.press('Tab')
  }
  await guide.screenshot({path:resolve(out,'wayfinding-'+width+'-'+(javaScriptEnabled?'js':'nojs')+'.png')})
  // Independent optional exhibit, tested with native controls in both JS modes.
  const exhibit=page.locator('#sac-do')
  const summary=exhibit.locator('summary')
  const surface=exhibit.getByRole('radio',{name:'Xem bề mặt'})
  const section=exhibit.getByRole('radio',{name:'Soi mặt cắt'})
  assert.equal(await exhibit.evaluate(d=>d.open),false)
  assert.equal(await surface.isVisible(),false)
  await summary.focus()
  await page.keyboard.press('Enter')
  assert.equal(await exhibit.evaluate(d=>d.open),true)
  assert.equal(await surface.isChecked(),true)
  const mats=exhibit.locator('.vat-lieu-mat'), cuts=exhibit.locator('.vat-lieu-cat')
  assert.equal(await mats.count(),2)
  assert.equal(await cuts.count(),2)
  for(let i=0;i<2;i++){
   assert.equal(await mats.nth(i).isVisible(),true)
   assert.equal(await cuts.nth(i).isVisible(),false)
  }
  await surface.focus()
  await page.keyboard.press('ArrowRight')
  assert.equal(await section.isChecked(),true)
  assert.equal(await section.evaluate(a=>a===document.activeElement),true)
  assert.ok(await section.evaluate(a=>{
   const s=getComputedStyle(a)
   return a.matches(':focus-visible')&&s.outlineStyle!=='none'&&parseFloat(s.outlineWidth)>=2
  }))
  for(let i=0;i<2;i++){
   assert.equal(await mats.nth(i).isVisible(),false)
   assert.equal(await cuts.nth(i).isVisible(),true)
  }
  assert.match(await cuts.nth(0).innerText(),/màu in, lớp điệp, nền giấy dó/)
  assert.match(await cuts.nth(1).innerText(),/từng vắt bột/)
  for(const loc of [summary,...await exhibit.locator('label,figure').all()]){
   const box=await loc.boundingBox()
   assert.ok(box&&box.x>=-1&&box.x+box.width<=width+1&&box.height>=44,JSON.stringify({width,box}))
   assert.ok(await loc.evaluate(a=>a.scrollWidth<=a.clientWidth+1))
  }
  assert.deepEqual(await exhibit.locator('.vat-lieu-links a').evaluateAll(links=>links.map(a=>a.getAttribute('href'))),['phuong-in-dong-ho.html','ganh-to-he.html'])
  assert.equal(await exhibit.locator('.vat-lieu-nguon a').count(),3)
  await exhibit.screenshot({path:resolve(out,'vat-lieu-'+width+'-'+(javaScriptEnabled?'js':'nojs')+'.png')})
  const surfaceLabel=exhibit.locator('label[for="sac-do-mat"]')
  if(width<500)await surfaceLabel.tap();else await surfaceLabel.click()
  assert.equal(await surface.isChecked(),true)
  await summary.focus();await page.keyboard.press('Enter')
  assert.equal(await exhibit.evaluate(d=>d.open),false)
  assert.equal(await surface.isVisible(),false)
  assert.equal(await links.count(),13)
  for(const id of destinations){
   const target=guide.locator('a[href="'+id+'.html"]')
   const href=new URL(id+'.html',base).href
   await Promise.all([page.waitForURL(href),width<500?target.tap():target.click()])
   assert.equal(page.url(),href)
   // Source heading, not a generated redirect.
   await page.locator('main h1').waitFor({state:'visible'})
   await page.goto(village,{waitUntil:'domcontentloaded'})
   await guide.waitFor({state:'visible'})
  }
  assert.deepEqual(errors,[])
  rows.push({width,height,javaScriptEnabled,destinations:destinations.length,readingActions:2})
  await context.close()
 }
 // Three direct, native menu journeys from an informational page.
 for(const [width,height] of sizes){
  const touch=width<500
  const context=await browser.newContext({viewport:{width,height},hasTouch:touch,reducedMotion:'reduce',serviceWorkers:'block'})
  await context.route('**/*',r=>new URL(r.request().url()).origin===base.origin?r.continue():r.abort())
  await context.addInitScript(()=>{localStorage.setItem('bang-night','false');localStorage.setItem('cb-motion','off');localStorage.setItem('bang-weather','rain')})
  const page=await context.newPage(),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const activate=async loc=>{
   if(touch)return loc.tap()
   await loc.focus()
   await page.keyboard.press('Enter')
  }
  for(const target of ['goc-hoi-rieng','xuong-dieu','phuong-in-dong-ho']){
   await page.goto(new URL('chuyen-giang-ho.html',base).href)
   const trigger=page.locator('[aria-controls="giang-ho"]')
   await activate(trigger)
   const menu=page.locator('#giang-ho[open]')
   await menu.waitFor({state:'visible'})
   for(const id of ['goc-vui','hoi-lang','phuong-in-dong-ho'])assert.equal(await menu.locator('a[href="'+id+'.html"]').count(),1)
   const menuLink=menu.locator('a[href="'+(target==='phuong-in-dong-ho'?target:'hoi-lang')+'.html"]')
   if(!touch){
    for(let n=0;n<40&&!(await menuLink.evaluate(a=>document.activeElement===a));n++)await page.keyboard.press('Tab')
    assert.equal(await menuLink.evaluate(a=>document.activeElement===a),true)
    assert.ok(await menuLink.evaluate(a=>a.matches(':focus-visible')&&getComputedStyle(a).outlineStyle!=='none'))
   }
   await menuLink.scrollIntoViewIfNeeded()
   const bounds=await menuLink.boundingBox()
   assert.ok(bounds&&bounds.x>=0&&bounds.x+bounds.width<=width+1&&bounds.width>=44&&bounds.height>=44,JSON.stringify({width,bounds}))
   assert.ok(await menu.evaluate(a=>a.scrollWidth<=a.clientWidth+1))
   await Promise.all([page.waitForURL(new URL((target==='phuong-in-dong-ho'?target:'hoi-lang')+'.html',base).href),activate(menuLink)])
   if(target!=='phuong-in-dong-ho'){
    const link=page.getByRole('navigation',{name:'Lối ghé làng'}).locator('a[href="'+target+'.html"]')
    await Promise.all([page.waitForURL(new URL(target+'.html',base).href),activate(link)])
   }
   await page.locator('main h1').waitFor({state:'visible'})
   assert.equal(page.url(),new URL(target+'.html',base).href)
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
  }
  assert.deepEqual(errors,[])
  rows.push({width,height,menuRoutes:true,actions:[3,3,2],input:touch?'touch':'keyboard'})
  await context.close()
 }
 // The saved data-saver choice is present before the map CSS is loaded.
 // Verify actual requests, not only the CSS declaration; test 2x DPR and
 // the existing settings UI (which deliberately reloads when changing mode).
 const mapPath=(compact,night)=>'/assets/img/'+(compact?'small/':'')+'hoi-lang'+(night?'-dem':'')+'.webp'
 for(const [width,height] of sizes){
  const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:2,hasTouch:width<500,reducedMotion:'reduce',serviceWorkers:'block'})
  await context.route('**/*',route=>{let local=false;try{local=new URL(route.request().url()).origin===base.origin}catch{}return local?route.continue():route.abort()})
  await context.addInitScript(()=>{
   if(!sessionStorage.getItem('qa-map-saver')){localStorage.setItem('cb-saver','1');localStorage.setItem('bang-night','false');sessionStorage.setItem('qa-map-saver','1')}
   localStorage.setItem('bang-weather','rain')
  })
  const page=await context.newPage(),requests=[],errors=[]
  page.on('request',r=>{const p=new URL(r.url()).pathname;if(/\/assets\/img\/(?:small\/)?hoi-lang(?:-dem)?\.webp$/.test(p))requests.push(p)})
  page.on('pageerror',e=>errors.push(e.message))
  const village=new URL('hoi-lang.html',base).href,settings=new URL('cai-dat.html',base).href
  const verify=async(compact,night)=>{
   const expected=mapPath(compact,night)
   await page.waitForFunction(expected=>getComputedStyle(document.querySelector('.tranh-hoi')).backgroundImage.includes(expected),expected)
   await page.waitForLoadState('load')
   assert.ok(requests.some(p=>p.endsWith(expected)),JSON.stringify({width,expected,requests}))
   if(compact)assert.ok(requests.every(p=>p.includes('/small/')),JSON.stringify({width,requests}))
   const geometry=await page.locator('.ban-hoi').evaluate(el=>{
    const r=el.getBoundingClientRect(),map=el.querySelector('.tranh-hoi').getBoundingClientRect()
    return {aspect:map.width/map.height,hotspots:[...el.querySelectorAll('.diem-hoi')].map(a=>{const b=a.getBoundingClientRect();return [a.getAttribute('href'),(b.left-r.left)/r.width,(b.top-r.top)/map.height,b.width/r.width,b.height/map.height].map(v=>typeof v==='number'?Math.round(v*1000)/1000:v)})}
   })
   assert.ok(Math.abs(geometry.aspect-1.5)<.01);assert.equal(geometry.hotspots.length,9)
   return geometry
  }
  try{
   await page.goto(village);assert.equal(await page.evaluate(()=>document.documentElement.classList.contains('saver')),true)
   const compact=width<700,geometry=await verify(compact,false)
   const theme=page.locator('#theme')
   if(!await theme.isVisible())await page.locator('[aria-controls="hanh-trang"]').click()
   const nightRequest=page.waitForRequest(r=>new URL(r.url()).pathname.endsWith(mapPath(compact,true)))
   await theme.focus();await theme.press('Enter');await nightRequest
   await page.waitForFunction(()=>document.documentElement.classList.contains('night'))
   assert.deepEqual(await verify(compact,true),geometry)
   // Turn mode off using its real control; reload applies the original full selection.
   await page.goto(settings);const saver=page.locator('#saver-setting');assert.equal(await saver.isChecked(),true)
   await saver.focus();await saver.press('Space')
   await page.waitForFunction(()=>localStorage.getItem('cb-saver')===null&&!document.documentElement.classList.contains('saver'))
   requests.length=0;await page.goto(village);assert.deepEqual(await verify(false,true),geometry)
   await page.goto(settings);assert.equal(await saver.isChecked(),false);await saver.focus();await saver.press('Space')
   await page.waitForFunction(()=>localStorage.getItem('cb-saver')==='1'&&document.documentElement.classList.contains('saver'))
   requests.length=0;await page.goto(village);assert.deepEqual(await verify(compact,true),geometry)
   assert.deepEqual(errors,[]);rows.push({width,height,dataSaver:true,dpr:2,compact,dayNight:true,hotspots:9})
  }finally{await context.close()}
 }
}finally{
 await browser.close()
 writeFileSync(resolve(out,'wayfinding-results.json'),JSON.stringify(rows,null,2))
}
const guideRows=rows.filter(r=>r.destinations)
console.log('Wayfinding + material exhibit: '+guideRows.length+' viewport/script scenarios, '+(guideRows.length*destinations.length)+' navigations; map data saver: '+rows.filter(r=>r.dataSaver).length+' viewport scenarios')
