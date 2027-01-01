// Chơi online: hai trang nối phòng rồi đi cùng một ván.
// Mặc định dùng đường truyền giữa hai thẻ (không cần mạng ngoài). ONLINE=that nối thật qua PeerJS.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'

const base=new URL(process.env.BASE_URL||'http://127.0.0.1:8787')
assert.ok(['127.0.0.1','[::1]','localhost'].includes(base.hostname)&&base.protocol==='http:'&&base.pathname==='/','Loopback QA only')
const that=process.env.ONLINE==='that'
const require=createRequire(import.meta.url)
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright')
const out=resolve(process.env.ARTIFACT_DIR||'_qa-browser-results')
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({headless:true})
const failures=[],done=[]

async function trang(context,errors,path){
 const page=await context.newPage()
 page.on('pageerror',e=>errors.push(e.message))
 // Lỗi in ra bảng điều khiển cũng tính là hỏng.
 // Bỏ qua lỗi tải tài nguyên: đường ra ngoài bị chặn sẵn trong lượt kiểm này.
 page.on('console',m=>{if(m.type()==='error'&&!m.text().startsWith('Failed to load resource'))errors.push(m.text().slice(0,200))})
 await page.goto(new URL(path,base).href,{waitUntil:'load'})
 return page
}
export async function phong(ten,[width,height],choi){
 const errors=[],contexts=[]
 const mo=async()=>{
  const c=await browser.newContext({viewport:{width,height},reducedMotion:'reduce',serviceWorkers:'block'})
  if(!that)await c.route('**/*',r=>new URL(r.request().url()).origin===base.origin?r.continue():r.abort())
  contexts.push(c)
  return c
 }
 let a,b
 try{
  // Nối thật thì mỗi người một trình duyệt riêng; nối thử thì hai thẻ chung một trình duyệt.
  const ca=await mo(),cb=that?await mo():ca
  const them=that?'':'?kenh=tab'
  a=await trang(ca,errors,ten+'.html'+them)
  await a.locator('.phong-mo').click()
  await a.locator('.phong-tao').click()
  const ma=await a.locator('.phong-ma').textContent()
  assert.match(ma,/^[A-Z2-9]{6}$/)
  await a.locator('.phong-tin',{hasText:'Đang chờ'}).waitFor({timeout:30000})
  b=await trang(cb,errors,ten+'.html'+them+(that?'?':'&')+'phong='+ma)
  // Người được mời nhìn thấy ngay nút Vào phòng, không phải tự tìm.
  await b.waitForFunction(()=>{const r=document.querySelector('.phong-nhap').getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight},null,{timeout:15000})
  await b.locator('.phong-nhap').click()
  for(const p of [a,b])await p.locator('.phong-tin',{hasText:'Đã nối'}).waitFor({timeout:30000})
  // Ván chung dựng xong ở cả hai máy rồi mới đi nước đầu.
  for(const p of [a,b])await p.locator('.phong.dang').waitFor({timeout:30000})
  await choi(a,b)
  for(const p of [a,b])assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Tràn ngang')
  await a.screenshot({path:resolve(out,'online-'+ten+'-'+width+'.png')})
  await b.locator('.phong-roi').click()
  await a.locator('.phong-tin',{hasText:'rời phòng'}).waitFor({timeout:30000})
  assert.deepEqual(errors,[])
  done.push(ten+' '+width)
 }catch(e){
  failures.push(ten+' '+width+': '+e.message.split('\n')[0]+(errors.length?' | '+errors.join(' | '):''))
  await a?.screenshot({path:resolve(out,'online-loi-a-'+ten+'-'+width+'.png')}).catch(()=>{})
  await b?.screenshot({path:resolve(out,'online-loi-b-'+ten+'-'+width+'.png')}).catch(()=>{})
 }finally{for(const c of contexts)await c.close()}
}

