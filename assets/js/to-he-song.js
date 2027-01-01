// Chuyển động cho Gánh tò he: bột rơi có trọng lực, lún rồi hồi như bột mềm, bụi bột, dấu đóng khi lưu.
// Chỉ đổi cách vẽ trong lúc chuyển động, không đổi hình đã nặn hay dữ liệu lưu.
import {dungYen} from './vat-ly.js'

const ROI=2600 // px/s² trên mặt bàn 720×600

// Một khối bột: độ cao h, vận tốc v, độ lún s và vận tốc lún sv.
export const taoKhoi=(h=0)=>({h,v:0,s:0,sv:0,nang:false})
export function buocKhoi(k,dt){
  let cham=0
  if(k.nang){k.h+=(14-k.h)*Math.min(1,dt*18);k.v=0}
  else if(k.h>0||k.v>0){
    k.v-=ROI*dt
    k.h+=k.v*dt
    if(k.h<=0){
      cham=-k.v
      k.h=0
      // Bột gần như không nảy: phần lớn động năng làm khối lún xuống.
      k.v=cham>300?cham*.1:0
      k.sv+=cham/150
    }
  }
  const w=2*Math.PI*3.6,z=.34
  k.sv+=(-w*w*k.s-2*z*w*k.sv)*dt
  k.s=Math.max(-.2,Math.min(.32,k.s+k.sv*dt))
  return cham
}
export const yenLang=k=>!k.nang&&k.h===0&&k.v===0&&Math.abs(k.s)<.003&&Math.abs(k.sv)<.05
// Lún thấp xuống thì bè ra để diện tích khối bột giữ nguyên.
export const hinhKhoi=(id,k)=>({id,dy:-k.h,sx:1/(1-k.s),sy:1-k.s})

export function taoNhun(win,veLai,onCham){
  const khoi=new Map()
  let khung=0,truoc=0
  function chay(now){
    const dt=Math.max(0,Math.min(.05,truoc?(now-truoc)/1000:1/60))
    truoc=now
    for(const [id,k] of khoi){
      for(let i=0;i<4;i++){const cham=buocKhoi(k,dt/4);if(cham>200)onCham(id,cham)}
      if(yenLang(k))khoi.delete(id)
    }
    veLai()
    if(khoi.size)khung=win.requestAnimationFrame(chay)
    else{khung=0;truoc=0}
  }
  function lay(id){
    let k=khoi.get(id)
    if(!k)khoi.set(id,k=taoKhoi())
    if(!khung)khung=win.requestAnimationFrame(chay)
    return k
  }
  return {
    roi(id,h=170){if(!dungYen())Object.assign(lay(id),{h,v:0,nang:false})},
    nan(id,bien=1){if(!dungYen())lay(id).sv+=bien},
    nang(id){if(!dungYen())lay(id).nang=true},
    tha(id){const k=khoi.get(id);if(k)k.nang=false},
    hinh(){return [...khoi].map(([id,k])=>hinhKhoi(id,k))}
  }
}

export function installToHeSong(doc,win,{mau,chonMau,layBot}){
  const canvas=doc.getElementById('tohe-canvas'),ban=canvas.parentElement,canh=ban.parentElement
  function hat(lop,x,y){
    const i=doc.createElement('i')
    i.className=lop
    i.setAttribute('aria-hidden','true')
    i.style.left=x/canvas.width*100+'%'
    i.style.top=y/canvas.height*100+'%'
    ban.append(i)
    return i
  }
  // Bụi bột gạo văng ra khi khối chạm bàn: bay theo đường parabol rồi rơi xuống.
  function bui(x,y,luc){
    if(dungYen())return
    const so=Math.min(14,5+Math.round(luc/110))
    for(let n=0;n<so;n++){
      const i=hat('tohe-bui',x,y)
      if(!i.animate){i.remove();continue}
      const vx=(n%2?1:-1)*(40+Math.random()*110),vy=-(30+Math.random()*90)
      const khung=Array.from({length:7},(_,k)=>{
        const t=k/6*.55
        return {transform:'translate('+(vx*t/(1+2*t)).toFixed(1)+'px,'+Math.min(14,vy*t+260*t*t).toFixed(1)+'px)',opacity:1-k/6}
      })
      i.animate(khung,{duration:550,easing:'linear'}).onfinish=()=>i.remove()
    }
  }
  canvas.addEventListener('pointerdown',e=>{
    if(dungYen()||!e.isPrimary)return
    const r=canvas.getBoundingClientRect()
    const i=hat('tohe-gon',(e.clientX-r.left)/r.width*canvas.width,(e.clientY-r.top)/r.height*canvas.height)
    i.addEventListener('animationend',()=>i.remove())
  })
  // Đóng dấu khi tác phẩm đã vào giỏ.
  function dong(){
    canh.querySelector('.tohe-dau-luu')?.remove()
    if(dungYen())return
    const dau=doc.createElement('b')
    dau.className='tohe-dau-luu'
    dau.setAttribute('aria-hidden','true')
    dau.textContent='Đã giữ'
    dau.addEventListener('animationend',()=>dau.remove())
    canh.append(dau)
  }
  // Trên điện thoại không có sáu bát quanh bàn: lấy bột ngay dưới mặt bàn.
  const hang=doc.createElement('div')
  hang.className='tohe-nhanh'
  hang.setAttribute('role','group')
  hang.setAttribute('aria-label','Lấy nhanh một khối bột')
  for(const [key,[ten,hex]] of Object.entries(mau)){
    const b=doc.createElement('button')
    b.type='button'
    b.dataset.mau=key
    b.title='Lấy bột '+ten.toLowerCase()
    b.setAttribute('aria-label','Nặn khối mới màu '+ten.toLowerCase())
    b.style.setProperty('--mau',hex)
    b.onclick=()=>{chonMau(key);layBot()}
    hang.append(b)
  }
  canh.after(hang)
  // Ctrl/⌘+Z hoàn tác, Ctrl+Y hoặc Ctrl+Shift+Z làm lại.
  doc.addEventListener('keydown',e=>{
    if(!(e.ctrlKey||e.metaKey)||e.altKey||e.target.matches?.('input[type=text],textarea'))return
    const key=e.key.toLowerCase()
    const id=key==='z'?(e.shiftKey?'tohe-redo':'tohe-undo'):key==='y'?'tohe-redo':null
    if(!id)return
    e.preventDefault()
    doc.getElementById(id).click()
  })
  return {bui,dong}
}
