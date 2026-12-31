import {finish,sound,clearResult} from './so-hoi.js'
import {level,coach,rival} from './ban-hoi.js'
import {save,read} from './giu-van.js'
// Vòng bàn: quan trái 0, hàng trên 1…5, quan phải 6, hàng dưới 7…11.
const row = player => player ? [1,2,3,4,5] : [11,10,9,8,7]
const start = () => ({
  pits: Array.from({length:12},(_,i)=>i%6 ? 5 : 0),
  kings:[true,true], score:[0,0], turn:0, over:false
})

function move(state, from, step, frame=()=>{}) {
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
    frame(next,i,'Nhấc '+hand+' dân')
    while(hand--){
      i=advance(i)
      pits[i]++
      frame(next,i,'Đang rải quân')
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
    frame(next,i,'Ăn '+points+' điểm')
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
    frame(next,-1,'Rải lại 5 dân')
  }
  return next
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

if(typeof document!=='undefined') {
  const get=id=>document.getElementById(id)
  const board=get('ban-co'), status=get('luot'), mode=get('kieu')
  const cells=[]
  let state=start(), selected=null, busy=false, duo=false, version=0, last=''
  const name=p=>duo ? (p?'Người 2':'Người 1') : (p?'Máy':'Bạn')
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
  function render(s,active=-1,action=''){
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
      cell.disabled=busy || over || !count || !row(turn).includes(i)
      cell.classList.toggle('hot',active===i)
      cell.setAttribute('aria-pressed',String(i===selected))
      const pos=i%6 ? (i<6?'Hàng trên, ô '+i:'Hàng dưới, ô '+(12-i)) : (i?'Quan phải':'Quan trái')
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
    else if(action) status.textContent=name(turn)+' · '+action
    else status.textContent=selected!==null?'Rải quân về bên nào?':name(turn)+' chọn một ô ở hàng '+(turn?'trên':'dưới')+'.'
  }

  async function play(i,step){
    helper.clear()
    const token=version, frames=[]
    sound('stones')
    const player=state.turn
    selected=null
    busy=true
    const result=move(state,i,step,(s,k,label)=>frames.push([structuredClone(s),k,label]))
    const gain=frames.at(-1)[0].score[player]-state.score[player]
    if(!document.documentElement.classList.contains('still') && !matchMedia('(prefers-reduced-motion: reduce)').matches){
      for(const frame of frames){
        render(...frame)
        await wait(frame[2].startsWith('Ăn')?420:Math.min(145,2400/frames.length))
        if(token!==version)return
      }
    }
    state=result
    last=name(player)+' rải sang '+((step===1)===(player===1)?'phải':'trái')+' · '+(gain?'+'+gain+' điểm':'Không ăn quân')
    if(state.over){
      last='Đã cộng dân còn lại về mỗi bên.'
      const [a,b]=state.score
      finish('o-an-quan',a===b?'tie':a>b?'win':'loss',
        (a===b?'Hòa':name(a>b?0:1)+' thắng')+' · '+a+' – '+b,0,duo)
    }
    save('o-an-quan',state.over?null:{state,duo,last},(duo?'Hai người':'Đấu máy')+' · '+state.score.join(' – '))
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
  for(const id of ['trai','phai']) get(id).onclick=()=>{
    if(!busy && selected!==null)play(selected,(id==='trai'?1:-1)*(state.turn?-1:1))
  }
  get('huy').onclick=()=>{const cell=cells[selected];selected=null;render(state);cell.focus()}
  function reset(){
    if((busy||last) && !state.over && !confirm('Bỏ ván đang chơi để bắt đầu lại?')){
      mode.value=duo?'two':'cpu'
      return
    }
    version++
    duo=mode.value==='two'
    clearResult()
    save('o-an-quan',null)
    helper.clear()
    state=start()
    selected=null
    last=''
    busy=false
    render(state)
  }
  mode.onchange=reset
  get('van-moi').onclick=reset
  const saved=read('o-an-quan',({state:s,duo})=>typeof duo==='boolean'&&[0,1].includes(s.turn)&&
    s.pits.length===12&&s.pits.every(Number.isInteger)&&s.kings.length===2&&s.score.length===2)?.data
  if(saved){
    state=saved.state
    duo=saved.duo
    last=saved.last
    mode.value=duo?'two':'cpu'
    turnReady(version)
  }else reset()
}
