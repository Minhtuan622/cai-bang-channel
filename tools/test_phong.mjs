import {test} from 'node:test'
import assert from 'node:assert/strict'
import {CHU,taoMa,docMa,rng,taoPhien,loiChu} from '../assets/js/phong.js'

test('mã phòng đủ dài, đọc được cả từ liên kết mời và bỏ mã sai',()=>{
  const ma=taoMa(()=>.5)
  assert.equal(ma.length,6);assert.ok([...ma].every(c=>CHU.includes(c)))
  assert.equal(docMa(ma.toLowerCase()),ma)
  assert.equal(docMa('https://x.test/co-tuong.html?phong='+ma),ma)
  assert.equal(docMa(' '+ma.slice(0,3)+'-'+ma.slice(3)+' '),ma)
  for(const sai of ['','ABC','ABCDEFG','ABCDE1','<b>ABC',null,'x'.repeat(500)])assert.equal(docMa(sai),null)
  assert.ok(loiChu('peer-unavailable').length>10&&loiChu('lạ').length>10)
})
test('cùng hạt giống thì cùng dãy số',()=>{
  const a=rng(42),b=rng(42),c=rng(43)
  const x=[a(),a(),a()]
  assert.deepEqual(x,[b(),b(),b()]);assert.notDeepEqual(x,[c(),c(),c()])
  assert.ok(x.every(v=>v>=0&&v<1))
})

// Trò đếm đơn giản: hai bên lần lượt cộng số.
function doi(){
  const may=[],hang=[]
  const tao=vai=>{
    const m={so:[],loi:[]}
    m.phien=taoPhien({vai,tro:'dem',khoiDau:()=>({seed:7}),
      gui:x=>hang.push([1-vai,JSON.parse(JSON.stringify(x))]),
      batDau:d=>{m.dau=d;m.so=[]},
      hopLe:(a,v)=>Number.isInteger(a.n)&&v===m.so.length%2,
      apDung:a=>{m.so.push(a.n)},
      loi:e=>m.loi.push(e.message)})
    may[vai]=m
    return m
  }
  async function chuyen(){
    for(let i=0;i<50;i++){
      for(const m of may)await m?.phien.xong()
      if(!hang.length)return
      const [den,x]=hang.shift()
      may[den]?.phien.nhan(x)
    }
  }
  return {tao,chuyen,may,hang}
}
test('hai máy áp cùng các nước theo cùng thứ tự, nước sai lượt bị bỏ',async()=>{
  const d=doi(),chu=d.tao(0),khach=d.tao(1)
  khach.phien.noi();await d.chuyen()
  assert.deepEqual(khach.dau,{seed:7})
  chu.phien.di({n:1});await d.chuyen()
  chu.phien.di({n:99});await d.chuyen() // chưa tới lượt chủ
  khach.phien.di({n:2});await d.chuyen()
  khach.phien.di({n:98});await d.chuyen()
  chu.phien.di({n:3});await d.chuyen()
  assert.deepEqual(chu.so,[1,2,3]);assert.deepEqual(khach.so,[1,2,3])
})
test('khách vào lại được dựng đúng ván đang dở',async()=>{
  const d=doi(),chu=d.tao(0),khach=d.tao(1)
  khach.phien.noi();await d.chuyen()
  chu.phien.di({n:1});await d.chuyen()
  khach.phien.di({n:2});await d.chuyen()
  khach.phien.dong()
  const lai=d.tao(1)
  lai.phien.noi();await d.chuyen()
  assert.deepEqual(lai.so,[1,2]);assert.deepEqual(chu.so,[1,2])
})
test('tin lạ hoặc phòng trò khác không làm hỏng ván',async()=>{
  const d=doi(),chu=d.tao(0),khach=d.tao(1)
  khach.phien.noi();await d.chuyen()
  for(const x of [null,5,'a',{},{t:1},{t:'xin'},{t:'xin',a:null},{t:'xin',a:{n:'1'}},{t:'ca',viec:1},{t:'xin',a:{n:1,x:'y'.repeat(70000)}}])chu.phien.nhan(x)
  await d.chuyen()
  assert.deepEqual(chu.so,[]);assert.deepEqual(chu.loi,[])
  chu.phien.nhan({t:'chao',tro:'khac'});await d.chuyen()
  assert.deepEqual(khach.loi,['khac-tro'])
})

