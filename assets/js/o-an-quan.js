import {finish,sound,clearResult} from './so-hoi.js'
import {level,coach,rival} from './ban-hoi.js'
import {save,read,installInvalidSaveNotice} from './giu-van.js'
import {handoff,readTurnCode,turnCode} from './ban-bang-huu.js'
import {choiOnline} from './phong.js'
import {momentPanel,quanMoment} from './khoanh-khac.js'
import {nemXien} from './vat-ly.js'
// Vòng bàn: quan trái 0, hàng trên 1…5, quan phải 6, hàng dưới 7…11.
const row = player => player ? [1,2,3,4,5] : [11,10,9,8,7]
export const start = () => ({
  pits: Array.from({length:12},(_,i)=>i%6 ? 5 : 0),
  kings:[true,true], score:[0,0], turn:0, over:false
})

export function move(state, from, step, frame=()=>{}) {
  const {turn} = state
  if(state.over || !row(turn).includes(from) || !state.pits[from] || Math.abs(step)!==1)
    throw Error('Nước đi không hợp lệ')
  const next = {...state, pits:[...state.pits], kings:[...state.kings], score:[...state.score]}
  const {pits,kings,score} = next
  const advance = i => (i+step+12)%12
  const occupied = i => pits[i] || kings[i/6]
  let i=from
  do {
    let hand=pits[i]
    pits[i]=0
    frame(next,i,'Nhấc '+hand+' dân','lift')
    while(hand--){
      i=advance(i)
      pits[i]++
      frame(next,i,'Đang rải quân','land')
    }
    i=advance(i)
  } while(i%6 && pits[i])

  // Sau ô trống, ăn liên tiếp nếu vẫn cách đúng một ô.
  while(!occupied(i) && occupied(advance(i))){
    i=advance(i)
    const points=pits[i]+(kings[i/6]?5:0)
    if(i%6===0) kings[i/6]=false
    pits[i]=0
    score[turn]+=points
    frame(next,i,'Ăn '+points+' điểm','capture',points)
    i=advance(i)
  }
  next.turn=1-turn
  if(!occupied(0) && !occupied(6)){
    next.over=true
    for(const player of [0,1]) for(const k of row(player)){
      score[player]+=pits[k]
      pits[k]=0
    }
  } else if(row(next.turn).every(k=>!pits[k])){
    score[next.turn]-=5
    for(const k of row(next.turn)) pits[k]=1
    frame(next,-1,'Rải lại 5 dân','refill')
  }
  return next
}

export const pitName=i=>i%6 ? (i<6?'hàng trên, ô '+i:'hàng dưới, ô '+(12-i)) : (i?'quan phải':'quan trái')
export function moveFeedback(frames){
  const landed=frames.findLast(f=>f[3]==='land')?.[1]
  const captures=frames.filter(f=>f[3]==='capture')
  const points=captures.reduce((n,f)=>n+f[4],0)
  return {landed,captures:captures.map(f=>f[1]),points,
    text:(landed===undefined?'':'Viên cuối: '+pitName(landed)+' · ')+
      (points?'Ăn '+points+' điểm tại '+captures.map(f=>pitName(f[1])).join(' và '):'Không ăn quân') }
}

function scoreAhead(state,depth){
  if(!depth||state.over)return state.score[1]-state.score[0]
  const options=[]
  for(const i of row(state.turn))if(state.pits[i])for(const step of [-1,1])
    options.push(scoreAhead(move(state,i,step),depth-1))
  return state.turn?Math.max(...options):Math.min(...options)
}
function choose(state,depth,style){
  const choices=[]
  for(const i of row(1)) if(state.pits[i]) for(const step of [-1,1]){
    const result=move(state,i,step)
    const gain=result.score[1]-state.score[1]
    const bonus=[0,scoreAhead(result,1)-result.score[1]+result.score[0],gain*.8,
      result.pits[3]*.45,Math.random()*5][style]
    choices.push({i,step,value:(depth===1?0:scoreAhead(result,depth===3?2:0))+bonus+Math.random()})
  }
  return choices.sort((a,b)=>b.value-a.value)[0]
}

export const handoffRules={
  start,
  legal:(s,[i,dir])=>!s.over&&row(s.turn).includes(i)&&s.pits[i]>0&&(dir===0||dir===1),
  advance:(s,[i,dir])=>move(s,i,dir===0?-1:1),
  ended:h=>h.at(-1).over,
  describe:s=>'Lượt Người '+(s.turn+1)+' · '+s.score.join(' – ')+' điểm'
}

