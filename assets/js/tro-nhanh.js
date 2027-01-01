// Khung chung cho các trò đua kỷ lục: vòng lặp, màn bắt đầu/kết ván, huy chương, thử thách ngày.
import {finish,stats,sound,clearResult} from './so-hoi.js'
import {choiOnline,chonKieu,hatGiong} from './phong.js'

// Đua hai máy: cả hai cùng sẵn sàng thì chủ phòng phát hạt giống, chơi xong báo điểm.
export function vanDua(){return {san:[false,false],dau:false,seed:0,diem:[null,null]}}
export function hopLeDua(v,a,ai){
  if(!a||(ai!==0&&ai!==1))return false
  if(a.t==='san')return !v.dau&&!v.san[ai]
  if(a.t==='dau')return ai===0&&!v.dau&&v.san[0]&&v.san[1]&&Number.isInteger(a.seed)
  if(a.t==='xong')return v.dau&&v.diem[ai]===null&&Number.isInteger(a.d)&&a.d>=0&&a.d<1e7
  return false
}
export function apDua(v,a,ai){
  if(a.t==='san'){
    if(v.diem[0]!==null&&v.diem[1]!==null)v.diem=[null,null]
    v.san[ai]=true
  }else if(a.t==='dau'){
    v.dau=true;v.seed=a.seed>>>0;v.diem=[null,null]
  }else if(a.t==='xong'){
    v.diem[ai]=a.d
    if(v.diem[0]!==null&&v.diem[1]!==null){v.dau=false;v.san=[false,false]}
  }
  return v
}
export function thangThua(diem,ten){
  const [a,b]=diem
  return a===b?'Hòa nhau '+a+' đều!':ten(a>b?0:1)+' thắng '+Math.max(a,b)+' - '+Math.min(a,b)+'!'
}

export const MEDALS=['Đồng','Bạc','Vàng']
export function medalOf(score,marks){return marks.filter(m=>score>=m).length}
// Lời mời chơi lại: nói rõ còn thiếu bao nhiêu để tới mốc gần nhất.
export function nextGoal(score,best,marks){
  if(score>best&&best>0)return 'Kỷ lục mới, hơn ván trước '+(score-best)+' điểm.'
  if(best>0&&score<best&&best-score<=Math.max(10,best*.15))return 'Suýt nữa! Còn '+(best-score+1)+' điểm là phá kỷ lục.'
  const level=medalOf(score,marks)
  return level<marks.length?'Còn '+(marks[level]-score)+' điểm nữa tới huy chương '+MEDALS[level]+'.':'Đã qua mốc Vàng. Giữ được bao lâu?'
}
// Đường tới huy chương Vàng, tính theo phần trăm.
export function tienDo(score,marks){return Math.min(100,Math.round(score/marks.at(-1)*100))}
// Mỗi ngày một mốc khác, giống nhau cho mọi người trong ngày đó.
export function dailyTarget(id,day,marks){
  let h=0
  for(const c of id+day)h=(h*31+c.charCodeAt(0))>>>0
  const low=Math.round(marks[0]*.8),high=marks[1]
  return Math.round((low+h%(high-low+1))/5)*5
}

export function art(name){
  const img=new Image()
  img.src=new URL('../img/muc/'+name+'.webp',import.meta.url)
  return img
}
export function sprite(c,img,x,y,size){
  if(!img.complete||!img.naturalWidth)return
  const k=size/Math.max(img.naturalWidth,img.naturalHeight)
  c.drawImage(img,x-img.naturalWidth*k/2,y-img.naturalHeight*k/2,img.naturalWidth*k,img.naturalHeight*k)
}
export function face(c,img,x,y,r,ring='#8a6442'){
  c.save()
  c.beginPath();c.arc(x,y,r,0,7);c.fillStyle='#f3e4c6';c.fill();c.clip()
  sprite(c,img,x,y+r*.12,r*2.25)
  c.restore()
  c.beginPath();c.arc(x,y,r,0,7);c.strokeStyle=ring;c.lineWidth=3;c.stroke()
}

