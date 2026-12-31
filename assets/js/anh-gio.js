// Trì hoãn ảnh trong giỏ tới gần khung nhìn, nhưng không đổi bộ dựng hình.
export function shelfThumbnails(win=window){
 let observer=null,pending=new Map()
 function reset(){
  observer?.disconnect()
  observer=null
  pending.clear()
 }
 function add(canvas,draw){
  if(typeof win.IntersectionObserver!=='function'){draw();return}
  if(!observer){
   try{
    observer=new win.IntersectionObserver((entries,source)=>{
     if(source!==observer)return
     for(const entry of entries){
      if(!entry.isIntersecting)continue
      const render=pending.get(entry.target)
      if(!render)continue
      pending.delete(entry.target)
      source.unobserve(entry.target)
      if(entry.target.isConnected!==false)render()
     }
    },{rootMargin:'240px'})
   }catch{draw();return}
  }
  pending.set(canvas,draw)
  try{observer.observe(canvas)}catch{
   pending.delete(canvas)
   draw()
  }
 }
 return {add,reset}
}
