import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {KEY as PRINT_KEY} from '../../assets/js/dong-ho-core.js'
import {PORCH_PRINT_KEY,PORCH_PRINT_KEY_V2} from '../../assets/js/goc-hoi-dong-ho.js'
import {PORCH_TO_HE_KEY} from '../../assets/js/goc-hoi-to-he.js'
import {defaultWork,addPiece} from '../../assets/js/to-he-core.js'
import {CORNER_KEY,defaultCorner,encodeCornerShare} from '../../assets/js/goc-hoi-rieng.js'
const base=new URL(process.env.BASE_URL||'http://127.0.0.1:8787')
assert.ok(['127.0.0.1','[::1]','localhost'].includes(base.hostname)&&base.protocol==='http:'&&!base.username&&!base.password&&base.pathname==='/','Loopback QA only')
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright')
const browser=await chromium.launch({headless:true})
const out=resolve(process.env.ARTIFACT_DIR||'_qa-browser-results')
mkdirSync(out,{recursive:true})
const result=[]
const fixture={name:'Tên bản in kiểm thử riêng',motif:'chim-sen',impressions:['vang','do','luc','muc'].map((plate,index)=>({plate,dx:index*2,dy:-index,coverage:Array(432).fill(70+index*5)}))}
const second={...fixture,name:'Tên riêng của bản cá',motif:'ca-rong'}
const custom={...second,name:'Tên riêng của bản cá đổi mực',impressions:second.impressions.map((layer,index)=>({...layer,...(index===0?{pigment:'cham'}:index===1?{pigment:'son-gach'}:{})}))}
const shelf=JSON.stringify({v:2,works:[{id:8,print:fixture},{id:9,print:second},{id:10,print:custom}]})
const clay=addPiece(defaultWork(),'son',360,270,55).work
const privateClay=JSON.stringify({v:1,work:clay})
const url=path=>new URL(path,base).href
try{
 for(const [width,height] of [[1280,900],[768,1024],[390,844],[320,740]]){
  const context=await browser.newContext({viewport:{width,height},hasTouch:width<500,reducedMotion:'reduce',colorScheme:'light',serviceWorkers:'block',acceptDownloads:true})
  await context.route('**/*',route=>new URL(route.request().url()).origin===base.origin?route.continue():route.abort())
  await context.addInitScript(({key,shelf,toheKey,privateClay})=>{
   localStorage.setItem('bang-night','false')
   localStorage.setItem('cb-motion','off')
   if(!sessionStorage.getItem('dong-ho-porch-fixture')){
    localStorage.setItem(key,shelf)
    localStorage.setItem(toheKey,privateClay)
    sessionStorage.setItem('dong-ho-porch-fixture','yes')
   }
  },{key:PRINT_KEY,shelf,toheKey:PORCH_TO_HE_KEY,privateClay})
  const page=await context.newPage(),errors=[]
  page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(10000)
  const activate=selector=>width<500?page.locator(selector).tap():page.locator(selector).click()
  const row={width,height,entry:false,place:false,theme:false,reload:false,guest:false,export:false,detached:false,remove:false}
  const stamp=()=>page.locator('#corner-print-art').evaluate(c=>c.toDataURL())
  const clayStamp=()=>page.locator('#corner-tohe-art').evaluate(c=>c.toDataURL())
  const alpha=()=>page.locator('#corner-print-art').evaluate(c=>{
   const bytes=c.getContext('2d').getImageData(0,0,c.width,c.height).data
   return bytes.filter((v,i)=>i%4===3&&v>0).length
  })
  try{
   await page.goto(url('hoi-lang.html'),{waitUntil:'domcontentloaded'})
   await activate('.diem-hoi[href="goc-hoi-rieng.html"]')
   await page.waitForURL(url('goc-hoi-rieng.html'))
   await page.locator('#corner-print option[value="saved-8"]').waitFor({state:'attached'})
   assert.equal(await page.locator('#corner-print-box').isVisible(),true)
   assert.equal(await page.locator('#corner-print-art').isVisible(),false)
   assert.equal(await page.locator('#corner-print-save').isDisabled(),true)
   assert.equal(await page.evaluate(key=>localStorage.getItem(key),PORCH_PRINT_KEY),null)
   assert.match(await page.locator('#corner-print option[value="saved-8"]').textContent(),/Tên bản in kiểm thử riêng/)
   assert.equal(await page.locator('#corner-print-hint a').getAttribute('href'),'phuong-in-dong-ho.html')
   assert.equal(await page.locator('#corner-tohe-art').isVisible(),true)
   const clayPixels=await clayStamp()
   row.entry=true
   await page.locator('#corner-print').selectOption('saved-8')
   await activate('#corner-print-save')
   assert.equal(await page.locator('#corner-print-art').isVisible(),true)
   assert.ok(await alpha()>100000)
   const legacyPixels=await stamp()
   assert.equal(JSON.parse(await page.evaluate(key=>localStorage.getItem(key),PORCH_PRINT_KEY)).print.motif,'chim-sen')
   // Another motif with identical ink coverage must paint different geometry.
   await page.locator('#corner-print').selectOption('saved-9')
   await activate('#corner-print-save')
   assert.notEqual(await stamp(),legacyPixels)
   assert.equal(JSON.parse(await page.evaluate(key=>localStorage.getItem(key),PORCH_PRINT_KEY)).print.motif,'ca-rong')
   const defaultFish=await stamp()
   await page.locator('#corner-print').selectOption('saved-10')
   await activate('#corner-print-save')
   assert.notEqual(await stamp(),defaultFish,'identical motif/coverage but custom pigment must change canvas')
   const customSnapshot=JSON.parse(await page.evaluate(key=>localStorage.getItem(key),PORCH_PRINT_KEY_V2)).print
   assert.deepEqual(customSnapshot.impressions.map(layer=>layer.pigment),['cham','son-gach',undefined,undefined])
   const placement=await page.locator('#corner-print-art').evaluate(c=>{
    const r=c.getBoundingClientRect(),s=document.getElementById('corner-scene').getBoundingClientRect(),t=document.getElementById('corner-tohe-art').getBoundingClientRect()
    return {left:(r.left-s.left)/s.width,right:(r.right-s.left)/s.width,bottom:(r.bottom-s.top)/s.height,top:(r.top-s.top)/s.height,toheLeft:(t.left-s.left)/s.width}
   })
   assert.ok(placement.left>=.04&&placement.right<=.20&&placement.top>=.51&&placement.bottom<=.72&&placement.right<=placement.toheLeft+.01,JSON.stringify(placement))
   const saved=await page.evaluate(key=>localStorage.getItem(key),PORCH_PRINT_KEY_V2)
   assert.doesNotMatch(saved,/Tên bản in kiểm thử riêng|Tên riêng của bản cá|saved-8|saved-9|saved-10/)
   assert.equal(await page.evaluate(key=>localStorage.getItem(key),PRINT_KEY),shelf)
   assert.equal(await page.evaluate(key=>localStorage.getItem(key),PORCH_TO_HE_KEY),privateClay)
   assert.equal(await page.evaluate(key=>localStorage.getItem(key),CORNER_KEY),null)
   assert.equal(await clayStamp(),clayPixels)
   const dimensions=await page.locator('#corner-print-box').evaluate(el=>{const r=el.getBoundingClientRect();return {left:r.left,right:r.right,scroll:el.scrollWidth,client:el.clientWidth,viewport:innerWidth}})
   assert.ok(dimensions.left>=-2&&dimensions.right<=dimensions.viewport+2&&dimensions.scroll<=dimensions.client+2,JSON.stringify(dimensions))
   const day=await stamp(),dayFilter=await page.locator('#corner-print-art').evaluate(el=>getComputedStyle(el).filter)
   await page.locator('.corner-frame').screenshot({path:resolve(out,'dong-ho-porch-day-'+width+'.png'),animations:'disabled'})
   row.place=true
   await page.evaluate(()=>document.documentElement.classList.add('night'))
   await page.waitForFunction(before=>getComputedStyle(document.getElementById('corner-print-art')).filter!==before,dayFilter)
   await page.locator('.corner-frame').screenshot({path:resolve(out,'dong-ho-porch-night-'+width+'.png'),animations:'disabled'})
   assert.equal(await stamp(),day)
   await page.evaluate(()=>document.documentElement.classList.remove('night'))
   await page.waitForFunction(before=>getComputedStyle(document.getElementById('corner-print-art')).filter===before,dayFilter)
   row.theme=true
   await page.reload({waitUntil:'domcontentloaded'})
   await page.locator('#corner-print-art').waitFor({state:'visible'})
   assert.equal(await stamp(),day)
   assert.equal(await page.locator('#corner-print').inputValue(),'saved-10')
   row.reload=true
   // Bản in & tò he đều không có mặt trong mã ghé hoặc SVG bưu thiếp.
   await activate('#corner-share-open')
   const link=await page.locator('#corner-share-link').inputValue()
   assert.ok(link.endsWith('#goc='+encodeCornerShare(defaultCorner(),false)))
   await page.locator('#corner-share-dialog button[aria-label="Đóng"]').click()
   await activate('#corner-card-open')
   const downloaded=page.waitForEvent('download')
   await activate('#corner-card-svg')
   const card=await downloaded,svg=readFileSync(await card.path(),'utf8')
   assert.match(svg,/GH1-/)
   assert.doesNotMatch(svg,/corner-print|corner-tohe|Tên bản in kiểm thử riêng|Tên riêng của bản cá|saved-8|saved-9|saved-10|cb-goc-hoi-dong-ho/)
   await page.locator('#corner-card-dialog button[aria-label="Đóng"]').click()
   row.export=true
   await activate('#corner-visit-open')
   await page.locator('#corner-receive').fill(encodeCornerShare({...defaultCorner(),lamp:'paper'},true))
   await activate('#corner-visit-check')
   assert.equal(await page.locator('#corner-visit-banner').isVisible(),true)
   assert.equal(await page.locator('#corner-print-box').isVisible(),false)
   assert.equal(await page.locator('#corner-print-art').isVisible(),false)
   assert.equal(await page.locator('#corner-print option').count(),0)
   assert.equal(await alpha(),0)
   assert.equal(await page.locator('#corner-tohe-art').isVisible(),false)
   assert.equal(await page.evaluate(key=>localStorage.getItem(key),PORCH_PRINT_KEY_V2),saved)
   await activate('#corner-return')
   assert.equal(await page.locator('#corner-print-art').isVisible(),true)
   assert.equal(await stamp(),day)
   assert.equal(await clayStamp(),clayPixels)
   row.guest=true
   const other=await context.newPage()
   await other.goto(url('goc-hoi-rieng.html'),{waitUntil:'domcontentloaded'})
   await other.evaluate(key=>localStorage.setItem(key,'{"v":2,"works":[]}'),PRINT_KEY)
   await page.locator('#corner-print option[value="snapshot"]').waitFor({state:'attached'})
   assert.equal(await page.locator('#corner-print').inputValue(),'snapshot')
   assert.equal(await stamp(),day)
   await other.close()
   row.detached=true
   await page.locator('#corner-print').selectOption('none')
   await activate('#corner-print-save')
   assert.equal(await page.locator('#corner-print-art').isVisible(),false)
   assert.equal(await alpha(),0)
   assert.deepEqual(JSON.parse(await page.evaluate(key=>localStorage.getItem(key),PORCH_PRINT_KEY_V2)),{v:2,print:null})
   assert.equal(await page.evaluate(key=>localStorage.getItem(key),PORCH_TO_HE_KEY),privateClay)
   await page.reload({waitUntil:'domcontentloaded'})
   await page.locator('#corner-print-box').waitFor({state:'visible'})
   assert.equal(await page.locator('#corner-print-art').isVisible(),false)
   assert.equal(await page.locator('#corner-tohe-art').isVisible(),true)
   assert.deepEqual(errors,[])
   row.remove=true
  }finally{
   result.push(row)
   writeFileSync(resolve(out,'dong-ho-porch-results.json'),JSON.stringify(result,null,2))
   await context.close()
  }
 }
 console.log('Bản in riêng: '+result.length+' kích thước, '+result.reduce((n,r)=>n+['entry','place','theme','reload','guest','export','detached','remove'].filter(k=>r[k]).length,0)+'/32 hành trình.')
}finally{await browser.close()}