// Đi một nước: thử từng quân cho tới khi có điểm đến.
async function diCo(page,bang,quan){
 const cac=page.locator(bang+' '+quan)
 await cac.first().waitFor()
 for(let i=0;i<await cac.count();i++){
  await cac.nth(i).click()
  const dich=page.locator(bang+' button.target')
  if(await dich.count()){await dich.first().click();return}
 }
 throw new Error('Không có nước đi')
}
const dem=(page,n)=>page.waitForFunction(v=>document.getElementById('dem').textContent===v,String(n))
const coHaiLuot=(bang,khach)=>async(a,b)=>{
 assert.equal(await b.locator(bang+' button:enabled').count(),0,'Khách đi được khi chưa tới lượt')
 assert.equal(await b.locator(bang+'.lat').count(),1,'Bàn của khách chưa xoay')
 assert.equal(await a.locator(bang+'.lat').count(),0)
 // Bàn của khách: quân ô đầu nằm dưới, và cạnh gần vẫn to hơn cạnh xa.
 const oDauCuoi=p=>p.locator(bang+' button').evaluateAll(c=>[c[0],c.at(-1)].map(e=>{const r=e.getBoundingClientRect();return {y:r.top,w:r.width}}))
 const [chuDau,chuCuoi]=await oDauCuoi(a),[khachDau,khachCuoi]=await oDauCuoi(b)
 assert.ok(chuDau.y<chuCuoi.y&&chuDau.w<chuCuoi.w,'Bàn chủ phòng sai hướng '+JSON.stringify([chuDau,chuCuoi]))
 assert.ok(khachDau.y>khachCuoi.y&&khachDau.w>khachCuoi.w,'Bàn của khách sai phối cảnh '+JSON.stringify([khachDau,khachCuoi]))
 await diCo(a,bang,'button.red:enabled')
 for(const p of [a,b])await dem(p,1)
 assert.equal(await a.locator(bang+' button:enabled').count(),0,'Chủ đi được hai lượt')
 await diCo(b,bang,khach)
 for(const p of [a,b])await dem(p,2)
}

