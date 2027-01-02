import './canh-hoi.js'
import {stats} from "./so-hoi.js"
import {read} from './giu-van.js'
const games=[...document.querySelectorAll('.diem-hoi[data-van]')].map(link=>({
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
    link.setAttribute('aria-label',saved?name+' · Chơi tiếp'+(saved.detail?' · '+saved.detail:''):name)
    if(!saved)continue
    if(saved.time>latest){
      latest=saved.time
      resume.href=link.getAttribute('href')+'?van=tiep'
      resume.textContent='Chơi tiếp '+name+' →'
    }
  }
  resume.hidden=!latest
  if(!latest){resume.removeAttribute('href');resume.textContent=''}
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

const welcome=document.querySelector('.loi-chao')
const calls=[
 'Sỏi đã chia, bàn đã kẻ. Mời khách ghé gốc đa làm một ván!',
 'Ai khéo tay, mời ra cổng làng ném còn!',
 'Bên suối còn trống một chỗ. Có ai đánh cờ gánh không?',
 'Chiếu cờ sân đình đang đợi người đi nước đầu.',
 'Một đường đáo, hai đồng xu. Ai muốn thử tài?',
 'Gió lên rồi, ghé xưởng buộc đuôi diều thôi!',
 'Bên hàng tre có bác nặn tò he. Bạn thích con gì?',
 'Ấm trà vừa châm. Mời bạn ghé Hiên Lữ Khách!',
 'Quán hội vừa mở bát. Mời khách đoán thử ba mặt hột!'
]
welcome.textContent=calls[Math.floor(Math.random()*calls.length)]
const scene=document.querySelector('.tranh-hoi')
scene.innerHTML='<i class="long-den"></i><i class="khoi"></i><i class="song"></i><i class="vat-le"></i><i class="dom"></i>'
const toggle=document.createElement('button')
toggle.id='am-hoi'
draw.parentElement.append(toggle)
const track=new Audio()
track.loop=true
let active=false,period=''
function syncAudio(){
  const key=document.documentElement.classList.contains('night')?'night':'day'
  if(document.documentElement.hasAttribute('data-am-hoi')!==active){
    document.documentElement.toggleAttribute('data-am-hoi',active)
    document.dispatchEvent(new Event('bang-am-hoi'))
  }
  toggle.textContent=active?'Tắt âm cảnh':'Nghe sân hội'
  if(!active||document.hidden){track.pause();return}
  if(period!==key){
    period=key
    track.src=new URL('../audio/hoi-'+key+'.mp3',import.meta.url)
  }
  let volume=35
  try{volume=Number(localStorage.getItem('cb-volume')??35)}catch{}
  track.volume=Math.max(0,Math.min(1,volume/100))||0
  track.play().catch(error=>{
    if(error.name==='AbortError')return
    active=false
    syncAudio()
    toggle.textContent='Thử lại âm cảnh'
  })
}
toggle.onclick=()=>{active=!active;syncAudio()}
syncAudio()
document.addEventListener('visibilitychange',syncAudio)
window.addEventListener('pagehide',()=>track.pause())
window.addEventListener('pageshow',syncAudio)
new MutationObserver(syncAudio).observe(document.documentElement,{attributes:true,attributeFilter:['class']})

const print=document.createElement('button')
print.id='in-so'
print.textContent='Tải ảnh thành tích'
document.querySelector('#so-hoi').append(print)
print.onclick=async()=>{
  print.disabled=true
  try{
    const art=new Image()
    art.src=new URL('../img/muc/menu-song.webp',import.meta.url)
    await Promise.all([art.decode(),document.fonts.ready])
    const rows=[...document.querySelectorAll('#so-hoi dl div')]
    const canvas=document.createElement('canvas')
    canvas.width=1200
    canvas.height=654+rows.length*148
    const c=canvas.getContext('2d'),h=canvas.height
    c.fillStyle='#f7ebd6'
    c.fillRect(0,0,1200,h)
    c.globalAlpha=.54
    c.drawImage(art,0,h-396,1200,396)
    c.globalAlpha=1
    c.strokeStyle='#94603c'
    for(const x of [32,40])c.strokeRect(x,x,1200-2*x,h-2*x)
    c.textAlign='center'
    function ink(t,x,y,size,max=980,color='#342217',body=false){
      c.font='500 '+size+'px '+(body?'Manrope, sans-serif':'"Cormorant Garamond", serif')
      c.fillStyle=color
      c.fillText(t,x,y,max)
    }
    ink('C Á I   B A N G   C H A N N E L',600,113,25,800,'#85552e',true)
    ink('Sổ thành tích',563,234,103)
    c.save()
    c.translate(922,189)
    c.rotate(-.12)
    c.fillStyle='#9b321c'
    c.fillRect(-50,-50,100,100)
    c.strokeStyle='#ffe6be'
    c.strokeRect(-45,-45,90,90)
    ink('Cái',0,-3,38,80,'#ffefcc')
    ink('Bang',0,32,36,80,'#ffefcc')
    c.restore()
    rows.forEach((row,i)=>{
      const y=338+i*148
      ink(row.firstChild.textContent,600,y,54)
      ink(row.lastChild.textContent,600,y+49,31,1000,'#604128',true)
      c.fillStyle='#99633966'
      c.fillRect(145,y+78,910,1)
    })
    ink('Hội làng  ·  '+new Date().toLocaleDateString('vi-VN'),600,h-290,36)
    const link=document.createElement('a')
    link.download='so-thanh-tich-cai-bang.png'
    link.href=canvas.toDataURL()
    link.click()
  }catch{print.textContent='Thử tải lại ảnh'}
  finally{print.disabled=false}
}
