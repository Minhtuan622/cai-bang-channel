import {villageClock, villageLight} from './khong-khi-lang.js'
const html=document.documentElement
function light(){
 html.dataset.buoi=villageLight(html.classList.contains('night'),villageClock().hour)
}
light()
new MutationObserver(light).observe(html,{attributes:true,attributeFilter:['class']})
setInterval(light,60000)
const map=document.querySelector('.ban-hoi')
if(map){
 const frame=document.createElement('div')
 frame.className='khung-hoi'
 map.before(frame)
 frame.append(map)
 const controls=document.createElement('div')
 controls.className='zoom-hoi'
 controls.innerHTML='<button aria-label="Thu nhỏ">−</button><button aria-label="Về toàn cảnh">100%</button><button aria-label="Phóng to">+</button>'
 frame.after(controls)
 const [minus,reset,plus]=controls.children
 let scale=1,drag,moved=false
 function zoom(n){
  const x=(frame.scrollLeft+frame.clientWidth/2)/scale,y=(frame.scrollTop+frame.clientHeight/2)/scale
  scale=Math.max(1,Math.min(3,n))
  map.style.width=scale*100+'%'
  frame.scrollTo(x*scale-frame.clientWidth/2,y*scale-frame.clientHeight/2)
  reset.textContent=scale*100+'%'
  minus.disabled=scale===1
  plus.disabled=scale===3
  frame.classList.toggle('phong',scale>1)
 }
 minus.onclick=()=>zoom(scale-.5)
 plus.onclick=()=>zoom(scale+.5)
 reset.onclick=()=>zoom(1)
 zoom(1)
 frame.onpointerdown=e=>{
  moved=false
  if(scale>1&&e.pointerType==='mouse'&&e.button===0)drag=[e.clientX,e.clientY,frame.scrollLeft,frame.scrollTop]
 }
 frame.ondragstart=e=>e.preventDefault()
 frame.onpointermove=e=>{
  if(!drag||!e.buttons)return
  const dx=drag[0]-e.clientX,dy=drag[1]-e.clientY
  if(!moved&&Math.hypot(dx,dy)<5)return
  moved=true
  frame.setPointerCapture(e.pointerId)
  frame.scrollTo(drag[2]+dx,drag[3]+dy)
 }
 frame.onpointerup=frame.onpointercancel=()=>drag=null
 frame.addEventListener('click',e=>{if(moved&&e.detail)e.preventDefault()},true)
 let leaving=false
 document.addEventListener('click',e=>{
  const link=e.target.closest('.diem-hoi,#choi-tiep,#la-tham')
  if(!link||e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||html.classList.contains('still')||matchMedia('(prefers-reduced-motion:reduce)').matches)return
  e.preventDefault()
  if(leaving)return
  leaving=true
  const place=[...map.querySelectorAll('a')].find(a=>a.pathname===link.pathname)
  const area=place.getBoundingClientRect(),box=frame.getBoundingClientRect()
  const dx=box.left+box.width/2-area.left-area.width/2,dy=box.top+box.height/2-area.top-area.height/2
  const k=Math.max(1,2.65/scale)
  map.style.transformOrigin=(area.left-map.getBoundingClientRect().left+area.width/2)+'px '+(area.top-map.getBoundingClientRect().top+area.height/2)+'px'
  map.classList.add('vao-hoi')
  map.style.transform='translate('+dx+'px,'+dy+'px) scale('+k+')'
  const id=place.getAttribute('href').split('.')[0]
  const art=place.hasAttribute('data-van')?'pov/'+id:
    {'ganh-to-he':'../hoi-lang/to-he-ban','xuong-dieu':'ban-dieu','goc-hoi-rieng':'goc-hoi/hien'}[id]
  if(art){
   const mode=html.classList.contains('night')?'dem':'ngay'
   new Image().src=new URL('../img/san/'+art+'-'+mode+'.webp',import.meta.url)
  }
  try{sessionStorage.setItem('vao-hoi',JSON.stringify([link.pathname,Date.now()]))}catch{}
  setTimeout(()=>location.assign(link.href),360)
 })
 window.addEventListener('pageshow',()=>{
  leaving=false
  map.classList.remove('vao-hoi')
  map.style.transform=''
 })
}else{
 try{
  const [path,time]=JSON.parse(sessionStorage.getItem('vao-hoi')||'[]')
  sessionStorage.removeItem('vao-hoi')
  if(location.pathname===path&&Date.now()-time<8000)html.classList.add('den-hoi')
 }catch{}
}
