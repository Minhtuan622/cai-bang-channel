import {finish,sound,clearResult} from './so-hoi.js'
import {level,replay,coach,rival,movesCode,sharedState} from './ban-hoi.js'
import {save,restoreBoard,installInvalidSaveNotice} from './giu-van.js'
import {handoff,sameMove,repeated} from './ban-bang-huu.js'
import {choiOnline} from './phong.js'
import {momentPanel,boardMoment} from './khoanh-khac.js'
// Đỏ ở dưới, Chàm ở trên. Các giao điểm chẵn có thêm đường chéo.
const directions=[-5,5,-1,1,-6,6,-4,4]
const links=Array.from({length:25},(_,i)=>directions.slice(0,i%2?4:8).map(d=>i+d)
  .filter(j=>j>=0&&j<25&&Math.abs(i%5-j%5)<=1))
export function start(){
  return {b:[-1,-1,-1,-1,-1, -1,0,0,0,-1, -1,0,0,0,1, 1,0,0,0,1, 1,1,1,1,1],side:1,trap:null}
}
function pairs(b,i,side){
  return links[i].filter(j=>b[j]===-side&&links[i].includes(2*i-j)&&b[2*i-j]===-side)
}
export function legal({b,side,trap}){
  const moves=[]
  b.forEach((p,i)=>{
    if(p===side)for(const j of links[i])if(!b[j]&&(trap===null||trap===j))moves.push([i,j])
  })
  return moves
}
export function move(state,[i,j]){
  const {side}=state,b=state.b.slice()
  b[i]=0
  b[j]=side
  const ganh=pairs(b,j,side)
  for(const k of ganh)b[k]=side
  // Tìm tất cả nhóm còn đường thoát từ các điểm trống.
  const free=new Set(b.flatMap((p,k)=>p?[]:[k]))
  for(const k of free)for(const v of links[k])if(b[v]===-side)free.add(v)
  const vay=[]
  b.forEach((p,k)=>{
    if(p===-side&&!free.has(k)){b[k]=side;vay.push(k)}
  })
  const bay=!ganh.length&&!vay.length&&pairs(b,i,-side).length&&links[i].some(k=>b[k]===-side)
  return {b,side:-side,trap:bay?i:null,ganh,vay,last:[i,j]}
}
function rate(s,depth,alpha=-Infinity,beta=Infinity){
  const moves=legal(s)
  if(!moves.length)return -100-depth
  if(!depth)return s.side*s.b.reduce((a,p)=>a+p,0)+moves.length*.04
  for(const m of moves){
    alpha=Math.max(alpha,-rate(move(s,m),depth-1,-beta,-alpha))
    if(alpha>=beta)break
  }
  return alpha
}
export function choose(state,depth=2,style=0){
  if(depth===1&&!style){
    const moves=legal(state)
    return moves[Math.floor(Math.random()*moves.length)]
  }
  let best=-Infinity,choice
  for(const m of legal(state)){
    const s=move(state,m)
    let value=depth===3?-rate(s,2):depth===1?0:100
    if(depth===2)for(const reply of legal(s)){
      const t=move(s,reply)
      value=Math.min(value,state.side*t.b.reduce((a,p)=>a+p,0)+(t.trap===null?0:2))
    }
    const j=m[1]
    value+=[0,-legal(s).length*.15,(s.ganh.length+s.vay.length)*.7,
      -.36*(Math.abs(j%5-2)+Math.abs(Math.floor(j/5)-2)),Math.random()*4][style]+Math.random()
    if(value>best){best=value;choice=m}
  }
  return choice
}

export const handoffRules={
  start,
  legal:(s,m)=>legal(s).some(x=>sameMove(x,m)),
  advance:move,
  ended:h=>!legal(h.at(-1)).length||repeated(h,s=>s.side+'|'+s.trap+'|'+s.b.join()),
  describe:s=>'Lượt '+(s.side>0?'Đỏ':'Chàm')
}