if(typeof document!=='undefined') {
  const get=id=>document.getElementById(id)
  const board=get('ban-co'), status=get('luot'), mode=get('kieu')
  const cells=[]
  const recap=momentPanel('o-an-quan')
  let state=start(), selected=null, busy=false, duo=false, version=0, last='', lastLanding=-1, turns=[], guest=null, online=null
  const choDoi=()=>!!online?.dang()&&state.turn!==online.vai()
  const name=p=>online?.dang() ? (p===online.vai()?'Bạn':'Bạn kia') : duo ? (p?'Người 2':'Người 1') : (p?'Máy':'Bạn')
  const wait=ms=>new Promise(done=>setTimeout(done,ms))
  for(const i of [0,...row(1),6,...row(0)]){
    const cell=document.createElement('button')
    cells[i]=cell
    cell.className=i%6?'dan':'quan'
    cell.onclick=()=>{
      selected=selected===i?null:i
      render(state)
      if(selected!==null) get('trai').focus({preventScroll:true})
    }
    board.append(cell)
  }

  const helper=coach(()=>{
    if(busy||state.over)return
    let best=-Infinity,pick
    for(const i of row(state.turn))if(state.pits[i])for(const step of [-1,1]){
      const score=scoreAhead(move(state,i,step),1)*(state.turn?1:-1)
      if(score>best){
        best=score
        const dir=step===(state.turn?-1:1)?'trái':'phải'
        pick={cells:[cells[i]],text:'Ô thứ '+(row(state.turn).indexOf(i)+1)+' từ trái · Rải sang '+dir}
      }
    }
    return pick
  })
  function render(s,active=-1,action='',kind=''){
    level(duo)
    const {turn,score,over}=s
    for(const p of [0,1]){
      const label=get('ben'+p)
      label.classList.toggle('playing',!over && turn===p)
      label.querySelector('span').textContent=name(p)+(p?' · Trên':' · Dưới')
      label.querySelector('b').textContent=score[p]
    }
    cells.forEach((cell,i)=>{
      const count=s.pits[i], king=s.kings[i/6]
      cell.disabled=busy || over || choDoi() || !count || !row(turn).includes(i)
      cell.classList.toggle('hot',active===i)
      cell.classList.toggle('landed',active===i&&kind==='land')
      cell.classList.toggle('captured',active===i&&kind==='capture')
      cell.classList.toggle('last-landing',active<0&&lastLanding===i)
      cell.setAttribute('aria-pressed',String(i===selected))
      const pos=pitName(i)
      cell.setAttribute('aria-label',pos+', '+(king?'1 quan, ':'')+count+' dân')
      const key=count+'-'+king
      if(cell.dataset.key===key)return
      cell.dataset.key=key
      const n=Math.min(count,12)
      const cols=n<=4?2:n<=9?3:4
      const stones=Array.from({length:n},(_,k)=>{
        const x=(k%cols+.5+(cols-Math.min(cols,n-cols*Math.floor(k/cols)))/2)*100/cols
        const y=(Math.floor(k/cols)+.5)*100/Math.ceil(n/cols)
        return '<i style="left:'+x+'%;top:'+y+'%;rotate:'+((i*19+k*43)%150)+'deg"></i>'
      }).join('')
      cell.innerHTML=(king?'<strong>官</strong>':'')+'<span style="--size:'+ (77/cols)+'%">'+stones+'</span><b>'+(king?5+count:count)+'</b>'
    })
    get('huong').hidden=selected===null
    get('ket-qua').textContent=last
    if(over) status.textContent=score[0]===score[1]?'Hòa rồi!':name(Number(score[1]>score[0]))+' thắng!'
    else if(action) status.textContent=name(turn)+' · '+action+(active>=0?' · '+pitName(active):'')
    else status.textContent=selected!==null?'Rải quân về bên nào?':name(turn)+' chọn một ô ở hàng '+(turn?'trên':'dưới')+'.'
  }

  // Một viên sỏi bay theo vòng cung sang ô vừa được rải.
  function bay(tu,den,lau){
    const a=tu.getBoundingClientRect(),b=den.getBoundingClientRect()
    const dx=b.left+b.width/2-a.left-a.width/2,dy=b.top+b.height/2-a.top-a.height/2
    const soi=document.createElement('i')
    soi.className='soi-bay';soi.setAttribute('aria-hidden','true')
    soi.style.left=a.left+a.width/2+'px'
    soi.style.top=a.top+a.height/2+'px'
    document.body.append(soi)
    const xong=()=>soi.remove()
    // Viên sỏi đi theo đường ném xiên; lên cao gần mắt hơn nên trông to hơn.
    const dinh=22+Math.min(58,Math.hypot(dx,dy)*.22)
    soi.animate(nemXien(dx,dy,dinh).map(p=>({transform:`translate(${p.x}px,${p.y}px) scale(${1+.35*p.cao}) rotate(${p.x}deg)`})),
      {duration:lau,easing:'linear'}).finished.then(xong,xong)
  }
  function an(o,diem){
    const r=o.getBoundingClientRect(),b=document.createElement('b')
    b.className='diem-an-quan';b.textContent='+'+diem;b.setAttribute('aria-hidden','true')
    b.style.left=r.left+r.width/2+'px'
    b.style.top=r.top+r.height/2+'px'
    document.body.append(b)
    b.addEventListener('animationend',()=>b.remove())
  }
  async function play(i,step,nhanh=false){
    helper.clear()
    const token=version, frames=[]
    const player=state.turn,initial=state
    selected=null
    busy=true
    lastLanding=-1
    const result=move(state,i,step,(s,k,label,kind,points)=>frames.push([structuredClone(s),k,label,kind,points]))
    const feedback=moveFeedback(frames)
    const instant=nhanh || document.documentElement.classList.contains('still') || matchMedia('(prefers-reduced-motion: reduce)').matches
    if(!instant){
      let truoc=i
      for(const frame of frames){
        render(...frame)
        // Phản hồi đúng ô đang thay đổi, không đánh tiếng khi mới bấm cả lượt.
        if(frame[3]==='land'){
          sound('stone')
          bay(cells[truoc],cells[frame[1]],Math.min(145,2400/frames.length))
          truoc=frame[1]
          cells[frame[1]].querySelector('i:last-child')?.animate([
            {transform:'translateY(-18%) scale(.93)'},{transform:'translateY(2%) scale(1.04)',offset:.65},{transform:'none'}
          ],{duration:Math.min(140,2400/frames.length),easing:'ease-out'})
        }else if(frame[3]==='capture'){sound('stones');an(cells[frame[1]],frame[4])}
        else if(frame[3]==='lift'){sound('lift');truoc=frame[1]}
        await wait(frame[3]==='capture'?420:Math.min(145,2400/frames.length))
        if(token!==version)return
      }
    }else if(!nhanh)sound(feedback.points?'stones':'stone')
    state=result
    lastLanding=feedback.landed??-1
    if(turns!==null)turns=turns.length<500?[...turns,[i,step===1?1:0]]:null
    last=name(player)+' rải sang '+((step===1)===(player===1)?'phải':'trái')+' · '+feedback.text
    if(state.over){
      last+=' · Đã cộng dân còn lại về mỗi bên.'
      const [a,b]=state.score
      if(!guest)finish('o-an-quan',a===b?'tie':a>b?'win':'loss',
        (a===b?'Hòa':name(a>b?0:1)+' thắng')+' · '+a+' – '+b,0,duo)
      recap.show(quanMoment(initial,frames,state,player,i,step,duo))
    }
    if(!guest)save('o-an-quan',state.over?null:{state,duo,last,turns},(duo?'Hai người':'Đấu máy')+' · '+state.score.join(' – '))
    turnReady(token)
  }
  async function turnReady(token){
    busy=!duo && state.turn===1 && !state.over
    render(state,-1,busy?'Đang chọn ô':'')
    if(busy){
      await wait(750)
      if(token!==version)return
      const choice=choose(state,level(duo),rival())
      play(choice.i,choice.step)
    }
  }
  for(const id of ['trai','phai']) get(id).onclick=e=>{
    if(!busy && selected!==null){
      const keyboard=e.detail===0&&document.activeElement===get(id)
      const step=(id==='trai'?1:-1)*(state.turn?-1:1)
      if(online?.dang()){online.di({i:selected,d:step});selected=null;render(state)}
      else play(selected,step)
      // Nhóm chọn hướng vừa ẩn; giữ điểm bắt đầu Tab trên bàn nếu đi bằng bàn phím.
      if(keyboard&&get('huong').hidden)board.focus({preventScroll:true})
    }
  }
  get('huy').onclick=()=>{const cell=cells[selected];selected=null;render(state);cell.focus()}
  function reset(){
    if(online?.dang()){
      if(!state.over&&online.vai()!==0){last='Chỉ chủ phòng bắt đầu lại khi ván đang dở.';render(state);return}
      if(!state.over&&last&&!confirm('Bỏ ván đang chơi để bắt đầu lại?'))return
      online.di({moi:true})
      return
    }
    if((busy||last) && !state.over && !confirm('Bỏ ván đang chơi để bắt đầu lại?')){
      mode.value=duo?'two':'cpu'
      return
    }
    version++
    duo=mode.value==='two'
    clearResult()
    recap.clear()
    if(!guest)save('o-an-quan',null)
    helper.clear()
    state=start()
    turns=[]
    selected=null
    last=''
    lastLanding=-1
    busy=false
    render(state)
  }
  mode.onchange=reset
  get('van-moi').onclick=reset
  const saved=read('o-an-quan')?.data
  if(saved){
    state=saved.state
    duo=saved.duo
    last=saved.last
    const code=turnCode('oaq',saved.turns)
    const reconstructed=code&&readTurnCode(code,'oaq',handoffRules)
    const reconstructedState=reconstructed?.history.at(-1)
    turns=reconstructedState&&['pits','kings','score','turn','over'].every(k=>JSON.stringify(reconstructedState[k])===JSON.stringify(state[k]))?reconstructed.turns:null
    mode.value=duo?'two':'cpu'
    turnReady(version)
  }else reset()
  installInvalidSaveNotice('o-an-quan')
  handoff('oaq','Ô ăn quan',handoffRules,{
    current:()=>({ready:duo&&!busy&&!state.over&&selected===null,turns,
      reason:turns===null?'Ván cũ thiếu biên bản đầy đủ. Hãy bắt đầu ván hai người mới để chuyển lượt.':undefined}),
    isolated:()=>!!guest&&!online?.dang(),
    enter:({history,turns:imported})=>{
      if(busy||online?.dang())return false
      if(!guest)guest={state,duo,last,turns,lastLanding}
      version++
      state=history.at(-1)
      turns=imported
      selected=null
      last='Ván nhận từ bằng hữu.'
      lastLanding=-1
      recap.clear()
      duo=true
      mode.value='two'
      mode.hidden=true
      helper.clear()
      clearResult()
      turnReady(version)
      return true
    },
    leave:()=>{
      if(!guest||busy||online?.dang())return false
      version++
      ;({state,duo,last,turns,lastLanding}=guest)
      recap.clear()
      guest=null
      selected=null
      mode.value=duo?'two':'cpu'
      mode.hidden=false
      helper.clear()
      clearResult()
      turnReady(version)
      return true
    }
  })
  function vanMoi(){
    version++
    clearResult()
    recap.clear()
    helper.clear()
    state=start()
    turns=[]
    selected=null
    last=''
    lastLanding=-1
    busy=false
    render(state)
  }
  online=choiOnline({
    tro:'o-an-quan',ten:['hàng dưới','hàng trên'],sau:get('van-moi').closest('.chon'),
    batDau(){
      // Cất ván riêng, trả lại khi rời phòng.
      if(!guest)guest={state,duo,last,turns,lastLanding}
      duo=true
      mode.value='two'
      mode.hidden=true
      vanMoi()
    },
    hopLe(a,vai){
      if(a.moi===true)return vai===0||state.over
      return !state.over&&state.turn===vai&&(a.d===1||a.d===-1)&&row(vai).includes(a.i)&&state.pits[a.i]>0
    },
    async apDung(a,{nhanh}){
      if(a.moi){vanMoi();return}
      // Dựng lại ván khi vừa vào phòng thì bỏ qua hoạt cảnh.
      await play(a.i,a.d,nhanh)
    },
    roi(){
      if(!guest)return
      version++
      ;({state,duo,last,turns,lastLanding}=guest)
      guest=null
      recap.clear()
      helper.clear()
      clearResult()
      selected=null
      busy=false
      mode.value=duo?'two':'cpu'
      mode.hidden=false
      turnReady(version)
    }
  })
}
