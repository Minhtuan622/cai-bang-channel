(()=>{
  const el=id=>document.getElementById(id)
  const lots=[
    ['Quý nhân phù trợ','Hôm nay có người mời ngươi ăn. Nếu đến trưa vẫn chưa thấy ai, thử làm quý nhân của người khác xem.'],
    ['Khinh công','Chạy nhanh mấy cũng chẳng đuổi kịp chuyến xe vừa đi. Mai thử ra bến sớm hơn năm phút.'],
    ['Hữu duyên','Người ngươi đang định nhắn cũng đang cầm điện thoại. Còn chờ chim bồ câu làm gì?'],
    ['Thất truyền','Bí kíp thất lạc bấy lâu nằm ngay trong đống giấy trên bàn. Dọn đi, có khi còn tìm được tiền.'],
    ['Cơm nhà','Sơn hào hải vị để hôm khác. Hôm nay gọi về nhà hỏi xem nồi cá kho còn không.'],
    ['Bế quan','Tắt thông báo một canh giờ. Giang hồ tự lo được, lão phu bảo đảm.'],
    ['Gặp mưa','Có người sắp được chung ô với ngươi. Trước hết, nhớ mang ô.'],
    ['Thượng sách','Trong ba mươi sáu kế, hôm nay kế hay nhất là đi ngủ sớm.'],
    ['Cao thủ ẩn danh','Đừng coi thường vị ít nói nhất bàn. Có khi người ta đang nhẩm chia tiền hộ cả đám.'],
    ['Tửu lượng','Chén đầu kính bằng hữu, chén sau kính đường về. Cả hai dùng trà, vì ngươi còn phải lái xe.'],
    ['Đại cát','Việc ngươi ngại làm nhất hôm nay chỉ mất chừng một tuần trà. Đợi nước sôi thì làm luôn đi.'],
    ['Hành trang','Tay nải nặng quá rồi. Lời chê từ năm ngoái còn mang theo làm chi?'],
    ['Đồng môn','Một mình luyện mãi chưa thông? Thử giảng cho sư đệ nghe. Giảng đến đâu bí, học lại từ đấy.'],
    ['Kỳ ngộ','Hôm nay thử rẽ sang con ngõ khác. Biết đâu gặp được quán bún đáng để quay lại.'],
    ['Tài lộc','Trước khi xuất bạc mua món mới, mở ngăn kéo cuối cùng bên trái ra xem đã.'],
    ['Vọng nguyệt','Tối nay ngẩng đầu tìm trăng một lát. Mây che thì ngắm mây, có ai thu phí đâu.'],
    ['Mật thư','Muốn nhắn một tràng dài cho hả giận cứ viết. Viết xong cất vào nháp, mai đọc lại.'],
    ['Lỡ hẹn','Hai chữ “hôm nào” làm lỡ biết bao cuộc vui. Lần này nhớ hẹn cả ngày lẫn giờ.'],
    ['Xuống núi','Ngươi đã xem mười bảy bài dạy kiếm rồi. Kiếm đâu?'],
    ['Nội công','Bụng đói thì nhìn đâu cũng thấy kẻ thù. Ăn sáng xong hãy phân rõ chính tà.'],
    ['Song kiếm','Đang bí đường ra chiêu thì gọi bạn cũ. Có khi nó cũng bí, nhưng được một trận cười.'],
    ['Vô chiêu','Hôm nay cứ nhận là mình chưa biết. Đỡ mất nửa ngày nghĩ cách giả vờ đã hiểu.'],
    ['Chưởng môn','Có người sắp giao trọng trách cho ngươi. Hỏi kỹ hạn chót rồi hẵng vỗ ngực.'],
    ['Đắc đạo','Bí quyết qua ải hôm nay nằm ở dòng chữ nhỏ cuối trang. Đọc kỹ trước khi bấm đồng ý.']
  ]
  const read=k=>{try{return localStorage.getItem(k)}catch{return null}}
  const save=(k,v)=>{try{localStorage.setItem(k,v)}catch{}}
  // A shuffled cycle avoids repeating a fortune until all have appeared.
  let order=Array.from(lots.keys())
  const stored=read('bang-order')?.split(',').map(Number)
  if(stored?.length===lots.length && order.every(i=>stored.includes(i)))order=stored
  else{
    for(let i=order.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1))
      ;[order[i],order[j]]=[order[j],order[i]]
    }
    save('bang-order',order.join(','))
  }
  const day=d=>Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000
  let date,copy
  function sync(draw=false){
    const now=new Date(),today=day(now)
    if(today===date&&!draw)return
    date=today
    el('lot-status').textContent=''
    const open=draw||read('bang-lot')===String(today)
    const i=order[today%order.length]
    const [num,name,words]=el('fortune').children
    num.textContent=open?'Quẻ '+(i+1)+' · '+now.toLocaleDateString('vi-VN'):'Hội quán Cái Bang'
    name.textContent=open?lots[i][0]:'Thử vận may?'
    words.textContent=open?lots[i][1]:'Lắc một cái thôi nhé. Lần trước có vị đại hiệp lắc đến gãy cả ống.'
    el('shake').hidden=open
    el('copy-lot').hidden=!open
    if(open){
      save('bang-lot',today)
      copy=[num.textContent,name.textContent,words.textContent,'— Cái Bang Channel'].join('\n')
    }
  }
  el('shake').onclick=async()=>{
    const jar=document.querySelector('.oracle svg')
    el('shake').disabled=true
    if(jar.animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
      await jar.animate([0,-13,12,-10,9,0].map(a=>({transform:'rotate('+a+'deg)'})),520).finished
    }
    sync(true)
    window.bangAward?.('fortune')
    el('shake').disabled=false
    el('copy-lot').focus({preventScroll:true})
  }
  el('copy-lot').onclick=async()=>{
    try{await navigator.clipboard.writeText(copy);el('lot-status').textContent='Đã sao chép quẻ.'}
    catch{
      const range=document.createRange()
      range.selectNodeContents(el('fortune'))
      getSelection().removeAllRanges()
      getSelection().addRange(range)
      el('lot-status').textContent='Chọn Sao chép để lưu phần chữ đã bôi sáng.'
    }
  }
  sync()
  window.addEventListener('storage',e=>{if(e.key==='bang-lot'){date=null;sync()}})
  setInterval(()=>sync(),15000)
  document.addEventListener('visibilitychange',()=>sync())

  const card=el('calling-card'),ctx=card.getContext('2d')
  const art={},logo=new Image()
  const random=list=>list[Math.floor(Math.random()*list.length)]
  function render(){
    const night=el('scene').value==='auto'?document.documentElement.classList.contains('night'):el('scene').value==='night'
    const scene=night?'giang-ho-dem':'giang-ho'
    if(!art[scene]){
      const image=art[scene]=new Image()
      image.onload=render
      image.src='fast/'+scene+'.webp'
    }
    const name=el('alias').value.trim()||'Vô Danh'
    const rank=el('rank').value.trim()||'Lãng khách'
    const sect=el('sect').value
    card.setAttribute('aria-label',[name,rank,sect].join(' · '))
    const paper=night?'#101929':'#faedd6',ink=night?'#fff3de':'#211b15',accent=night?'#edbc74':'#85481c'
    ctx.fillStyle=paper
    ctx.fillRect(0,0,1200,630)
    if(art[scene].naturalWidth){
      ctx.drawImage(art[scene],-690,0,1890,630)
      const wash=ctx.createLinearGradient(0,0,735,0)
      wash.addColorStop(0,paper)
      wash.addColorStop(.72,paper+'f5')
      wash.addColorStop(1,paper+'00')
      ctx.fillStyle=wash
      ctx.fillRect(0,0,735,630)
    }
    ctx.strokeStyle=accent
    ctx.lineWidth=2
    ctx.strokeRect(20,20,1160,590)
    ctx.strokeRect(28,28,1144,574)
    function line(text,x,y,size,max,color,serif=false){
      ctx.fillStyle=color
      const font=serif?' "Cormorant Garamond",serif':' Manrope,sans-serif'
      do{ctx.font=(serif?'500 ':'600 ')+size--+'px'+font}while(ctx.measureText(text).width>max&&size>19)
      ctx.fillText(text,x,y,max)
    }
    if(logo.naturalWidth)ctx.drawImage(logo,49,65,132,88)
    line('CÁI BANG CHANNEL',184,119,24,360,ink)
    line(sect.toLocaleUpperCase('vi'),80,232,27,460,accent)
    line(name,76,346,91,490,ink,true)
    line(rank,82,424,36,485,ink)
    ctx.fillStyle=accent
    ctx.fillRect(82,481,104,3)
    line('DANH THIẾP GIANG HỒ',82,546,21,500,accent)
  }
  logo.onload=render
  logo.src='fast/logo.webp'
  document.addEventListener('bang-theme',render)
  document.querySelector('#danh-thiep .paper').oninput=render
  el('shuffle').onclick=()=>{
    el('alias').value=random(['A Bảy','Mây Lang Thang','Tiểu Mộc','Lão Hạc Giấy','Tí Sứt','Lục Trà','Gió Đồng','Bạch Vân'])
    el('rank').value=random(['Đệ nhất trốn việc','Kiếm khách tay không','Cao thủ ngủ nướng','Thần hành né kèo','Đại hiệp trà đá','Độc cô hết bạc'])
    render()
  }
  render()
  const ready=Promise.all([document.fonts.load('500 80px "Cormorant Garamond"'),document.fonts.load('600 24px Manrope')]).catch(()=>{}).then(render)
  async function exportCard(share){
    const status=el('card-status')
    status.textContent=''
    try{
      const scene=el('scene').value
      const night=scene==='night'||(scene==='auto'&&document.documentElement.classList.contains('night'))
      await Promise.all([ready,logo.decode(),art[night?'giang-ho-dem':'giang-ho'].decode()])
      render()
      const blob=await new Promise(resolve=>card.toBlob(resolve))
      if(!blob)throw Error()
      const filename='danh-thiep-giang-ho.png'
      if(share){
        const file=new File([blob],filename,{type:'image/png'})
        if(navigator.canShare?.({files:[file]})){
          await navigator.share({files:[file],title:'Danh thiếp giang hồ'})
          window.bangAward?.('card')
          return
        }
      }
      const link=document.createElement('a')
      link.href=URL.createObjectURL(blob)
      link.download=filename
      link.click()
      window.bangAward?.('card')
      setTimeout(()=>URL.revokeObjectURL(link.href),30000)
    }catch(err){
      if(err.name!=='AbortError')status.textContent='Chưa xuất được ảnh. Hãy thử tải danh thiếp lại.'
    }
  }
  el('download-card').onclick=()=>exportCard(false)
  el('send-card').hidden=!navigator.canShare?.({files:[new File(['x'],'the.png',{type:'image/png'})]})
  el('send-card').onclick=()=>exportCard(true)
})()