export function mount({id,name,marks,intro,game}){
  const get=x=>document.getElementById(x)
  const canvas=get('ve'),c=canvas.getContext('2d')
  const overlay=get('man'),button=get('choi'),title=get('man-ten'),text=get('man-tin'),goalLine=get('man-muc')
  const W=600,H=600
  let state='ready',last=0,clock=0,frame=0,overAt=0,demHen=0,demXong=0,truoc=0,mang
  // Hai người: cung={seed,diem,luot} khi chung máy; dua=ván online.
  let cung=null,dua=null,online=null,kia=null,daBao=''
  const toi=()=>online.vai()
  const ten=p=>online?.dang()?(p===toi()?'Bạn':'Bạn kia'):'Người '+(p+1)
  const san=canvas.parentElement
  const tinh=()=>document.documentElement.classList.contains('still')||matchMedia('(prefers-reduced-motion: reduce)').matches
  const dem=document.createElement('b'),huy=document.createElement('b'),thanh=document.createElement('div')
  dem.className='dem-nguoc';dem.hidden=true;dem.setAttribute('aria-hidden','true')
  huy.className='huy-chuong';huy.hidden=true;huy.setAttribute('aria-hidden','true')
  thanh.className='duong-huy';thanh.hidden=true;thanh.setAttribute('aria-hidden','true')
  thanh.innerHTML='<i></i>'+marks.map(m=>'<s style="left:'+m/marks.at(-1)*100+'%"></s>').join('')
  san.append(dem)
  // Chỗ chọn hai người nằm dưới sân, nên màn bắt đầu có lối dẫn xuống.
  const ru=document.createElement('button')
  ru.type='button';ru.className='ru-ban';ru.textContent='Chơi hai người hoặc online'
  goalLine.after(ru)
  title.before(huy)
  text.after(thanh)
  const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh'}).format(new Date())
  const target=dailyTarget(id,today,marks),dailyKey='cb-thu-thach-'+id
  const dailyDone=()=>{try{return localStorage.getItem(dailyKey)===today}catch{return false}}
  function resize(){
    const ratio=Math.min(2,devicePixelRatio||1),size=canvas.clientWidth||W
    canvas.width=canvas.height=Math.round(size*ratio)
    c.setTransform(canvas.width/W,0,0,canvas.height/H,0,0)
    render()
  }
  // Điểm bay lên và sân rung khi mất mạng.
  function noi(chu){
    if(tinh())return
    const b=document.createElement('b')
    b.className='diem-noi';b.textContent=chu;b.setAttribute('aria-hidden','true')
    b.style.left=35+Math.random()*30+'%'
    san.append(b)
    b.addEventListener('animationend',()=>b.remove())
    get('diem').animate([{scale:1.45},{scale:1}],{duration:220,easing:'ease-out'})
  }
  const rung=()=>{if(!tinh())san.animate([{translate:'0'},{translate:'-8px'},{translate:'7px'},{translate:'-4px'},{translate:'0'}],{duration:260})}
  function board(){
    const diem=game.score(),con=game.lives?.()
    if(state==='play'){
      if(diem>truoc)noi('+'+(diem-truoc))
      if(con<mang)rung()
    }
    truoc=diem;mang=con
    get('diem').textContent=diem
    get('phu').textContent=game.status()
    get('ky-luc').textContent=cung||dua?'Hai người':'Kỷ lục '+Math.max(stats(id).best,state==='ready'?0:game.score())
    if(online?.dang()&&state==='play'&&daBao!==diem+'/'+con){
      daBao=diem+'/'+con
      online.bao({d:diem})
    }
    doiThu()
  }
  function render(){c.clearRect(0,0,W,H);game.draw(c,clock);board()}
  function say(t){get('tin').textContent=t}
  function loop(now){
    if(state!=='play')return
    const dt=Math.min(.05,(now-last)/1000)
    last=now;clock+=dt
    game.tick(dt,clock)
    render()
    if(game.over())return end()
    frame=requestAnimationFrame(loop)
  }
  function show(heading,body,label,note=''){
    title.textContent=heading;text.textContent=body;button.textContent=label;goalLine.textContent=note
    overlay.hidden=false
    huy.hidden=thanh.hidden=true
    ru.hidden=!!(cung||dua)
    overlay.querySelector('.phao')?.remove()
  }
  function daily(){return dailyDone()?'✓ Đã xong thử thách hôm nay ('+target+' điểm).':'Thử thách hôm nay: đạt '+target+' điểm.'}
  function choiNgay(){
    dem.hidden=true;state='play';last=performance.now()
    frame=requestAnimationFrame(loop)
  }
  // Đếm 3, 2, 1 để kịp đặt tay trước khi ván chạy.
  function run(){
    overlay.hidden=true;state='count';dem.hidden=false
    canvas.focus({preventScroll:true})
    let so=3
    const nhip=()=>{
      if(!so)return choiNgay()
      dem.textContent=so--
      if(!tinh())dem.animate([{scale:1.7,opacity:0},{scale:1,opacity:1,offset:.4},{scale:.8,opacity:.2}],{duration:450,easing:'ease-out'})
      sound('wood')
      demHen=setTimeout(nhip,450)
    }
    nhip()
  }
  function start(){
    if(state==='play'||state==='count')return
    cancelAnimationFrame(demXong)
    if(state==='pause')return run()
    clearResult();clock=0;say('');daBao=''
    // Hai người cùng một hạt giống thì gặp cùng một sân.
    game.seed?.(dua?dua.seed:cung?cung.seed:null)
    game.reset()
    sound('drum')
    run()
  }
  function dungVan(){
    cancelAnimationFrame(frame);cancelAnimationFrame(demXong);clearTimeout(demHen)
    dem.hidden=true;state='ready';clock=0
    button.disabled=false
    game.seed?.(null)
    game.reset()
  }
  function pause(){
    if(state!=='play'&&state!=='count')return
    state='pause';cancelAnimationFrame(frame);clearTimeout(demHen);dem.hidden=true
    show('Tạm nghỉ','Ván vẫn còn đây.','Chơi tiếp')
  }
  function end(){
    state='over';overAt=performance.now()
    const score=game.score(),best=stats(id).best,level=medalOf(score,marks)
    if(cung||dua){
      sound('drum')
      if(dua){
        if(dua.dau&&dua.diem[toi()]===null){
          show(score+' điểm','Chờ bạn kia chơi xong.','Chờ bạn kia')
          button.disabled=true
          online.di({t:'xong',d:score})
        }
      }else xongLuot(score)
      render()
      return
    }
    if(score>=target)try{localStorage.setItem(dailyKey,today)}catch{}
    const note=nextGoal(score,best,marks)
    finish(id,'score',score+' điểm',score)
    const medal=level?'Huy chương '+MEDALS[level-1]+'. ':''
    show(score+' điểm',medal+note,'Chơi lại',daily())
    say('Hết ván '+name+'. '+score+' điểm. '+medal+note)
    khen(score,level,score>best)
    render()
    button.focus({preventScroll:true})
  }
  // Màn kết ván: điểm chạy lên, đóng huy chương, pháo giấy khi phá kỷ lục.
  function khen(score,level,kyLuc){
    thanh.hidden=false
    thanh.firstChild.style.width=tienDo(score,marks)+'%'
    if(level){huy.hidden=false;huy.dataset.bac=level;huy.textContent=MEDALS[level-1]}
    if(tinh())return
    thanh.firstChild.animate([{width:'0%'},{width:tienDo(score,marks)+'%'}],{duration:800,easing:'ease-out'})
    const tu=performance.now()
    const chay=now=>{
      const k=Math.min(1,(now-tu)/700)
      title.textContent=Math.round(score*(1-(1-k)**3))+' điểm'
      if(k<1)demXong=requestAnimationFrame(chay)
    }
    demXong=requestAnimationFrame(chay)
    if(!level&&!kyLuc)rung()
    if(!kyLuc||!score)return
    const phao=document.createElement('div')
    phao.className='phao';phao.setAttribute('aria-hidden','true')
    for(let i=0;i<28;i++){
      const m=document.createElement('i')
      m.style.cssText='--x:'+Math.random()*100+'%;--tre:'+Math.random()*.5+'s;--quay:'+(Math.random()*720-360)+'deg;--mau:'+['#b3361c','#e0a22f','#5f7d4f','#f3d9a4'][i%4]
      phao.append(m)
    }
    overlay.append(phao)
  }
  function act(kind){
    if(state!=='play')return
    game.input(kind,clock)
    render()
    if(game.over()){cancelAnimationFrame(frame);end()}
  }
  button.onclick=()=>{
    // Tránh bấm nhầm khi đang chạm liên tục lúc ván vừa kết thúc.
    if(state==='over'&&performance.now()-overAt<500)return
    if(state!=='pause'){
      if(dua){
        // Đang giữa ván mà chưa chơi (vừa vào lại phòng) thì chơi luôn, còn không thì báo sẵn sàng.
        if(dua.dau&&dua.diem[toi()]===null)return start()
        if(hopLeDua(dua,{t:'san'},toi()))online.di({t:'san'})
        return
      }
      if(cung&&cung.luot>1)return vaoCung()
    }
    start()
  }
  // Dòng nhỏ cho biết người kia đang được bao nhiêu.
  const dongKia=document.createElement('p')
  dongKia.className='doi-thu';dongKia.hidden=true
  get('diem').closest('.bang-diem').after(dongKia)
  function doiThu(){
    let chu=''
    if(dua){
      const p=1-toi()
      if(dua.diem[p]!==null)chu='Bạn kia: '+dua.diem[p]+' điểm, đã xong'
      else if(dua.dau)chu='Bạn kia: '+(kia??0)+' điểm, đang chơi'
    }else if(cung&&cung.diem[0]!==null&&cung.luot<2)chu='Người 1 được '+cung.diem[0]+' điểm. Đến lượt Người 2.'
    dongKia.hidden=!chu
    if(dongKia.textContent!==chu)dongKia.textContent=chu
  }
  function xongLuot(score){
    cung.diem[cung.luot]=score
    cung.luot++
    if(cung.luot===1){
      show(score+' điểm','Người 1 được '+score+' điểm. Chuyền máy cho Người 2, cùng sân đó.','Người 2 chơi')
      say('Người 1 được '+score+' điểm. Đến lượt Người 2.')
      return
    }
    const ket=thangThua(cung.diem,ten)
    show(ket,'Người 1: '+cung.diem[0]+' điểm. Người 2: '+cung.diem[1]+' điểm.','Đấu lại')
    say(ket)
    finish(id,cung.diem[0]===cung.diem[1]?'tie':'win',ket,0,true)
  }
  function vaoCung(){
    clearResult();dungVan()
    cung={seed:hatGiong(),diem:[null,null],luot:0}
    kieu.nut.hidden=false
    show('Hai người','Hai người lần lượt chơi cùng một sân, ai được nhiều điểm hơn thì thắng.','Người 1 chơi')
    render()
  }
  function veMot(){
    clearResult();dungVan()
    cung=null;dua=null
    kieu.nut.hidden=true
    kieu.chon.value='mot'
    show(name,intro,'Chơi',daily())
    render()
  }
  function manDua(){
    if(state==='play'||state==='count'||state==='pause')return
    const me=toi(),[a,b]=dua.diem
    button.disabled=false
    if(dua.dau){
      if(dua.diem[me]===null)show('Đang đấu','Ván đã bắt đầu, vào chơi ngay.','Chơi')
      else{show(dua.diem[me]+' điểm','Chờ bạn kia chơi xong.','Chờ bạn kia');button.disabled=true}
    }else if(a!==null&&b!==null&&!dua.san[me]){
      const ket=thangThua(dua.diem,ten)
      show(ket,'Bạn: '+dua.diem[me]+' điểm. Bạn kia: '+dua.diem[1-me]+' điểm.'+(dua.san[1-me]?' Bạn kia muốn đấu lại.':''),'Đấu lại')
      say(ket)
    }else if(dua.san[me]){show('Sẵn sàng','Chờ bạn kia bấm Sẵn sàng.','Chờ bạn kia');button.disabled=true}
    else show('Đấu online',(dua.san[1-me]?'Bạn kia đã sẵn sàng. ':'')+'Hai người chơi cùng lúc, cùng một sân.','Sẵn sàng')
    render()
  }
  function nhanViec(a,p,nhanh){
    const truocDo=dua.dau
    apDua(dua,a,p)
    if(a.t==='dau'){
      kia=null
      if(!nhanh){dungVan();start();return}
    }
    // Hai người đã sẵn sàng thì chủ phòng cho bắt đầu.
    if(a.t==='san'&&!nhanh&&toi()===0&&dua.san[0]&&dua.san[1])online.di({t:'dau',seed:hatGiong()})
    if(a.t==='xong'&&truocDo&&!dua.dau&&!nhanh){
      sound(dua.diem[toi()]>dua.diem[1-toi()]?'cheer':'soft')
    }
    if(state==='over'||state==='ready')manDua()
    else render()
  }
  const kieu=chonKieu(canvas.closest('.khung-tro'),{doi:hai=>hai?vaoCung():veMot(),lai:()=>vaoCung()})
  ru.onclick=()=>{
    kieu.chon.focus({preventScroll:true})
    kieu.hang.scrollIntoView({block:'center',behavior:tinh()?'auto':'smooth'})
  }
  online=choiOnline({
    tro:id,sau:kieu.hang,khoiDau:()=>({}),
    loiNoi:()=>'Cả hai bấm Sẵn sàng để đấu.',
    batDau(){
      clearResult();dungVan()
      cung=null;dua=vanDua();kia=null
      kieu.chon.value='hai';kieu.chon.disabled=true;kieu.nut.hidden=true
      manDua()
    },
    hopLe:(a,p)=>!!dua&&hopLeDua(dua,a,p),
    apDung:(a,{vai,nhanh})=>{if(dua)nhanViec(a,vai,nhanh)},
    nhanBao(a){
      if(!dua||!Number.isInteger(a?.d)||a.d<0||a.d>=1e7)return
      kia=a.d
      doiThu()
    },
    roi(){
      kieu.chon.disabled=false
      veMot()
    }
  })
  addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||get('luat').open)return
    const kind=game.keys[e.key]
    if(kind&&(state==='play'||state==='count')){e.preventDefault();if(!e.repeat)act(kind)}
  })
  document.addEventListener('visibilitychange',()=>document.hidden&&pause())
  addEventListener('pagehide',pause)
  document.querySelector('[aria-controls=luat]').addEventListener('click',pause)
  game.bind?.(canvas,act)
  for(const b of document.querySelectorAll('[data-nut]')){
    b.onpointerdown=e=>{if(e.button===0){e.preventDefault();act(b.dataset.nut)}}
    b.onclick=e=>{if(e.detail===0)act(b.dataset.nut)}
  }
  new ResizeObserver(resize).observe(canvas)
  for(const img of game.images)img.addEventListener('load',()=>state!=='play'&&render())
  game.reset()
  show(name,intro,'Chơi',daily())
  resize()
}
