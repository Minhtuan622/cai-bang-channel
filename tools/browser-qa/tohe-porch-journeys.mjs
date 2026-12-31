import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {defaultWork,addPiece,KEY as SHELF_KEY} from '../../assets/js/to-he-core.js'
import {PORCH_TO_HE_KEY} from '../../assets/js/goc-hoi-to-he.js'
import {CORNER_KEY,defaultCorner,encodeCornerShare} from '../../assets/js/goc-hoi-rieng.js'
const base=new URL(process.env.BASE_URL||'http://127.0.0.1:8787')
assert.ok(['127.0.0.1','[::1]','localhost'].includes(base.hostname)&&base.protocol==='http:'&&!base.username&&!base.password&&base.pathname==='/','Loopback QA only')
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright')
const browser=await chromium.launch({headless:true})
const out=resolve(process.env.ARTIFACT_DIR||'_qa-browser-results')
mkdirSync(out,{recursive:true})
const result=[]
const initial=addPiece({...defaultWork(),name:'Tên riêng tuyệt đối'},'son',350,250,65).work
const fixture=addPiece(addPiece(initial,'vang',315,330,37).work,'luc',395,330,37).work
const shelf=JSON.stringify({v:1,works:[{id:5,work:fixture}]})
const url=path=>new URL(path,base).href
try{
 for(const [width,height] of [[1280,900],[768,1024],[390,844],[320,740]]){
  const context=await browser.newContext({viewport:{width,height},hasTouch:width<500,reducedMotion:'reduce',colorScheme:'light',serviceWorkers:'block',acceptDownloads:true})
  await context.route('**/*',route=>new URL(route.request().url()).origin===base.origin?route.continue():route.abort())
  await context.addInitScript(({key,shelf})=>{
   localStorage.setItem('bang-night','false')
   localStorage.setItem('cb-motion','off')
   if(!sessionStorage.getItem('tohe-porch-fixture')){
    localStorage.setItem(key,shelf)
    sessionStorage.setItem('tohe-porch-fixture','yes')
   }
  },{key:SHELF_KEY,shelf})
  const page=await context.newPage(),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(10000)
  const activate=selector=>width<500?page.locator(selector).tap():page.locator(selector).click()
  const row={width,height,entry:false,place:false,theme:false,reload:false,guest:false,export:false,detached:false,remove:false}
  const stamp=()=>page.locator('#corner-tohe-art').evaluate(c=>c.toDataURL())
  const alpha=()=>page.locator('#corner-tohe-art').evaluate(c=>{
   const bytes=c.getContext('2d').getImageData(0,0,c.width,c.height).data
   return bytes.filter((v,i)=>i%4===3&&v>0).length
  })
  try{
   await page.goto(url('hoi-lang.html'),{waitUntil:'domcontentloaded'})
   await activate('.diem-hoi[href="goc-hoi-rieng.html"]')
   await page.waitForURL(url('goc-hoi-rieng.html'))
   await page.locator('#corner-tohe option[value="saved-5"]').waitFor({state:'attached'})
   assert.equal(await page.locator('#corner-tohe-box').isVisible(),true)
   assert.equal(await page.locator('#corner-tohe-art').isVisible(),false)
   assert.equal(await page.locator('#corner-tohe-save').isDisabled(),true)
   assert.equal(await page.evaluate(key=>localStorage.getItem(key),PORCH_TO_HE_KEY),null)
   assert.match(await page.locator('#corner-tohe option[value="saved-5"]').textContent(),/Tên riêng tuyệt đối/)
   assert.equal(await page.locator('#corner-tohe-hint a').getAttribute('href'),'ganh-to-he.html')
   row.entry=true
   await page.locator('#corner-tohe').selectOption('saved-5')
   await activate('#corner-tohe-save')
   assert.equal(await page.locator('#corner-tohe-art').isVisible(),true)
   assert.ok(await alpha()>500)
   const placement=await page.locator('#corner-tohe-art').evaluate(c=>{
    const r=c.getBoundingClientRect(),s=document.getElementById('corner-scene').getBoundingClientRect()
    return {left:(r.left-s.left)/s.width,right:(r.right-s.left)/s.width,bottom:(r.bottom-s.top)/s.height,top:(r.top-s.top)/s.height}
   })
   assert.ok(placement.left>=.18&&placement.right<=.44&&placement.top>=.68&&placement.bottom<=.94,JSON.stringify(placement))
   const saved=await page.evaluate(key=>localStorage.getItem(key),PORCH_TO_HE_KEY)
   assert.doesNotMatch(saved,/Tên riêng tuyệt đối|saved-5/)
   assert.equal(await page.evaluate(key=>localStorage.getItem(key),SHELF_KEY),shelf)
   assert.equal(await page.evaluate(key=>localStorage.getItem(key),CORNER_KEY),null)
   const dimensions=await page.locator('#corner-tohe-box').evaluate(el=>{const r=el.getBoundingClientRect();return {left:r.left,right:r.right,scroll:el.scrollWidth,client:el.clientWidth,viewport:innerWidth}})
   assert.ok(dimensions.left>=-2&&dimensions.right<=dimensions.viewport+2&&dimensions.scroll<=dimensions.client+2,JSON.stringify(dimensions))
   const day=await stamp()
   await page.locator('.corner-frame').screenshot({path:resolve(out,'tohe-porch-day-'+width+'.png'),animations:'disabled'})
   row.place=true
   await page.evaluate(()=>document.documentElement.classList.add('night'))
   await page.waitForFunction(before=>document.getElementById('corner-tohe-art').toDataURL()!==before,day)
   await page.locator('.corner-frame').screenshot({path:resolve(out,'tohe-porch-night-'+width+'.png'),animations:'disabled'})
   await page.evaluate(()=>document.documentElement.classList.remove('night'))
   await page.waitForFunction(before=>document.getElementById('corner-tohe-art').toDataURL()===before,day)
   row.theme=true
   await page.reload({waitUntil:'domcontentloaded'})
   await page.locator('#corner-tohe-art').waitFor({state:'visible'})
   assert.equal(await stamp(),day)
   assert.equal(await page.locator('#corner-tohe').inputValue(),'saved-5')
   row.reload=true
   // A GH1 link and card stay exactly the legacy layout: no private canvas or name.
   await activate('#corner-share-open')
   const link=await page.locator('#corner-share-link').inputValue()
   assert.ok(link.endsWith('#goc='+encodeCornerShare(defaultCorner(),false)))
   await page.locator('#corner-share-dialog button[aria-label="Đóng"]').click()
   await activate('#corner-card-open')
   const downloaded=page.waitForEvent('download')
   await activate('#corner-card-svg')
   const card=await downloaded,svg=readFileSync(await card.path(),'utf8')
   assert.match(svg,/GH1-/)
   assert.doesNotMatch(svg,/corner-tohe|Tên riêng tuyệt đối|saved-5|cb-goc-hoi-to-he/)
   await page.locator('#corner-card-dialog button[aria-label="Đóng"]').click()
   row.export=true
   // Visit on this device where the private work exists; clear its pixels and options.
   await activate('#corner-visit-open')
   await page.locator('#corner-receive').fill(encodeCornerShare({...defaultCorner(),lamp:'paper'},true))
   await activate('#corner-visit-check')
   assert.equal(await page.locator('#corner-visit-banner').isVisible(),true)
   assert.equal(await page.locator('#corner-tohe-box').isVisible(),false)
   assert.equal(await page.locator('#corner-tohe-art').isVisible(),false)
   assert.equal(await page.locator('#corner-tohe option').count(),0)
   assert.equal(await alpha(),0)
   assert.equal(await page.evaluate(key=>localStorage.getItem(key),PORCH_TO_HE_KEY),saved)
   await activate('#corner-return')
   assert.equal(await page.locator('#corner-tohe-art').isVisible(),true)
   assert.equal(await stamp(),day)
   row.guest=true
   const other=await context.newPage()
   await other.goto(url('goc-hoi-rieng.html'),{waitUntil:'domcontentloaded'})
   await other.evaluate(key=>localStorage.setItem(key,'{"v":1,"works":[]}'),SHELF_KEY)
   await page.locator('#corner-tohe option[value="snapshot"]').waitFor({state:'attached'})
   assert.equal(await page.locator('#corner-tohe').inputValue(),'snapshot')
   assert.equal(await stamp(),day)
   await other.close()
   row.detached=true
   await page.locator('#corner-tohe').selectOption('none')
   await activate('#corner-tohe-save')
   assert.equal(await page.locator('#corner-tohe-art').isVisible(),false)
   assert.equal(await alpha(),0)
   assert.equal(await page.evaluate(key=>localStorage.getItem(key),PORCH_TO_HE_KEY),null)
   await page.reload({waitUntil:'domcontentloaded'})
   await page.locator('#corner-tohe-box').waitFor({state:'visible'})
   assert.equal(await page.locator('#corner-tohe-art').isVisible(),false)
   assert.deepEqual(errors,[])
   row.remove=true
  }finally{
   result.push(row)
   writeFileSync(resolve(out,'tohe-porch-results.json'),JSON.stringify(result,null,2))
   await context.close()
  }
 }
 console.log('Tò he riêng: '+result.length+' kích thước, '+result.reduce((n,r)=>n+['entry','place','theme','reload','guest','export','detached','remove'].filter(k=>r[k]).length,0)+'/32 hành trình.')
}finally{await browser.close()}
