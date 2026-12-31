import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {games,artPath,artReadiness} from './art-assets.mjs'

const base=new URL(process.env.BASE_URL||'http://127.0.0.1:8787')
assert.ok(['127.0.0.1','[::1]','localhost'].includes(base.hostname)&&base.protocol==='http:'&&!base.username&&!base.password&&base.pathname==='/','Loopback QA only')
const require=createRequire(import.meta.url)
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright')
const dimensions=[[1280,900],[768,1024],[390,844],[320,740]]
const total=dimensions.length*games.length
const resultDir=resolve(process.env.ARTIFACT_DIR||'_qa-browser-results')
mkdirSync(resultDir,{recursive:true})
const art=artReadiness()
assert.ok(art.ready,'Actual accepted day/night art required: '+art.missing.join('; '))
const results=[]
const browser=await chromium.launch({headless:true})
const pauseState=(p,id)=>p.evaluate(id=>JSON.parse(localStorage.getItem('cb-hoi-v1-'+id)||'null')?.data??null,id)
const resultsState=(p,id)=>p.evaluate(id=>JSON.parse(localStorage.getItem('cb-so-hoi-'+id)||'null'),id)
const firstSave=async(p,id)=>{
 await p.waitForFunction(id=>localStorage.getItem('cb-hoi-v1-'+id)!==null,id)
 return pauseState(p,id)
}
// Two legal four-ply cycles cause a threefold repetition from the opening.
// The pit sequence is also a real four-turn completion from standard setup.
const chessCycles={
 'co-tuong':[[64,65],[0,9],[65,64],[9,0]],
 'co-ganh':[[14,13],[0,6],[13,14],[6,0]]
}
const pits=[[7,'phai'],[3,'phai'],[11,'phai'],[1,'phai']]
const pitIndex=[0,1,2,3,4,5,6,11,10,9,8,7]

