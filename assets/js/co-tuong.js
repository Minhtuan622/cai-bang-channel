import puzzles from './the-co.js'
import {finish,sound,clearResult} from './so-hoi.js'
import {level,replay,coach,rival,movesCode,sharedState} from './ban-hoi.js'
import {save,restoreBoard,installInvalidSaveNotice} from './giu-van.js'
import {handoff,sameMove,repeated} from './ban-bang-huu.js'
import {choiOnline} from './phong.js'
import {momentPanel,boardMoment} from './khoanh-khac.js'
export {start, legal, after, check, targets}
// Quân đỏ dương, đen âm. Hàng đầu tiên ở phía đen.
const [K,A,E,H,R,C,P]=[1,2,3,4,5,6,7]
const names=['','Tướng','Sĩ','Tượng','Mã','Xe','Pháo','Tốt']
const value=[0,10000,210,210,430,930,470,100]
const straight=[[1,0],[-1,0],[0,1],[0,-1]]
const diagonal=[[1,1],[1,-1],[-1,1],[-1,-1]]
const rank=i=>Math.floor(i/9)
const crossed=(side,y)=>side===1?y<5:y>=5
function start(){
  const back=[R,H,E,A,K,A,E,H,R]
  const half=[...back,...Array(9).fill(0),0,C,0,0,0,0,0,C,0,P,0,P,0,P,0,P,0,P,...Array(9).fill(0)]
  return [...half.map(p=>-p),...half.reverse()]
}

function targets(b,i){
  const x=i%9,y=rank(i),side=Math.sign(b[i]),out=[]
  const kind=Math.abs(b[i])
  function add(u,v){
    if(u>=0 && u<9 && v>=0 && v<10 && b[v*9+u]*side<=0)out.push(v*9+u)
  }
  if(kind===R || kind===C || kind===K){
    for(const [dx,dy] of straight){
      let screen=false
      for(let u=x+dx,v=y+dy;u>=0&&u<9&&v>=0&&v<10;u+=dx,v+=dy){
        const j=v*9+u
        if(kind===K){
          if(dx===0 && b[j]===-side*K)out.push(j)
          if(b[j])break
        }else if(!b[j]){
          if(!screen)out.push(j)
        }else if(kind===C && !screen)screen=true
        else{
          if(b[j]*side<0)out.push(j)
          break
        }
      }
    }
  }
  if(kind===K || kind===A){
    for(const [dx,dy] of kind===K?straight:diagonal){
      if(Math.abs(x+dx-4)<=1 && Math.abs(y+dy-(side>0?8:1))<=1)add(x+dx,y+dy)
    }
  }
  if(kind===E)for(const [dx,dy] of diagonal){
    if(!crossed(side,y+2*dy) && !b[i+dx+9*dy])add(x+2*dx,y+2*dy)
  }
  if(kind===H)for(const [dx,dy] of straight){
    if(b[i+dx+9*dy])continue
    for(const d of [-1,1])add(x+2*dx+d*dy,y+2*dy+d*dx)
  }
  if(kind===P){
    add(x,y-side)
    if(crossed(side,y)){add(x-1,y);add(x+1,y)}
  }
  return out
}
function check(b,side){
  const king=b.indexOf(side*K)
  for(let i=0;i<90;i++)if(b[i]*side<0 && targets(b,i).includes(king))return true
  return false
}
function after(b,[i,j]){
  const next=b.slice()
  next[j]=b[i]
  next[i]=0
  return next
}
function legal(b,side){
  const moves=[]
  for(let i=0;i<90;i++)if(b[i]*side>0)for(const j of targets(b,i)){
    if(!check(after(b,[i,j]),side))moves.push([i,j])
  }
  return moves
}

