// Chuyển động vật lý cho Xưởng diều: đuôi diều là dây mềm thật, vệt gió, chọn màu nhanh.
// Chỉ đọc trạng thái trang đang vẽ, không đổi mô hình bay hay dữ liệu diều.
import {taoDay,buocDay,duongDay,dungYen} from './vat-ly.js'

const NS='http://www.w3.org/2000/svg'
const MAU={red:'#a93e31',mustard:'#dbad4c',indigo:'#354e70',jade:'#4b8572',paper:'#f5dfb4',ink:'#694636'}
// Cùng tốc độ gió (m/s) với mô hình bay, kể cả cơn giật.
const TOC=[0,3.2,4.8,6.4]
export const tocGio=(muc,t)=>Math.max(.5,Math.min(7.2,TOC[muc]+.28*Math.sin(t*.9)+.17*Math.sin(t*2.1+.3)))
const TI_LE=.46

// Điểm buộc đuôi trong khung cảnh, từ phép biến đổi đang áp cho thân diều.
export function diemBuoc(transform,neo){
  const m=/translate\(([-\d.]+) ([-\d.]+)\) rotate\(([-\d.]+)\)/.exec(transform||'')
  if(!m)return null
  const [x,y,g]=[+m[1],+m[2],+m[3]*Math.PI/180]
  return [x-Math.sin(g)*neo*TI_LE,y+Math.cos(g)*neo*TI_LE]
}