try{
 for(const [width,height] of dimensions)for(const id of games){
  const mobile=width<500, key=id+'-'+width+'x'+height
  const context=await browser.newContext({viewport:{width,height},hasTouch:mobile,reducedMotion:'reduce',colorScheme:'light',serviceWorkers:'block'})
  await context.addInitScript(()=>{
   if(localStorage.getItem('bang-night')===null)localStorage.setItem('bang-night','false')
   localStorage.setItem('cb-motion','off')
   // Deterministic weather settings, not game/account state.
   localStorage.setItem('bang-weather','rain')
   localStorage.setItem('bang-weather-night','sky')
  })
  await context.route('**/*',route=>{
   let allowed=false
   try{allowed=new URL(route.request().url()).origin===base.origin}catch{}
   return allowed?route.continue():route.abort()
  })
  const page=await context.newPage()
  // Pin the calendar clock but keep actual browser timers/animations running.
  await page.clock.setFixedTime(new Date('2026-06-03T08:05:00Z'))
  page.setDefaultTimeout(10000)
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  const row={id,width,height,artAssets:'present-not-visually-approved'}
  const activate=loc=>mobile?loc.tap():loc.click()
  const game=page.locator('main[data-san="'+id+'"]')
  const stage=game.locator('.nen-san,#bai')
  const board=id.startsWith('co-')?'#ky-ban':id==='o-an-quan'?'#ban-co':id==='bau-cua'?'#mat':'#bai'
  const passport=page.locator('#dau-trien-count')
  const stamp=page.locator('#dau-trien-list li').filter({has:page.locator('a[href="'+id+'.html"]')})
  async function checkPassport(earned){
   await passport.waitFor({state:'visible'})
   assert.equal(await passport.textContent(),earned?'1/6 dấu triện':'0/6 dấu triện')
   assert.equal(await stamp.locator('.trang-thai-trien').textContent(),earned?'Đã đóng dấu':'Chưa đóng dấu')
   assert.equal(await page.locator('#dau-trien-progress').evaluate(el=>el.value),earned?1:0)
  }
  async function checkScene(night){
   await stage.waitFor()
   await page.locator('.khong-khi-lang').waitFor()
   assert.equal(await page.locator('html').evaluate(el=>el.classList.contains('night')),night)
   assert.equal(await page.locator('.khong-khi-lang .gio-lang').textContent(),`Giờ làng 15:05 (Việt Nam) · Cảnh ${night?'đêm':'chiều'}`)
   assert.equal(await page.locator('.khong-khi-lang .troi-lang').textContent(),`${night?'Trăng sao':'Mưa nhẹ'} · Cảnh bạn chọn`)
   assert.equal(await game.locator('.khong-khi-canh').evaluate(e=>getComputedStyle(e).pointerEvents),'none')
   assert.equal(await game.locator('.khong-khi-canh').evaluate(e=>getComputedStyle(e,'::before').pointerEvents),'none')
   const picture=await stage.evaluate(e=>getComputedStyle(e,'::before').backgroundImage)
   const expected=artPath(id,night)
   assert.ok(picture.includes(expected),picture)
   assert.equal(await stage.evaluate(e=>getComputedStyle(e,'::before').backgroundSize),'100% 100%')
   assert.equal(await stage.evaluate(e=>getComputedStyle(e,'::before').pointerEvents),'none')
   const decoded=await stage.evaluate(async(e)=>{
    const background=getComputedStyle(e,'::before').backgroundImage
    const path=background.match(/url\(["']?([^"')]+)["']?\)/)?.[1]
    if(!path)return null
    const image=new Image();image.src=path;await image.decode()
    return [image.naturalWidth,image.naturalHeight]
   })
   assert.ok(decoded?.every(n=>n>0),'Background must decode')
   const verified=art.verified.find(x=>x.path===expected)
   assert.deepEqual(decoded,verified?.dimensions,'Browser decoded dimensions must match accepted artifact')
   return {picture,decoded}
  }
  async function dialog(){
   const opener=game.locator('.tien-ich-hoi button[aria-haspopup="dialog"]')
   const modal=game.locator('dialog.chuyen-hoi')
   await opener.waitFor()
   await page.waitForFunction(()=>document.querySelector('.chuyen-hoi')?.classList.contains('co-chu-hoi'))
   await opener.focus();await page.keyboard.press('Enter')
   await modal.waitFor({state:'visible'})
   assert.equal(await modal.evaluate(e=>e.open&&e.contains(document.activeElement)),true)
   assert.equal(await modal.locator('button[aria-label="Đóng"]').evaluate(e=>e===document.activeElement),true)
   await page.keyboard.press('Escape')
   await modal.waitFor({state:'hidden'})
   assert.equal(await opener.evaluate(e=>e===document.activeElement),true)
  }
  async function turnChess(pair){
   const cells=page.locator(board+' button')
   await activate(cells.nth(pair[0]))
   assert.equal(await cells.nth(pair[1]).evaluate(e=>e.classList.contains('target')&&!e.disabled),true)
   await activate(cells.nth(pair[1]))
  }
  async function keyboardSelection(pair){
   const cells=page.locator(board+' button'),from=cells.nth(pair[0]),to=cells.nth(pair[1])
   const hint=page.locator('#goi-y'),group=page.locator(board)
   assert.equal(await hint.getAttribute('role'),'status')
   assert.equal(await hint.getAttribute('aria-atomic'),'true')
   assert.equal(await from.getAttribute('aria-pressed'),'false')
   assert.equal(await to.getAttribute('aria-pressed'),null)
   if(id==='co-tuong'){
    const labels=page.locator('#chu')
    await labels.focus();await page.keyboard.press('Space')
    assert.equal(await labels.evaluate(e=>e===document.activeElement),true)
    assert.equal(await hint.textContent(),'Chọn quân rồi chọn điểm đến.')
    await page.keyboard.press('Space')
   }
   assert.equal(await page.locator(board+' button[aria-pressed="true"]').count(),0)
   await from.focus()
   await page.keyboard.press('Enter')
   assert.equal(await from.getAttribute('aria-pressed'),'true')
   assert.equal(await from.evaluate(e=>e===document.activeElement&&e.classList.contains('picked')),true)
   assert.equal(await page.locator(board+' button[aria-pressed="true"]').count(),1)
   assert.equal(await to.evaluate(e=>!e.disabled&&e.classList.contains('target')&&!e.hasAttribute('aria-pressed')),true)
   assert.match(await hint.textContent(),/Đã chọn.*nước đi/)
   await page.keyboard.press('Space')
   assert.equal(await from.getAttribute('aria-pressed'),'false')
   assert.equal(await from.evaluate(e=>e===document.activeElement&&!e.classList.contains('picked')),true)
   assert.equal(await page.locator(board+' button[aria-pressed="true"]').count(),0)
   assert.equal(await to.evaluate(e=>e.disabled&&!e.classList.contains('target')),true)
   assert.match(await hint.textContent(),/Đã bỏ chọn/)
   assert.equal(await page.locator('#dem').textContent(),'0')
   assert.equal(await pauseState(page,id),null)
   await page.keyboard.press('Space')
   await to.focus()
   await page.keyboard.press('Enter')
   assert.equal(await page.locator(board+' button[aria-pressed="true"]').count(),0)
   assert.equal(await from.getAttribute('aria-pressed'),null)
   assert.equal(await to.getAttribute('aria-pressed'),null)
   assert.match(await hint.textContent(),/^Đã đi:/)
   assert.equal(await group.evaluate(e=>e===document.activeElement),true)
   await page.keyboard.press('Tab')
   assert.equal(await group.evaluate(e=>e.contains(document.activeElement)&&document.activeElement.matches('button[aria-pressed="false"]:enabled')),true)
   row.keyboardSelection='select, cancel, legal move, focus restored, Tab to next side'
  }
  async function turnPits([pit,direction]){
   await activate(page.locator('#ban-co button').nth(pitIndex.indexOf(pit)))
   await page.locator('#huong').waitFor({state:'visible'})
   await activate(page.locator('#'+direction))
  }
  async function keyboardPits([pit,direction]){
   const group=page.locator('#ban-co'),source=group.locator('button').nth(pitIndex.indexOf(pit))
   const options=page.locator('#huong'),left=page.locator('#trai'),cancel=page.locator('#huy'),next=page.locator('#'+direction)
   assert.equal(await options.isHidden(),true)
   await source.focus();await page.keyboard.press('Enter')
   assert.equal(await source.getAttribute('aria-pressed'),'true')
   assert.equal(await left.evaluate(e=>e===document.activeElement),true)
   await page.keyboard.press('Tab')
   assert.equal(await cancel.evaluate(e=>e===document.activeElement),true)
   await page.keyboard.press('Space')
   assert.equal(await source.evaluate(e=>e===document.activeElement&&e.getAttribute('aria-pressed')==='false'),true)
   assert.equal(await options.isHidden(),true)
   assert.equal(await pauseState(page,id),null)
   await page.keyboard.press('Space')
   assert.equal(await left.evaluate(e=>e===document.activeElement),true)
   if(direction==='phai'){
    await page.keyboard.press('Tab');await page.keyboard.press('Tab')
   }
   assert.equal(await next.evaluate(e=>e===document.activeElement),true)
   await page.keyboard.press('Enter')
   await options.waitFor({state:'hidden'})
   assert.equal(await group.evaluate(e=>e===document.activeElement),true)
   assert.equal(await group.locator('button[aria-pressed="true"]').count(),0)
   await page.keyboard.press('Tab')
   assert.equal(await group.evaluate(e=>e.contains(document.activeElement)&&document.activeElement.matches('button:enabled')),true)
   row.keyboardPits='select, cancel, choose direction, focus board, Tab next side'
  }
  async function shot(){
   const prior=await page.locator('#luot').textContent()
   const button=page.locator('#choi')
   await button.scrollIntoViewIfNeeded()
   try{
    await activate(button)
    await page.waitForFunction(prior=>document.getElementById('luot').textContent!==prior,prior)
   }catch(error){
    row.shotDiagnostic=await page.evaluate(()=>{
     const button=document.getElementById('choi'),r=button.getBoundingClientRect()
     return {round:document.getElementById('luot').textContent,notice:document.getElementById('tin').textContent,disabled:button.disabled,button:[r.x,r.y,r.width,r.height],centerTarget:document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.id||null,events:(window.__shotEvents||[]).slice(-20)}
    })
    throw error
   }
  }
  async function drag(){
   const svg=game.locator('#bai svg')
   await svg.scrollIntoViewIfNeeded()
   const box=await svg.boundingBox()
   assert.ok(box&&box.width>80&&box.height>50)
   const point=(x,y)=>({x:box.x+box.width*x,y:box.y+box.height*y})
   const from=point(.45,.35),to=point(.62,.25)
   const before=[await page.locator('#huong').inputValue(),await page.locator('#luc').inputValue()]
   if(mobile){
    await page.evaluate(()=>{
     window.__shotEvents=[]
     for(const type of ['pointerdown','pointerup','pointercancel','gotpointercapture','lostpointercapture','click'])document.addEventListener(type,e=>{
      const target=e.target.closest?.('#bai,#choi')?.id||null
      window.__shotEvents.push({type,target,pointer:e.pointerId??null,pointerType:e.pointerType??null,isTrusted:e.isTrusted,at:Math.round(performance.now())})
      if(window.__shotEvents.length>60)window.__shotEvents.shift()
     },true)
    })
    const cdp=await context.newCDPSession(page)
    try{
     await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...from,id:1}]})
     for(let i=1;i<=5;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:from.x+(to.x-from.x)*i/5,y:from.y+(to.y-from.y)*i/5,id:1}]})
     await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
     // Finish the actual touch gesture and capture release before the separate tap.
     await page.waitForFunction(()=>window.__shotEvents.some(e=>e.type==='pointerup'&&e.target==='bai')&&window.__shotEvents.some(e=>e.type==='lostpointercapture'&&e.target==='bai'))
     row.dragEvents=await page.evaluate(()=>window.__shotEvents.slice())
    }finally{await cdp.detach()}
   }else{
    await page.mouse.move(from.x,from.y);await page.mouse.down()
    await page.mouse.move(to.x,to.y,{steps:5});await page.mouse.up()
   }
   const after=[await page.locator('#huong').inputValue(),await page.locator('#luc').inputValue()]
   assert.notDeepEqual(after,before);row.pointer={before,after,kind:mobile?'emulated-touch':'mouse'}
  }
  async function geometry(){
   await stage.scrollIntoViewIfNeeded()
   const item=await game.evaluate(e=>{
    const s=e.querySelector('.nen-san,#bai').getBoundingClientRect()
    const c=e.querySelector('.dieu-khien').getBoundingClientRect()
    const b=e.querySelector('#ky-ban,#ban-co,#mat,#bai').getBoundingClientRect()
    return {disjoint:c.left>=s.right-1||c.top>=s.bottom-1,stage:[s.width,s.height],board:[b.width,b.height],boardBounds:[(b.left-s.left)/s.width,(b.top-s.top)/s.height,(b.right-s.left)/s.width,(b.bottom-s.top)/s.height],overflow:document.documentElement.scrollWidth-innerWidth}
   })
   assert.ok(item.disjoint,'The control panel intersects the playable scene')
   assert.equal(item.overflow,0,'Horizontal overflow')
   const ratio=id==='co-ganh'?1:id==='co-tuong'?4/5:id==='nem-con'||id==='danh-dao'?900/580:9/7
   assert.ok(Math.abs(item.stage[0]/item.stage[1]-ratio)<.015,'Stage must preserve whole image frame')
   const expectedBounds={
    'co-tuong':[.03,.30,.97,.90],
    'co-ganh':[.06,.39,.94,.89],
    'o-an-quan':[.06,.50,.94,.82],
    'bau-cua':[.06,.44,.94,.83],
    'nem-con':[0,0,1,1],
    'danh-dao':[0,0,1,1]
   }[id]
   item.boardBounds.forEach((v,i)=>assert.ok(Math.abs(v-expectedBounds[i])<.018,'Projected board bounds differ from final art contract: '+JSON.stringify(item.boardBounds)))
   // Rectangles are projected bounding boxes, not effective target area or a
   // WCAG verdict; also record actual center hit and nearest center distance.
   item.pointerDiagnostics=await game.evaluate((e,board)=>{
    const target=e.querySelector(board)
    const controls=[...target.querySelectorAll('button')]
    if(!controls.length){
     const svg=target.querySelector('svg'),r=(svg||target).getBoundingClientRect()
     return {kind:'svg',width:r.width,height:r.height}
    }
    const records=controls.map(button=>{
     const r=button.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2
     const visible=x>=0&&x<innerWidth&&y>=0&&y<innerHeight
     const hit=visible?document.elementFromPoint(x,y):null
     return {w:r.width,h:r.height,x,y,visible,enabled:!button.disabled,hit:!!hit&&button.contains(hit)}
    })
    let minCenterDistance=Infinity
    for(let a=0;a<records.length;a++)for(let b=a+1;b<records.length;b++){
     minCenterDistance=Math.min(minCenterDistance,Math.hypot(records[a].x-records[b].x,records[a].y-records[b].y))
    }
    const enabledVisible=records.filter(r=>r.enabled&&r.visible)
    return {kind:'projected-button-boxes',count:records.length,minWidth:Math.min(...records.map(r=>r.w)),minHeight:Math.min(...records.map(r=>r.h)),minCenterDistance,enabledVisible:enabledVisible.length,enabledCenterHits:enabledVisible.filter(r=>r.hit).length,offscreenCenters:records.filter(r=>!r.visible).length}
   },board)
   return item
  }
  try{
   await page.goto(new URL('hoi-lang.html',base).href,{waitUntil:'domcontentloaded'})
   await checkPassport(false)
   await activate(page.locator('.diem-hoi[href="'+id+'.html"]'))
   await game.waitFor()
   assert.equal(await resultsState(page,id),null)
   row.day=await checkScene(false)
   if(id==='co-tuong'&&width>=981&&height>=900){
    const bounds=await stage.boundingBox()
    assert.ok(bounds&&bounds.y+bounds.height<=height+2,'Desktop chess should show the whole stage without scrolling: '+JSON.stringify(bounds))
   }
   row.geometry=await geometry()
   await stage.screenshot({path:resolve(resultDir,key+'-day.png'),animations:'disabled'})
   if(width!==320)await game.screenshot({path:resolve(resultDir,key+'-day-layout.png'),animations:'disabled'})
   await dialog()
   if(chessCycles[id]){
    await page.locator('#kieu').selectOption('two')
    assert.equal(await page.locator(board+' button').count(),id==='co-tuong'?90:25)
    await keyboardSelection(chessCycles[id][0])
    assert.equal(await page.locator('#dem').textContent(),'1')
   }else if(id==='o-an-quan'){
    await page.locator('#kieu').selectOption('two')
    assert.equal(await page.locator(board+' button').count(),12)
    await keyboardPits(pits[0])
   }else if(id==='bau-cua'){
    assert.equal(await page.locator(board+' button').count(),6)
    await activate(page.locator('#mat button').first())
   }else{
    await drag();await shot()
    assert.match(await page.locator('#luot').textContent(),/^Lượt 2\//)
   }
   const saved=await firstSave(page,id)
   assert.ok(saved)
   assert.equal(await resultsState(page,id),null)
   // Return through native game navigation, not direct data injection.
   await activate(game.locator('.dinh a[href="hoi-lang.html"]'))
   await checkPassport(false)
   await activate(page.locator('button[aria-controls="hanh-trang"]'))
   await activate(page.locator('#theme'))
   await page.waitForFunction(()=>document.documentElement.classList.contains('night'))
   const close=page.locator('#hanh-trang button.atlas-close')
   if(await close.isVisible())await activate(close)
   await activate(page.locator('#choi-tiep'))
   await game.waitFor()
   assert.deepEqual(await pauseState(page,id),saved)
   row.night=await checkScene(true)
   row.nightGeometry=await geometry()
   assert.deepEqual(row.nightGeometry.stage,row.geometry.stage,'Day/night layout changes stage dimensions')
   assert.ok(row.nightGeometry.boardBounds.every((v,i)=>Math.abs(v-row.geometry.boardBounds[i])<.004),'Day/night changes projected game geometry')
   await stage.screenshot({path:resolve(resultDir,key+'-night.png'),animations:'disabled'})
   if(width!==320)await game.screenshot({path:resolve(resultDir,key+'-night-layout.png'),animations:'disabled'})
   await dialog()
   // Reload in-progress state too, then finish using actual clickable game controls.
   await page.reload({waitUntil:'domcontentloaded'})
   await game.waitFor()
   assert.deepEqual(await pauseState(page,id),saved)
   await checkScene(true)
   if(chessCycles[id]){
    await page.waitForFunction(()=>document.querySelector('#dem').textContent==='1')
    for(const pair of [...chessCycles[id],...chessCycles[id]].slice(1))await turnChess(pair)
    assert.match(await page.locator('#bao').textContent(),/Hòa/)
   }else if(id==='o-an-quan'){
    for(const pit of pits.slice(1))await turnPits(pit)
    assert.match(await page.locator('#luot').textContent(),/thắng|Hòa/)
   }else if(id==='bau-cua'){
    assert.equal(saved.bets.length,1)
    await activate(page.locator('#lac'))
    await page.waitForFunction(()=>Array.from(document.querySelectorAll('#dia i')).every(e=>e.classList.contains('hinh')))
   }else{
    for(let n=1;n<(id==='nem-con'?5:6)&&(await page.locator('#luot').textContent())!=='Hết ván';n++)await shot()
    assert.equal(await page.locator('#luot').textContent(),'Hết ván')
   }
   await page.waitForFunction(id=>JSON.parse(localStorage.getItem('cb-so-hoi-'+id)||'null')?.count===1,id)
   assert.equal((await resultsState(page,id)).count,1)
   if(id!=='bau-cua')assert.equal(await pauseState(page,id),null)
   await activate(game.locator('.dinh a[href="hoi-lang.html"]'))
   await checkPassport(true)
   await page.locator('#dau-trien').screenshot({path:resolve(resultDir,key+'-stamp.png'),animations:'disabled'})
   await page.reload({waitUntil:'domcontentloaded'})
   await checkPassport(true)
   assert.equal((await resultsState(page,id)).count,1)
   assert.deepEqual(errors,[])
   row.ok=true
  }catch(error){
   row.ok=false;row.error=String(error);row.pageErrors=errors
   try{await page.screenshot({path:resolve(resultDir,key+'-failure.png'),animations:'disabled'})}catch{}
  }finally{
   results.push(row);console.log(JSON.stringify(row));await context.close()
  }
 }
}finally{await browser.close()}
const failed=results.filter(row=>!row.ok).length
const report={logicPassed:results.length-failed,failed,total,corePassed:results.filter(row=>row.width!==320&&row.ok).length,smallPhoneDiagnosticPassed:results.filter(row=>row.width===320&&row.ok).length,artAssetPrerequisite:art.ready?'present-not-visually-approved':'not-ready',art,results}
writeFileSync(resolve(resultDir,'report.json'),JSON.stringify(report,null,2))
console.log(JSON.stringify({logicPassed:report.logicPassed,failed,total,corePassed:report.corePassed,smallPhoneDiagnosticPassed:report.smallPhoneDiagnosticPassed,artAssetPrerequisite:report.artAssetPrerequisite}))
if(failed||results.length!==total)process.exitCode=1