function evaluate(b){
  let score=0
  b.forEach((piece,i)=>{
    const side=Math.sign(piece),kind=Math.abs(piece)
    const advance=side>0?9-rank(i):rank(i)
    const bonus=kind===P?advance*6+(advance>=5?85:0):kind===H?24-5*Math.abs(i%9-4)-3*Math.abs(rank(i)-4):0
    score+=side*(value[kind]+bonus)
  })
  return score
}
// Ba lượt tìm kiếm, ưu tiên xét nước bắt quân để cắt nhánh sớm.
function search(b,side,depth,alpha=-Infinity,beta=Infinity){
  if(!depth)return {score:evaluate(b)*side}
  let score=-50000-depth,best
  const moves=legal(b,side).sort((a,c)=>value[Math.abs(b[c[1]])]-value[Math.abs(b[a[1]])])
  for(const move of moves){
    const v=-search(after(b,move),-side,depth-1,-beta,-alpha).score
    if(v>score){score=v;best=move}
    alpha=Math.max(alpha,v)
    if(alpha>=beta)break
  }
  return {score,best}
}
export function puzzle(index){
  const b=Array(90).fill(0),data=puzzles[index]
  for(let j=0;j<data.length;j+=2)b[data[j]]=data[j+1]
  return b
}
export function mates(b){
  return legal(b,1).filter(m=>{
    const next=after(b,m)
    return check(next,-1)&&!legal(next,-1).length
  })
}
function engine(b,depth,style){
  // Khai cuộc theo sở trường khi hai bên còn đủ quân và chưa bị chiếu.
  if(b.filter(Boolean).length===32&&!check(b,-1)&&b.slice(0,45).join()===start().slice(0,45).join()){
    const opening=[[1,20],[3,13],[19,82],[19,22],[[7,24],[25,22],[31,40]][Math.floor(Math.random()*3)]][style]
    if(legal(b,-1).some(([a,z])=>a===opening[0]&&z===opening[1]))return opening
  }
  if(!style)return search(b,-1,depth).best
  let best,high=-Infinity
  for(const m of legal(b,-1)){
    const next=after(b,m),j=m[1]
    const bias=[0,rank(j)<4?36:-12,check(next,1)?75:b[j]?42:0,
      14*(4-Math.abs(j%9-4)),Math.random()*110][style]
    const score=bias-search(next,1,depth-1,-Infinity,bias-high).score
    if(score>high){best=m;high=score}
  }
  return best
}
if(typeof WorkerGlobalScope!=='undefined'){
  self.onmessage=e=>self.postMessage(engine(e.data.b,e.data.depth,e.data.style))
}

export const handoffRules={
  start:()=>({b:start(),side:1}),
  legal:(s,m)=>legal(s.b,s.side).some(x=>sameMove(x,m)),
  advance:({b,side},m)=>{
    const coord=i=>'ABCDEFGHI'[i%9]+(10-rank(i))
    const [i,j]=m
    const note=(side>0?'Đỏ':'Đen')+' · '+names[Math.abs(b[i])]+' '+coord(i)+(b[j]?' × '+names[Math.abs(b[j])]+' ':' → ')+coord(j)
    return {b:after(b,m),side:-side,move:m,note}
  },
  ended:h=>!legal(h.at(-1).b,h.at(-1).side).length||repeated(h,s=>s.side+'|'+s.b.join()),
  describe:s=>'Lượt '+(s.side>0?'Đỏ':'Đen')
}

