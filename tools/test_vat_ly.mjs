import {test} from 'node:test'
import assert from 'node:assert/strict'
import {loXo,lacTatDan,roi,bat,truot,loXoGoc,taoDay,buocDay,duongDay,vongViec,tungHot,nemXien} from '../assets/js/vat-ly.js'
import {vanTocCon,chamVanh,huongTua,tocDoXu,quangTruot,TRONG_LUC_SAN,GIAY_BAY} from '../assets/js/san-hoi-song.js'
import {throwBall,strike,contactMotion} from '../assets/js/san-hoi.js'
import {taoKhoi,buocKhoi,yenLang,hinhKhoi} from '../assets/js/to-he-song.js'
import {diemBuoc,tocGio} from '../assets/js/xuong-dieu-song.js'

const gan=(a,b,saiSo)=>assert.ok(Math.abs(a-b)<=saiSo,a+' khác '+b)

test('dao động tắt dần bắt đầu đúng chỗ và nhỏ dần',()=>{
  assert.equal(loXo(0),1)
  assert.equal(lacTatDan(0),0)
  assert.ok(Math.abs(loXo(3))<.01&&Math.abs(lacTatDan(3))<.05)
})
test('vật rơi theo trọng lực, mỗi lần nảy thấp hơn rồi nằm yên',()=>{
  const v={x:0,y:0,vx:60,vy:0},dinh=[]
  let cham=0,truoc=0,yTruoc=0
  for(let i=0;i<1200;i++){
    const c=roi(v,1/240,{g:900,san:200,nay:.5,maSat:.8})
    if(c)cham++
    if(truoc<0&&v.vy>=0&&yTruoc<200)dinh.push(200-yTruoc)
    truoc=v.vy;yTruoc=v.y
    assert.ok(v.y<=200)
  }
  assert.ok(cham>=2)
  for(let i=1;i<dinh.length;i++)assert.ok(dinh[i]<dinh[i-1])
  assert.equal(v.y,200);assert.equal(v.vy,0);assert.ok(Math.abs(v.vx)<1)
})
test('phản xạ chỉ đổi phần vận tốc đâm vào mặt va chạm',()=>{
  assert.deepEqual(bat(100,50,-1,0,.5),[-50,50])
  assert.deepEqual(bat(100,50,1,0,.5),[100,50])
})
test('trượt ma sát: quãng đường bằng v²/2a và dừng hẳn',()=>{
  const m=truot(300,900)
  gan(m.quang,50,1e-9)
  gan(m.tai(m.thoiGian),50,1e-9)
  assert.equal(m.tai(9),m.tai(m.thoiGian))
})
test('lò xo góc quay theo đường ngắn nhất',()=>{
  const s={goc:170,van:0}
  loXoGoc(s,-170,1/60)
  assert.ok(s.goc>170)
})
test('dải lụa giữ nguyên chiều dài và ngả theo gió',()=>{
  const day=taoDay(8,0,0,10)
  for(let i=0;i<600;i++)buocDay(day,0,0,1/60,{dai:10,g:700,gioX:400,can:3})
  for(let i=1;i<day.length;i++)gan(Math.hypot(day[i].x-day[i-1].x,day[i].y-day[i-1].y),10,1e-6)
  assert.ok(day.at(-1).x>20&&day.at(-1).y>0)
  assert.match(duongDay(day),/^M0 0 Q/)
})
test('hai khung hình trùng giờ hoặc rất sát nhau không làm dây mất hay văng',()=>{
  const day=taoDay(8,0,0,10)
  for(const dt of [1/60,0,1/60,1e-6,.05,0,1/240,1/60]){
    buocDay(day,0,0,dt,{dai:10,g:700,gioX:300})
    for(const p of day)assert.ok([p.x,p.y,p.vx,p.vy].every(Number.isFinite))
  }
  assert.doesNotMatch(duongDay(day),/NaN/)
  assert.ok(Math.max(...day.map(p=>Math.hypot(p.vx,p.vy)))<5000)
})
test('vòng lặp tự dừng khi hết việc',()=>{
  const hang=[],win={requestAnimationFrame:f=>hang.push(f),cancelAnimationFrame(){}}
  const vong=vongViec(win)
  let lan=0
  vong.them(()=>++lan<3)
  for(let t=16;hang.length;t+=16)hang.shift()(t)
  assert.equal(lan,3)
})
test('vận tốc quả còn khớp với đường bay đang dùng',()=>{
  const e=1e-5
  for(const t of [0,.4,1]){
    const a=throwBall(520,200,68,t-e),b=throwBall(520,200,68,t+e),[vx,vy]=vanTocCon(520,200,68,t)
    gan(vx,(b[0]-a[0])/(2*e)/GIAY_BAY,.01)
    gan(vy,(b[1]-a[1])/(2*e)/GIAY_BAY,.01)
  }
  gan(TRONG_LUC_SAN,(vanTocCon(520,200,0,1)[1]-vanTocCon(520,200,0,0)[1])/GIAY_BAY,1e-9)
})
test('vành vòng chỉ chạm khi quả không lọt trọn và chưa đi quá xa',()=>{
  assert.equal(chamVanh(450,178,450,178),false)
  assert.equal(chamVanh(510,178,450,178),true)
  assert.equal(chamVanh(560,178,450,178),false)
})
test('tua quả còn luôn kéo về phía sau hướng bay',()=>{
  gan(huongTua(0,-500),0,1e-9)
  assert.ok(huongTua(-500,0)<0&&huongTua(-500,0)>-90)
})
test('xu bị đánh đi nhanh hơn khi quân cái còn nhiều đà và không chui vào xu khác',()=>{
  const coin={x:450,y:330},shot=strike(450,200,[coin]),[dx,dy]=contactMotion(shot,0),n=[dx/30,dy/30]
  assert.ok(tocDoXu(shot,0,n,.1)>tocDoXu(shot,0,n,.8))
  assert.ok(tocDoXu(shot,0,n,1)>=110)
  assert.equal(quangTruot(0,0,[1,0],200,[]),200)
  assert.ok(quangTruot(0,0,[1,0],200,[{x:100,y:0}])<=52)
})

