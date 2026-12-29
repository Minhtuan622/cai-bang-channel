{
 const root=document.documentElement
 let night=matchMedia('(prefers-color-scheme: dark)').matches
 try{night=JSON.parse(localStorage.getItem('bang-night')??String(night))}catch{}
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
   function update(){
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
   btn.onclick=()=>{
     night=!night
     update()
     try{localStorage.setItem('bang-night',String(night))}catch{}
   }
   update()
 })
}
