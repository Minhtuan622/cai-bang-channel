(()=>{
 const stories=[
 ['Bát thứ hai','Gã bán dầu ghé quán đầu cầu, như mọi bữa, gọi hai bát. Một bát chan đầy hành. Một bát không hành, để bên kia bàn.','Ba tháng liền, bát không hành cứ thế nguội đi. Bà chủ quán ngứa miệng hỏi. Gã bảo đợi em.','Bữa ấy giữa lúc mưa to, một cô gái vai đeo tay nải lật đật chạy vào. Gã bán dầu chưa kịp đứng lên, cô đã kéo bát về phía mình.','“Anh này, em ăn được hành từ năm ngoái rồi.”'],
 ['Đường tắt','Từ huyện về làng có hai lối. Đi đò thì qua một con sông. Đi bộ thì vòng thêm bốn dặm.','Lão chèo đò thấy cậu thư sinh ngày nào cũng đi bộ, thương tình gọi với theo, bảo qua đây, ta chẳng lấy tiền.','Cậu chắp tay cảm tạ rồi vẫn đi bộ.','Mãi đến hôm ăn cưới cậu, lão mới hiểu. Nhà cô dâu bán nước ở lưng chừng con đường vòng.'],
 ['Một chiêu thất truyền','Sư phụ dặn, gặp cao thủ thì chân trái lùi nửa bước, tay phải đưa ra trước, mắt nhìn thẳng.','Ta luyện ba năm. Hôm xuống núi, quả nhiên gặp một đại hán xách đao đứng chắn giữa cầu. Ta làm đủ từng động tác, rồi chợt nhớ sư phụ chưa dạy câu tiếp theo.','Đại hán cũng lùi nửa bước, đưa tay ra.','Hai đứa cứ thế nhường đường cho nhau đến tận lúc có bà cụ gánh rau chen qua.'],
 ['Nợ một trận mưa','Mùa hạ năm ấy, có người bỏ quên chiếc ô giấy ở quán. Trên cán khắc đúng hai chữ “Mượn đi”.','Ta mang về, dùng đến lúc nan gãy, thay nan. Giấy rách, thay giấy. Có bận nước lũ cuốn mất cả cán, ta vớt được tán ô mắc ở bụi tre.','Hôm qua ta đem ô trả lại quán. Bác thợ mộc đầu ngõ khắc giúp hai chữ lên cái cán mới.','Sáng nay trời đổ mưa. Chiếc móc bên cửa lại trống trơn.']
 ]
 const sips=[
 'Ông chủ đặt xuống hai cái chén. “Một mình à? Thế để ta ngồi cùng.”',
 'Dưới đáy vò có mảnh giấy ghi “Ai uống chén cuối thì rửa.” Chữ quen lắm. Hình như lần trước mình viết.',
 'Có người vừa trả tiền bàn này. Hỏi tên, họ chỉ tay ra bến đò. Đò đi mất rồi.',
 '“Nghe đồn rượu quán này để mười năm?” Ông chủ gật gù. “Cái vò ấy mà.”',
 'Con mèo dưới gầm bàn vừa tha mất miếng cá. Ông chủ thở dài. “Nó cũng có phần hùn trong quán.”',
 '“Bữa nay tính sổ nhé?” Ông chủ lật cuốn sổ, chấm bút. “Khách còn nợ ta một câu chuyện.”'
 ]
 const $=id=>document.getElementById(id)
 function greet(){
   const hour=new Date(Date.now()+7*3600000).getUTCHours()
   $('keeper').textContent=hour<5||hour>=22?'“Cứ vào đi, ta còn thức. Khép hộ cái cửa, gió lùa tắt đèn mất.”':hour<11?'“Sớm thế đã qua đèo rồi à? Ngồi xuống đây, bánh còn nóng đấy.”':hour<17?'“Nắng đứng bóng rồi, đi đâu mà vội? Ghế cạnh cửa sổ còn trống kìa.”':'“Kịp đấy! Cá vừa nướng xong. Kéo ghế lại gần, ta kể cho nghe chuyện này.”'
 }
 greet()
 setInterval(greet,60000)
 let previous=-1,index=0,voice
 $('wine').onclick=()=>{
   previous=previous<0?Math.floor(Math.random()*sips.length):(previous+1+Math.floor(Math.random()*(sips.length-1)))%sips.length
   $('sip').textContent=sips[previous]
 }
 function stop(){
   if(voice){voice=null;speechSynthesis.cancel()}
   $('speak').textContent='Nghe kể'
 }
 function show(i){
   stop()
   index=i
   const [title,...lines]=stories[i]
   $('story-title').textContent=title
   $('story-body').replaceChildren(...lines.map(text=>{
     const p=document.createElement('p')
     p.textContent=text
     return p
   }))
   $('voice-note').textContent=''
   Array.from($('story-list').children).forEach((b,n)=>b.setAttribute('aria-pressed',n===i))
 }
 stories.forEach(([title],i)=>{
   const btn=document.createElement('button')
   btn.textContent='0'+(i+1)+'　'+title
   btn.onclick=()=>show(i)
   $('story-list').append(btn)
 })
 $('next-story').onclick=()=>show((index+1)%stories.length)
 $('speak').onclick=()=>{
   if(voice){stop();return}
   const vn=window.speechSynthesis?.getVoices().find(v=>/^vi\b/i.test(v.lang))
   if(!vn){$('voice-note').textContent='Máy chưa có giọng đọc tiếng Việt. Bạn có thể đọc truyện ngay ở trên.';return}
   const utterance=voice=new SpeechSynthesisUtterance(stories[index].join('.\n'))
   voice.lang='vi-VN'
   voice.voice=vn
   voice.rate=.94
   voice.onend=()=>{if(voice===utterance)stop()}
   voice.onerror=()=>{if(voice===utterance){stop();$('voice-note').textContent='Giọng đọc đang không khả dụng.'}}
   $('voice-note').textContent=''
   $('speak').textContent='Dừng kể'
   speechSynthesis.speak(voice)
 }
 window.addEventListener('pagehide',stop)
 show(0)
})()
