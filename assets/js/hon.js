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
  sky.innerHTML='<i class="may"></i><i class="may"></i><i class="nuoc"></i><svg class="den" viewBox="0 0 40 90"><path d="M20 0v24" stroke="currentColor" stroke-width="1.5"/><ellipse cx="20" cy="46" rx="16" ry="20" fill="#c4452d"/><path d="M11 29q-7 17 0 34M29 29q7 17 0 34M20 27v38" fill="none" stroke="#f0b25a" stroke-width="1.2"/><path d="M12 26h16M12 66h16" stroke="#5a2c14" stroke-width="5"/><path d="M20 69v18m-4-14v11m8-11v11" stroke="#c97a2b" stroke-width="1.5"/></svg>'
  hero.querySelector('img').after(sky)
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
