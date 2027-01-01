// Chuyển động mới của Hội làng: chạy thật, không lỗi, không tràn ngang, để lại ảnh xem.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'

const base=new URL(process.env.BASE_URL||'http://127.0.0.1:8787')
assert.ok(['127.0.0.1','[::1]','localhost'].includes(base.hostname)&&base.protocol==='http:'&&base.pathname==='/','Loopback QA only')
const require=createRequire(import.meta.url)
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright')
const out=resolve(process.env.ARTIFACT_DIR||'_qa-browser-results')
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({headless:true})
const failures=[],done=[]
try{
 for(const [width,height] of [[1280,900],[390,844]]){
  const context=await browser.newContext({viewport:{width,height},hasTouch:width<500,reducedMotion:'no-preference',serviceWorkers:'block'})
  await context.route('**/*',route=>new URL(route.request().url()).origin===base.origin?route.continue():route.abort())
  const page=await context.newPage()
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const shot=name=>page.screenshot({path:resolve(out,'motion-'+name+'-'+width+'.png')})
  const open=async name=>{
   await page.goto(new URL(name+'.html',base).href,{waitUntil:'load'})
   await page.waitForTimeout(700)
  }
  const fit=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Tràn ngang ở '+page.url())
  const step=async(name,run)=>{
   try{await run();await fit();done.push(name+' '+width)}
   catch(e){failures.push(name+' '+width+': '+e.message);await shot('loi-'+name)}
  }

  await step('hoi-lang',async()=>{
   await open('hoi-lang')
   await shot('hoi-lang')
   if(width>500){
    await page.locator('.diem-hoi[href="o-an-quan.html"]').hover()
    await page.locator('.the-diem.bat').waitFor()
    await page.waitForTimeout(350)
    await shot('the-gioi-thieu')
   }
   await page.locator('#boc-tham').click()
   await page.waitForTimeout(400)
   await shot('dang-boc')
   await page.locator('#la-tham').waitFor({state:'visible'})
   await page.waitForTimeout(500)
   await shot('boc-xong')
   await page.locator('.loc-loi button',{hasText:'Đua kỷ lục'}).click()
   await page.locator('.loc-loi').scrollIntoViewIfNeeded()
   await page.waitForTimeout(700)
   assert.equal(await page.locator('.nhom-loi-ghe section:visible').count(),1)
   await shot('loc')
   await page.locator('.loc-loi button',{hasText:'Tất cả'}).click()
   await page.locator('.loi-ghe-lang').screenshot({path:resolve(out,'motion-loi-ghe-'+width+'.png'),animations:'disabled'})
  })

  await step('nhay-sap',async()=>{
   await open('nhay-sap')
   await page.locator('#choi').click()
   await page.waitForTimeout(200)
   await shot('dem-nguoc')
   await page.locator('.dem-nguoc').waitFor({state:'hidden'})
   // Không bấm gì: ba nhịp là hết ván.
   await page.locator('#man').waitFor({state:'visible',timeout:15000})
   await page.waitForTimeout(900)
   assert.match(await page.locator('#man-ten').textContent(),/^0 điểm$/)
   await shot('ket-van')
  })

  await step('bau-cua',async()=>{
   await open('bau-cua')
   for(const i of [0,1,2,3,4,5])await page.locator('#mat button').nth(i).click()
   await page.locator('#lac').click()
   await page.waitForTimeout(300)
   await shot('hot-lan')
   await page.waitForFunction(()=>!document.querySelector('#moi').disabled)
   await page.waitForTimeout(200)
   assert.equal(await page.locator('#dia i.hinh').count(),3)
   await shot('hot-dung')
  })

  await step('o-an-quan',async()=>{
   await open('o-an-quan')
   const cell=page.locator('#ban-co button.dan:enabled').first()
   await cell.click()
   await page.locator('#phai').click()
   await page.waitForTimeout(330)
   await shot('soi-bay')
   await page.waitForTimeout(5000)
   assert.equal(await page.locator('.soi-bay').count(),0)
   await shot('sau-luot')
  })

  await step('co-tuong',async()=>{
   await open('co-tuong')
   await shot('co-tuong')
  })

  if(errors.length)failures.push('Lỗi trang '+width+': '+errors.join(' | '))
  await context.close()
 }
}finally{await browser.close()}
writeFileSync(resolve(out,'motion.json'),JSON.stringify({done,failures},null,1))
console.log(done.join('\n'))
assert.deepEqual(failures,[])
