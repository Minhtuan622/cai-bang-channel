// Chuyển động và trải nghiệm trên trang Hội làng. Không đổi tranh, chỉ thêm lớp tương tác phía trên.
import {stats} from './so-hoi.js'
import {read} from './giu-van.js'

const KY_LUC=['nhay-sap','danh-du','rong-ran']
const TOI_DA={'nem-con':5,'danh-dao':8}
export function huyHieu(id,{saved,best=0,count=0}={}){
  if(saved)return 'Đang chơi dở'
  if(best>0&&KY_LUC.includes(id))return 'Kỷ lục '+best
  if(best>0&&TOI_DA[id])return 'Kỷ lục '+best+'/'+TOI_DA[id]
  return count>0?'Đã chơi':''
}
// Các ô sáng lần lượt khi bốc thăm, chậm dần và dừng đúng ô trúng.
export function duongTham(soO,trung,buoc=12){
  return Array.from({length:buoc},(_,i)=>({o:((trung-(buoc-1-i))%soO+soO)%soO,cho:70+Math.round(i*i*1.6)}))
}

const ban=typeof document!=='undefined'&&document.querySelector('.ban-hoi')
if(ban){
  const html=document.documentElement,main=document.querySelector('main.lang')
  const tinh=()=>html.classList.contains('still')||matchMedia('(prefers-reduced-motion: reduce)').matches
  const diem=[...ban.querySelectorAll('.diem-hoi')]
  const loi=[...document.querySelectorAll('.loi-ghe-lang li>a')]
  const idCua=a=>a.getAttribute('href').split('.')[0]
  const hieu=id=>{
    const {best,count}=stats(id)
    return huyHieu(id,{saved:read(id),best,count})
  }
  const moTa=Object.fromEntries(loi.map(a=>[idCua(a),a.querySelector('small').textContent]))

  // Đèn rọi và tấm thẻ giới thiệu khi rê chuột hoặc Tab tới một góc trên tranh.
  const soi=document.createElement('i'),the=document.createElement('div')
  soi.className='soi-hoi'
  the.className='the-diem'
  the.setAttribute('aria-hidden','true')
  the.innerHTML='<b></b><span></span><em></em>'
  ban.append(soi,the)
  function roi(a){
    const b=ban.getBoundingClientRect(),r=a.querySelector('.co-hoi').getBoundingClientRect()
    if(!b.width)return
    soi.style.setProperty('--x',(r.left+r.width/2-b.left)/b.width*100+'%')
    soi.style.setProperty('--y',Math.max(0,r.top-b.top-a.offsetHeight*.28)/b.height*100+'%')
    soi.classList.add('bat')
  }
  function hien(a){
    roi(a)
    const id=idCua(a),[ten,ta,dau]=the.children
    ten.textContent=a.querySelector('.co-hoi').textContent
    ta.textContent=moTa[id]||''
    dau.textContent=hieu(id)
    the.classList.add('bat')
    const b=ban.getBoundingClientRect(),r=a.querySelector('.co-hoi').getBoundingClientRect()
    const w=the.offsetWidth,h=the.offsetHeight
    the.style.left=Math.max(6,Math.min(b.width-w-6,r.left+r.width/2-b.left-w/2))+'px'
    const tren=r.top-b.top-h-12
    the.style.top=(tren>6?tren:r.bottom-b.top+10)+'px'
  }
  const tat=()=>{soi.classList.remove('bat');the.classList.remove('bat')}
  let dangBoc=false
  for(const a of diem){
    a.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'&&!dangBoc)hien(a)})
    a.addEventListener('pointerleave',()=>{if(!dangBoc)tat()})
    a.addEventListener('focus',()=>{if(a.matches(':focus-visible'))hien(a)})
    a.addEventListener('blur',tat)
    a.addEventListener('click',tat)
  }

  // Bốc thăm: đèn chạy quanh các trò rồi mới mở lá thăm.
  const nut=document.querySelector('#boc-tham'),la=document.querySelector('#la-tham')
  const van=diem.filter(a=>a.hasAttribute('data-van'))
  const chon=nut.onclick
  let hen=0
  function dung(){
    clearTimeout(hen)
    dangBoc=false
    nut.disabled=false
    nut.classList.remove('dang-xoc')
    for(const a of diem)a.classList.remove('dang-sang','trung-tham')
    tat()
  }
  nut.onclick=e=>{
    if(dangBoc)return
    dung()
    chon.call(nut,e)
    const dich=van.findIndex(a=>a.pathname===la.pathname)
    if(dich<0||tinh())return
    dangBoc=true
    nut.disabled=true
    nut.classList.add('dang-xoc')
    la.hidden=true
    ban.scrollIntoView({block:'nearest',behavior:'smooth'})
    const duong=duongTham(van.length,dich)
    let i=0
    const chay=()=>{
      for(const a of van)a.classList.remove('dang-sang')
      const a=van[duong[i].o]
      a.classList.add('dang-sang')
      roi(a)
      if(++i<duong.length){hen=setTimeout(chay,duong[i].cho);return}
      dangBoc=false
      nut.disabled=false
      nut.classList.remove('dang-xoc')
      la.hidden=false
      a.classList.add('trung-tham')
      hien(a)
      hen=setTimeout(dung,2600)
    }
    chay()
  }
  window.addEventListener('pageshow',e=>{if(e.persisted)dung()})

  // Huy hiệu tiến độ trên từng lối ghé.
  function ghi(){
    for(const a of loi){
      const chu=hieu(idCua(a))
      let dau=a.querySelector('em')
      if(!chu){dau?.remove();continue}
      if(!dau){dau=document.createElement('em');a.append(dau)}
      dau.textContent=chu
    }
  }
  ghi()
  window.addEventListener('pageshow',ghi)
  window.addEventListener('storage',ghi)

  // Lọc theo nhóm.
  const khung=document.querySelector('.loi-ghe-lang'),nhom=[...khung.querySelectorAll('.nhom-loi-ghe section')]
  const loc=document.createElement('div')
  loc.className='loc-loi'
  loc.setAttribute('role','group')
  loc.setAttribute('aria-label','Lọc lối ghé')
  const ten=['Tất cả',...nhom.map(s=>s.querySelector('h3').textContent)]
  ten.forEach((chu,i)=>{
    const b=document.createElement('button')
    b.type='button'
    b.textContent=chu
    b.setAttribute('aria-pressed',String(!i))
    b.onclick=()=>{
      for(const x of loc.children)x.setAttribute('aria-pressed',String(x===b))
      nhom.forEach((s,k)=>{
        s.hidden=!!i&&k!==i-1
        for(const li of s.querySelectorAll('li')){
          li.classList.remove('cho')
          if(!s.hidden&&!tinh())li.animate([{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],
            {duration:260,delay:[...li.parentElement.children].indexOf(li)*45,easing:'ease-out',fill:'backwards'})
        }
      })
    }
    loc.append(b)
  })
  khung.querySelector('.nhom-loi-ghe').before(loc)

  // Thẻ trồi lên lần lượt khi cuộn tới.
  if(!tinh()&&'IntersectionObserver' in window){
    const nhin=new IntersectionObserver(ds=>{
      let k=0
      for(const d of ds)if(d.isIntersecting){
        d.target.style.setProperty('--tre',k++*60+'ms')
        d.target.classList.remove('cho')
        nhin.unobserve(d.target)
      }
    },{rootMargin:'0px 0px -6%'})
    for(const li of khung.querySelectorAll('li')){
      li.classList.add('cho')
      nhin.observe(li)
    }
  }

  // Đưa dòng giờ làng xuống dưới tranh để tranh lên cao hơn.
  function doiCho(){
    const dong=main.querySelector('.khong-khi-lang'),sau=main.querySelector('.zoom-hoi')
    if(!dong||!sau)return false
    sau.after(dong)
    return true
  }
  if(!doiCho()){
    const theo=new MutationObserver(()=>{if(doiCho())theo.disconnect()})
    theo.observe(main,{childList:true})
  }
}
