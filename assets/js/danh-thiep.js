(()=>{
  const el=id=>document.getElementById(id)
  const card=el('calling-card'),ctx=card.getContext('2d')
  const art={},logo=new Image()
  const random=list=>list[Math.floor(Math.random()*list.length)]
  function render(){
    const night=el('scene').value==='auto'?document.documentElement.classList.contains('night'):el('scene').value==='night'
    const scene=night?'giang-ho-dem':'giang-ho'
    if(!art[scene]){
      const image=art[scene]=new Image()
      image.onload=render
      window.bangLandscape('assets/img/small/'+scene+'.webp').then(src=>{if(image===art[scene])image.src=src})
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
  document.addEventListener('bang-climate',()=>{for(const key of Object.keys(art))delete art[key];render()})
  logo.onload=render
  logo.src='assets/img/small/logo.webp'
  document.addEventListener('bang-theme',render)
  document.querySelector('#danh-thiep .paper').oninput=render
  el('shuffle').onclick=()=>{
    el('alias').value=random(['A Bảy','Mây Lang Thang','Tiểu Mộc','Lão Hạc Giấy','Tí Sứt','Lục Trà','Gió Đồng','Bạch Vân'])
    el('rank').value=random(['Đệ nhất trốn việc','Kiếm khách tay không','Cao thủ ngủ nướng','Thần hành né kèo','Đại hiệp trà đá','Độc cô hết bạc'])
    render()
  }
  const won=new URLSearchParams(location.search).get('hieu')
  if(won)el('rank').value=won.slice(0,36)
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
