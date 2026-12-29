{
 const root=document.documentElement
 let night=matchMedia('(prefers-color-scheme: dark)').matches
 try{night=JSON.parse(localStorage.getItem('bang-night')??String(night))}catch{}
 root.classList.toggle('night',night)
 document.addEventListener('DOMContentLoaded',()=>{
   const btn=document.querySelector('#theme')
   const art = Array.from(document.querySelectorAll('img[data-night]'), img => ({
     img, day:img.getAttribute('src'), night:img.dataset.night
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
   btn.onclick=()=>{
     night=!night
     update()
     try{localStorage.setItem('bang-night',String(night))}catch{}
   }
   update()
 })
}