// Ném còn, đánh đáo: hai bên luân phiên trên cùng một sân.
const san=dauThu=>async(a,b)=>{
 const nut=p=>p.locator('#choi')
 const chu=(p,t)=>p.locator('#luot',{hasText:t}).waitFor()
 const sanGiong=()=>Promise.all([a,b].map(p=>p.evaluate(id=>document.getElementById(id).outerHTML.match(/(transform|d)="[^"]*"/g).join(),dauThu)))
 const [x,y]=await sanGiong()
 assert.equal(x,y,'Hai máy thấy sân khác nhau')
 await chu(a,'· Bạn');await chu(b,'· Bạn kia')
 assert.ok(await nut(b).isDisabled())
 await nut(a).click()
 await chu(b,/· Bạn$/);await chu(a,'· Bạn kia')
 assert.ok(await nut(a).isDisabled())
 await nut(b).click()
 await chu(a,/· Bạn$/)
 const so=async p=>(await p.locator('#diem').textContent()).match(/\d+/g)
 assert.deepEqual(await so(a),await so(b))
}
async function sanSang(a,b){
 await a.locator('#choi',{hasText:'Sẵn sàng'}).click()
 await b.locator('#man-tin',{hasText:'Bạn kia đã sẵn sàng'}).waitFor()
 await b.locator('#choi',{hasText:'Sẵn sàng'}).click()
}
export const KICH_BAN={
 'co-tuong':coHaiLuot('#ky-ban','button.piece:not(.red):enabled'),
 'co-ganh':coHaiLuot('#ky-ban','button.piece:not(.red):enabled'),
 'nem-con':san('cot'),
 'danh-dao':san('tien'),
 'bau-cua':async(a,b)=>{
  await a.locator('#mat button').nth(0).click()
  await a.locator('#mat button').nth(0).click()
  await b.locator('#mat button').nth(3).click()
  await b.locator('.hai-vi button',{hasText:'Bạn kia · 28'}).waitFor()
  await a.locator('#lac').click()
  await b.locator('#tin',{hasText:'Bạn đặt 1'}).waitFor()
  await b.locator('#lac').click()
  for(const p of [a,b])await p.locator('#tin',{hasText:/Bầu|Cua|Tôm|Cá|Gà|Nai/}).waitFor()
  const mat=p=>p.locator('#dia i').evaluateAll(d=>d.map(x=>x.className))
  assert.deepEqual(await mat(a),await mat(b))
  const vi=async p=>(await p.locator('.hai-vi button').allTextContents()).map(t=>+t.match(/(\d+) điểm/)[1])
  assert.deepEqual(await vi(a),await vi(b))
 },
 'nhay-sap':async(a,b)=>{
  await sanSang(a,b)
  // Không bấm gì thì cả hai kẹp chân ba lần là hết ván.
  for(const p of [a,b])await p.locator('#man-ten',{hasText:/Hòa|thắng/}).waitFor({timeout:30000})
  assert.equal(await a.locator('#man-ten').textContent(),'Hòa nhau 0 đều!')
  for(const p of [a,b])await p.locator('#choi:enabled',{hasText:'Đấu lại'}).waitFor()
 },
 'danh-du':async(a,b)=>{
  await sanSang(a,b)
  for(const p of [a,b])await p.locator('#man').waitFor({state:'hidden'})
 },
 'rong-ran':async(a,b)=>{
  await sanSang(a,b)
  for(const p of [a,b])await p.locator('#man').waitFor({state:'hidden'})
 },
 'o-an-quan':async(a,b)=>{
  assert.equal(await b.locator('#ban-co button:enabled').count(),0)
  await a.locator('#ban-co button.dan:enabled').first().click()
  await a.locator('#phai').click()
  await b.locator('#ket-qua',{hasText:'Bạn kia rải'}).waitFor()
  await b.locator('#ban-co button.dan:enabled').first().click()
  await b.locator('#trai').click()
  await a.locator('#ket-qua',{hasText:'Bạn kia rải'}).waitFor()
  const diem=p=>p.locator('.diem b').allTextContents()
  assert.deepEqual(await diem(a),await diem(b))
 }
}
export const CHUNG_MAY={
 'nhay-sap':async p=>{
  await p.locator('.ru-ban').click()
  await p.waitForFunction(()=>{const r=document.querySelector('.phong-kieu').getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight})
  await p.locator('.phong-kieu select').selectOption('hai')
  await p.locator('#choi',{hasText:'Người 1 chơi'}).click()
  await p.locator('#choi',{hasText:'Người 2 chơi'}).waitFor({timeout:30000})
  await p.waitForTimeout(600)
  await p.locator('#choi').click()
  await p.locator('#choi',{hasText:'Đấu lại'}).waitFor({timeout:30000})
  await p.locator('.phong-kieu select').selectOption('mot')
  await p.locator('#choi',{hasText:/^Chơi$/}).waitFor()
 },
 'bau-cua':async p=>{
  await p.locator('.phong-kieu select').selectOption('hai')
  await p.locator('#mat button').nth(0).click()
  await p.locator('.hai-vi button').nth(1).click()
  await p.locator('#mat button').nth(1).click()
  await p.locator('.hai-vi button',{hasText:'Người 2 · 29'}).waitFor()
  await p.locator('#lac').click()
  await p.locator('#tin',{hasText:'Người 2'}).waitFor()
  await p.locator('.phong-kieu select').selectOption('mot')
  await p.locator('#vi',{hasText:'Còn 30 điểm'}).waitFor()
 },
 'nem-con':async p=>{
  await p.locator('.phong-kieu select').selectOption('hai')
  for(let n=0;n<10;n++){
   await p.locator('#luot',{hasText:'Người '+(n%2+1)}).waitFor()
   await p.locator('#choi').click()
  }
  await p.locator('#tin',{hasText:/thắng|Hòa/}).waitFor()
  await p.locator('.phong-kieu select').selectOption('mot')
  await p.locator('#luot',{hasText:'Lượt 1/5'}).waitFor()
 },
 'danh-dao':async p=>{
  await p.locator('.phong-kieu select').selectOption('hai')
  await p.locator('#luot',{hasText:'Người 1'}).waitFor()
  await p.locator('#choi').click()
  await p.locator('#luot',{hasText:'Người 2'}).waitFor()
  await p.locator('.phong-kieu button').click()
  await p.locator('#luot',{hasText:'Người 1'}).waitFor()
 }
}
export async function motMay(ten,[width,height],choi){
 const errors=[]
 const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce',serviceWorkers:'block'})
 await context.route('**/*',r=>new URL(r.request().url()).origin===base.origin?r.continue():r.abort())
 try{
  const p=await trang(context,errors,ten+'.html')
  await choi(p)
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Tràn ngang')
  await p.screenshot({path:resolve(out,'chung-may-'+ten+'-'+width+'.png')})
  assert.deepEqual(errors,[])
  done.push('chung máy '+ten+' '+width)
 }catch(e){
  failures.push('chung máy '+ten+' '+width+': '+e.message.split('\n')[0]+(errors.length?' | '+errors.join(' | '):''))
 }finally{await context.close()}
}
try{
 if(!that)for(const size of [[1280,900],[390,844]])
  for(const [ten,choi] of Object.entries(CHUNG_MAY))await motMay(ten,size,choi)
 for(const size of that?[[390,844]]:[[1280,900],[390,844]])
  for(const [ten,choi] of Object.entries(KICH_BAN))
   if(!that||ten==='co-tuong')await phong(ten,size,choi)
}finally{await browser.close()}
writeFileSync(resolve(out,'online.json'),JSON.stringify({that,done,failures},null,1))
console.log(done.join('\n'))
// Ghi chú hiện ngay trên lượt kiểm tra, để đọc được khi không tải được nhật ký.
for(const f of failures)console.log('::error title=Chơi online::'+f)
assert.deepEqual(failures,[])
