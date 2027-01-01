import {finish,sound,clearResult} from './so-hoi.js'
import './ban-hoi.js'
import {save,read,installInvalidSaveNotice} from './giu-van.js'
import {tungHot} from './vat-ly.js'
import {choiOnline,chonKieu} from './phong.js'
const faces=['Bầu','Cua','Tôm','Cá','Gà','Nai']
export function payout(bets,dice){
  return bets.reduce((total,face)=>{
    const n=dice.filter(v=>v===face).length
    return total+(n?n+1:0)
  },0)
}
// Ván hai người: mỗi người một ví điểm, cùng ăn thua trên một lượt lắc.
export function vanDoi(){return {vi:[30,30],cuoc:[[],[]],chot:[false,false],ketQua:''}}
export function hopLeDoi(v,a,ai){
  if(!a||(ai!==0&&ai!==1))return false
  if(a.t==='dat')return !v.chot[ai]&&Number.isInteger(a.f)&&a.f>=0&&a.f<6&&v.cuoc[ai].length<v.vi[ai]
  if(a.t==='rut'||a.t==='xoa')return !v.chot[ai]&&v.cuoc[ai].length>0
  if(a.t==='chot')return !v.chot[ai]&&(v.cuoc[ai].length>0||!v.vi[ai])
  if(a.t==='lac')return ai===0&&Array.isArray(a.d)&&a.d.length===3&&a.d.every(x=>Number.isInteger(x)&&x>=0&&x<6)
  if(a.t==='moi')return ai===0||v.vi.includes(0)
  return false
}
export function tinhDoi(v,dice){
  const lai=[0,1].map(i=>payout(v.cuoc[i],dice)-v.cuoc[i].length)
  return {vi:v.vi.map((x,i)=>x+lai[i]),lai}
}
const xocHot=()=>[0,1,2].map(()=>Math.floor(Math.random()*6))
if(typeof document!=='undefined'){
  const get=id=>document.getElementById(id)
  const dice=[...get('dia').children]
  let balance=30,bets=[],busy=false,result=''
  const tiles=faces.map((name,i)=>{
    const tile=document.createElement('button')
    tile.innerHTML='<i class="hinh h'+i+'"></i>'+name+'<b></b>'
    tile.onclick=()=>{
      if(duo){lamDoi({t:'dat',f:i});return}
      if(!bets.length)clearDice()
      bets.push(i)
      draw()
    }
    get('mat').append(tile)
    return tile
  })
  let previous=[]
  function clearDice(){
    previous=[]
    for(const die of dice){die.className='';die.textContent='?'}
    for(const tile of tiles)tile.classList.remove('trung')
    result=''
  }
  function show(roll){
    previous=roll
    roll.forEach((v,i)=>{
      dice[i].textContent=''
      dice[i].className='hinh h'+v
      tiles[v].classList.add('trung')
    })
  }
  const tinh=()=>document.documentElement.classList.contains('still')||matchMedia('(prefers-reduced-motion: reduce)').matches
  const cho=ms=>new Promise(done=>setTimeout(done,ms))
  // Ba hột được xóc lên, nảy thấp dần trên bàn; quay chậm lại thì mặt cũng đổi chậm lại.
  async function lan(roll){
    for(const tile of tiles)tile.classList.remove('trung')
    await Promise.all([...dice].map(async(die,i)=>{
      const bay=tungHot({v0:480+i*75}),lau=bay.thoiGian*1000,vong=2+(i===2)
      const goc=t=>360*vong*(1-(1-t/bay.thoiGian)**2)
      die.textContent=''
      die.animate(bay.mau.map(([t,h])=>{
        const lun=h<1&&bay.cham.some(c=>Math.abs(c-t)<.02)
        return {offset:t/bay.thoiGian,
          transform:'translate('+((1-i)*12*(1-t/bay.thoiGian)**2).toFixed(1)+'px,'+(-h).toFixed(1)+'px) rotate('+goc(t).toFixed(0)+'deg) scale('+(lun?'1.14,.86':'1,1')+')'}
      }),{duration:lau,easing:'linear'})
      // Mỗi khi hột lật qua một cạnh thì lộ mặt khác.
      const hen=[]
      let canh=0
      for(const [t] of bay.mau)if(goc(t)>=(canh+1)*90){
        canh=Math.floor(goc(t)/90)
        hen.push(setTimeout(()=>die.className='hinh h'+Math.floor(Math.random()*6),t*1000))
      }
      for(const t of bay.cham.slice(0,1))hen.push(setTimeout(()=>sound('wood'),t*1000))
      await cho(lau)
      hen.forEach(clearTimeout)
      die.className='hinh h'+roll[i]
    }))
    await cho(150)
  }
  // Điểm ăn được bay lên từ ô trúng.
  function mung(roll,dat){
    if(tinh())return
    tiles.forEach((tile,i)=>{
      const cuoc=dat.filter(v=>v===i)
      const an=payout(cuoc,roll)-cuoc.length
      if(an<=0)return
      const box=tile.getBoundingClientRect(),b=document.createElement('b')
      b.className='diem-an';b.textContent='+'+an;b.setAttribute('aria-hidden','true')
      b.style.left=box.left+box.width/2+'px'
      b.style.top=box.top+box.height/2+'px'
      document.body.append(b)
      b.addEventListener('animationend',()=>b.remove())
      tile.animate([{filter:'brightness(1)'},{filter:'brightness(1.35)'},{filter:'brightness(1)'}],{duration:360,iterations:3})
    })
  }
  function draw(restoring=false){
    if(duo){veDoi();return}
    if(!busy&&!restoring)save('bau-cua',balance&&(balance!==30||bets.length||previous.length)?
      {balance,bets,previous,result}:null,(balance-bets.length)+' điểm'+(bets.length?' · Đã đặt '+bets.length:''))
    get('vi').textContent='Còn '+(balance-bets.length)+' điểm'
    get('tin').textContent=result||(bets.length?'Đã đặt '+bets.length+' điểm':'Chọn một hình để đặt điểm.')
    tiles.forEach((tile,i)=>{
      const n=bets.filter(v=>v===i).length
      tile.lastChild.textContent=n||''
      tile.disabled=busy||balance===bets.length
      tile.setAttribute('aria-label',faces[i]+', đã đặt '+n+' điểm')
    })
    get('lac').disabled=get('rut').disabled=get('xoa').disabled=busy||!bets.length
    get('moi').disabled=busy
  }
  get('rut').onclick=()=>{if(duo){lamDoi({t:'rut'});return}bets.pop();draw()}
  get('xoa').onclick=()=>{if(duo){lamDoi({t:'xoa'});return}bets=[];draw()}
  get('moi').onclick=async()=>{
    if(duo){
      if(!online?.dang()){
        if(!await window.hoiBang('Chơi lại, mỗi người 30 điểm?','Chơi lại'))return
        apDoi({t:'moi'},0)
      }else if(hopLeDoi(duo,{t:'moi'},online.vai())){
        if(!duo.vi.includes(0)&&!await window.hoiBang('Chơi lại, mỗi người 30 điểm?','Chơi lại'))return
        online.di({t:'moi'})
      }else get('tin').textContent='Chỉ chủ phòng bắt đầu lại khi cả hai còn điểm.'
      return
    }
    if((balance!==30||bets.length)&&!await window.hoiBang('Chơi lại với 30 điểm?','Chơi lại'))return
    clearResult()
    balance=30
    bets=[]
    clearDice()
    draw()
  }
  get('lac').onclick=async()=>{
    if(duo){
      if(busy)return
      if(online?.dang())lamDoi({t:'chot'})
      else if(duo.cuoc[0].length+duo.cuoc[1].length)apDoi({t:'lac',d:xocHot()},0)
      return
    }
    clearResult()
    sound('dice')
    busy=true
    result='Đang lắc…'
    draw()
    const roll=xocHot()
    if(!tinh())await lan(roll)
    show(roll)
    mung(roll,bets)
    const net=payout(bets,roll)-bets.length
    balance+=net
    finish('bau-cua',net>0?'win':net<0?'loss':'tie',
      (net>0?'Thêm '+net:net<0?'Mất '+(-net):'Hòa')+' điểm · Còn '+balance,balance)
    result=roll.map(v=>faces[v]).join(' · ')+' · '+(net>0?'Thêm '+net+' điểm':net<0?'Mất '+(-net)+' điểm':'Hòa điểm')+(balance?'':' · Hết điểm, chọn Chơi lại.')
    bets=[]
    busy=false
    draw()
  }
  // Hai người: cùng máy thì đổi lượt đặt bằng nút tên, online thì mỗi người một máy.
  let duo=null,online=null,ai=0,the=0
  const ten=p=>online?.dang()?(p===online.vai()?'Bạn':'Bạn kia'):'Người '+(p+1)
  const toi=()=>online?.dang()?online.vai():ai
  const hang=document.createElement('div')
  hang.className='hai-vi'
  hang.hidden=true
  hang.setAttribute('role','group')
  hang.setAttribute('aria-label','Người đang đặt')
  const nutVi=[0,1].map(p=>{
    const b=document.createElement('button')
    b.type='button'
    b.onclick=()=>{ai=p;draw()}
    hang.append(b)
    return b
  })
  get('vi').closest('.chon').after(hang)
  function lamDoi(a){
    if(busy)return
    if(online?.dang())online.di(a)
    else apDoi(a,ai)
  }
  function veDoi(){
    const mine=toi(),dang=!!online?.dang()
    get('vi').textContent='Hai người'
    nutVi.forEach((b,p)=>{
      b.textContent=ten(p)+' · '+(duo.vi[p]-duo.cuoc[p].length)+' điểm'+(duo.chot[p]?' · đã chốt':'')
      b.setAttribute('aria-pressed',String(p===mine))
      b.disabled=dang||busy
    })
    const dat=p=>duo.cuoc[p].length?ten(p)+' đặt '+duo.cuoc[p].length:''
    get('tin').textContent=duo.ketQua||[dat(0),dat(1)].filter(Boolean).join(' · ')||(dang?'Đặt điểm rồi bấm Chốt.':'Chọn người, chọn hình để đặt điểm.')
    tiles.forEach((tile,i)=>{
      const so=duo.cuoc.map(c=>c.filter(v=>v===i).length)
      tile.lastChild.replaceChildren(...so.map((n,p)=>{
        const s=document.createElement('span')
        s.className='cua-'+(p+1)
        s.textContent=n||''
        return s
      }).filter(s=>s.textContent))
      tile.disabled=busy||duo.chot[mine]||duo.cuoc[mine].length>=duo.vi[mine]
      tile.setAttribute('aria-label',faces[i]+', '+ten(0)+' đặt '+so[0]+', '+ten(1)+' đặt '+so[1])
    })
    get('rut').disabled=get('xoa').disabled=busy||duo.chot[mine]||!duo.cuoc[mine].length
    get('lac').disabled=busy||(dang?!hopLeDoi(duo,{t:'chot'},mine):!(duo.cuoc[0].length+duo.cuoc[1].length))
    get('lac').textContent=!dang?'Lắc ba hột':duo.chot[mine]?'Đã chốt, chờ bạn kia':'Chốt để lắc'
    get('moi').disabled=busy
  }
  async function apDoi(a,p,nhanh=false){
    const v=duo,nayThe=the
    if(a.t==='moi'){
      Object.assign(v,vanDoi())
      clearDice()
      draw()
      return
    }
    if(a.t==='dat'||a.t==='rut'||a.t==='xoa'){
      if(!hopLeDoi(v,a,p))return
      if(v.ketQua){clearDice();v.ketQua=''}
      if(a.t==='dat')v.cuoc[p].push(a.f)
      else if(a.t==='rut')v.cuoc[p].pop()
      else v.cuoc[p]=[]
      draw()
      return
    }
    if(a.t==='chot'){
      if(v.ketQua){clearDice();v.ketQua=''}
      v.chot[p]=true
      draw()
      // Đủ hai người chốt thì chủ phòng lắc.
      if(!nhanh&&online?.vai()===0&&v.chot[0]&&v.chot[1])online.di({t:'lac',d:xocHot()})
      return
    }
    busy=true
    clearDice()
    v.ketQua='Đang lắc…'
    draw()
    if(!nhanh){
      sound('dice')
      if(!tinh())await lan(a.d)
    }
    // Đã rời phòng hoặc đổi kiểu chơi giữa chừng.
    if(nayThe!==the)return
    show(a.d)
    const {vi,lai}=tinhDoi(v,a.d)
    if(!nhanh){
      mung(a.d,online?.dang()?v.cuoc[online.vai()]:v.cuoc.flat())
      sound(lai.some(x=>x>0)?'coins':'soft')
    }
    const noi=p=>ten(p)+(lai[p]>0?' thêm '+lai[p]:lai[p]<0?' mất '+(-lai[p]):' hòa')
    v.vi=vi
    v.cuoc=[[],[]]
    v.chot=[false,false]
    v.ketQua=a.d.map(x=>faces[x]).join(' · ')+' · '+noi(0)+' · '+noi(1)+(vi.includes(0)?' · '+ten(vi[0]?1:0)+' hết điểm, chọn Chơi lại.':'')
    busy=false
    draw()
  }
  function vaoDoi(){
    the++
    busy=false
    ai=0
    duo=vanDoi()
    hang.hidden=false
    get('mat').closest('main').classList.add('doi-nguoi')
    clearResult()
    clearDice()
    draw()
  }
  function veMot(){
    the++
    busy=false
    duo=null
    hang.hidden=true
    get('mat').closest('main').classList.remove('doi-nguoi')
    kieu.chon.value='mot'
    get('lac').textContent='Lắc ba hột'
    khoiPhuc()
  }
  function khoiPhuc(){
    clearDice()
    balance=30
    bets=[]
    const saved=read('bau-cua')?.data
    if(saved){
      balance=saved.balance
      bets=saved.bets
      result=saved.result
      show(saved.previous)
    }
    draw(true)
  }
  const kieu=chonKieu(get('lac').closest('.dieu-khien'),{doi:hai=>hai?vaoDoi():veMot(),lai(){}})
  online=choiOnline({
    tro:'bau-cua',sau:kieu.hang,loiNoi:()=>'Mỗi người 30 điểm, cùng đặt rồi chốt để lắc.',
    khoiDau:()=>({}),
    batDau(){
      kieu.chon.value='hai'
      kieu.chon.disabled=true
      vaoDoi()
    },
    hopLe:(a,p)=>!busy&&hopLeDoi(duo,a,p),
    apDung:(a,{vai,nhanh})=>apDoi(a,vai,nhanh),
    roi(){
      kieu.chon.disabled=false
      veMot()
    }
  })
  khoiPhuc()
  installInvalidSaveNotice('bau-cua')
}
