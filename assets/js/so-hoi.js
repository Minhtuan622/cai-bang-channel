// Sổ riêng của trình duyệt. Ván hai người chỉ ghi lượt chơi chung.
const prefix='cb-so-hoi-'
function pref(key,fallback){
  try{return localStorage.getItem(key)??fallback}catch{return fallback}
}
export function stats(id){
  const empty={count:0,win:0,loss:0,tie:0,duo:0,best:0}
  try{
    const record=JSON.parse(pref(prefix+id,'{}'))
    if(Object.keys(empty).every(k=>Number.isSafeInteger(record[k])&&record[k]>=0))return record
  }catch{}
  return empty
}
let audio,enabled=false,timer,notice
function unlock(){
  if(!enabled)return
  try{
    audio??=new AudioContext()
    if(audio.state==='suspended')audio.resume().catch(()=>{})
  }catch{}
}
// Va chạm ngắn, tắt dần như mõ tre, sỏi, đồng xu và trống da.
const sounds={
  wood:[620,.09,1],lift:[580,.048,1],stone:[1380,.048,1],stones:[1350,.065,4],
  coin:[2100,.14,1],coins:[2100,.23,2],cloth:[240,.12,1],
  dice:[900,.085,6],drum:[116,.34,1],cheer:[153,.36,3],soft:[88,.44,1]
}
export function sound(kind){
  if(!enabled||!audio||document.hidden)return
  const volume=Math.max(0,Math.min(100,Number(pref('cb-volume',35))))/100
  if(!volume)return
  const [hz,duration,count]=sounds[kind]
  for(let i=0;i<count;i++){
    const t=audio.currentTime+i*(kind==='cheer'?.135:.057)
    const base=hz*(1+.07*randomJitter())
    for(const ratio of [1,1.62,2.74]){
      const osc=audio.createOscillator(),amp=audio.createGain()
      osc.frequency.setValueAtTime(base*ratio,t)
      osc.frequency.exponentialRampToValueAtTime(base*ratio*(hz<200?.58:.92),t+duration*.35)
      amp.gain.setValueAtTime(.00001,t)
      amp.gain.linearRampToValueAtTime(volume*(kind==='stone'||kind==='lift'?.15:kind==='coin'?.24:.42)/(ratio*ratio),t+.003)
      amp.gain.exponentialRampToValueAtTime(.00001,t+duration)
      osc.connect(amp).connect(audio.destination)
      osc.start(t)
      osc.stop(t+duration)
    }
  }
}
function randomJitter(){return Math.random()*2-1}
const heading=typeof document!=='undefined'&&document.querySelector('.san .dinh')
if(heading){
  const btn=document.createElement('button')
  btn.className='tieng-hoi'
  const controls=document.createElement('div')
  controls.className='nut-hoi'
  controls.append(btn,heading.querySelector('button'))
  heading.append(controls)
  function sync(on){
    enabled=on
    btn.textContent=on?'Tắt tiếng':'Bật tiếng'
    btn.setAttribute('aria-label',btn.textContent+' Hội làng')
  }
  const load=()=>sync(pref('cb-tieng-hoi','0')==='1')
  load()
  window.addEventListener('pageshow',load)
  window.addEventListener('storage',e=>{if(e.key==='cb-tieng-hoi')load()})
  btn.onclick=()=>{
    sync(!enabled)
    try{localStorage.setItem('cb-tieng-hoi',enabled?'1':'0')}catch{}
    unlock()
    sound('wood')
  }
  document.addEventListener('click',unlock,true)
  notice=document.createElement('div')
  notice.id='an-hoi'
  notice.setAttribute('role','status')
  document.body.append(notice)
}
export function clearResult(){
  clearTimeout(timer)
  if(notice)notice.replaceChildren()
}
export function finish(id,outcome,title,score=0,duo=false){
  const book=stats(id)
  book.count++
  if(duo)book.duo++
  else if(outcome!=='score')book[outcome]++
  const record=score>book.best&&(id!=='bau-cua'||outcome==='win')
  book.best=Math.max(book.best,score)
  try{localStorage.setItem(prefix+id,JSON.stringify(book))}catch{}
  if(!notice)return
  clearResult()
  const seal=document.createElement('b')
  const positive=record||outcome==='win'||(duo&&outcome!=='tie')
  seal.textContent=record?'Kỷ lục':positive?'Thắng':outcome==='tie'?'Hòa':outcome==='loss'?'Thua':'Kết ván'
  notice.dataset.tone=positive?'red':'ink'
  notice.append(seal,title)
  sound(positive?'cheer':outcome==='loss'?'soft':'drum')
  timer=setTimeout(clearResult,3200)
}
