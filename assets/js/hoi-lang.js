import {read} from './giu-van.js'
const games=[...document.querySelectorAll('.diem-hoi')].map(link=>({
  link,id:link.getAttribute('href').split('.')[0],name:link.querySelector('.co-hoi b').textContent
}))
const resume=document.querySelector('#choi-tiep')
const draw=document.querySelector('#boc-tham')
const ticket=document.querySelector('#la-tham')
function update(){
  let latest=0
  for(const {link,id,name} of games){
    const saved=read(id)
    link.querySelector('.van-do')?.remove()
    if(!saved)continue
    const tag=document.createElement('span')
    tag.className='van-do'
    tag.append('Chơi tiếp',document.createElement('br'),saved.detail)
    link.append(tag)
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
