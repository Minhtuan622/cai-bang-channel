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
const id='8bd7e974-a97c-4ef2-8a9f-6d934d319914'
const title='Ảnh thử nghiệm tìm kiếm · vệt mây giấy'
const rows=[]
try{
 for(const [width,height] of [[1280,900],[390,844]]){
  const mobile=width<500
  const context=await browser.newContext({viewport:{width,height},hasTouch:mobile,reducedMotion:'reduce',serviceWorkers:'block'})
  await context.route('**/*',route=>{
   let local=false
   try{local=new URL(route.request().url()).origin===base.origin}catch{}
   return local?route.continue():route.abort()
  })
  const page=await context.newPage()
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(new URL('tim-kiem.html',base).href)
  await page.locator('#search-format option[value="photo"]').waitFor({state:'attached'})
  const index=await page.request.get(new URL('data/tim-chuyen.json',base).href)
  assert.ok(index.ok())
  const photos=(await index.json()).filter(x=>x.type==='photo')
  assert.ok(photos.length>=29&&photos.some(x=>x.id===id))
  await page.waitForFunction(count=>document.querySelector('#search-format option[value="photo"]').textContent==='Ảnh · '+count,photos.length)
  await page.locator('#search-format').selectOption('photo')
  await page.locator('#search-topic').selectOption('bau troi')
  await page.locator('#search [name=q]').fill('vet may giay')
  const card=page.locator('.discover-card[data-id="'+id+'"]')
  await card.waitFor()
  assert.equal(await page.locator('.discover-card').count(),1)
  assert.match(await card.textContent(),/Bầu trời/)
  assert.equal(await card.locator('h3').textContent(),title)
  const image=card.locator('img')
  await image.scrollIntoViewIfNeeded()
  await page.waitForFunction(el=>el.complete&&el.naturalWidth>0,await image.elementHandle())
  const src=await image.getAttribute('src')
  assert.match(src,/^assets\/img\/tai-len\/[0-9a-f]{16}\.jpg$/)
  const link=card.locator('h3 a')
  assert.equal(await link.getAttribute('href'),'nhat-ky-anh.html?anh='+id)
  await card.screenshot({path:resolve(out,'photo-search-'+width+'.png')})
  await (mobile?link.tap():link.click())
  await page.waitForURL(new URL('nhat-ky-anh.html?anh='+id,base).href)
  const modal=page.locator('#photo-viewer[open]')
  await modal.waitFor({state:'visible'})
  assert.equal(await modal.locator('h3').textContent(),title)
  const photo=modal.locator('figure img')
  await page.waitForFunction(el=>el.complete&&el.naturalWidth>0,await photo.elementHandle())
  assert.equal(await photo.getAttribute('src'),src)
  assert.match(await modal.locator('#photo-context-meta').textContent(),/Bầu trời.*14\/03\/2026/s)
  assert.match(await modal.locator('figcaption p').textContent(),/Một ảnh kiểm thử biên tập/)
  await modal.screenshot({path:resolve(out,'photo-search-gallery-'+width+'.png')})
  assert.deepEqual(errors,[])
  rows.push({width,height,id,search:true,exactGallery:true,loadedImage:true})
  await context.close()
 }
}finally{
 await browser.close()
 writeFileSync(resolve(out,'photo-search-results.json'),JSON.stringify(rows,null,2))
}
console.log('Synthetic editor photo: search, filter, original image and exact gallery deep link at '+rows.length+' widths.')