test('sân hai người dựng giống nhau từ cùng hạt giống và nằm trong tầm ném',async()=>{
  const {sanChung,lechXu,layout}=await import('../assets/js/san-hoi.js')
  for(const seed of [0,1,123456,4294967294]){
    for(let v=0;v<5;v++){
      const s=sanChung(seed,v)
      assert.deepEqual(s,sanChung(seed,v))
      assert.ok(s.tx>=290&&s.tx<=555&&s.ty>=124&&s.ty<=264)
      assert.equal(Math.abs(s.wind),[0,34,68,102,136][v])
    }
    assert.ok(Math.abs(lechXu(seed))<=18)
    assert.equal(layout(lechXu(seed)).length,8)
  }
})

test('bầu cua hai người: đặt trong ví mình, chốt rồi mới lắc, khách không được tự lắc',async()=>{
  const {vanDoi,hopLeDoi,tinhDoi}=await import('../assets/js/bau-cua.js')
  const v=vanDoi()
  assert.ok(hopLeDoi(v,{t:'dat',f:2},1));assert.ok(!hopLeDoi(v,{t:'dat',f:6},0));assert.ok(!hopLeDoi(v,{t:'dat',f:1},2))
  assert.ok(!hopLeDoi(v,{t:'chot'},0),'chưa đặt thì chưa chốt')
  v.cuoc=[[0,0],[1]]
  v.chot=[true,false]
  assert.ok(!hopLeDoi(v,{t:'dat',f:0},0));assert.ok(!hopLeDoi(v,{t:'xoa'},0));assert.ok(hopLeDoi(v,{t:'rut'},1))
  assert.ok(!hopLeDoi(v,{t:'lac',d:[0,0,0]},1));assert.ok(!hopLeDoi(v,{t:'lac',d:[0,0,9]},0));assert.ok(hopLeDoi(v,{t:'lac',d:[0,0,1]},0))
  assert.deepEqual(tinhDoi(v,[0,0,2]),{vi:[34,29],lai:[4,-1]})
  assert.ok(!hopLeDoi(v,{t:'moi'},1));v.vi=[0,60];assert.ok(hopLeDoi(v,{t:'moi'},1))
})

test('đua hai máy: đủ hai người sẵn sàng mới bắt đầu, đủ hai điểm mới xong',async()=>{
  const {vanDua,hopLeDua,apDua,thangThua}=await import('../assets/js/tro-nhanh.js')
  const v=vanDua()
  assert.ok(!hopLeDua(v,{t:'dau',seed:1},0));assert.ok(!hopLeDua(v,{t:'xong',d:3},0))
  apDua(v,{t:'san'},1);assert.ok(!hopLeDua(v,{t:'san'},1));assert.ok(hopLeDua(v,{t:'san'},0));apDua(v,{t:'san'},0)
  assert.ok(!hopLeDua(v,{t:'dau',seed:1},1));assert.ok(hopLeDua(v,{t:'dau',seed:1},0));apDua(v,{t:'dau',seed:9},0)
  assert.ok(!hopLeDua(v,{t:'xong',d:-1},0));apDua(v,{t:'xong',d:12},0);assert.ok(!hopLeDua(v,{t:'xong',d:13},0));assert.ok(v.dau)
  apDua(v,{t:'xong',d:30},1);assert.ok(!v.dau);assert.deepEqual(v.diem,[12,30])
  assert.equal(thangThua(v.diem,p=>'P'+p),'P1 thắng 30 - 12!')
  assert.ok(hopLeDua(v,{t:'san'},0));apDua(v,{t:'san'},0);assert.deepEqual(v.diem,[null,null])
})
test('cùng hạt giống thì nhảy sạp và rồng rắn dựng cùng một sân',async()=>{
  const nhay=await import('../assets/js/nhay-sap.js'),ran=await import('../assets/js/rong-ran.js')
  const nhip=s=>{const g=nhay.create(rng(s));g.reset();return g.notes().map(n=>[n.at,n.side])}
  assert.deepEqual(nhip(5),nhip(5))
  const san=s=>{const g=ran.create(rng(s));g.reset();return JSON.stringify(g.view())}
  assert.equal(san(5),san(5))
  const day=s=>{const r=rng(s),ds=[];for(let n=0;n<40;n++)ds.push(nhay.nextNote(ds,n,r));return JSON.stringify(ds)}
  assert.equal(day(5),day(5))
  assert.notEqual(day(5),day(6))
})