test('khối bột rơi, lún giữ nguyên diện tích rồi nằm yên',()=>{
  const k=taoKhoi(170)
  let cham=0,lunNhat=0
  for(let i=0;i<1200&&!yenLang(k);i++){
    cham=Math.max(cham,buocKhoi(k,1/240))
    lunNhat=Math.max(lunNhat,k.s)
    const h=hinhKhoi(1,k)
    gan(h.sx*h.sy,1,1e-9)
    assert.ok(k.h>=0)
  }
  gan(cham,Math.sqrt(2*2600*170),40)
  assert.ok(lunNhat>.08&&lunNhat<=.32)
  assert.ok(yenLang(k))
})
test('đuôi diều buộc đúng điểm dưới thân khi diều nghiêng',()=>{
  assert.deepEqual(diemBuoc('translate(400.00 200.00) rotate(0.00) scale(.46)',100),[400,246])
  const [x,y]=diemBuoc('translate(400.00 200.00) rotate(90.00) scale(.46)',100)
  gan(x,354,1e-9);gan(y,200,1e-9)
  assert.equal(diemBuoc('',72),null)
  assert.ok(tocGio(3,0)>tocGio(1,0))
})

test('hột nảy thấp dần rồi nằm trên bàn',()=>{
  const {mau,cham,thoiGian}=tungHot()
  assert.ok(cham.length>=3&&thoiGian>.6&&thoiGian<1.6)
  assert.equal(mau.at(-1)[1],0)
  const dinh=cham.slice(0,-1).map((c,i)=>Math.max(...mau.filter(([t])=>t>c&&t<cham[i+1]).map(([,h])=>h),0))
  for(let i=1;i<dinh.length;i++)assert.ok(dinh[i]<dinh[i-1])
})
test('sỏi bay đúng từ ô này sang ô kia qua một đỉnh',()=>{
  const d=nemXien(100,40,30)
  assert.deepEqual([d[0].x,d[0].y,d.at(-1).x,d.at(-1).y],[0,0,100,40])
  assert.equal(d[5].y,20-30)
})
