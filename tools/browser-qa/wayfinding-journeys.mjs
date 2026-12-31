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
 ['Chơi một ván',['co-tuong','co-ganh','o-an-quan','bau-cua','danh-dao','nem-con']]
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
  const guide=page.getByRole('navigation',{name:'Lối ghé làng'})
  await guide.waitFor({state:'visible'})
  const links=guide.getByRole('link')
  assert.equal(await links.count(),10)
  assert.equal(await page.locator('.ban-hoi .diem-hoi').count(),9)
  assert.equal(await page.locator('.ban-hoi .diem-hoi[data-van]').count(),6)
  assert.deepEqual(await guide.locator('h3').allTextContents(),groups.map(g=>g[0]))
  assert.deepEqual(await links.evaluateAll(links=>links.map(a=>a.getAttribute('href'))),destinations.map(id=>id+'.html'))
  for(let i=0;i<10;i++){
   const loc=links.nth(i)
   const box=await loc.boundingBox()
   assert.ok(box&&box.x>=-1&&box.x+box.width<=width+1&&box.width>=44&&box.height>=44,JSON.stringify({width,i,box}))
   assert.ok(await loc.evaluate(a=>a.scrollWidth<=a.clientWidth+1))
   assert.ok(await loc.isVisible())
  }
  // Sequential keyboard navigation from the first to the tenth guide link.
  await links.first().focus()
  for(let i=0;i<10;i++){
   assert.equal(await links.nth(i).evaluate(a=>a===document.activeElement),true)
   if(i>0)assert.ok(await links.nth(i).evaluate(a=>{
    const s=getComputedStyle(a)
    return a.matches(':focus-visible')&&s.outlineStyle!=='none'&&parseFloat(s.outlineWidth)>=2
   }))
   if(i<9)await page.keyboard.press('Tab')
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
  assert.equal(await links.count(),10)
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
  rows.push({width,height,javaScriptEnabled,destinations:destinations.length})
  await context.close()
 }
}finally{
 await browser.close()
 writeFileSync(resolve(out,'wayfinding-results.json'),JSON.stringify(rows,null,2))
}
console.log('Wayfinding + material exhibit: '+rows.length+' viewport/script scenarios, '+(rows.length*destinations.length)+' navigations')
