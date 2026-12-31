import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {CORNER_KEY,SAMPLE_KITE,defaultCorner,encodeCornerShare} from '../../assets/js/goc-hoi-rieng.js'
import {STORAGE_KEY,defaultKite,encodeKiteDesign} from '../../assets/js/xuong-dieu.js'
const base=new URL(process.env.BASE_URL||'http://127.0.0.1:8787')
assert.ok(['127.0.0.1','[::1]','localhost'].includes(base.hostname)&&base.protocol==='http:'&&!base.username&&!base.password&&base.pathname==='/','Loopback QA only')
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright')
const browser=await chromium.launch({headless:true})
const out=resolve(process.env.ARTIFACT_DIR||'_qa-browser-results')
mkdirSync(out,{recursive:true})
const results=[]
const kite={...defaultKite(),id:'dieu-1',name:'Diều kiểm thử',shape:'swallow',primary:'jade',secondary:'indigo',pattern:'sun',tail:'ribbon'}
const kiteCode=encodeKiteDesign(kite),shelf=JSON.stringify({v:1,kites:[kite],selectedId:kite.id})
const url=path=>new URL(path,base).href
try{
 for(const [width,height] of [[1280,900],[768,1024],[390,844],[320,740]]){
  const context=await browser.newContext({viewport:{width,height},hasTouch:width<500,reducedMotion:'reduce',colorScheme:'light',serviceWorkers:'block',acceptDownloads:true})
  await context.grantPermissions(['clipboard-read','clipboard-write'],{origin:base.origin})
  await context.route('**/*',route=>new URL(route.request().url()).origin===base.origin?route.continue():route.abort())
  await context.addInitScript(({key,shelf})=>{
   localStorage.setItem('bang-night','false')
   localStorage.setItem('cb-motion','off')
   if(localStorage.getItem(key)===null&&!sessionStorage.getItem('corner-fixture-initialized'))localStorage.setItem(key,shelf)
   sessionStorage.setItem('corner-fixture-initialized','yes')
  },{key:STORAGE_KEY,shelf})
  const page=await context.newPage()
  page.setDefaultTimeout(10000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const activate=selector=>width<500?page.locator(selector).tap():page.locator(selector).click()
  async function fit(selector){
   const dimensions=await page.locator(selector).evaluate(el=>{const r=el.getBoundingClientRect();return {left:r.left,right:r.right,scroll:el.scrollWidth,client:el.clientWidth,viewport:innerWidth}})
   assert.ok(dimensions.left>=-2&&dimensions.right<=dimensions.viewport+2,JSON.stringify({selector,width,...dimensions}))
   assert.ok(dimensions.scroll<=dimensions.client+2,JSON.stringify({selector,width,...dimensions}))
  }
  const row={width,height,entry:false,preview:false,persist:false,readOnly:false,restore:false,conflict:false,dark:false}
  try{
   await page.goto(url('hoi-lang.html'),{waitUntil:'domcontentloaded'})
   const entry=page.locator('.diem-hoi[href="goc-hoi-rieng.html"]')
   await entry.waitFor({state:'visible'})
   assert.equal(await entry.count(),1)
   await activate('.diem-hoi[href="goc-hoi-rieng.html"]')
   await page.waitForURL(url('goc-hoi-rieng.html'))
   await page.locator('#corner-kite option[value="'+kiteCode+'"]').waitFor({state:'attached'})
   assert.match(await page.locator('#corner-kite option[value="'+kiteCode+'"]').textContent(),/Diều kiểm thử/)
   row.entry=true
   await fit('.corner-frame');await fit('.corner-controls');await fit('.corner-actions')
   assert.equal(await page.locator('#corner-kite').inputValue(),SAMPLE_KITE)
   assert.equal(await page.locator('#corner-kite-mount').isVisible(),true)
   assert.equal(await page.locator('#corner-kite-art path').count()>0,true)
   const decodedArtwork=await page.locator('#corner-scene image').evaluateAll(async nodes=>{
    const list=await Promise.all(nodes.map(async n=>{const image=new Image();image.src=n.getAttribute('href');await image.decode();return [image.naturalWidth,image.naturalHeight,n.getAttribute('href')]}))
    return list
   })
   assert.ok(decodedArtwork.length>=12&&decodedArtwork.every(([w,h])=>w>0&&h>0),'Every painted furnishing must decode')
   const oldThread=await page.locator('#corner-kite-thread').getAttribute('d')
   await page.locator('#corner-kite').selectOption(kiteCode)
   assert.ok((await page.locator('#corner-kite-thread').getAttribute('d')).startsWith('M118 10Q'))
   assert.notEqual(await page.locator('#corner-kite-thread').getAttribute('d'),oldThread)
   await page.locator('#corner-lamp').selectOption('paper')
   await page.locator('#corner-mat').selectOption('indigo')
   await page.locator('#corner-furniture').selectOption('flowers')
   assert.equal(await page.locator('[data-corner-lamp="paper"]').isVisible(),true)
   assert.equal(await page.locator('[data-corner-lamp="bamboo"]').isVisible(),false)
   assert.equal(await page.locator('[data-corner-furniture="flowers"]').isVisible(),true)
   assert.equal(await page.locator('#corner-mat-indigo').isVisible(),true)
   assert.equal(await page.locator('#corner-mat-natural').isVisible(),false)
   assert.match(await page.locator('#corner-caption').textContent(),/Đèn giấy đỏ · Chiếu chàm · Bình hoa/)
   assert.equal(await page.evaluate(key=>localStorage.getItem(key),CORNER_KEY),null)
   assert.match(await page.locator('#corner-status').textContent(),/chưa lưu/)
   await page.locator('.corner-frame').screenshot({path:resolve(out,'corner-preview-'+width+'.png'),animations:'disabled'})
   row.preview=true
   await activate('#corner-save')
   assert.match(await page.locator('#corner-status').textContent(),/Đã lưu/)
   await page.reload({waitUntil:'domcontentloaded'})
   await page.waitForFunction(()=>document.querySelector('#corner-status')?.textContent.includes('Đã mở bố cục'))
   assert.equal(await page.locator('#corner-kite').inputValue(),kiteCode)
   assert.equal(await page.locator('#corner-lamp').inputValue(),'paper')
   assert.equal(await page.locator('#corner-mat').inputValue(),'indigo')
   assert.equal(await page.locator('#corner-furniture').inputValue(),'flowers')
   assert.equal(await page.evaluate(key=>localStorage.getItem(key),STORAGE_KEY),shelf)
   assert.doesNotMatch(await page.evaluate(key=>localStorage.getItem(key),CORNER_KEY),/Diều kiểm thử|dieu-1/)
   row.persist=true
   // Use a real same-origin tab to edit/delete the workshop copy without affecting the hanging design.
   const tab=await context.newPage()
   await tab.goto(url('goc-hoi-rieng.html'),{waitUntil:'domcontentloaded'})
   await tab.evaluate(key=>localStorage.setItem(key,'{"v":1,"kites":[],"selectedId":null}'),STORAGE_KEY)
   await page.locator('#corner-kite option[value="'+kiteCode+'"]').waitFor({state:'attached'})
   await page.waitForFunction(code=>document.querySelector('#corner-kite option[value="'+code+'"]')?.textContent.includes('không còn trong giỏ'),kiteCode)
   assert.equal(await page.locator('#corner-kite').inputValue(),kiteCode)
   assert.equal(await page.locator('#corner-kite-art path').count()>0,true)
   row.readOnly=true
   await activate('#corner-default')
   assert.equal(await page.locator('#corner-kite').inputValue(),SAMPLE_KITE)
   await activate('#corner-undo')
   assert.equal(await page.locator('#corner-kite').inputValue(),kiteCode)
   await page.locator('#corner-kite').selectOption('')
   assert.equal(await page.locator('#corner-kite-mount').isVisible(),false)
   await page.locator('#corner-lamp').selectOption('none')
   await page.locator('#corner-furniture').selectOption('none')
   assert.equal(await page.locator('[data-corner-lamp]:visible').count(),0)
   assert.equal(await page.locator('[data-corner-furniture]:visible').count(),0)
   row.restore=true
   // Unsaved work must never overwrite a layout written by another tab.
   await tab.locator('#corner-mat').selectOption('brick')
   await tab.locator('#corner-save').click()
   await page.waitForFunction(()=>document.querySelector('#corner-status')?.textContent.includes('tab khác'))
   assert.equal(await page.locator('#corner-save').isDisabled(),true)
   assert.equal(await page.locator('#corner-kite').inputValue(),'')
   await activate('#corner-undo')
   assert.equal(await page.locator('#corner-mat').inputValue(),'brick')
   row.conflict=true
   await tab.close()
   // Explicitly switch CSS theme to inspect the same layout in the night illustration.
   await page.evaluate(()=>document.documentElement.classList.add('night'))
   assert.equal(await page.locator('.corner-night-view').isVisible(),true)
   assert.equal(await page.locator('.corner-day-view').isVisible(),false)
   await page.locator('.corner-frame').screenshot({path:resolve(out,'corner-night-'+width+'.png'),animations:'disabled'})
   row.dark=true
   // Manual visit and direct link never write the original corner or workshop storage.
   const beforeShare=await page.evaluate(key=>localStorage.getItem(key),CORNER_KEY)
   const beforeKite=await page.evaluate(key=>localStorage.getItem(key),STORAGE_KEY)
   await page.locator('#corner-lamp').selectOption('oil')
   await activate('#corner-share-open')
   await fit('#corner-share-dialog')
   const ownLink=await page.locator('#corner-share-link').inputValue()
   assert.match(ownLink,/#goc=GH1-/)
   await activate('#corner-copy-link')
   assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),ownLink)
   await page.locator('#corner-share-dialog button[aria-label="Đóng"]').click()
   const friendLayout={...defaultCorner(),lamp:'paper',mat:'natural',furniture:'flowers',kite:''}
   const friendCode=encodeCornerShare(friendLayout,false)
   const friendLink=url('goc-hoi-rieng.html')+'#goc='+friendCode
   await activate('#corner-visit-open');await fit('#corner-visit-dialog')
   await page.locator('#corner-receive').fill('GH1-invalid')
   await activate('#corner-visit-check')
   assert.match(await page.locator('#corner-visit-status').textContent(),/không hợp lệ/)
   await page.locator('#corner-receive').fill(friendLink)
   await activate('#corner-visit-check')
   assert.equal(await page.locator('#corner-visit-banner').isVisible(),true)
   assert.equal(await page.locator('#corner-kite').isDisabled(),true)
   assert.equal(await page.locator('.corner-day-view').isVisible(),true)
   assert.equal(await page.locator('[data-corner-lamp="paper"]').isVisible(),true)
   assert.equal(await page.evaluate(key=>localStorage.getItem(key),CORNER_KEY),beforeShare)
   await activate('#corner-return')
   assert.equal(await page.locator('#corner-lamp').inputValue(),'oil')
   assert.equal(await page.locator('.corner-night-view').isVisible(),true)
   assert.equal(await page.evaluate(key=>localStorage.getItem(key),CORNER_KEY),beforeShare)
   row.visit=true
   const guest=await context.newPage();guest.setDefaultTimeout(10000)
   await guest.goto(friendLink,{waitUntil:'domcontentloaded'})
   await guest.locator('#corner-visit-banner').waitFor()
   assert.equal(await guest.locator('[data-corner-furniture="flowers"]').isVisible(),true)
   assert.equal(await guest.locator('#corner-kite-mount').isVisible(),false)
   // Export snapshot exactly as shown; code embeds no identifying data or external resources.
   await guest.locator('#corner-card-open').click()
   let downloaded=guest.waitForEvent('download')
   await guest.locator('#corner-card-svg').click()
   const svg=await downloaded, content=readFileSync(await svg.path(),'utf8')
   assert.equal(svg.suggestedFilename(),'buu-thiep-goc-hien.svg')
   assert.ok(content.includes(friendCode)&&content.includes('data:image/webp;base64,'))
   assert.ok(!content.includes('Diều kiểm thử')&&!content.includes('dieu-1')&&!content.includes('href="assets/'))
   await guest.waitForFunction(()=>!document.getElementById('corner-card-png').disabled)
   if(width===1280||width===390){
    downloaded=guest.waitForEvent('download')
    await guest.locator('#corner-card-png').click()
    const png=await downloaded,pixels=readFileSync(await png.path())
    assert.equal(png.suggestedFilename(),'buu-thiep-goc-hien.png')
    assert.deepEqual([...pixels.subarray(0,8)],[137,80,78,71,13,10,26,10])
    assert.equal(pixels.readUInt32BE(16),1200);assert.equal(pixels.readUInt32BE(20),960)
    await png.saveAs(resolve(out,'corner-postcard-'+width+'.png'))
   }
   await guest.locator('#corner-card-dialog button[aria-label="Đóng"]').click()
   assert.equal(await guest.evaluate(key=>localStorage.getItem(key),CORNER_KEY),beforeShare)
   assert.equal(await guest.evaluate(key=>localStorage.getItem(key),STORAGE_KEY),beforeKite)
   await guest.locator('#corner-remix').click()
   assert.equal(await guest.locator('#corner-visit-banner').isVisible(),false)
   assert.equal(await guest.locator('#corner-furniture').inputValue(),'flowers')
   assert.equal(await guest.evaluate(key=>localStorage.getItem(key),CORNER_KEY),beforeShare)
   await guest.close()
   row.postcard=true
   assert.deepEqual(errors,[])
  }finally{
   results.push(row)
   writeFileSync(resolve(out,'corner-results.json'),JSON.stringify(results,null,2))
   await context.close()
  }
 }
 console.log('Góc riêng: '+results.length+' kích thước, '+results.reduce((n,r)=>n+['entry','preview','persist','readOnly','restore','conflict','dark','visit','postcard'].filter(k=>r[k]).length,0)+'/36 hành trình.')
}finally{await browser.close()}
