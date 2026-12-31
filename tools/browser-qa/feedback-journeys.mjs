import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'

const base=new URL(process.env.BASE_URL||'http://127.0.0.1:8787')
assert.ok(['127.0.0.1','[::1]','localhost'].includes(base.hostname)&&base.protocol==='http:'&&!base.username&&!base.password&&base.pathname==='/','Loopback QA only')
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright')
const artifactDir=resolve(process.env.ARTIFACT_DIR||'_qa-browser-results')
mkdirSync(artifactDir,{recursive:true})
const browser=await chromium.launch({headless:true})
const results=[]
const pitIndex=[0,1,2,3,4,5,6,11,10,9,8,7]
const saved=(p,id)=>p.evaluate(id=>JSON.parse(localStorage.getItem('cb-hoi-v1-'+id)||'null')?.data,id)
async function context(reduced){
 const ctx=await browser.newContext({viewport:reduced?{width:390,height:844}:{width:1280,height:900},hasTouch:reduced,
  reducedMotion:reduced?'reduce':'no-preference',serviceWorkers:'block'})
 await ctx.addInitScript(({reduced})=>{
  localStorage.setItem('bang-night','false')
  localStorage.setItem('bang-weather','rain')
  localStorage.setItem('cb-motion',reduced?'off':'on')
  localStorage.setItem('cb-tieng-hoi',reduced?'0':'1')
  window.feedbackAudio=[]
  const proto=window.AudioContext?.prototype
  if(proto){
   const original=proto.createOscillator
   proto.createOscillator=function(){
    window.feedbackAudio.push({
     land:document.querySelector('#ban-co .landed')?.getAttribute('aria-label')||null,
     capture:document.querySelector('#ban-co .captured')?.getAttribute('aria-label')||null
    })
    return original.apply(this,arguments)
   }
  }
 },{reduced})
 await ctx.route('**/*',route=>{
  let allowed=false
  try{allowed=new URL(route.request().url()).origin===base.origin}catch{}
  return allowed?route.continue():route.abort()
 })
 return ctx
}
try{
 for(const reduced of [false,true]){
  const ctx=await context(reduced)
  const p=await ctx.newPage()
  p.setDefaultTimeout(12_000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  try{
   await p.goto(new URL('o-an-quan.html',base).href)
   const cells=p.locator('#ban-co button')
   await cells.nth(11).waitFor()
   await p.locator('#kieu').selectOption('two')
   const play=async(pit,dir)=>{
    await cells.nth(pitIndex.indexOf(pit)).click()
    await p.locator('#'+dir).click()
   }
   // A genuine opening move: last stone to pit 8, capture the right king and one stone.
   await play(7,'phai')
   if(!reduced){
    const capture=cells.nth(pitIndex.indexOf(6))
    await capture.and(p.locator('.captured')).waitFor()
    assert.match(await p.locator('#luot').textContent(),/Ăn 6 điểm.*quan phải/)
    await p.screenshot({path:resolve(artifactDir,'feedback-o-an-quan-capture.png')})
   }
   await p.waitForFunction(()=>document.getElementById('ket-qua').textContent.includes('Ăn 6 điểm tại quan phải'))
   assert.match(await p.locator('#ket-qua').textContent(),/Viên cuối: hàng dưới, ô 4/)
   assert.equal(await cells.nth(pitIndex.indexOf(8)).evaluate(e=>e.classList.contains('last-landing')),true)
   assert.deepEqual((await saved(p,'o-an-quan')).state.score,[6,0])
   const audio=await p.evaluate(()=>window.feedbackAudio)
   if(reduced)assert.equal(audio.length,0,'Muted path must not create oscillator cues')
   else{
    assert(audio.some(x=>x.land?.startsWith('hàng dưới, ô 4')),'Landing cue must coincide with visible landing')
    assert(audio.some(x=>x.capture?.startsWith('quan phải')),'Capture cue must coincide with actual capture')
   }
   // A genuine second move with no captures. No capture class/cue may appear.
   await p.evaluate(()=>{
    window.falseCaptures=[]
    const board=document.getElementById('ban-co')
    const observer=new MutationObserver(()=>{
     const active=board.querySelector('.captured')
     if(active)window.falseCaptures.push(active.getAttribute('aria-label'))
    })
    observer.observe(board,{attributes:true,subtree:true,attributeFilter:['class']})
   })
   await play(2,'trai')
   await p.waitForFunction(()=>document.getElementById('ket-qua').textContent.includes('Không ăn quân'))
   assert.deepEqual((await saved(p,'o-an-quan')).state.score,[6,0])
   assert.deepEqual(await p.evaluate(()=>window.falseCaptures),[])
   assert.equal(await p.evaluate(()=>window.feedbackAudio.filter(x=>x.capture).length),audio.filter(x=>x.capture).length)
   assert.match(await p.locator('#ket-qua').textContent(),/Viên cuối: hàng dưới, ô 4/)
   await p.screenshot({path:resolve(artifactDir,'feedback-o-an-quan-'+(reduced?'reduced':'normal')+'.png')})
   assert.deepEqual(errors,[])
   results.push({game:'o-an-quan',reduced,capture:'real opening',noCapture:'real second turn',audioCalls:audio.length})
  }finally{await ctx.close()}
 }
 // Verify Ném còn marker exactly on a real thrown endpoint, then miss in neutral styling.
 const ctx=await context(false),p=await ctx.newPage()
 try{
  await p.goto(new URL('nem-con.html',base).href)
  const aim=async(x,y)=>p.evaluate(([x,y])=>{
   const angle=document.getElementById('huong'),power=document.getElementById('luc')
   angle.value=x;power.value=y
   angle.dispatchEvent(new Event('input',{bubbles:true}));power.dispatchEvent(new Event('input',{bubbles:true}))
  },[x,y])
  await aim(-26,64)
  await p.locator('#choi').click()
  const marker=p.locator('.dau-va-cham circle.cham')
  await marker.waitFor()
  assert.equal(Number(await marker.getAttribute('cx')),346)
  assert(Math.abs(Number(await marker.getAttribute('cy'))-176.8)<.001)
  assert.match(await p.locator('#tin').textContent(),/Lọt vòng!/)
  await p.screenshot({path:resolve(artifactDir,'feedback-nem-con-hit.png')})
  await p.waitForFunction(()=>document.getElementById('luot').textContent==='Lượt 2/5')
  await aim(100,0)
  await p.locator('#choi').click()
  await p.locator('.dau-va-cham circle.lech').waitFor()
  assert.equal(await p.locator('.dau-va-cham circle.cham').count(),0)
  assert.match(await p.locator('#tin').textContent(),/Lệch phải\.|Ném hơi thấp\./)
  await p.waitForFunction(()=>document.getElementById('luot').textContent==='Lượt 3/5')
  assert.equal(await p.locator('#diem').textContent(),'Điểm 1/5')
  results.push({game:'nem-con',hit:true,neutralMiss:true})
 }finally{await ctx.close()}
}finally{
 await browser.close()
 writeFileSync(resolve(artifactDir,'feedback-journeys.json'),JSON.stringify(results,null,2))
}
console.log(results)
