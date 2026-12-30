// Tìm trong video và ký sự; bỏ dấu để gõ không dấu cũng ra.
const plain=text=>text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/đ/g,'d')
window.addEventListener('DOMContentLoaded',async()=>{
 const form=findId('search'),input=form.elements.q,found=findId('found'),results=findId('results')
 let items
 try{
  items=(await catalog).filter(x=>['video','post'].includes(x.type)).sort((a,b)=>(b.date||'').localeCompare(a.date||''))
 }catch{found.textContent='Không tải được nội dung. Hãy tải lại trang.';return}
 function show(){
  const words=plain(input.value).split(/\s+/).filter(Boolean)
  history.replaceState(null,'',words.length?'?q='+encodeURIComponent(input.value.trim()):location.pathname)
  results.replaceChildren()
  if(!words.length){found.textContent='';return}
  const list=items.filter(x=>{
   const hay=plain([x.title,x.text,x.category,x.series,x.rubik?'rubik':''].join(' '))
   return words.every(w=>hay.includes(w))
  })
  found.textContent=list.length?'Tìm thấy '+list.length+' chuyện.':'Chưa thấy chuyện nào khớp. Thử từ khác ngắn hơn nhé.'
  list.forEach(x=>x.type==='video'&&youtubeLink.test(x.video)?showTale(results,x):showRecord(results,x))
 }
 input.value=new URLSearchParams(location.search).get('q')||''
 input.oninput=show
 form.onsubmit=e=>{e.preventDefault();show()}
 show()
})
