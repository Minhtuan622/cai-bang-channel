import {stats} from "./so-hoi.js"
import {read} from './giu-van.js'
const games=[...document.querySelectorAll('.diem-hoi')].map(link=>({
  link,id:link.getAttribute('href').split('.')[0],name:link.querySelector('.co-hoi').textContent
}))
const resume=document.querySelector('#choi-tiep')
const draw=document.querySelector('#boc-tham')
const ticket=document.querySelector('#la-tham')
function update(){
  showBook()
  let latest=0
  for(const {link,id,name} of games){
    const saved=read(id)
    link.classList.toggle('van-do',!!saved)
    link.setAttribute('aria-label',saved?name+' · Chơi tiếp · '+saved.detail:name)
    link.title=saved?'Chơi tiếp · '+saved.detail:name
    if(!saved)continue
    if(saved.time>latest){
      latest=saved.time
      resume.href=link.href
      resume.textContent='Chơi tiếp '+name+' →'
    }
  }
  resume.hidden=!latest
}
let bag=[]
draw.onclick=()=>{
  if(!bag.length)bag=games.slice()
  const options=bag.filter(game=>game.link.href!==ticket.href)
  const game=options[Math.floor(Math.random()*options.length)]
  bag.splice(bag.indexOf(game),1)
  ticket.href=game.link.href
  ticket.textContent=game.name+' →'
  ticket.hidden=false
  draw.textContent='Bốc lại'
}
update()
window.addEventListener('pageshow',update)
window.addEventListener('storage',update)
draw.parentElement.hidden=false

function showBook(){
  const list=document.querySelector('#so-hoi dl')
  list.replaceChildren()
  for(const {id,name} of games){
    const {count,win,loss,tie,best,duo}=stats(id)
    if(!count)continue
    const row=document.createElement('div')
    const title=document.createElement('dt'),detail=document.createElement('dd')
    title.textContent=name
    if(id==='nem-con'||id==='danh-dao'){
      detail.textContent=count+' ván · Kỷ lục '+best+(id==='nem-con'?'/5 lần lọt vòng':'/8 xu')
    }else if(id==='bau-cua'){
      detail.textContent=count+' lần lắc · '+win+' lời, '+tie+' hòa, '+loss+' lỗ · Cao nhất '+best+' điểm'
    }else{
      const lines=[]
      if(count>duo)lines.push('Đấu máy · '+win+' thắng, '+tie+' hòa, '+loss+' thua')
      if(duo)lines.push('Hai người · '+duo+' ván')
      detail.textContent=lines.join(' · ')
    }
    row.append(title,detail)
    list.append(row)
  }
  list.previousElementSibling.textContent=list.childElementCount?
    'Ghi lại những ván đã chơi trên trình duyệt này.':'Chơi xong ván đầu, bạn sẽ thấy kết quả ở đây.'
  list.parentElement.hidden=false
}
