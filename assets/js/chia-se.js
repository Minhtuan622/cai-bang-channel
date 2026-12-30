document.getElementById('share').onclick=async e=>{
 const button=e.currentTarget
 try{
  if(navigator.share)await navigator.share({title:document.title,url:location.href})
  else {await navigator.clipboard.writeText(location.href);button.textContent='Đã chép liên kết'}
 }catch(error){if(error.name!=='AbortError')chepTay('Liên kết',location.href)}
}
window.addEventListener('DOMContentLoaded',()=>{if(['post','friend'].includes(document.querySelector('article')?.dataset.kind))window.bangAward?.('story')})
