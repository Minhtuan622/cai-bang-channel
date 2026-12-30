(()=>{
  if(!new URLSearchParams(location.search).has('bi-canh'))return
  const hero=document.querySelector('.hero')
  const picture=hero.querySelector('img')
  const key='bang-bi-canh-1'
  const relics=[
    {name:'Nón lá',x:.745,y:.088,hint:'Che mưa che nắng, vành rộng đến mức chẳng ai thấy mặt chủ nhân.',
      text:'Kẹt trong vành nón là mẩu giấy gói bánh. Trên giấy có hàng chữ xiêu vẹo “Ba cái bánh bao, đã trả tiền”. Lạ thật. Lão ăn mày này mà có tiền cơ à?'},
    {name:'Hồ lô',x:.73,y:.505,hint:'Cứ mỗi bước chân, thứ đeo bên thắt lưng lại kêu óc ách.',
      text:'Vừa rút nút hồ lô, một mùi gừng thơm lừng xộc lên. Trà gừng, lại còn nóng. Lão bảo dưới chân núi có đứa nhỏ đang ho, rồi giục ngươi đi cho lẹ.'},
    {name:'Tay nải',x:.87,y:.245,hint:'Có thứ gì buộc túm trên đầu gậy, cứ đung đưa sau lưng lão.',
      text:'Trong tay nải có hai cái bánh bao bọc kỹ. Cái thứ ba đã bẻ đôi. Một nửa gói trong lá chuối. Nửa kia đâu mất rồi nhỉ?'}
  ]
  const found=new Set()
  try{
    const saved=JSON.parse(localStorage.getItem(key))
    relics.forEach((_,i)=>{if(Array.isArray(saved)&&saved.includes(i))found.add(i)})
  }catch{}
  const layer=document.createElement('div')
  layer.className='relics'
  const book=document.createElement('button')
  book.className='relic-book'
  book.setAttribute('aria-haspopup','dialog')
  layer.append(book)
  hero.append(layer)
  const dialog=document.createElement('dialog')
  dialog.id='secret'
  dialog.setAttribute('aria-labelledby','secret-title')
  dialog.innerHTML=`<div class="scroll-paper">
    <button class="shut" aria-label="Đóng">×</button>
    <small></small><h2 id="secret-title" tabindex="-1"></h2>
    <div class="tale"></div><div class="seals"></div>
    <button class="next-page"></button>
  </div>`
  document.body.append(dialog)
  const title=dialog.querySelector('h2')
  const tale=dialog.querySelector('.tale')
  const seals=dialog.querySelector('.seals')
  const next=dialog.querySelector('.next-page')
  const complete=()=>found.size===relics.length
  const targets=relics.map((item,i)=>{
    const button=document.createElement('button')
    button.className='relic'
    button.setAttribute('aria-haspopup','dialog')
    button.title=item.name
    button.onclick=()=>read(i)
    layer.append(button)
    return button
  })
  // Follow the actual crop of the 3:1 painting at both breakpoints.
  function align(){
    const w=picture.clientWidth,h=picture.clientHeight
    const width=Math.max(w,3*h), height=width/3
    const offset=(w-width)*parseFloat(getComputedStyle(picture).objectPosition)/100
    layer.style.height=h+'px'
    relics.forEach(({x,y},i)=>{
      targets[i].style.left=Math.min(w-22,Math.max(22,offset+x*width))+'px'
      targets[i].style.top=Math.max(22,h-height*(1-y))+'px'
    })
  }
  new ResizeObserver(align).observe(picture)
  align()
  function update(){
    book.textContent='✧  Bí cảnh · '+found.size+'/3'
    targets.forEach((button,i)=>{
      button.classList.toggle('taken',found.has(i))
      button.setAttribute('aria-label',relics[i].name+(found.has(i)?' · Đã tìm thấy':' · Khám phá'))
    })
  }
  function page(heading,text,action,callback){
    update()
    dialog.querySelector('small').textContent='Bí cảnh  ·  '+found.size+'/3 tín vật'
    title.textContent=heading
    tale.textContent=text
    seals.replaceChildren()
    relics.forEach(({name},i)=>{
      const tag=document.createElement(found.has(i)?'button':'span')
      tag.textContent=found.has(i)?name:'?'
      if(found.has(i))tag.onclick=()=>read(i)
      seals.append(tag)
    })
    next.textContent=action
    next.onclick=callback
    if(!dialog.open)dialog.showModal()
    title.focus({preventScroll:true})
    dialog.scrollTop=0
  }
  function read(i){
    found.add(i)
    if(complete())window.bangAward?.('secret')
    try{localStorage.setItem(key,JSON.stringify([...found]))}catch{}
    page(relics[i].name,relics[i].text,complete()?'Đọc hồi kết →':'Xem manh mối tiếp theo →',guide)
  }
  function guide(){
    if(complete()){
      page('Nửa cái bánh bao',`Dưới chân núi, hai đứa nhỏ ùa ra đón lão. Mỗi đứa một cái bánh. Đứa bé hơn ôm hồ lô, ho khùng khục rồi hỏi “Thế phần của ông đâu?”\n\nLão vỗ bụng, cười hở cả hàm răng sún. Rồi lão lấy gói lá chuối trong tay nải, dúi vào tay ngươi.\n\n“Cầm lấy. Theo ta từ đỉnh núi xuống đây, chắc cũng đói rồi hả?”`,'Khép sách',()=>dialog.close())
      const gift=document.createElement('div')
      gift.className='gift-art'
      gift.innerHTML='<b>Quà hành trang · Lấy tranh gốc</b><a href="assets/img/giang-ho.webp" download>Ban ngày ↓</a><a href="assets/img/giang-ho-dem.webp" download>Đêm trăng ↓</a>'
      tale.append(gift)
      return
    }
    const i=relics.findIndex((_,j)=>!found.has(j))
    page('Ba tín vật','Chạm vào ba vật lão mang theo trong tranh để mở một hồi truyện và nhận tranh gốc.\n\nGợi ý · '+relics[i].hint,'Chỉ đường cho ta →',()=>{
      dialog.close()
      targets[i].focus({preventScroll:true})
      targets[i].scrollIntoView({block:'center'})
    })
  }
  book.onclick=guide
  dialog.querySelector('.shut').onclick=()=>dialog.close()
  dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
  update()
})()
