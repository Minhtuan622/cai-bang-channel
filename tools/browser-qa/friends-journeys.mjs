import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {turnCode,readTurnCode} from '../../assets/js/ban-bang-huu.js'
import {handoffRules as ganh,legal as ganhMoves} from '../../assets/js/co-ganh.js'
import {handoffRules as tuong,legal as tuongMoves} from '../../assets/js/co-tuong.js'
import {handoffRules as oaq} from '../../assets/js/o-an-quan.js'

const base=new URL(process.env.BASE_URL||'http://127.0.0.1:8787')
assert.ok(['127.0.0.1','[::1]','localhost'].includes(base.hostname)&&base.protocol==='http:'&&!base.username&&!base.password&&base.pathname==='/','Loopback QA only')
const require=createRequire(import.meta.url)
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright')
const browser=await chromium.launch({headless:true})
const resultDir=resolve(process.env.ARTIFACT_DIR||'_qa-browser-results')
mkdirSync(resultDir,{recursive:true})
const sizes=[[1280,900],[768,1024],[390,844],[320,740]]
const games=[
  {id:'co-ganh',key:'cg',rules:ganh,options:ganhMoves},
  {id:'co-tuong',key:'ct',rules:tuong,options:s=>tuongMoves(s.b,s.side)},
  {id:'o-an-quan',key:'oaq',rules:oaq,options:s=>Array.from({length:12},(_,i)=>[[i,0],[i,1]]).flat().filter(m=>oaq.legal(s,m))}
]
const rows=[]
let failed=false
try{
  for(const [width,height] of sizes)for(const game of games){
    const {id,key,rules,options}=game
    const name=id+'-'+width+'x'+height
    const row={id,width,height}
    rows.push(row)
    const errors=[]
    const makeContext=async()=>{
      const context=await browser.newContext({viewport:{width,height},hasTouch:width<500,reducedMotion:'reduce',serviceWorkers:'block'})
      await context.addInitScript(()=>{localStorage.setItem('cb-motion','off');localStorage.setItem('bang-night','false')})
      await context.grantPermissions(['clipboard-read','clipboard-write'],{origin:base.origin})
      await context.route('**/*',route=>{
        try{if(new URL(route.request().url()).origin===base.origin)return route.continue()}catch{}
        return route.abort()
      })
      const page=await context.newPage()
      page.setDefaultTimeout(10000)
      page.on('pageerror',e=>errors.push(e.message))
      await page.goto(new URL(id+'.html',base).href)
      await page.locator('.ban-bang-huu').waitFor()
      return {context,page}
    }
    let a,b
    try{
      a=await makeContext();b=await makeContext()
      const saveKey='cb-hoi-v1-'+id
      const save=p=>p.evaluate(k=>localStorage.getItem(k),saveKey)
      const board=p=>p.locator(id==='o-an-quan'?'#ban-co button':'#ky-ban button')
      const labels=p=>board(p).evaluateAll(c=>c.map(e=>e.getAttribute('aria-label')))
      const tap=loc=>width<500?loc.tap():loc.click()
      const modal=p=>p.locator('.ban-bang-huu-dialog')
      const open=async p=>{await tap(p.getByRole('button',{name:'Bàn bằng hữu'}));await modal(p).waitFor()}
      const close=async p=>{await tap(modal(p).getByRole('button',{name:'Đóng'}));await modal(p).waitFor({state:'hidden'})}
      async function selectTwo(p){
        assert.match(await p.locator('#kieu option[value=two]').textContent(),/Hai người.*cùng máy/)
        await p.locator('#kieu').selectOption('two')
      }
      async function play(p,m,s){
        if(id==='o-an-quan'){
          const pitIndex=[0,1,2,3,4,5,6,11,10,9,8,7]
          await tap(board(p).nth(pitIndex.indexOf(m[0])))
          const dir=(m[1]===1)===(s.turn===0)?'trai':'phai'
          await tap(p.locator('#'+dir))
        }else{
          await tap(board(p).nth(m[0]))
          await tap(board(p).nth(m[1]))
        }
      }
      const opening=rules.start()
      const firsts=options(opening)
      const first=firsts[0],different=firsts[1]
      const one=rules.advance(opening,first)
      const next=options(one)[0]
      const code=turnCode(key,[first]),replyCode=turnCode(key,[first,next])
      assert(readTurnCode(replyCode,key,rules))
      await selectTwo(a.page);await selectTwo(b.page)
      await play(a.page,first,opening)
      await a.page.waitForFunction(k=>localStorage.getItem(k)!==null,saveKey)
      const aBoard=await labels(a.page)
      await open(a.page)
      assert.equal(await a.page.locator('#bbh-send').inputValue(),code)
      await tap(a.page.locator('#bbh-copy'))
      assert.equal(await a.page.evaluate(()=>navigator.clipboard.readText()),code)
      await close(a.page)

      // Another browser context already owns a separate in-progress game.
      await play(b.page,different,opening)
      await b.page.waitForFunction(k=>localStorage.getItem(k)!==null,saveKey)
      const ownSave=await save(b.page),ownBoard=await labels(b.page)
      assert.notDeepEqual(aBoard,ownBoard)
      await open(b.page)
      await b.page.locator('#bbh-receive').fill('CB2-'+key.toUpperCase()+'-zzzz')
      await tap(b.page.locator('#bbh-preview'))
      assert.match(await b.page.locator('#bbh-result').textContent(),/không hợp lệ/)
      assert(await b.page.locator('#bbh-import').isDisabled())
      await b.page.locator('#bbh-receive').fill(code)
      await tap(b.page.locator('#bbh-preview'))
      assert.match(await b.page.locator('#bbh-result').textContent(),/Mã hợp lệ · 1 lượt/)
      assert.equal(await save(b.page),ownSave)
      const box=await modal(b.page).boundingBox()
      assert.ok(box&&box.x>=-1&&box.x+box.width<=width+1,'Dialog overflow')
      await b.page.screenshot({path:resolve(resultDir,'bang-huu-'+name+'.png')})
      await tap(b.page.locator('#bbh-import'))
      assert.deepEqual(await labels(b.page),aBoard)
      assert.equal(await save(b.page),ownSave)
      assert.match(await b.page.locator('.ban-bang-huu p').textContent(),/bản sao bằng hữu/)
      await play(b.page,next,one)
      await open(b.page)
      assert.equal(await b.page.locator('#bbh-send').inputValue(),replyCode)
      assert.equal(await save(b.page),ownSave,'Playing copied game must not overwrite the local original')
      await close(b.page)
      await tap(b.page.getByRole('button',{name:'Về ván riêng',exact:true}))
      assert.equal(await save(b.page),ownSave)
      assert.deepEqual(await labels(b.page),ownBoard)
      assert.equal(await b.page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true)
      // Finishing an isolated copied game must not create a second result or stamp.
      const cycle=key==='cg'?[[14,13],[0,6],[13,14],[6,0]]:
        key==='ct'?[[64,65],[0,9],[65,64],[9,0]]:null
      const terminal=cycle?[...cycle,...cycle]:[[7,0],[3,1],[11,0],[1,1]]
      const beforeFinal=terminal.slice(0,-1)
      const terminalCode=turnCode(key,beforeFinal)
      const replay=readTurnCode(terminalCode,key,rules)
      assert(replay)
      assert.equal(readTurnCode(turnCode(key,terminal),key,rules),null)
      const statsKey='cb-so-hoi-'+id
      const stats=()=>b.page.evaluate(k=>localStorage.getItem(k),statsKey)
      const ownStats=await stats()
      await open(b.page)
      await b.page.locator('#bbh-receive').fill(terminalCode)
      await tap(b.page.locator('#bbh-preview'))
      await tap(b.page.locator('#bbh-import'))
      await play(b.page,terminal.at(-1),replay.history.at(-1))
      assert.match(await b.page.locator(id==='o-an-quan'?'#luot':'#bao').textContent(),/thắng|Hòa/i)
      assert.equal(await stats(),ownStats,'Terminal copied ván must not enter result statistics')
      assert.equal(await save(b.page),ownSave)
      await open(b.page)
      assert(await b.page.locator('#bbh-copy').isDisabled())
      await close(b.page)
      await tap(b.page.getByRole('button',{name:'Về ván riêng',exact:true}))
      assert.deepEqual(await labels(b.page),ownBoard)
      assert.equal(await save(b.page),ownSave)
      if(id!=='o-an-quan'){
        // Existing shared-position links remain usable, without touching the local save.
        const legacy='the='+first.map(i=>i.toString(36).padStart(2,'0')).join('')
        await b.page.goto(new URL(id+'.html#'+legacy,base).href)
        await b.page.waitForFunction(()=>document.getElementById('van-moi')?.textContent==='Về ván riêng')
        assert.equal(await save(b.page),ownSave)
        assert.equal(await b.page.locator('.ban-bang-huu').count(),0)
      }
      assert.deepEqual(errors,[])
      row.status='pass'
    }catch(error){
      failed=true
      row.status='fail';row.error=String(error);row.pageErrors=errors
      if(b?.page)await b.page.screenshot({path:resolve(resultDir,'bang-huu-'+name+'-failure.png')}).catch(()=>{})
    }finally{await Promise.all([a?.context.close(),b?.context.close()]);console.log(name,row.status,row.error||'')}
  }
}finally{await browser.close();writeFileSync(resolve(resultDir,'bang-huu-results.json'),JSON.stringify(rows,null,2))}
assert(!failed,'Bàn bằng hữu failures; see browser QA artifacts.')
