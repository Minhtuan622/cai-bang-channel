{
 const root=document.documentElement
 root.classList.add("js")
 const icon=document.querySelector('link[rel=icon]')
 const iconBase=icon&&new URL('.',icon.href)
 const dark=matchMedia('(prefers-color-scheme: dark)')
 function defaultNight(){
   const hour=new Date().getHours()
   return dark.matches || hour>=18 || hour<5
 }
 function loadTheme(){
   let night=defaultNight(), manual=false
   try{
     const saved=JSON.parse(localStorage.getItem('bang-night'))
     if(typeof saved==='boolean'){manual=true;night=saved}
   }catch{}
   return {night,manual}
 }
 let {night,manual}=loadTheme()
 root.classList.toggle('night',night)
 // The full artwork lives beside assets/img/small/. Keep the compact files on data saver.
 let saver=Boolean(navigator.connection?.saveData)
 try{saver=saver||localStorage.getItem('cb-saver')==='1'}catch{}
 window.bangSaver=saver
 root.classList.toggle('saver',saver)
 try{root.classList.toggle('still',saver||localStorage.getItem('cb-motion')==='off')}catch{}
 const compact=saver
 const original=src=>compact?src:src.replace(/^assets\/img\/small\//,'assets/img/')
 // Start just the selected cover before the parser reaches the gallery.
 if(document.currentScript.dataset.hero){
   const cover=document.createElement('link')
   cover.rel='preload'
   cover.as='image'
   cover.href=original(night?'assets/img/small/giang-ho-dem.webp':'assets/img/small/giang-ho.webp')
   cover.fetchPriority='high'
   document.head.append(cover)
 }
 document.addEventListener('DOMContentLoaded',()=>{
   const btn=document.querySelector('#theme')
   const art = Array.from(document.querySelectorAll('img[data-night]'), img => ({
     img, day:img.dataset.day, night:img.dataset.night,
     card:img.closest('.paths')?'(max-width:540px) 90vw, (max-width:760px) 36vw, min(30vw,470px)':
          img.closest('.books')?'(max-width:760px) 118vw, min(39vw,600px)':null
   }))
   const themes=document.querySelectorAll('input[name="appearance"]')
   function setArt(img,src,card){
     if(card&&!compact){
       // Small cards use 720px. Retina displays and wide cards can use 1024px.
       const candidates=src+' 720w, '+original(src)+' 1024w'
       if(img.srcset!==candidates){
         img.sizes=card
         img.srcset=candidates
       }
     }
     const next=card?src:original(src)
     if(img.getAttribute('src')!==next)img.src=next
   }
   // Chỉ cấp src cho tranh ở gần màn hình. Đổi giao diện trước lúc
   // cuộn tới vẫn lấy đúng bản ngày hoặc đêm.
   const waiting=new Map()
   const lazy='IntersectionObserver' in window && new IntersectionObserver(entries=>{
     for(const entry of entries){
       if(!entry.isIntersecting)continue
       const item=waiting.get(entry.target)
       if(!item)continue
       waiting.delete(item.img)
       lazy.unobserve(item.img)
       setArt(item.img,night?item.night:item.day,item.card)
     }
   },{rootMargin:'160px'})
   if(lazy)for(const item of art){
     if(item.img.loading!=='lazy')continue
     waiting.set(item.img,item)
     lazy.observe(item.img)
   }
   function update(){
     const choice=manual?(night?'night':'day'):'auto'
     for(const radio of themes)radio.checked=radio.value===choice
     if(icon)icon.href=new URL(night?'icon-dem.png':'icon.png',iconBase)
     btn.textContent=night?'Chế độ ngày':'Chế độ đêm'
     btn.setAttribute('aria-label','Chuyển sang '+btn.textContent.toLowerCase())
     root.classList.toggle('night',night)
     for (const item of art) {
       if(waiting.has(item.img))continue
       const src=night ? item.night : item.day
       setArt(item.img,src,item.card)
     }
     document.dispatchEvent(new CustomEvent('bang-theme',{detail:{night}}))
   }
   // Fetch the alternate theme only when the visitor reaches for the switch.
   let warmed=false
   function warmTheme(){
     if(warmed || saver)return
     warmed=true
     for(const item of art){
       if(item.img.getBoundingClientRect().top>innerHeight)continue
       const preview=new Image()
       setArt(preview,night?item.day:item.night,item.card)
     }
   }
   btn.addEventListener('pointerenter',warmTheme)
   btn.addEventListener('focus',warmTheme)
   function applyTheme(choice){
     manual=choice!=='auto'
     night=manual?choice==='night':defaultNight()
     try{
       if(manual)localStorage.setItem('bang-night',String(night))
       else localStorage.removeItem('bang-night')
     }catch{}
     update()
   }
   btn.onclick=()=>applyTheme(night?'day':'night')
   for(const radio of themes)radio.onchange=()=>applyTheme(radio.value)
   window.addEventListener('pageshow',e=>{
     if(!e.persisted)return
     ;({night,manual}=loadTheme())
     update()
   })
   function syncClock(){
     if(!manual&&!document.hidden&&night!==defaultNight()){
       night=defaultNight()
       update()
     }
   }
   document.addEventListener('visibilitychange',syncClock)
   dark.addEventListener('change',syncClock)
   setInterval(syncClock,60000)
   update()
 })
}

// Cho phép cài trang lên màn hình chính và mở lại khi mất mạng.
{
 const base=new URL('../../',document.currentScript.src)
 for(const [rel,file] of [['manifest','manifest.webmanifest'],['apple-touch-icon','assets/img/small/app-apple.png']]){
  const link=document.createElement('link')
  link.rel=rel
  link.href=new URL(file,base)
  document.head.append(link)
 }
 if('serviceWorker' in navigator)addEventListener('load',()=>navigator.serviceWorker.register(new URL('sw.js',base)).catch(()=>{}))
}