if(typeof document!=='undefined'){
  const get=id=>document.getElementById(id)
  const board=get('ky-ban'),mode=get('kieu'),color=p=>p>0?'Đỏ':'Chàm'
  const coord=i=>'ABCDE'[i%5]+(5-Math.floor(i/5))
  let history=[],duo=false,selected=null,timer=null,end='',guest=null,online=null
  // Chủ phòng cầm Đỏ, khách cầm Chàm.
  const phe=vai=>vai?-1:1
  const choDoi=()=>!!online?.dang()&&current().side!==phe(online.vai())
  const recap=momentPanel('co-ganh')
  const review=replay(()=>history,()=>{selected=null;draw()})
  const current=review.position
  const cells=links.map((_,i)=>{
    const c=document.createElement('button')
    board.append(c)
    c.onclick=e=>{
      if(timer||end||choDoi())return
      if(current().b[i]===current().side){
        const cancelled=selected===i
        selected=cancelled?null:i
        draw(cancelled?'Đã bỏ chọn quân.':'')
      }else if(legal(current()).some(([a,z])=>selected===a&&i===z)){
        const keyboard=e.detail===0&&document.activeElement===c
        if(online?.dang()){online.di({m:[selected,i]});selected=null;draw()}
        else play([selected,i])
        if(keyboard&&c.disabled&&!board.inert)board.focus({preventScroll:true})
      }
    }
    return c
  })
  const shared=sharedState(start(),legal,move)
  const special=!!shared
  const helper=coach(()=>{
    if(timer||end||board.inert)return
    const m=choose(current(),3)
    if(m)return {cells:m.map(i=>cells[i]),text:coord(m[0])+' → '+coord(m[1])}
  },()=>shared?location.hash.slice(1):history.length>1&&!end?movesCode(history):null)
  function draw(announcement=''){
    const s=current(),{b,side,trap,last}=s,moves=legal(s)
    const count=b.filter(p=>p===1).length
    get('do').textContent='Đỏ · '+count
    get('cham').textContent='Chàm · '+(16-count)
    const turn=end||(timer?'Máy đang tính…':'Lượt '+color(side))+(online?.dang()?(choDoi()?' · Chờ bạn kia':' · Lượt bạn'):'')
    if(get('bao').textContent!==turn)get('bao').textContent=turn
    const hint=end?'Chọn Ván mới để chơi tiếp.':selected===null?'Chọn quân rồi chọn điểm đến.':'Đi từ '+coord(selected)+' đến một chấm xanh. Đã chọn '+color(b[selected])+' · '+moves.filter(m=>m[0]===selected).length+' nước đi.'
    const trapHint=!end&&trap!==null?'Bẫy mở! Phải gánh ở '+coord(trap)+'.':''
    const message=[announcement,trapHint,hint].filter(Boolean).join(' ')
    if(get('goi-y').textContent!==message)get('goi-y').textContent=message
    cells.forEach((c,i)=>{
      for(const animation of c.getAnimations())animation.cancel()
      const valid=moves.some(([a,z])=>a===selected&&z===i)
      c.disabled=!!timer||!!end||choDoi()||(!valid&&!moves.some(m=>m[0]===i))
      c.className=[b[i]?'piece':'',b[i]>0?'red':'',selected===i?'picked':'',valid?'target':'',last?.includes(i)?'recent':'',trap===i?'bay':''].join(' ')
      c.setAttribute('aria-label',coord(i)+' · '+(b[i]?color(b[i]):valid?'Đi đến':'Trống'))
      if(!c.disabled&&b[i]===side)c.setAttribute('aria-pressed',String(selected===i))
      else c.removeAttribute('aria-pressed')
    })
    get('lui').disabled=history.length===1||!!online?.dang()
    get('dem').textContent=history.length-1
    const log=get('so-nuoc')
    log.replaceChildren()
    for(const t of history.slice(1)){
      const li=document.createElement('li')
      li.textContent=color(-t.side)+' · '+t.last.map(coord).join(' → ')+(t.ganh.length?' · Gánh '+t.ganh.length:'')+(t.vay.length?' · Vây '+t.vay.length:'')
      log.append(li)
    }
    log.scrollTop=log.scrollHeight
    review.update(timer)
  }
  function refresh(restoring=false,announcement=''){
    helper.clear()
    const depth=level(duo)
    clearTimeout(timer)
    timer=null
    selected=null
    const s=current()
    const repeat=history.filter(t=>t.side===s.side&&t.trap===s.trap&&t.b.join()===s.b.join()).length>=3
    end=!legal(s).length?color(-s.side)+' thắng!':repeat?'Hòa · Lặp thế ba lần':''
    if(!duo&&s.side<0&&!end)timer=setTimeout(()=>play(choose(s,depth,rival())),640)
    clearResult()
    if(!end)recap.clear()
    if(!special&&end&&!restoring&&!history[0].counted){
      history[0].counted=true
      if(!guest)finish('co-ganh',end.startsWith('Hòa')?'tie':s.side<0?'win':'loss',end,0,duo)
      recap.show(boardMoment('co-ganh',history.at(-2),history.at(-1),history.length-1,end,duo))
    }
    if(!special&&!guest&&!restoring)save('co-ganh',!end&&history.length>1?{history,duo}:null,
      (duo?'Hai người':'Đấu máy')+' · '+(history.length-1)+' nước')
    draw(announcement)
  }
  function play(m,lang=false){
    const s=move(current(),m)
    history.push(s)
    refresh(false,'Đã đi: '+color(-s.side)+' · '+m.map(coord).join(' → ')+(s.ganh.length?' · Gánh '+s.ganh.length:'')+(s.vay.length?' · Vây '+s.vay.length:'')+'.')
    // Dựng lại ván online khi vừa vào phòng: không diễn lại từng nước.
    if(lang)return
    if(!document.documentElement.classList.contains('still')&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
      const [from,to]=m
      // Bàn xoay cho bên đi sau thì hướng trượt của quân cũng đảo.
      const huong=get('ky-ban').classList.contains('lat')?-1:1
      const dx=(from%5-to%5)*100*huong,dy=(Math.floor(from/5)-Math.floor(to/5))*100*huong
      const arrival=cells[to].animate([
        {transform:'translate('+dx+'%,'+dy+'%) scale(1.035)',zIndex:3},
        {transform:'translate(0,-5%) scale(1.035)',offset:.76,zIndex:3},
        {transform:'none',zIndex:3}
      ],{duration:240,easing:'ease-out'})
      arrival.onfinish=()=>{if(current()===s)sound('wood')}
      for(const i of [...s.ganh,...s.vay])cells[i].animate([
        {transform:'rotateY(90deg)'},{transform:'none'}
      ],{delay:210,duration:280})
    }else sound('wood')
  }
  get('lui').onclick=()=>{
    if(online?.dang())return
    history.pop()
    if(!duo&&current().side<0)history.pop()
    refresh()
  }
  async function reset(){
    if(online?.dang()){
      if(!end&&online.vai()!==0){get('goi-y').textContent='Chỉ chủ phòng bắt đầu lại khi ván đang dở.';return}
      if(!end&&history.length>1&&!await window.hoiBang('Bỏ ván đang chơi để bắt đầu lại?','Ván mới'))return
      online.di({moi:true})
      return
    }
    if(history.length>1&&!end&&!await window.hoiBang('Bỏ ván đang chơi để bắt đầu lại?','Ván mới')){
      mode.value=duo?'two':'cpu'
      return
    }
    history=[start()]
    duo=mode.value==='two'
    refresh()
  }
  get('van-moi').onclick=mode.onchange=reset
  const saved=restoreBoard('co-ganh',25)
  window.addEventListener('hashchange',()=>{if(special||/^#(the|bi)=/.test(location.hash))location.reload()})
  if(special){
    duo=true
    mode.value='two'
    mode.hidden=true
    get('van-moi').textContent='Về ván riêng'
    get('van-moi').onclick=()=>location.hash=''
    history=[shared]
    refresh(true)
    if(shared)helper.message.textContent='Thế cờ được gửi · Hai bên đi thử trên cùng máy.'
  }else if(saved){
    history=saved.history
    duo=saved.duo
    mode.value=duo?'two':'cpu'
    refresh(true)
  }else reset()
  if(!special){
    installInvalidSaveNotice('co-ganh')
    handoff('cg','Cờ gánh',handoffRules,{
      current:()=>({ready:duo&&!timer&&!end&&!board.inert&&selected===null,turns:history.slice(1).map(s=>s.last)}),
      isolated:()=>!!guest&&!online?.dang(),
      enter:({history:imported})=>{
        if(timer||board.inert||online?.dang())return false
        if(!guest)guest={history,duo}
        history=imported
        duo=true
        mode.value='two'
        mode.hidden=true
        refresh(true)
        return true
      },
      leave:()=>{
        if(!guest||timer||board.inert||online?.dang())return false
        const own=guest
        guest=null
        history=own.history
        duo=own.duo
        mode.value=duo?'two':'cpu'
        mode.hidden=false
        refresh(true)
        return true
      }
    })
    const vanMoi=()=>{
      review.live()
      history=[start()]
      refresh(true)
    }
    online=choiOnline({
      tro:'co-ganh',ten:['quân Đỏ','quân Chàm'],sau:get('van-moi').closest('.chon'),
      batDau(){
        if(!guest)guest={history,duo}
        duo=true
        mode.value='two'
        mode.hidden=true
        // Ai cũng thấy quân mình ở phía dưới.
        get('ky-ban').classList.toggle('lat',online.vai()===1)
        vanMoi()
      },
      hopLe(a,vai){
        if(a.moi===true)return vai===0||!!end
        const s=history.at(-1)
        return !end&&s.side===phe(vai)&&Array.isArray(a.m)&&legal(s).some(m=>sameMove(m,a.m))
      },
      apDung(a,{nhanh}){
        if(a.moi){vanMoi();return}
        review.live()
        play(a.m,nhanh)
      },
      roi(){
        if(!guest)return
        review.live()
        const own=guest
        guest=null
        history=own.history
        duo=own.duo
        mode.value=duo?'two':'cpu'
        mode.hidden=false
        get('ky-ban').classList.remove('lat')
        if(history.length)refresh(true)
      }
    })
  }
}
