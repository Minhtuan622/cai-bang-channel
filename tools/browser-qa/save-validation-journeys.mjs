import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {start as chessStart,legal as chessLegal,after as chessAfter} from '../../assets/js/co-tuong.js'
import {start as ganhStart,legal as ganhLegal,move as ganhMove} from '../../assets/js/co-ganh.js'
import {start as quanStart,move as quanMove} from '../../assets/js/o-an-quan.js'
import {validateGameSave} from '../../assets/js/giu-van.js'
const base=new URL(process.env.BASE_URL||'http://127.0.0.1:8787')
assert.ok(['127.0.0.1','[::1]','localhost'].includes(base.hostname)&&base.protocol==='http:'&&!base.username&&!base.password&&base.pathname==='/','Loopback QA only')
const require=createRequire(import.meta.url),{chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright')
const browser=await chromium.launch({headless:true})
const out=resolve(process.env.ARTIFACT_DIR||'_qa-browser-results');mkdirSync(out,{recursive:true})
const report=[],key=id=>'cb-hoi-v1-'+id
const env=(time,data,detail='Ván tổng hợp kiểm thử')=>JSON.stringify({time,data,detail})
const g=ganhStart(),gMove=ganhLegal(g)[0],c=chessStart(),cMove=[64,65],cAfter=chessAfter(c,cMove)
const legalChess={duo:true,history:[{b:c,side:1},{b:cAfter,side:-1,move:cMove,note:'Ván nguyên bản'}]}
const brokenChess={...legalChess,history:legalChess.history.map((h,i)=>i===1?{...h,b:h.b.map((p,j)=>j===30?99:p)}:h)}
const legalQuan={duo:true,state:quanMove(quanStart(),7,-1)}
const brokenQuan={...legalQuan,state:{...legalQuan.state,pits:legalQuan.state.pits.map((p,i)=>i===3?-1:p)}}
const seeds={
 [key('co-tuong')]:env(6000,brokenChess),
 [key('o-an-quan')]:env(5000,brokenQuan),
 [key('bau-cua')]:env(4000,{balance:30,bets:['0'],previous:[1,2,3]}),
 [key('danh-dao')]:env(3000,{round:1,score:2,coins:[[]],power:'50'}),
 [key('co-ganh')]:env(2000,{duo:true,history:[g,ganhMove(g,gMove)]}),
 [key('nem-con')]:env(1000,{round:1,score:1,wind:34,tx:345,ty:178,aim:'0',power:'50'}),
 'cb-xuong-dieu-v1':'synthetic unrelated kite',
 'cb-dong-ho-v1':'synthetic unrelated print',
 'cb-so-hoi-nem-con':'synthetic unrelated score'
}
const read=(page,id)=>page.evaluate(k=>localStorage.getItem(k),key(id))
const mapURL=new URL('hoi-lang.html',base).href
try{
 for(const [width,height] of [[1280,900],[768,1024],[390,844],[320,740]]){
   const mobile=width<500,row={width,height}
   const context=await browser.newContext({viewport:{width,height},hasTouch:mobile,reducedMotion:'reduce',serviceWorkers:'block'})
   await context.route('**/*',route=>new URL(route.request().url()).origin===base.origin?route.continue():route.abort())
   await context.addInitScript(({seeds})=>{
     if(!sessionStorage.getItem('save-validation-fixture')){
       for(const [k,v] of Object.entries(seeds))localStorage.setItem(k,v)
       sessionStorage.setItem('save-validation-fixture','1')
     }
     localStorage.setItem('cb-motion','off')
   },{seeds})
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(10000)
   const activate=loc=>mobile?loc.tap():loc.click()
   const open=async(id)=>{
     await activate(page.locator('.diem-hoi[href="'+id+'.html"]'))
     await page.waitForURL(new URL(id+'.html',base).href)
   }
   const back=async()=>{await activate(page.locator('main .dinh a[href="hoi-lang.html"]'));await page.waitForURL(mapURL)}
   const unchanged=async ids=>{for(const id of ids)assert.equal(await read(page,id),seeds[key(id)])}
   const chessTurn=async move=>{await activate(page.locator('#ky-ban button').nth(move[0]));await activate(page.locator('#ky-ban button').nth(move[1]))}
   const pitIndex=[0,1,2,3,4,5,6,11,10,9,8,7]
   const pitTurn=async(pit,direction)=>{await activate(page.locator('#ban-co button').nth(pitIndex.indexOf(pit)));await activate(page.locator('#'+direction));await page.waitForFunction(()=>document.getElementById('huong')?.hidden===true)}
   try{
     await page.goto(mapURL,{waitUntil:'domcontentloaded'})
     const resume=page.locator('#choi-tiep')
     await resume.waitFor({state:'visible'})
     assert.equal(await resume.getAttribute('href'),'co-ganh.html?van=tiep','latest malformed records must not win resume')
     const badges=await page.locator('.diem-hoi.van-do').evaluateAll(items=>items.map(a=>a.getAttribute('href')).sort())
     assert.deepEqual(badges,['co-ganh.html','nem-con.html'])
     for(const id of ['co-tuong','o-an-quan','bau-cua','danh-dao','co-ganh','nem-con'])assert.equal(await read(page,id),seeds[key(id)])
     await activate(resume);await page.waitForURL(new URL('co-ganh.html?van=tiep',base).href)
     assert.equal(await page.locator('#dem').textContent(),'1')
     assert.equal(await page.locator('#kieu').inputValue(),'two')
     assert.equal(await page.locator('#van-luu-loi').count(),0)
     await unchanged(['co-ganh','nem-con'])
     await back();await open('co-tuong')
     await page.locator('#van-luu-loi').waitFor({state:'visible'})
     assert.equal(await page.locator('#dem').textContent(),'0')
     await unchanged(['co-tuong'])
     await page.locator('#kieu').selectOption('two')
     await chessTurn(cMove);await page.waitForFunction(()=>document.getElementById('dem')?.textContent==='1')
     await unchanged(['co-tuong'])
     page.once('dialog',d=>d.dismiss())
     await activate(page.locator('#van-luu-loi button'));await unchanged(['co-tuong'])
     page.once('dialog',d=>d.accept())
     await activate(page.locator('#van-luu-loi button'))
     await page.waitForFunction(k=>localStorage.getItem(k)===null,key('co-tuong'))
     const reply=chessLegal(cAfter,-1)[0]
     await chessTurn(reply)
     await page.waitForFunction(k=>localStorage.getItem(k)!==null,key('co-tuong'))
     const recoveredChess=JSON.parse(await read(page,'co-tuong')).data
     assert.equal(recoveredChess.history.length,3);assert.ok(validateGameSave('co-tuong',recoveredChess))
     await back();assert.equal(await resume.getAttribute('href'),'co-tuong.html?van=tiep')
     await open('o-an-quan');await page.locator('#van-luu-loi').waitFor({state:'visible'})
     assert.equal(await page.locator('#ben0 b').textContent(),'0')
     assert.equal(await page.locator('#ben1 b').textContent(),'0')
     await unchanged(['o-an-quan'])
     await page.locator('#kieu').selectOption('two')
     await pitTurn(7,'phai')
     await page.waitForFunction(()=>document.getElementById('ket-qua')?.textContent.includes('rải'))
     await unchanged(['o-an-quan'])
     page.once('dialog',d=>d.accept())
     await activate(page.locator('#van-luu-loi button'))
     await page.waitForFunction(k=>localStorage.getItem(k)===null,key('o-an-quan'))
     await pitTurn(3,'phai')
     await page.waitForFunction(k=>localStorage.getItem(k)!==null,key('o-an-quan'))
     const recoveredQuan=JSON.parse(await read(page,'o-an-quan')).data
     assert.ok(validateGameSave('o-an-quan',recoveredQuan))
     await back();assert.equal(await resume.getAttribute('href'),'o-an-quan.html?van=tiep')
     await open('bau-cua');await page.locator('#van-luu-loi').waitFor()
     await activate(page.locator('#mat button').first());await unchanged(['bau-cua'])
     await back();await open('danh-dao');await page.locator('#van-luu-loi').waitFor()
     await unchanged(['danh-dao','co-ganh','nem-con'])
     assert.deepEqual(await page.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)])),['cb-xuong-dieu-v1','cb-dong-ho-v1','cb-so-hoi-nem-con']),Object.fromEntries(['cb-xuong-dieu-v1','cb-dong-ho-v1','cb-so-hoi-nem-con'].map(k=>[k,seeds[k]])))
     assert.deepEqual(errors,[]);row.ok=true
   }catch(e){row.error=e.stack||String(e);process.exitCode=1;await page.screenshot({path:resolve(out,'save-validation-fail-'+width+'.png'),fullPage:true}).catch(()=>{})}
   finally{report.push(row);await context.close()}
 }
 // Synthetic storage denial must not lead to a page exception or a false resume.
 const blocked=await browser.newContext({viewport:{width:1280,height:900},reducedMotion:'reduce',serviceWorkers:'block'})
 await blocked.route('**/*',route=>new URL(route.request().url()).origin===base.origin?route.continue():route.abort())
 await blocked.addInitScript(()=>{
   const get=Storage.prototype.getItem
   Storage.prototype.getItem=function(k){if(String(k).startsWith('cb-hoi-v1-'))throw new DOMException('Synthetic denied','SecurityError');return get.call(this,k)}
 })
 const page=await blocked.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message))
 try{
   await page.goto(mapURL,{waitUntil:'domcontentloaded'})
   assert.equal(await page.locator('#choi-tiep').isVisible(),false)
   assert.equal(await page.locator('.diem-hoi.van-do').count(),0)
   await page.locator('.diem-hoi[href="co-tuong.html"]').click()
   await page.waitForURL(new URL('co-tuong.html',base).href)
   assert.equal(await page.locator('#dem').textContent(),'0')
   assert.deepEqual(errors,[]);report.push({storageDenied:true,ok:true})
 }catch(e){report.push({storageDenied:true,error:e.stack||String(e)});process.exitCode=1}
 finally{await blocked.close()}
}finally{await browser.close();writeFileSync(resolve(out,'save-validation-report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2))}
