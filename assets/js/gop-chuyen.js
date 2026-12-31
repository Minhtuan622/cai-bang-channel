(() => {
  const $=id=>document.getElementById(id)
  const canvas=$('card')
  const ctx=canvas.getContext('2d')
  const story=$('story'), author=$('author'), save=$('save'), share=$('share')
  const status=$('export-status'), copyNote=$('copy-card-note'), handoffStatus=$('card-handoff-status')
  let picture=null, output=null, timer, revision=0, reading=0
  const background=new Image()
  background.onload=()=>{if(!picture)render()}
  let change=0
  async function setLandscape(night){
    const token=++change
    const src=night?'assets/img/small/doi-dem.webp':'assets/img/small/doi.webp'
    const url=await window.bangLandscape(src)
    if(token===change)background.src=url
  }
  document.addEventListener('bang-climate',()=>setLandscape(document.documentElement.classList.contains('night')))
  setLandscape(document.documentElement.classList.contains('night'))
  document.addEventListener('bang-theme',e=>setLandscape(e.detail.night))

  function lines(value,width){
    const all=[]
    for(const paragraph of value.trim().replace(/\n{3,}/g,'\n\n').split('\n')){
      let line=''
      for(const word of paragraph.trim().split(/\s+/)){
        const candidate=line?line+' '+word:word
        if(ctx.measureText(candidate).width<=width){line=candidate;continue}
        if(line)all.push(line)
        line=''
        for(const char of word){
          if(ctx.measureText(line+char).width>width){all.push(line);line=''}
          line+=char
        }
      }
      all.push(line)
    }
    return all
  }
  function render(){
    clearTimeout(timer)
    output=null
    const current=++revision
    const words=story.value.trim()
    const by=author.value.trim()
    $('counter').textContent=story.value.length+' / 450'
    ctx.font='400 36px Manrope, sans-serif'
    const rows=lines(words||'Chuyện sau tấm ảnh…',948)
    const overflow=rows.length>24
    const visible=rows.slice(0,24)
    canvas.height=1000+visible.length*54+(by?76:0)
    ctx.fillStyle='#f6f3ee'
    ctx.fillRect(0,0,1080,canvas.height)
    ctx.fillStyle='#8a6442'
    ctx.font='500 54px "Cormorant Garamond",serif'
    ctx.fillText('Cái Bang Channel',60,86)
    ctx.font='600 24px Manrope,sans-serif'
    ctx.textAlign='right'
    ctx.fillText('HỘI QUÁN',1020,80)
    ctx.fillStyle='#e9e1d3'
    ctx.fillRect(60,127,960,700)
    if(picture){
      const ratio=Math.min(960/picture.naturalWidth,700/picture.naturalHeight)
      const w=picture.naturalWidth*ratio,h=picture.naturalHeight*ratio
      ctx.drawImage(picture,(1080-w)/2,127+(700-h)/2,w,h)
    }else if(background.naturalWidth){
      ctx.drawImage(background,background.naturalWidth-background.naturalHeight*960/700,0,background.naturalHeight*960/700,background.naturalHeight,60,127,960,700)
    }
    ctx.textAlign='left'
    ctx.fillStyle=words?'#1f1b18':'#8a6442'
    ctx.font='400 36px Manrope,sans-serif'
    visible.forEach((line,i)=>ctx.fillText(line,66,909+i*54))
    ctx.fillStyle='#8a6442'
    ctx.textAlign='right'
    ctx.font='500 48px "Cormorant Garamond",serif'
    if(by)ctx.fillText('— '+by,1014,canvas.height-117,932)
    ctx.fillStyle='#c97a2b'
    ctx.fillRect(60,canvas.height-58,960,4)
    canvas.setAttribute('aria-label','Bưu thiếp Cái Bang. '+words+' '+by)
    save.disabled=share.disabled=copyNote.disabled=true
    handoffStatus.textContent=''
    if(overflow){status.textContent='Có quá nhiều dòng. Hãy gộp bớt để vừa bưu thiếp.';return}
    if(!picture||!words){status.textContent='Chọn ảnh và viết vài dòng để tạo bưu thiếp.';return}
    status.textContent='Đang tạo bưu thiếp…'
    timer=setTimeout(()=>canvas.toBlob(blob=>{
      if(current!==revision)return
      if(!blob){status.textContent='Không tạo được tệp. Vui lòng thử lại.';return}
      output=new File([blob],'buu-thiep-cai-bang.jpg',{type:'image/jpeg'})
      save.disabled=copyNote.disabled=false
      share.hidden=!navigator.canShare?.({files:[output]})
      share.disabled=share.hidden
      status.textContent='Bưu thiếp đã sẵn sàng. Bạn chưa gửi cho ai cả.'
    },'image/jpeg',0.94),180)
  }

  async function pick(blob){
    const loadId=++reading
    const note=$('file-status')
    const supported=blob.type ? ['image/jpeg','image/png','image/webp'].includes(blob.type) : /\.(jpe?g|png|webp)$/i.test(blob.name)
    if(!supported||blob.size>8*1024*1024){
      note.textContent='Chọn ảnh JPG, PNG hoặc WebP tối đa 8 MB.'
      return false
    }
    const source=URL.createObjectURL(blob)
    const image=new Image()
    try{
      image.src=source
      await image.decode()
      if(loadId!==reading)return false
      if(!image.naturalWidth||image.naturalWidth*image.naturalHeight>48000000)throw Error()
      picture=image
      $('local').textContent='Đổi ảnh'
      $('remove').hidden=false
      note.textContent='Đã chọn ảnh. Bạn có thể đổi ảnh trước khi gửi.'
      render()
      return true
    }catch{
      if(loadId!==reading)return false
      note.textContent='Không đọc được ảnh. Thử tệp khác có độ phân giải dưới 48 megapixel.'
      return false
    }finally{URL.revokeObjectURL(source)}
  }
  $('local').onclick=()=>$('file').click()
  $('file').onchange=e=>{
    const file=e.target.files[0]
    e.target.value=''
    if(file)pick(file)
  }
  $('remove').onclick=()=>{
    ++reading
    picture=null
    $('file-status').textContent=''
    $('local').textContent='Chọn ảnh'
    $('remove').hidden=true
    render()
  }
  author.oninput=story.oninput=render
  save.onclick=()=>{
    if(!output)return
    const url=URL.createObjectURL(output)
    const a=document.createElement('a')
    a.href=url
    a.download=output.name
    document.body.append(a)
    a.click()
    a.remove()
    setTimeout(()=>URL.revokeObjectURL(url),30000)
    status.textContent='Sau khi tải về, bạn có thể giữ riêng hoặc tự đính kèm khi gửi tin nhắn.'
  }
  copyNote.onclick=async()=>{
    if(!output)return
    const purpose=document.querySelector('#card-purpose input:checked')?.value
    const text=window.bangContribution.cardMessage(purpose)
    try{
      await navigator.clipboard.writeText(text)
      handoffStatus.textContent=purpose===document.querySelector('#card-purpose input:checked')?.value
        ?'Đã chép lời nhắn. Chưa gửi đi; bạn có thể dán và xem lại trước khi tự gửi.'
        :'Đã chép theo lựa chọn lúc bấm. Ý định đã đổi; hãy chép lại trước khi gửi.'
    }catch{chepTay('Chép lời nhắn kèm bưu thiếp',text)}
  }
  $('card-purpose').addEventListener('change',()=>{handoffStatus.textContent=''})
  share.onclick=async()=>{
    if(!output)return
    try{await navigator.share({files:[output],title:'Góp chuyện giang hồ'})}
    catch(e){if(e.name!=='AbortError')status.textContent='Hãy tải bưu thiếp rồi đính kèm trong tin nhắn.'}
  }
  render()
  document.fonts.ready.then(render)
})()
