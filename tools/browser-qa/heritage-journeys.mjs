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
const games=['co-tuong','co-ganh','o-an-quan','bau-cua','danh-dao','nem-con']
const fixture='Ký ức kiểm thử: một viên sỏi trên chiếu.'
const scenarios=[
 ...games.map(id=>({id,width:1280,height:900})),
 ...[[768,1024],[390,844],[320,740]].map(([width,height])=>({id:'o-an-quan',width,height})),
 {id:'co-ganh',width:320,height:740,blocked:true}
]
async function fit(locator,width){
 let r=await locator.evaluate(el=>{const b=el.getBoundingClientRect();return {left:b.left,right:b.right,scroll:el.scrollWidth,client:el.clientWidth}})
 assert.ok(r.left>=-2&&r.right<=width+2&&r.scroll<=r.client+2,JSON.stringify(r))
}
const gameRecords=page=>page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).filter(k=>/^(cb-hoi-v1-|cb-so-hoi-)/.test(k)).sort().map(k=>[k,localStorage.getItem(k)])))
try{
 for(const s of scenarios){
  const {id,width,height,blocked=false}=s
  const key='cb-ky-uc-v1:'+id,other='cb-ky-uc-v1:'+(id==='co-ganh'?'co-tuong':'co-ganh')
  const row={id,width,height,blocked}
  const context=await browser.newContext({viewport:{width,height},hasTouch:width<500,reducedMotion:'reduce',colorScheme:'light',serviceWorkers:'block'})
  const outside=[]
  await context.route('**/*',route=>{
   let local=false
   try{local=new URL(route.request().url()).origin===base.origin}catch{}
   if(!local)outside.push(route.request().url())
   return local?route.continue():route.abort()
  })
  await context.addInitScript(({key,other,blocked})=>{
   if(location.origin==='null')return
   localStorage.setItem('cb-motion','off')
   localStorage.setItem('bang-night','false')
   localStorage.setItem('bang-weather','rain')
   localStorage.setItem(other,'Ghi chú khác · QA')
   window.__heritageClipboard=[]
   Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>{
    if(blocked)throw new DOMException('Synthetic clipboard denial','NotAllowedError')
    window.__heritageClipboard.push(text)
   }}})
   if(blocked){
    const set=Storage.prototype.setItem
    Storage.prototype.setItem=function(k,v){if(this===localStorage&&k===key)throw new DOMException('Synthetic storage denial','QuotaExceededError');return set.call(this,k,v)}
   }
  },{key,other,blocked})
  const page=await context.newPage()
  await page.clock.setFixedTime(new Date('2026-06-03T08:05:00Z'))
  page.setDefaultTimeout(10000)
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  const activate=loc=>width<500?loc.tap():loc.click()
  const opener=page.locator('.tien-ich-hoi button[aria-haspopup="dialog"]').filter({hasText:/^Gặp /})
  const modal=page.locator('dialog.chuyen-hoi')
  const card=modal.locator('.ky-uc')
  const note=card.locator('#ky-uc-note')
  const status=card.locator('.ky-uc-status')
  const save=card.getByRole('button',{name:'Lưu trên máy'})
  const memory=()=>page.evaluate(key=>localStorage.getItem(key),key)
  async function openHost(){
   await opener.waitFor({state:'visible'})
   await activate(opener)
   await modal.waitFor({state:'visible'})
   await card.waitFor({state:'visible'})
  }
  let expectedAfterReload=fixture
  try{
   await page.goto(new URL(id+'.html',base).href,{waitUntil:'domcontentloaded'})
   await openHost()
   assert.equal(await card.count(),1)
   const baseline=await gameRecords(page)
   const sourceLinks=await card.locator('.ky-uc-nguon a').evaluateAll(links=>links.map(a=>({href:a.href,rel:a.rel,target:a.target})))
   assert.ok(sourceLinks.length>=1&&sourceLinks.every(l=>l.href.startsWith('https://')&&l.rel==='noopener noreferrer'&&l.target==='_blank'))
   await fit(modal,width)
   await fit(card,width)
   if(id==='o-an-quan')assert.match(await card.textContent(),/mười viên sỏi.*năm dân/s)
   if(id==='bau-cua')assert.match(await card.textContent(),/không đổi tiền hay nhận thưởng/)
   assert.equal(await note.isVisible(),false)
   await activate(card.locator('summary'))
   await note.waitFor({state:'visible'})
   await note.fill(fixture)
   assert.equal(await memory(),null)
   assert.match(await status.textContent(),/Chưa lưu/)
   await fit(note,width)
   assert.equal(await save.isEnabled(),true)
   await activate(save)
   if(blocked){
    assert.equal(await memory(),null)
    assert.match(await status.textContent(),/Không lưu được/)
    await activate(card.getByRole('button',{name:'Chép nội dung'}))
    await page.waitForFunction(()=>document.querySelector('.ky-uc-status').textContent.includes('Đã chọn nội dung.'))
    assert.equal(await note.evaluate(el=>el.selectionEnd-el.selectionStart),fixture.length)
    assert.equal(await page.evaluate(()=>window.__heritageClipboard.length),0)
   }else{
    assert.equal(await memory(),fixture)
    assert.match(await status.textContent(),/Đã lưu riêng/)
    await activate(card.getByRole('button',{name:'Chép nội dung'}))
    await page.waitForFunction(()=>window.__heritageClipboard.length===1)
    assert.deepEqual(await page.evaluate(()=>window.__heritageClipboard),[fixture])
   }
   if(id==='o-an-quan')await modal.screenshot({path:resolve(out,'heritage-note-'+width+'.png'),animations:'disabled'})
   assert.deepEqual(await gameRecords(page),baseline)
   assert.ok(sourceLinks.every(link=>!outside.includes(link.href)),'Never contact source during automated preview')
   // Two actual tabs share this game's note but not their working inputs.
   // A stale tab must not overwrite or erase a newer saved note.
   if(id==='o-an-quan'&&width===390&&!blocked){
    const otherTab=await context.newPage()
    try{
     await otherTab.goto(new URL(id+'.html',base).href,{waitUntil:'domcontentloaded'})
     await otherTab.locator('.tien-ich-hoi button[aria-haspopup="dialog"]').filter({hasText:/^Gặp /}).click()
     const second=otherTab.locator('dialog.chuyen-hoi .ky-uc')
     await second.locator('summary').click()
     const otherField=second.locator('#ky-uc-note')
     assert.equal(await otherField.inputValue(),fixture)
     const newNote='Ký ức mới hơn ở thẻ thứ hai · QA'
     await otherField.fill(newNote)
     await second.getByRole('button',{name:'Lưu trên máy'}).click()
     assert.equal(await memory(),newNote)
     assert.match(await second.locator('.ky-uc-status').textContent(),/Đã lưu riêng/)
     await page.bringToFront()
     const working='Bản đang viết của thẻ đầu · QA'
     await note.fill(working)
     await activate(save)
     assert.equal(await memory(),newNote)
     assert.equal(await note.inputValue(),working)
     assert.match(await status.textContent(),/tab khác/)
     await activate(card.getByRole('button',{name:'Xóa ghi chú'}))
     await activate(card.getByRole('button',{name:'Xác nhận xóa'}))
     assert.equal(await memory(),newNote)
     assert.equal(await note.inputValue(),working)
     assert.match(await status.textContent(),/tab khác/)
     await activate(card.getByRole('button',{name:'Chép nội dung'}))
     await page.waitForFunction(expected=>window.__heritageClipboard.at(-1)===expected,working)
     expectedAfterReload=newNote
     row.staleSaveDeleteProtected=true
    }finally{await otherTab.close()}
   }
   // Read back after reload; deleting one note must leave the other game intact.
   if(!blocked){
    await page.reload({waitUntil:'domcontentloaded'})
    await openHost()
    await activate(card.locator('summary'))
    assert.equal(await note.inputValue(),expectedAfterReload)
    await activate(card.getByRole('button',{name:'Xóa ghi chú'}))
    assert.equal(await memory(),expectedAfterReload)
    await activate(card.getByRole('button',{name:'Xác nhận xóa'}))
    assert.equal(await note.inputValue(),'')
    assert.equal(await memory(),null)
   }
   assert.equal(await page.evaluate(other=>localStorage.getItem(other),other),'Ghi chú khác · QA')
   await page.keyboard.press('Escape')
   await modal.waitFor({state:'hidden'})
   assert.equal(await opener.evaluate(el=>el===document.activeElement),true)
   assert.deepEqual(errors,[])
   row.pass=true
  }catch(error){
   row.pass=false;row.error=String(error)
   try{await page.screenshot({path:resolve(out,'heritage-failure-'+id+'-'+width+(blocked?'-blocked':'')+'.png')})}catch{}
   console.error(row)
  }finally{
   results.push(row);await context.close()
  }
 }
}finally{
 await browser.close()
 writeFileSync(resolve(out,'heritage-report.json'),JSON.stringify(results,null,2))
}
const passed=results.filter(r=>r.pass).length
console.log('Ký ức tuổi thơ: '+passed+'/'+scenarios.length+' browser journeys.')
if(passed!==scenarios.length)process.exitCode=1
