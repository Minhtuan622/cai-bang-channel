{
 const root=document.documentElement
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
 // Start just the selected cover before the parser reaches the gallery.
 if(document.currentScript.dataset.hero){
   const cover=document.createElement('link')
   cover.rel='preload'
   cover.as='image'
   cover.href=night?'fast/giang-ho-dem.webp':'fast/giang-ho.webp'
   cover.fetchPriority='high'
   document.head.append(cover)
 }
 document.addEventListener('DOMContentLoaded',()=>{
   const btn=document.querySelector('#theme')
   const art = Array.from(document.querySelectorAll('img[data-night]'), img => ({
     img, day:img.dataset.day, night:img.dataset.night
   }))
   const themes=document.querySelectorAll('input[name="appearance"]')
   function update(){
     const choice=manual?(night?'night':'day'):'auto'
     for(const radio of themes)radio.checked=radio.value===choice
     if(icon)icon.href=new URL(night?'icon-dem.png':'icon.png',iconBase)
     btn.textContent=night?'☀':'☾'
     btn.setAttribute('aria-pressed',String(night))
     root.classList.toggle('night',night)
     for (const item of art) {
       const src=night ? item.night : item.day
       if(item.img.getAttribute('src')!==src)item.img.src=src
     }
     document.dispatchEvent(new CustomEvent('bang-theme',{detail:{night}}))
   }
   // Fetch the alternate theme only when the visitor reaches for the switch.
   let warmed=false
   function warmTheme(){
     if(warmed || navigator.connection?.saveData)return
     warmed=true
     for(const item of art){
       if(item.img.getBoundingClientRect().top>innerHeight)continue
       const preview=new Image()
       preview.src=night?item.day:item.night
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
