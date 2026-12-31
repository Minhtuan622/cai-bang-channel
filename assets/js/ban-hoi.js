// Chuyện và mẹo mở riêng khi khách muốn đọc.
const stories={
 'co-tuong':['Ở hội làng Việt Nam, bàn cờ có khi rộng bằng cả sân đình. Trong cờ người, mỗi quân do một người mặc sắc phục của bên mình đảm nhận. Hai kỳ thủ đứng ngoài điều quân.','Trước khi đưa xe sang sông, thử xem đối phương có nước chiếu nào ngay lượt tới. Đừng bỏ trống đường giữa hai tướng.'],
 'co-ganh':['Cờ gánh thường được nhắc đến cùng xứ Quảng. Chỉ một bên mặt sáng, một bên mặt tối, vỏ sò cũng đủ làm quân. Gánh được đôi quân nào thì lật đôi ấy sang màu của mình.','Tìm hai quân đối phương đứng cách nhau một điểm trống. Nếu đi vào giữa được, bạn gánh cả đôi. Cũng nên nhìn xem đối thủ có đang nhử mình vào thế vây không.'],
 'o-an-quan':['Một khoảnh sân, viên phấn và nắm sỏi là đủ bày bàn ô ăn quan. Hai đầu vẽ vòng cung làm nhà quan, ở giữa chia hai hàng ô dân. Tùy nơi mà một quan được tính bằng năm hay mười dân.','Ở sân này, một quan bằng năm dân. Thử đếm tới viên cuối cùng trước khi rải. Nếu ngay sau nó là một ô trống rồi đến ô quan, bạn có cơ ăn quan.'],
 'nem-con':['Trong hội xuân của người Thái, Tày và một số cộng đồng miền núi phía Bắc, quả còn được khâu bằng vải màu, có tua dài. Ở nhiều nơi, giữa sân hội dựng cây cao có vòng tròn trên ngọn.','Gió thổi sang phải thì ngắm lệch trái. Nếu gió ghi nửa vòng, thử đặt tâm ngắm cách giữa vòng nửa đường kính về phía ngược gió.'],
 'danh-dao':['Ở nhiều làng quê, trẻ con vạch sân đất rồi dùng đồng xu hoặc miếng đá dẹt làm cái để đánh đáo. Có nơi nhắm lỗ, có nơi đánh đồng tiền ra khỏi vạch. Sân này chơi theo lối thu xu.','Nhắm qua đồng gần tới đồng xa hơn trên cùng một đường. Đánh trúng xu đầu sẽ làm đáo chậm lại, nên để dư một chút lực.'],
 'bau-cua':['Mỗi độ Tết, trên tấm chiếu bầu cua lại hiện sáu hình quen thuộc. Có nơi gọi trò này là bầu cua tôm cá, có nơi gọi là bầu cua cá cọp vì hình trên hột cũng có dị bản.','Mỗi lần lắc là một lần ngẫu nhiên. Hình vừa ra không làm lần sau dễ hay khó trúng hơn. Thử đặt mỗi lần một điểm để chơi được lâu.']
}
const root=typeof document!=='undefined'&&document.querySelector('main.san')
const id=root&&location.pathname.split('/').pop().replace('.html','')
if(root&&stories[id]){
  const bar=document.createElement('div')
  bar.className='tien-ich-hoi'
  bar.innerHTML='<button type="button" aria-haspopup="dialog">Chuyện xưa &amp; mẹo chơi</button><button type="button">Toàn màn hình</button>'
  root.querySelector('.dinh').after(bar)
  const [open,full]=bar.children
  const story=document.createElement('dialog')
  story.className='chuyen-hoi'
  story.setAttribute('aria-labelledby','tich-hoi')
  story.innerHTML='<form method="dialog"><button aria-label="Đóng" autofocus>×</button></form><h2 id="tich-hoi">Chuyện xưa tích cũ</h2><p></p><h3>Mẹo chơi</h3><p></p>'
  story.querySelectorAll('p').forEach((p,i)=>p.textContent=stories[id][i])
  root.append(story)
  open.onclick=()=>story.showModal()
  const html=document.documentElement
  function focusBoard(flag){
    html.classList.toggle('rong-hoi',flag)
    full.textContent=flag?'Thu nhỏ':'Toàn màn hình'
  }
  full.onclick=async()=>{
    if(document.fullscreenElement){await document.exitFullscreen();return}
    if(html.classList.contains('rong-hoi')){focusBoard(false);return}
    try{await html.requestFullscreen()}catch{focusBoard(true)}
    window.scrollTo(0,0)
  }
  document.addEventListener('fullscreenchange',()=>focusBoard(!!document.fullscreenElement))
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!document.fullscreenElement&&!document.querySelector('dialog[open]'))focusBoard(false)
  })
  const mode=document.getElementById('kieu')
  if(mode){
    const select=document.createElement('select')
    select.id='trinh'
    select.setAttribute('aria-label','Độ khó của máy')
    for(const name of ['Nhập môn','Lão luyện','Cao thủ'])select.add(new Option(name,String(select.length+1)))
    select.value='2'
    try{select.value=localStorage.getItem('cb-level-'+id)||'2'}catch{}
    select.onchange=()=>{try{localStorage.setItem('cb-level-'+id,select.value)}catch{}}
    mode.after(select)
  }
}
export function level(duo){
  const select=document.getElementById('trinh')
  select.hidden=duo
  return Number(select.value)||2
}

// Xem lại trên chính bàn cờ, không sửa biên bản hoặc phát sinh lượt máy.
export function replay(history,render){
  const get=id=>document.getElementById(id)
  const controls=document.createElement('div')
  controls.className='xem-co'
  controls.innerHTML='<button aria-label="Nước trước">←</button><output></output><button aria-label="Nước sau">→</button><button>Về ván</button>'
  get('so-nuoc').before(controls)
  const [back,label,next,exit]=controls.children
  let index=null
  function show(n){
    index=n
    render()
    if(n!==null){
      const board=get('ky-ban').getBoundingClientRect()
      const bottom=controls.getBoundingClientRect().bottom
      if(board.top<0&&bottom-board.top<innerHeight)window.scrollBy(0,bottom-innerHeight+8)
    }
  }
  back.onclick=()=>show((index??history().length-1)-1)
  next.onclick=()=>show(index+1)
  exit.onclick=()=>show(null)
  return {
    position:()=>index===null?history().at(-1):history()[index],
    update(busy){
      const last=history().length-1,view=index!==null
      controls.hidden=!last
      back.disabled=!!busy||index===0
      next.disabled=!view||index===last
      exit.hidden=!view
      label.textContent=view?index+' / '+last:'Xem lại'
      get('ky-ban').inert=view
      for(const id of ['kieu','van-moi','trinh'])get(id).disabled=view
      if(view){
        get('lui').disabled=true
        get('bao').textContent='Xem lại · '+index+'/'+last
        get('goi-y').textContent=index?get('so-nuoc').children[index-1].textContent:'Thế khai cuộc'
        const log=get('so-nuoc')
        const entry=log.children[index-1]
        entry?.classList.add('dang-xem')
        log.scrollTop=entry?entry.getBoundingClientRect().top-log.getBoundingClientRect().top+log.scrollTop:0
      }
    }
  }
}