export function installKiteSong(doc=document,win=window){
  const $=id=>doc.getElementById(id)
  const preview=$('kite-preview'),flight=$('kite-flight'),kite=$('flight-kite'),scene=$('flight-scene')
  if(!preview||!flight||!kite||!scene)return
  const el=(tag,attrs={},cha)=>{
    const node=doc.createElementNS(NS,tag)
    for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v)
    cha?.append(node)
    return node
  }

  // Chọn màu bằng một chạm, vẫn đi qua ô chọn sẵn có.
  const khay=doc.createElement('div')
  khay.className='dieu-cham'
  const nhom=[]
  for(const [id,ten] of [['kite-primary','Màu chính'],['kite-secondary','Màu phụ']]){
    const select=$(id),hang=doc.createElement('div'),nhan=doc.createElement('span')
    hang.setAttribute('role','group')
    hang.setAttribute('aria-label','Chọn nhanh '+ten.toLowerCase())
    nhan.textContent=ten
    nhan.setAttribute('aria-hidden','true')
    hang.append(nhan)
    for(const o of select.options){
      const b=doc.createElement('button')
      b.type='button'
      b.dataset.v=o.value
      b.title=o.textContent
      b.setAttribute('aria-label',ten+' '+o.textContent.toLowerCase())
      b.style.setProperty('--mau',MAU[o.value])
      b.onclick=()=>{
        select.value=o.value
        select.dispatchEvent(new win.Event('change',{bubbles:true}))
      }
      hang.append(b)
    }
    khay.append(hang)
    nhom.push([select,hang])
  }
  doc.querySelector('.dieu-options')?.after(khay)
  function doiMau(){
    for(const [select,hang] of nhom)for(const b of hang.querySelectorAll('button'))
      b.setAttribute('aria-pressed',String(b.dataset.v===select.value))
    const tranh=$('kite-preview-art')
    tranh.classList.remove('doi-mau')
    tranh.getBoundingClientRect()
    tranh.classList.add('doi-mau')
  }
  new win.MutationObserver(doiMau).observe(preview,{childList:true})
  doiMau()

  // Ngoài đồng: đuôi mềm chịu trọng lực và sức gió, mây gió trôi theo đúng hướng đang chọn.
  const vetGio=el('g',{class:'gio-dong','aria-hidden':'true'})
  scene.prepend(vetGio)
  for(let i=0;i<9;i++){
    const dai=34+(i*37)%50
    const v=el('path',{d:'M0 0q'+dai/2+' -6 '+dai+' 0'},vetGio)
    v.dataset.x=(i*211)%800
    v.dataset.y=40+(i*83)%250
    v.dataset.k=.7+((i*29)%60)/100
  }
  const duoi=el('g',{class:'duoi-that','aria-hidden':'true'})
  kite.parentNode.insertBefore(duoi,kite)
  let day=[],neo=0,khung=0,truoc=0,gio=0

  function dung(){
    day=[]
    duoi.replaceChildren()
    const goc=kite.querySelector('[data-tail-anchor]')
    if(!goc)return
    neo=+goc.getAttribute('data-tail-anchor')
    const nut=[...goc.children].filter(p=>p.getAttribute('fill')!=='none')
    for(const p of [...goc.children].filter(p=>p.getAttribute('fill')==='none')){
      const net=el('path',{fill:'none',stroke:p.getAttribute('stroke'),
        'stroke-width':Math.max(1.6,p.getAttribute('stroke-width')*TI_LE),'stroke-linecap':'round'},duoi)
      day.push({net,diem:null,no:[]})
    }
    // Nơ giấy buộc dọc dải đầu tiên.
    if(day[0])for(const [i] of nut.entries())day[0].no.push({tai:3+i*2,hinh:el('path',{d:'M0 0l-7 -4v8l7 -4 7 -4v8Z',fill:nut[i].getAttribute('fill'),stroke:'#68422e','stroke-width':.4},duoi)})
  }
  function ve(dt){
    const diem=diemBuoc(kite.getAttribute('transform'),neo)
    if(!diem)return
    gio+=dt
    const ha=$('flight-string').getAttribute('visibility')==='hidden'
    const chieu=+$('flight-wind-dir').value,toc=ha?0:tocGio(+$('flight-wind').value,gio)
    day.forEach((d,i)=>{
      const dai=day.length>1?5.2:5.6,phan=Math.max(1,Math.ceil(dt*90))
      d.diem??=taoDay(9,diem[0],diem[1],dai)
      for(let k=0;k<phan;k++){
        const t=gio-dt+dt*(k+1)/phan
        buocDay(d.diem,diem[0]+(i?1.5:0),diem[1],dt/phan,{dai,g:260,can:3,
          gioX:chieu*toc*55+(i?chieu*Math.sin(t*3.1)*16:0),gioY:Math.sin(t*9.5+i*2.4)*toc*17})
        // Đuôi chạm đất thì nằm trên cỏ.
        for(const p of d.diem)if(p.y>362){p.y=362;p.vx=p.vy=0}
      }
      d.net.setAttribute('d',duongDay(d.diem))
      for(const {tai,hinh} of d.no){
        const a=d.diem[tai-1],b=d.diem[Math.min(tai+1,d.diem.length-1)],p=d.diem[tai]
        hinh.setAttribute('transform','translate('+p.x.toFixed(1)+' '+p.y.toFixed(1)+') rotate('+(Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI).toFixed(1)+')')
      }
    })
    for(const v of vetGio.children){
      let x=+v.dataset.x+chieu*toc*30*(+v.dataset.k)*dt
      if(x>820)x=-90
      if(x<-90)x=820
      v.dataset.x=x
      v.setAttribute('transform','translate('+x.toFixed(1)+' '+v.dataset.y+')')
    }
    vetGio.setAttribute('opacity',Math.min(.6,toc/9).toFixed(2))
  }
  function chay(now){
    const dt=Math.max(0,Math.min(.05,truoc?(now-truoc)/1000:1/60))
    truoc=now
    const yen=dungYen()
    kite.classList.toggle('bay-that',!yen)
    duoi.style.display=vetGio.style.display=yen?'none':''
    if(!yen&&$('flight-pause').getAttribute('aria-pressed')!=='true')ve(dt)
    khung=win.requestAnimationFrame(chay)
  }
  function doiCanh(){
    win.cancelAnimationFrame(khung)
    khung=0
    truoc=0
    if(flight.hidden){duoi.replaceChildren();day=[];kite.classList.remove('bay-that');return}
    dung()
    khung=win.requestAnimationFrame(chay)
  }
  new win.MutationObserver(doiCanh).observe(flight,{attributes:true,attributeFilter:['hidden']})
  new win.MutationObserver(()=>{if(!flight.hidden)dung()}).observe(kite,{childList:true})
}
if(typeof document!=='undefined')installKiteSong()
