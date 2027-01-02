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
const results=[]
const collection='du-ky-eb08fb8d6049.html'
const savedVideo='BC9Obu5gZUk'
const photoStory={fog:'qua-man-suong',window:'hai-cua-so',moon:'dem-nguyet-thuc'}
const fixtureText='Lời lưu bút kiểm thử cục bộ'
const tinyPng=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGP8//8/AwMDEwMDAwMDAwAkBgMB/DXemwAAAABJRU5ErkJggg==','base64')
function url(path){return new URL(path,base).href}
try{
 for(const [width,height] of [[1280,900],[768,1024],[390,844],[320,740]]){
  const context=await browser.newContext({viewport:{width,height},hasTouch:width<500,reducedMotion:'reduce',colorScheme:'light',serviceWorkers:'block',acceptDownloads:true})
  const requests=[]
  await context.route('**/*',route=>{
   let local=false
   try{local=new URL(route.request().url()).origin===base.origin}catch{}
   if(local)requests.push({url:route.request().url(),method:route.request().method()})
   return local?route.continue():route.abort()
  })
  await context.addInitScript(video=>{
   if(localStorage.getItem('bang-night')===null)localStorage.setItem('bang-night','false')
   localStorage.setItem('cb-motion','off')
   if(localStorage.getItem('cb-watch-'+video)===null)localStorage.setItem('cb-watch-'+video,JSON.stringify({time:12,at:Date.UTC(2026,11,30,12),done:false}))
   window.__editorialClipboard=[]
   Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async value=>window.__editorialClipboard.push(value)}})
  },savedVideo)
  const page=await context.newPage()
  await page.clock.setFixedTime(new Date('2026-12-31T06:00:00Z'))
  page.setDefaultTimeout(10000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const activate=loc=>width<500?loc.tap():loc.click()
  async function fit(selector){
   const dimensions=await page.locator(selector).evaluate(el=>{
    const r=el.getBoundingClientRect()
    return {left:r.left,right:r.right,viewport:innerWidth,scroll:el.scrollWidth,client:el.clientWidth}
   })
   assert.ok(dimensions.left>=-2&&dimensions.right<=dimensions.viewport+2,JSON.stringify({selector,width,...dimensions}))
   assert.ok(dimensions.scroll<=dimensions.client+2,JSON.stringify({selector,width,...dimensions}))
  }
  async function open(path){await page.goto(url(path),{waitUntil:'domcontentloaded'})}
  async function archive(path){await page.waitForURL(url(path))}
  const row={width,height,home:false,story:false,photos:false,contribution:false,discover:false}
  try{
   // Home: existing latest, real-dated agenda, local saved point, generated topic.
   await open('')
   const latest=page.locator('#chuyen-moi')
   await latest.waitFor({state:'visible'})
   assert.match(await latest.locator('.eyebrow').first().textContent(),/Video gần đây nhất · \d{2}\/\d{2}\/\d{4}/)
   assert.equal(await latest.locator('.home-doc-recent a').count(),2)
   await page.locator('#tin-moi').waitFor({state:'visible'})
   assert.match(await page.locator('#tin-moi').textContent(),/Dự kiến · Chuyến đi · 01\/01\/2027/)
   const resume=page.locator('#xem-tiep a[data-story="'+savedVideo+'"]')
   await resume.waitFor({state:'visible'})
   assert.match(await resume.textContent(),/Xem tiếp từ 0:12/)
   assert.match(await page.locator('#xem-tiep').textContent(),/lưu trên thiết bị này/)
   const curated=page.locator('#chu-de a[href="chuyen/'+collection+'"]')
   await curated.waitFor({state:'visible'})
   assert.match(await curated.textContent(),/Những góc nhỏ để thở/)
   assert.equal(await page.locator('#screen').count(),0)
   await fit('#chuyen-moi')
   await fit('#chu-de')
   await latest.screenshot({path:resolve(out,'editorial-home-'+width+'.png'),animations:'disabled'})
   // A real same-origin storage update in another tab clears a finished resume.
   const tab=await context.newPage()
   await tab.goto(url('chuyen/'+collection),{waitUntil:'domcontentloaded'})
   await tab.evaluate(id=>localStorage.setItem('cb-watch-'+id,JSON.stringify({time:12,done:true})),savedVideo)
   await resume.waitFor({state:'detached'})
   await tab.close()
   row.home=true

   // The designed three-click story path, with both actual format labels.
   await open('chuyen-giang-ho.html')
   await activate(page.locator('main a[href="chuyen/du-ky.html"]'))
   await archive('chuyen/du-ky.html')
   const shelf=page.locator('main a[href="'+collection+'"]')
   await shelf.waitFor({state:'visible'})
   assert.match(await shelf.textContent(),/2 video · 1 ký sự · 1 ảnh/)
   await activate(shelf)
   await archive('chuyen/'+collection)
   assert.equal(await page.locator('main h1').textContent(),'Những góc nhỏ để thở')
   assert.match(await page.locator('main .binding').textContent(),/2 video · 1 ký sự · 1 ảnh/)
   await fit('main .binding')
   await page.locator('main .binding').screenshot({path:resolve(out,'editorial-series-'+width+'.png'),animations:'disabled'})
   await activate(page.locator('main a[href="hai-cua-so.html"]'))
   await archive('chuyen/hai-cua-so.html')
   const companion=page.locator('main .companions a[href="'+savedVideo+'.html"]')
   assert.match(await companion.textContent(),/Video.*Một buổi tối bình thường/s)
   await activate(companion)
   await archive('chuyen/'+savedVideo+'.html')
   assert.match(await page.locator('main .companions').textContent(),/Ảnh cùng chủ đề/)
   assert.doesNotMatch(await page.locator('main .companions').textContent(),/Ảnh hậu trường/)
   assert.equal(await page.locator('#screen').count(),0)
   row.story=true

   // Gallery: first six retained; actual same-photo links and missing metadata.
   await open('nhat-ky-anh.html')
   await page.locator('.grid button').first().waitFor({state:'visible'})
   assert.equal(await page.locator('.grid button').count(),6)
   assert.ok((await page.locator('.grid .journal-photo-caption').first().textContent()).trim())
   await activate(page.locator('[data-filter="day"]'))
   assert.equal(await page.locator('[data-filter="day"]').getAttribute('aria-pressed'),'true')
   await activate(page.locator('[data-filter="all"]'))
   assert.equal(await page.locator('.grid button').count(),6)
   await activate(page.locator('#more'))
   const fog=page.locator('.grid button').filter({has:page.locator('img[data-photo="fog"]')})
   await activate(fog)
   await page.locator('#photo-viewer[open]').waitFor({state:'visible'})
   assert.match(await page.locator('#photo-context-meta').textContent(),/Ngày chụp: 19\/10\/2026/)
   assert.match(await page.locator('#camera').textContent(),/Thiết bị: iPhone 16/)
   const related=page.locator('#photo-context-related a[href="bai-viet.html?id='+photoStory.fog+'"]')
   await related.waitFor({state:'visible'})
   await fit('#photo-context-related')
   await page.locator('#photo-viewer').screenshot({path:resolve(out,'editorial-gallery-'+width+'.png'),animations:'disabled'})
   await activate(related)
   await archive('chuyen/'+photoStory.fog+'.html')
   await page.goBack()
   await page.waitForURL(url('nhat-ky-anh.html'))
   // Existing direct links from collection volumes open the exact picture.
   for(const photo of ['window','moon','stream']){
    await open('nhat-ky-anh.html?anh='+photo)
    await page.locator('#photo-viewer[open] img[data-photo="'+photo+'"]').waitFor({state:'visible'})
    if(photo==='stream'){
     assert.equal(await page.locator('#camera').isVisible(),false)
     assert.doesNotMatch(await page.locator('#photo-context-meta').textContent(),/Ngày chụp/)
     assert.equal(await page.locator('#photo-context-related').isVisible(),false)
    }else await page.locator('#photo-context-related a[href="bai-viet.html?id='+photoStory[photo]+'"]').waitFor({state:'visible'})
    await activate(page.locator('#photo-viewer .close'))
    await page.locator('#photo-viewer').waitFor({state:'hidden'})
   }
   row.photos=true

   // Community: direct entry, explicit anonymous local draft and separate
   // permission-to-contact, no actual clipboard or external send.
   await open('hoi-quan.html')
   const guestLink=page.locator('main a[href="gop-chuyen.html#luu-but"]')
   assert.equal(await page.locator('main a[href="gop-chuyen.html#soan-thiep"]').count(),1)
   assert.equal(await page.locator('main a[href="gop-chuyen.html#bang-huu"]').count(),1)
   await activate(guestLink)
   await archive('gop-chuyen.html#luu-but')
   const guest=page.locator('#guest')
   const words=guest.locator('textarea[name="words"]')
   await words.waitFor({state:'visible'})
   await page.waitForFunction(()=>!document.getElementById('guest-fields').disabled)
   assert.equal(await guest.locator('[name="purpose"][value="private"]').isChecked(),true)
   await words.fill(fixtureText)
   assert.equal(await page.locator('#guest-preview').textContent(),fixtureText)
   await activate(page.locator('#keep-note'))
   assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('bang-guest-draft'))),{by:'',words:fixtureText})
   await activate(page.locator('#copy-guest'))
   await page.waitForFunction(()=>window.__editorialClipboard.length===1)
   assert.match((await page.evaluate(()=>window.__editorialClipboard))[0],/không đăng công khai/)
   await guest.locator('[name="purpose"][value="ask"]').check()
   await activate(page.locator('#copy-guest'))
   await page.waitForFunction(()=>window.__editorialClipboard.length===2)
   assert.match((await page.evaluate(()=>window.__editorialClipboard))[1],/phiên bản cuối.*xác nhận riêng/)
   await fit('#luu-but')
   await page.locator('#guest').screenshot({path:resolve(out,'editorial-guest-'+width+'.png'),animations:'disabled'})
   await page.reload({waitUntil:'domcontentloaded'})
   await page.waitForFunction(()=>!document.getElementById('guest-fields').disabled)
   assert.equal(await words.inputValue(),fixtureText)
   assert.equal(await guest.locator('[name="purpose"][value="private"]').isChecked(),true)
   await activate(page.locator('#forget-note'))
   assert.equal(await page.evaluate(()=>localStorage.getItem('bang-guest-draft')),null)
   assert.equal(await words.inputValue(),fixtureText)
   await page.waitForFunction(()=>document.querySelector('#notes')?.textContent.includes('Chưa có lưu bút nào được đăng.'))
   await page.waitForFunction(()=>document.querySelector('#friends')?.textContent.includes('Chuyện đầu tiên đang chờ người kể.'))
   // Explicit card handoff has its own private default and no hidden send.
   await activate(page.locator('main a[href="#soan-thiep"]').first())
   await page.locator('#file').setInputFiles({name:'fixture.png',mimeType:'image/png',buffer:tinyPng})
   await page.locator('#story').fill(fixtureText)
   await activate(page.locator('.preview details.handoff summary'))
   await page.locator('#copy-card-note:not([disabled])').waitFor({state:'visible'})
   assert.equal(await page.locator('#card-purpose input[value="private"]').isChecked(),true)
   await activate(page.locator('#copy-card-note'))
   await page.waitForFunction(()=>window.__editorialClipboard.length===1)
   assert.match((await page.evaluate(()=>window.__editorialClipboard))[0],/không đăng công khai/)
   assert.equal(requests.filter(r=>!['GET','HEAD'].includes(r.method)).length,0,'Editorial journey made a write request')
   assert.deepEqual(errors,[],'Editorial journey page errors')
   row.contribution=true
   // Tìm chuyện: discovery first, finite pagination, Vietnamese accent-insensitive search and exact photo link.
   await open('');
   await activate(page.locator('.travel-links a[href="tim-kiem.html"]'))
   await archive('tim-kiem.html')
   const cards=page.locator('#results .discover-card')
   await cards.first().waitFor({state:'visible'})
   const publicIndex=await page.evaluate(()=>fetch('data/tim-chuyen.json').then(r=>r.json()))
   assert.ok(publicIndex.length>=52 && publicIndex.every(x=>['post','video','photo'].includes(x.type)))
   assert.equal(await cards.count(),6)
   assert.equal((await cards.evaluateAll(rows=>new Set(rows.map(x=>x.dataset.kind)).size)),3)
   await fit('.discover-form');await fit('#results')
   await page.locator('.discover').screenshot({path:resolve(out,'editorial-discover-'+width+'.png'),animations:'disabled'})
   await activate(page.locator('#search-more'))
   assert.equal(await cards.count(),Math.min(15,publicIndex.length))
   await page.locator('#discover-q').fill('nguyet thuc')
   await page.locator('#search-format').selectOption('photo')
   await page.locator('#results .discover-card[data-kind="photo"][data-id="moon"]').waitFor({state:'visible'})
   assert.ok((await cards.evaluateAll(rows=>rows.every(r=>r.dataset.kind==='photo'))))
   assert.match(await page.locator('[data-id="moon"] h3').textContent(),/Nguyệt thực/)
   assert.match(await page.locator('[data-id="moon"] .discover-meta').textContent(),/Khớp tiêu đề/)
   await activate(page.locator('[data-id="moon"] h3 a'))
   await page.waitForURL(url('nhat-ky-anh.html?anh=moon'))
   await page.locator('#photo-viewer[open] img[data-photo="moon"]').waitFor({state:'visible'})
   await page.goBack()
   await page.waitForFunction(()=>document.getElementById('discover-q')?.value==='nguyet thuc'&&document.getElementById('search-format')?.value==='photo')
   assert.equal(await page.locator('#discover-q').inputValue(),'nguyet thuc')
   assert.equal(await page.locator('#search-format').inputValue(),'photo')
   await activate(page.locator('#search-reset'))
   await page.locator('#search-topic').selectOption('bau troi')
   await page.locator('#results .discover-card[data-kind="photo"]').first().waitFor({state:'visible'})
   assert.ok((await cards.evaluateAll(rows=>rows.every(r=>r.dataset.kind==='photo'))))
   await page.locator('#discover-q').fill('zzzz-khong-co-chuyen')
   assert.match(await page.locator('#found').textContent(),/Chưa có nội dung phù hợp/)
   assert.equal(await cards.count(),0)
   await activate(page.locator('#search-reset'))
   assert.equal(await cards.count(),6)
   const route=page.locator('#village-route'),routeLink=route.getByRole('link')
   const query=page.locator('#discover-q')
   assert.equal(await route.isVisible(),false)
   const corpus=require('../../assets/js/tim-kiem.js')
   const editorial=corpus.validIndex(publicIndex)
   for(const term of ['Đông Hồ','dong ho','đồng hồ','tò he','một sắc đỏ','cửa sổ']){
    await query.fill(term)
    const expected=corpus.find(editorial,{query:term})
    assert.equal(await cards.count(),Math.min(9,expected.length),term)
    assert.deepEqual(await cards.evaluateAll(rows=>rows.map(r=>r.dataset.kind+':'+r.dataset.id)),expected.slice(0,9).map(r=>r.item.type+':'+r.item.id),term)
    const direct=corpus.villageRoute(term)
    assert.equal(await route.isVisible(),Boolean(direct),term)
    if(direct){
     assert.equal(await routeLink.getAttribute('href'),direct.href)
     assert.match(await route.textContent(),/ngoài danh sách video, ký sự và ảnh/)
     await fit('#village-route')
     const box=await routeLink.boundingBox();assert.ok(box&&box.height>=44)
     if(expected.length)assert.match(await page.locator('#found').textContent(),new RegExp('Tìm thấy '+expected.length+' nội dung biên tập'))
    }
    if(term==='đồng hồ'||term==='dong ho')assert.equal(await page.locator('[data-id="master-cube-2026"]').count(),1)
    if(term==='cửa sổ'){
     assert.equal(await page.locator('[data-id="window"] h3 a').getAttribute('href'),'nhat-ky-anh.html?anh=window')
     assert.equal(await page.locator('[data-id="hai-cua-so"] h3 a').getAttribute('href'),'chuyen/hai-cua-so.html')
    }
   }
   await query.fill('Đông Hồ')
   await page.locator('#search-format').selectOption('photo')
   assert.equal(await route.isVisible(),false)
   await page.locator('#search-format').selectOption('all')
   assert.equal(await route.isVisible(),true)
   await page.locator('#search-topic').selectOption('rubik')
   assert.equal(await route.isVisible(),false)
   await page.locator('#search-topic').selectOption('')
   for(const [term,target,title] of [['Đông Hồ','phuong-in-dong-ho.html','Phường in Đông Hồ'],['tò he','ganh-to-he.html','Gánh tò he'],['một sắc đỏ','hoi-lang.html#sac-do','Hội làng']]){
    await open('tim-kiem.html?'+new URLSearchParams({q:term}))
    await routeLink.waitFor({state:'visible'})
    if(width<500)await routeLink.tap()
    else{await page.locator('#search-reset').focus();await page.keyboard.press('Tab');assert.equal(await routeLink.evaluate(a=>a===document.activeElement&&a.matches(':focus-visible')),true);await page.keyboard.press('Enter')}
    await archive(target)
    assert.equal(await page.locator('main h1').textContent(),title)
    if(term==='một sắc đỏ'){
     const exhibit=page.locator('#sac-do'),summary=exhibit.locator('summary')
     assert.equal(await exhibit.evaluate(d=>d.open),false)
     await activate(summary)
     assert.equal(await exhibit.evaluate(d=>d.open),true)
    }
   }
   await open('tim-kiem.html')
   await page.locator('#results .discover-card').first().waitFor({state:'visible'})
   assert.equal(await route.isVisible(),false)
   assert.equal(await page.locator('.discover-other a[href="hoi-lang.html"]').count(),1)
   await activate(page.locator('.discover-other a[href="hoi-lang.html"]'))
   await archive('hoi-lang.html')
   row.villageSearch=true
   assert.equal(await page.locator('#screen').count(),0)
   assert.deepEqual(errors,[],'Discovery journey page errors')
   row.discover=true

  }catch(e){row.error=e.stack||String(e);process.exitCode=1}
  finally{results.push(row);await context.close()}
 }
 const noJS=await browser.newContext({viewport:{width:320,height:740},javaScriptEnabled:false,hasTouch:true,reducedMotion:'reduce',serviceWorkers:'block'})
 await noJS.route('**/*',route=>new URL(route.request().url()).origin===base.origin?route.continue():route.abort())
 const noJSPage=await noJS.newPage()
 try{
  await noJSPage.goto(url('tim-kiem.html'))
  const staticLink=noJSPage.locator('.discover-other a[href="hoi-lang.html"]')
  assert.equal(await staticLink.isVisible(),true)
  await staticLink.tap();await noJSPage.waitForURL(url('hoi-lang.html'))
  assert.equal(await noJSPage.locator('main h1').textContent(),'Hội làng')
  results.push({width:320,javaScriptEnabled:false,staticVillageLink:true})
 }finally{await noJS.close()}
}finally{
 await browser.close()
 writeFileSync(resolve(out,'editorial-results.json'),JSON.stringify(results,null,2)+'\n')
}
console.log(JSON.stringify(results,null,2))
