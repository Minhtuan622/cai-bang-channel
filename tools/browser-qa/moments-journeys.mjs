import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'
const base=new URL(process.env.BASE_URL||'http://127.0.0.1:8787')
assert.ok(['127.0.0.1','[::1]','localhost'].includes(base.hostname)&&base.protocol==='http:'&&!base.username&&!base.password&&base.pathname==='/','Loopback QA only')
const require=createRequire(import.meta.url)
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright')
const resultDir=resolve(process.env.ARTIFACT_DIR||'_qa-browser-results')
mkdirSync(resultDir,{recursive:true})
const chess={'co-tuong':[[64,65],[0,9],[65,64],[9,0]],'co-ganh':[[14,13],[0,6],[13,14],[6,0]]}
const pits=[[7,'phai'],[3,'phai'],[11,'phai'],[1,'phai']]
const pitIndex=[0,1,2,3,4,5,6,11,10,9,8,7]
const games=['nem-con','danh-dao','co-ganh','co-tuong','o-an-quan']
const dimensions=[[1280,900],[390,844]]
const browser=await chromium.launch({headless:true})
const report=[]
try{
 for(const [width,height] of dimensions)for(const id of games){
  const mobile=width<500,context=await browser.newContext({viewport:{width,height},hasTouch:mobile,reducedMotion:'reduce',acceptDownloads:true,serviceWorkers:'block'})
  await context.route('**/*',route=>{let allowed=false;try{allowed=new URL(route.request().url()).origin===base.origin}catch{};return allowed?route.continue():route.abort()})
  await context.addInitScript(()=>{localStorage.setItem('bang-night','false');localStorage.setItem('cb-motion','off')})
  const page=await context.newPage(),errors=[],row={id,width,height}
  page.setDefaultTimeout(10000)
  page.on('pageerror',error=>errors.push(error.message))
  const activate=loc=>mobile?loc.tap():loc.click()
  const readState=()=>page.evaluate(id=>[localStorage.getItem('cb-so-hoi-'+id),localStorage.getItem('cb-hoi-v1-'+id)],id)
  try{
   await page.goto(new URL('hoi-lang.html',base).href,{waitUntil:'domcontentloaded'})
   await activate(page.locator('.diem-hoi[href="'+id+'.html"]'))
   const section=page.locator('.khoanh-khac'),open=section.locator('[data-kk-open]')
   await section.waitFor({state:'attached'})
   assert.equal(await section.isVisible(),false)
   if(chess[id]){
    await page.locator('#kieu').selectOption('two')
    const cells=page.locator('#ky-ban button')
    for(const pair of [...chess[id],...chess[id]]){
     await activate(cells.nth(pair[0]));await activate(cells.nth(pair[1]))
    }
    assert.match(await page.locator('#bao').textContent(),/Hòa/)
    assert.match(await section.textContent(),/Hòa/)
   }else if(id==='o-an-quan'){
    await page.locator('#kieu').selectOption('two')
    for(const [pit,dir] of pits){
     await activate(page.locator('#ban-co button').nth(pitIndex.indexOf(pit)))
     await activate(page.locator('#'+dir))
    }
    assert.match(await page.locator('#luot').textContent(),/thắng|Hòa/)
   }else{
    const con=id==='nem-con'
    // Set the actual aiming controls so the first shot has a real target.
    const point=con?[345,178]:await page.locator('#tien image').first().evaluate(e=>[Number(e.getAttribute('x'))+32,Number(e.getAttribute('y'))+32])
    await page.evaluate(([x,y])=>{
     const aim=document.getElementById('huong'),power=document.getElementById('luc')
     aim.value=String(Math.round((x-450)/4));power.value=String(Math.round((420-y)/3.8))
     power.dispatchEvent(new Event('input',{bubbles:true}))
    },point)
    const count=con?5:6
    for(let n=0;n<count;n++){
     const prior=await page.locator('#luot').textContent()
     if(prior==='Hết ván')break
     await activate(page.locator('#choi'))
     await page.waitForFunction(prior=>document.getElementById('luot').textContent!==prior,prior)
    }
    assert.equal(await page.locator('#luot').textContent(),'Hết ván')
    const total=(await page.locator('#diem').textContent()).match(/\d+\/\d+/)[0]
    assert.ok((await section.textContent()).includes(total))
   }
   await section.waitFor({state:'visible'})
   const before=await readState()
   assert.equal(JSON.parse(before[0]).count,1)
   assert.equal(before[1],null)
   const dialog=page.locator('#kk-dialog'),picture=dialog.locator('svg')
   await activate(open)
   await dialog.waitFor({state:'visible'})
   assert.equal(await dialog.evaluate(e=>e.open&&e.contains(document.activeElement)),true)
   assert.equal(await dialog.locator('[data-kk-close]').evaluate(e=>document.activeElement===e),true)
   const final=await picture.innerHTML()
   const range=dialog.locator('#kk-frame')
   await range.focus();await page.keyboard.press('Home')
   assert.equal(await range.inputValue(),'0')
   assert.notEqual(await picture.innerHTML(),final)
   await page.keyboard.press('End')
   assert.equal(await picture.innerHTML(),final)
   const bounds=await dialog.evaluate(e=>({w:e.scrollWidth,client:e.clientWidth,overflow:document.documentElement.scrollWidth-innerWidth}))
   assert.ok(bounds.w<=bounds.client+1&&bounds.overflow<=1,JSON.stringify(bounds))
   const key='moment-'+id+'-'+width+'x'+height
   await dialog.screenshot({path:resolve(resultDir,key+'.png'),animations:'disabled'})
   const pending=page.waitForEvent('download')
   await activate(dialog.locator('[data-kk-png]'))
   const downloaded=await pending,filename=downloaded.suggestedFilename()
   const content=readFileSync(await downloaded.path())
   assert.equal(filename,'ky-niem-'+id+'.png')
   assert.deepEqual([...content.subarray(0,8)],[137,80,78,71,13,10,26,10])
   assert.equal(content.readUInt32BE(16),1200)
   assert.equal(content.readUInt32BE(20),800)
   await dialog.locator('[data-kk-svg]').waitFor({state:'visible'})
   await page.waitForFunction(()=>!document.querySelector('[data-kk-svg]').disabled)
   const pendingSvg=page.waitForEvent('download')
   await activate(dialog.locator('[data-kk-svg]'))
   const svgFile=await pendingSvg
   assert.equal(svgFile.suggestedFilename(),'ky-niem-'+id+'.svg')
   const svg=readFileSync(await svgFile.path(),'utf8')
   assert.match(svg,/<svg xmlns=/)
   assert.match(svg,/MINH HỌA TỪ VÁN ĐÃ CHƠI/)
   assert.ok(!svg.includes('http://minhtuan622')&&!svg.includes('<script'))
   if(chess[id])assert.match(svg,/Lặp thế/)
   assert.deepEqual(await readState(),before,'Replay/download must not alter game records')
   await page.keyboard.press('Escape')
   await dialog.waitFor({state:'hidden'})
   assert.equal(await open.evaluate(e=>document.activeElement===e),true)
   await activate(page.locator(chess[id]||id==='o-an-quan'?'#van-moi':'#choi'))
   assert.equal(await section.isVisible(),false,'New game clears optional recap')
   assert.deepEqual(errors,[])
   row.status='pass';row.png=[1200,800]
  }catch(error){row.status='fail';row.error=String(error);row.pageErrors=errors
   await page.screenshot({path:resolve(resultDir,'moment-failure-'+id+'-'+width+'.png'),fullPage:true,animations:'disabled'}).catch(()=>{})
  }finally{report.push(row);await context.close()}
 }
}finally{await browser.close()}
writeFileSync(resolve(resultDir,'moment-browser-report.json'),JSON.stringify(report,null,2)+'\n')
assert.equal(report.filter(x=>x.status==='pass').length,games.length*dimensions.length,JSON.stringify(report.filter(x=>x.status!=='pass'),null,2))
console.log(report.length+'/'+report.length+' khoảnh khắc browser journeys')