if(typeof document!=='undefined'){
  const get=id=>document.getElementById(id)
  const square=i=>'ABCDEFGHI'[i%9]+(10-rank(i))
  const color=s=>s>0?'Đỏ':'Đen'
  const glyphs=['','帅仕相马车炮兵','将士象马车炮卒']
  const mode=get('kieu'),labels=get('chu'),board=get('ky-ban')
  let duo=false,worker,history=[],selected=null,options=[],end='',busy=false,version=0,guest=null,online=null
  // Chủ phòng cầm Đỏ, khách cầm Đen.
  const phe=vai=>vai?-1:1
  const choDoi=()=>!!online?.dang()&&current().side!==phe(online.vai())
  const recap=momentPanel('co-tuong')
  const review=replay(()=>history,()=>{selected=null;draw()})
  const current=review.position
  const cells=Array.from({length:90},(_,i)=>{
    const cell=document.createElement('button')
    cell.onclick=e=>{
      if(end||busy||choDoi())return
      const {b,side}=current()
      if(b[i]*side>0){
        const cancelled=selected===i
        selected=cancelled?null:i
        draw(cancelled?'Đã bỏ chọn quân.':'')
      }else if(options.some(([a,z])=>a===selected&&z===i)){
        const keyboard=e.detail===0&&document.activeElement===cell
        if(online?.dang()){online.di({m:[selected,i]});selected=null;draw()}
        else play([selected,i])
        // Bàn cờ vẫn giữ điểm xuất phát Tab sau khi nút đích bị vô hiệu hóa.
        if(keyboard&&cell.disabled&&!board.inert)board.focus({preventScroll:true})
      }else {selected=null;draw()}
    }
    board.append(cell)
    return cell
  })
  const day=Math.floor((Date.now()+7*3600000)/86400000)%puzzles.length
  const match=location.hash.match(/^#bi=(\d{1,3})$/)
  const index=match&&Number(match[1])<puzzles.length?Number(match[1]):null
  const task=index!==null
  const shared=sharedState({b:start(),side:1},s=>legal(s.b,s.side),(s,m)=>({b:after(s.b,m),side:-s.side}))
  const special=task||!!shared
  const helper=coach(()=>{
    if(busy||end||board.inert)return
    const {b,side}=current()
    const m=task?mates(b)[0]:search(b,side,2).best
    if(m)return {cells:m.map(i=>cells[i]),text:names[Math.abs(b[m[0]])]+' '+square(m[0])+' → '+square(m[1])}
  },()=>task?'bi='+index:shared?location.hash.slice(1):history.length>1&&!end?movesCode(history):null)
  if(!special){
    const daily=document.createElement('button')
    daily.textContent='Cờ thế hôm nay'
    daily.onclick=()=>{location.hash='bi='+day}
    helper.panel.prepend(daily)
  }
  function draw(announcement=''){
    const {b,side,move}=current()
    const king=check(b,side)?b.indexOf(side*K):-1
    cells.forEach((cell,i)=>{
      const p=b[i],kind=Math.abs(p)
      const valid=options.some(([a,z])=>a===selected&&z===i)
      const label=p?names[kind]+' '+color(p):'Trống'
      cell.setAttribute('aria-label',square(i)+' · '+label+(valid?', có thể đi':''))
      cell.title=label
      cell.className=[p?'piece':'',p>0?'red':'',selected===i?'picked':'',valid?'target':'',move?.includes(i)?'recent':'',king===i?'danger':''].join(' ')
      cell.textContent=p?(labels.checked?names[kind]:glyphs[p>0?1:2][kind-1]):''
      cell.disabled=busy||!!end||choDoi()||(!valid && p*side<=0)
      if(!cell.disabled&&p*side>0)cell.setAttribute('aria-pressed',String(selected===i))
      else cell.removeAttribute('aria-pressed')
    })
    board.classList.toggle('viet',labels.checked)
    const turn=end || (busy?'Máy đang tính…':'Lượt '+color(side))+(king>=0?' · Bị chiếu':'')+(online?.dang()?(choDoi()?' · Chờ bạn kia':' · Lượt bạn'):'')
    if(get('bao').textContent!==turn)get('bao').textContent=turn
    const hint=end?'Chọn Ván mới để chơi tiếp.':selected!==null?'Đã chọn '+names[Math.abs(b[selected])]+' '+square(selected)+' · '+options.filter(m=>m[0]===selected).length+' nước đi':busy?'Bạn cầm quân Đỏ.':'Chọn quân rồi chọn điểm đến.'
    const message=[announcement,hint].filter(Boolean).join(' ')
    if(get('goi-y').textContent!==message)get('goi-y').textContent=message
    get('lui').disabled=history.length===1||!!online?.dang()
    const log=get('so-nuoc')
    log.replaceChildren()
    for(const item of history.slice(1)){
      const li=document.createElement('li')
      li.textContent=item.note
      log.append(li)
    }
    log.scrollTop=log.scrollHeight
    review.update(busy)
    get('dem').textContent=history.length-1
  }
  function stop(){
    for(const cell of cells)for(const animation of cell.getAnimations())animation.cancel()
    worker?.terminate()
    worker=null
    busy=false
    version++
  }
  function refresh(restoring=false,announcement=''){
    helper.clear()
    const depth=level(duo)
    selected=null
    const {b,side}=current()
    options=legal(b,side)
    const repeated=history.filter(h=>h.side===side && h.b.join()===b.join()).length>=3
    end=!options.length?color(-side)+' thắng · '+(check(b,side)?'Chiếu bí':'Hết nước đi'):repeated?'Hòa · Lặp thế ba lần':''
    busy=!end&&!duo&&side<0
    clearResult()
    if(!end)recap.clear()
    if(!special&&end&&!restoring&&!history[0].counted){
      history[0].counted=true
      if(!guest)finish('co-tuong',end.startsWith('Hòa')?'tie':side<0?'win':'loss',end,0,duo)
      recap.show(boardMoment('co-tuong',history.at(-2),history.at(-1),history.length-1,end,duo))
    }
    if(!special&&!guest&&!restoring)save('co-tuong',!end&&history.length>1?{history,duo}:null,
      (duo?'Hai người':'Đấu máy')+' · '+(history.length-1)+' nước')
    draw(announcement)
    if(task){
      get('bao').textContent=end?'Đã phá thế!':'Đỏ đi · Chiếu bí trong một nước'
      get('goi-y').textContent=[announcement,'Thế '+(index+1)+(index===day?' · Hôm nay':'')].filter(Boolean).join(' ')
    }
    if(!busy)return
    const ticket=version
    function reply(move){
      if(ticket!==version)return
      stop()
      play(move)
    }
    const style=rival()
    const fallback=()=>{if(ticket===version)reply(engine(b,Math.min(depth,2),style))}
    try{
      worker=new Worker(import.meta.url,{type:'module'})
      worker.onmessage=e=>setTimeout(()=>reply(e.data),280)
      worker.onerror=fallback
      worker.postMessage({b,depth,style})
    }catch{setTimeout(fallback,300)}
  }
  function play(move,lang=false){
    const {b,side}=current(),[i,j]=move
    if(task&&!mates(b).some(([a,z])=>a===i&&z===j)){
      selected=null
      draw('Chưa chiếu bí. Thử lại nhé!')
      helper.message.textContent='Chưa chiếu bí. Thử lại nhé!'
      return
    }
    const note=color(side)+' · '+names[Math.abs(b[i])]+' '+square(i)+(b[j]?' × '+names[Math.abs(b[j])]+' ':' → ')+square(j)
    const next={b:after(b,move),side:-side,move,note}
    history.push(next)
    refresh(false,'Đã đi: '+note+'.')
    // Dựng lại ván online khi vừa vào phòng: không diễn lại từng nước.
    if(lang)return
    if(!document.documentElement.classList.contains('still') && !matchMedia('(prefers-reduced-motion: reduce)').matches){
      // Bàn xoay cho bên đi sau thì hướng trượt của quân cũng đảo.
      const huong=board.classList.contains('lat')?-1:1
      const dx=(i%9-j%9)*100*huong,dy=(rank(i)-rank(j))*100*huong
      const arrival=cells[j].animate([
        {transform:'translate('+dx+'%,'+dy+'%) scale(1.06)',zIndex:3},
        {transform:'translate(0,-5%) scale(1.06)',offset:.78,zIndex:3},
        {transform:'none',zIndex:3}
      ],{duration:260,easing:'ease-out'})
      arrival.onfinish=()=>{if(current()===next)sound('wood')}
      if(b[j])cells[j].animate([{filter:'brightness(1.12)'},{filter:'none'}],{delay:210,duration:190})
    }else sound('wood')
  }
  get('lui').onclick=()=>{
    if(online?.dang())return
    stop()
    history.pop()
    if(!duo&&current().side<0)history.pop()
    refresh()
  }
  async function reset(){
    if(online?.dang()){
      // Đang chơi online: chỉ chủ phòng được bỏ ván dở.
      if(!end&&online.vai()!==0){get('goi-y').textContent='Chỉ chủ phòng bắt đầu lại khi ván đang dở.';return}
      if(!end&&history.length>1&&!await window.hoiBang('Bỏ ván đang chơi để bắt đầu lại?','Ván mới'))return
      online.di({moi:true})
      return
    }
    if(history.length>1&&!end&&!await window.hoiBang('Bỏ ván đang chơi để bắt đầu lại?','Ván mới')){
      mode.value=duo?'two':'cpu'
      return
    }
    stop()
    duo=mode.value==='two'
    history=[{b:start(),side:1}]
    refresh()
  }
  labels.onchange=()=>draw()
  get('van-moi').onclick=mode.onchange=reset
  const saved=restoreBoard('co-tuong',90)
  window.addEventListener('hashchange',()=>{if(special||/^#(the|bi)=/.test(location.hash))location.reload()})
  if(special){
    duo=true
    mode.value='two'
    mode.hidden=true
    get('van-moi').textContent='Về ván riêng'
    get('van-moi').onclick=()=>location.hash=''
    history=[task?{b:puzzle(index),side:1}:shared]
    refresh(true)
    if(shared)helper.message.textContent='Thế cờ được gửi · Hai bên đi thử trên cùng máy.'
  }else if(saved){
    history=saved.history
    duo=saved.duo
    mode.value=duo?'two':'cpu'
    refresh(true)
  }else reset()
  if(!special){
    installInvalidSaveNotice('co-tuong')
    handoff('ct','Cờ tướng',handoffRules,{
      current:()=>({ready:duo&&!busy&&!end&&!board.inert&&selected===null,turns:history.slice(1).map(s=>s.move)}),
      isolated:()=>!!guest&&!online?.dang(),
      enter:({history:imported})=>{
        if(busy||board.inert||online?.dang())return false
        stop()
        if(!guest)guest={history,duo}
        history=imported
        duo=true
        mode.value='two'
        mode.hidden=true
        refresh(true)
        return true
      },
      leave:()=>{
        if(!guest||busy||board.inert||online?.dang())return false
        stop()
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
      stop()
      review.live()
      history=[{b:start(),side:1}]
      refresh(true)
    }
    online=choiOnline({
      tro:'co-tuong',ten:['quân Đỏ','quân Đen'],sau:get('van-moi').closest('.chon'),
      batDau(){
        // Cất ván riêng, trả lại khi rời phòng.
        if(!guest)guest={history,duo}
        duo=true
        mode.value='two'
        mode.hidden=true
        // Ai cũng thấy quân mình ở phía dưới.
        board.classList.toggle('lat',online.vai()===1)
        vanMoi()
      },
      hopLe(a,vai){
        if(a.moi===true)return vai===0||!!end
        const {b,side}=history.at(-1)
        return !end&&side===phe(vai)&&Array.isArray(a.m)&&legal(b,side).some(m=>sameMove(m,a.m))
      },
      apDung(a,{nhanh}){
        if(a.moi){vanMoi();return}
        review.live()
        play(a.m,nhanh)
      },
      roi(){
        if(!guest)return
        stop()
        review.live()
        const own=guest
        guest=null
        history=own.history
        duo=own.duo
        mode.value=duo?'two':'cpu'
        mode.hidden=false
        board.classList.remove('lat')
        if(history.length)refresh(true)
      }
    })
  }
}
