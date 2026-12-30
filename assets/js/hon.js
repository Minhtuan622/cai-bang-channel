// Cái hồn của trang: trời đổi theo buổi, tranh khẽ động, lời đề từ mỗi ngày.
{
 const root=document.documentElement
 const read=key=>{try{return localStorage.getItem(key)}catch{return null}}
 const save=(key,value)=>{try{value==null?localStorage.removeItem(key):localStorage.setItem(key,value)}catch{}}
 const still=()=>root.classList.toggle('still',read('cb-motion')==='off'||read('cb-saver')==='1')
 still()
 const hero=document.querySelector('.hero')
 if(hero){
  const sky=document.createElement('div')
  sky.className='tu-thoi'
  sky.setAttribute('aria-hidden','true')
  sky.innerHTML='<i class="may"></i><i class="may"></i><i class="nuoc"></i><i class="den"></i>'
  hero.querySelector('img').after(sky)
  if(window.IntersectionObserver)new IntersectionObserver(([e])=>sky.classList.toggle('nghi',!e.isIntersecting)).observe(sky)
  // Sáng sớm, trưa, hoàng hôn, đêm theo đồng hồ của khách.
  const paint=()=>{const h=new Date().getHours();hero.dataset.period=h<5||h>=19?'dem':h<10?'som':h<16?'trua':'chieu'}
  paint()
  setInterval(paint,60000)
 }
 const motion=document.getElementById('motion-setting'),saver=document.getElementById('saver-setting')
 if(motion){
  const show=()=>{motion.checked=read('cb-motion')!=='off';saver.checked=read('cb-saver')==='1';still()}
  show()
  motion.onchange=()=>{save('cb-motion',motion.checked?null:'off');show()}
  // Ảnh đã tải rồi thì phải mở lại trang mới đổi sang bản nhẹ.
  saver.onchange=()=>{save('cb-saver',saver.checked?'1':null);location.reload()}
  document.getElementById('restore')?.addEventListener('click',()=>{save('cb-motion');save('cb-saver');show()})
 }
 const quote=document.getElementById('loi-de-tu')
 if(quote)fetch('data/content.json',{cache:'no-cache'}).then(r=>r.json()).then(data=>{
  const all=data.filter(x=>x.type==='quote')
  if(!all.length)return
  const day=Math.floor((Date.now()+7*3600000)/86400000)
  const item=all[day%all.length]
  quote.querySelector('p').textContent='“'+item.text+'”'
  quote.querySelector('cite').textContent='— '+item.title
  quote.hidden=false
 }).catch(()=>{})
}
