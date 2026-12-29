{
 const root=document.documentElement
 let night=matchMedia('(prefers-color-scheme: dark)').matches
 try{night=JSON.parse(localStorage.getItem('bang-night')??String(night))}catch{}
 root.classList.toggle('night',night)
 document.addEventListener('DOMContentLoaded',()=>{
   const btn=document.querySelector('#theme')
   function update(){
     btn.textContent=night?'☀':'☾'
     btn.setAttribute('aria-pressed',String(night))
     root.classList.toggle('night',night)
   }
   btn.onclick=()=>{
     night=!night
     update()
     try{localStorage.setItem('bang-night',String(night))}catch{}
   }
   update()
 })
}
