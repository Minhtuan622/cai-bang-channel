// Khung chung cho các trò đua kỷ lục: vòng lặp, màn bắt đầu/kết ván, huy chương, thử thách ngày.
import {finish,stats,sound,clearResult} from './so-hoi.js'

export const MEDALS=['Đồng','Bạc','Vàng']
export function medalOf(score,marks){return marks.filter(m=>score>=m).length}
// Lời mời chơi lại: nói rõ còn thiếu bao nhiêu để tới mốc gần nhất.
export function nextGoal(score,best,marks){
  if(score>best&&best>0)return 'Kỷ lục mới, hơn ván trước '+(score-best)+' điểm.'
  if(best>0&&score<best&&best-score<=Math.max(10,best*.15))return 'Suýt nữa! Còn '+(best-score+1)+' điểm là phá kỷ lục.'
  const level=medalOf(score,marks)
  return level<marks.length?'Còn '+(marks[level]-score)+' điểm nữa tới huy chương '+MEDALS[level]+'.':'Đã qua mốc Vàng. Giữ được bao lâu?'
}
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
  let state='ready',last=0,clock=0,frame=0,overAt=0
  const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh'}).format(new Date())
  const target=dailyTarget(id,today,marks),dailyKey='cb-thu-thach-'+id
  const dailyDone=()=>{try{return localStorage.getItem(dailyKey)===today}catch{return false}}
  function resize(){
    const ratio=Math.min(2,devicePixelRatio||1),size=canvas.clientWidth||W
    canvas.width=canvas.height=Math.round(size*ratio)
    c.setTransform(canvas.width/W,0,0,canvas.height/H,0,0)
    render()
  }
  function board(){
    get('diem').textContent=game.score()
    get('phu').textContent=game.status()
    get('ky-luc').textContent='Kỷ lục '+Math.max(stats(id).best,state==='ready'?0:game.score())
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
  }
  function daily(){return dailyDone()?'✓ Đã xong thử thách hôm nay ('+target+' điểm).':'Thử thách hôm nay: đạt '+target+' điểm.'}
  function run(){
    overlay.hidden=true;state='play';last=performance.now()
    canvas.focus({preventScroll:true})
    frame=requestAnimationFrame(loop)
  }
  function start(){
    if(state==='play')return
    if(state==='pause')return run()
    clearResult();clock=0;say('')
    game.reset()
    sound('drum')
    run()
  }
  function pause(){
    if(state!=='play')return
    state='pause';cancelAnimationFrame(frame)
    show('Tạm nghỉ','Ván vẫn còn đây.','Chơi tiếp')
  }
  function end(){
    state='over';overAt=performance.now()
    const score=game.score(),best=stats(id).best,level=medalOf(score,marks)
    if(score>=target)try{localStorage.setItem(dailyKey,today)}catch{}
    const note=nextGoal(score,best,marks)
    finish(id,'score',score+' điểm',score)
    const medal=level?'Huy chương '+MEDALS[level-1]+'. ':''
    show(score+' điểm',medal+note,'Chơi lại',daily())
    say('Hết ván '+name+'. '+score+' điểm. '+medal+note)
    render()
    button.focus({preventScroll:true})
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
    start()
  }
  addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||get('luat').open)return
    const kind=game.keys[e.key]
    if(kind&&state==='play'){e.preventDefault();if(!e.repeat)act(kind)}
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
