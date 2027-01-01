import {finish,sound,clearResult} from './so-hoi.js'
import './ban-hoi.js'
import {save,read,installInvalidSaveNotice} from './giu-van.js'
const faces=['Bầu','Cua','Tôm','Cá','Gà','Nai']
export function payout(bets,dice){
  return bets.reduce((total,face)=>{
    const n=dice.filter(v=>v===face).length
    return total+(n?n+1:0)
  },0)
}
if(typeof document!=='undefined'){
  const get=id=>document.getElementById(id)
  const dice=[...get('dia').children]
  let balance=30,bets=[],busy=false,result=''
  const tiles=faces.map((name,i)=>{
    const tile=document.createElement('button')
    tile.innerHTML='<i class="hinh h'+i+'"></i>'+name+'<b></b>'
    tile.onclick=()=>{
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
  // Ba hột lăn, đổi mặt liên tục rồi dừng lần lượt từng hột.
  async function lan(roll){
    for(const tile of tiles)tile.classList.remove('trung')
    await Promise.all([...dice].map(async(die,i)=>{
      const lau=560+i*220
      die.textContent=''
      die.animate([
        {transform:'translateY(0) rotate(0turn)'},{transform:'translateY(-42%) rotate(.6turn)',offset:.3},
        {transform:'translateY(6%) rotate(1.15turn)',offset:.6},{transform:'translateY(-18%) rotate(1.7turn)',offset:.8},
        {transform:'translateY(0) rotate(2turn)'}
      ],{duration:lau,easing:'ease-in-out'})
      const xoay=setInterval(()=>die.className='hinh h'+Math.floor(Math.random()*6),80)
      await cho(lau)
      clearInterval(xoay)
      die.className='hinh h'+roll[i]
      die.animate([{transform:'scale(1.18,.8)'},{transform:'scale(.94,1.06)'},{transform:'none'}],{duration:180,easing:'ease-out'})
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
  get('rut').onclick=()=>{bets.pop();draw()}
  get('xoa').onclick=()=>{bets=[];draw()}
  get('moi').onclick=async()=>{
    if((balance!==30||bets.length)&&!await window.hoiBang('Chơi lại với 30 điểm?','Chơi lại'))return
    clearResult()
    balance=30
    bets=[]
    clearDice()
    draw()
  }
  get('lac').onclick=async()=>{
    clearResult()
    sound('dice')
    busy=true
    result='Đang lắc…'
    draw()
    const roll=dice.map(()=>Math.floor(Math.random()*6))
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
  const saved=read('bau-cua')?.data
  if(saved){
    balance=saved.balance
    bets=saved.bets
    result=saved.result
    show(saved.previous)
  }
  draw(true)
  installInvalidSaveNotice('bau-cua')
}
