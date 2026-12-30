// Vẽ ảnh quảng bá video theo bộ nhận diện: giấy sáng, mực ấm, mặt trời cam.
(async()=>{
 const $=id=>document.getElementById('qb-'+id)
 const refreshFile=fileField($('file'))
 const canvas=$('canvas'),ctx=canvas.getContext('2d')
 const data=await catalog
 const videos=data.filter(x=>x.type==='video').sort((a,b)=>(b.published||b.date||'').localeCompare(a.published||a.date||''))
 for(const [i,v] of videos.entries())$('video').add(new Option(v.title,i))
 const load=src=>new Promise(done=>{const img=new Image();img.onload=()=>done(img);img.onerror=()=>done(null);img.src=src})
 const logo=await load('assets/img/small/logo.webp')
 await Promise.all([document.fonts.load('600 80px "Cormorant Garamond"','Cái Bang'),document.fonts.load('600 30px Manrope','Cái Bang')])
 let cover=null,own=null,turn=0
 async function pick(){
  const mine=++turn
  const id=videoId(videos[$('video').value].video)
  let found=null
  // Chỉ dùng ảnh trong kho: ảnh lấy thẳng từ YouTube làm trình duyệt chặn tải về.
  for(const tail of ['-hd.jpg','-sd.jpg','.jpg','.webp'])if(found=await load('assets/img/small/video/'+id+tail))break
  if(mine!==turn)return
  cover=found
  $('title').value=videos[$('video').value].title.replace(/#\S+/g,'').trim().slice(0,90)
  draw()
 }
 function lines(text,width){
  const out=['']
  for(const word of text.split(/\s+/)){
   const next=(out.at(-1)+' '+word).trim()
   if(out.at(-1)&&ctx.measureText(next).width>width)out.push(word)
   else out[out.length-1]=next
  }
  return out
 }
 function draw(){
  const [w,h]=$('size').value.split('x').map(Number)
  canvas.width=w;canvas.height=h
  const wide=w>h,pad=w*.06
  ctx.fillStyle='#f6f3ee';ctx.fillRect(0,0,w,h)
  ctx.fillStyle='#c97a2b';ctx.beginPath();ctx.arc(w*.86,h*.1,Math.min(w,h)*.2,0,7);ctx.fill()
  const image=own||cover
  const box=wide?{x:pad,y:pad,w:w*.52,h:w*.52*9/16}:{x:pad,y:h*.17,w:w-pad*2,h:(w-pad*2)*9/16}
  ctx.fillStyle='#fffaf1';ctx.fillRect(box.x-12,box.y-12,box.w+24,box.h+24)
  ctx.strokeStyle='#8a6442';ctx.lineWidth=2;ctx.strokeRect(box.x-12,box.y-12,box.w+24,box.h+24)
  if(image){
   const scale=Math.max(box.w/image.width,box.h/image.height),sw=box.w/scale,sh=box.h/scale
   ctx.drawImage(image,(image.width-sw)/2,(image.height-sh)/2,sw,sh,box.x,box.y,box.w,box.h)
  }
  const tx=wide?box.x+box.w+pad:pad,tw=wide?w-tx-pad:w-pad*2
  let y=wide?h*.34:box.y+box.h+h*.07
  ctx.fillStyle='#8a6442';ctx.font='600 '+(wide?22:30)+'px Manrope';ctx.textBaseline='top'
  ctx.fillText('MỚI TRÊN KÊNH',tx,y)
  y+=wide?44:58
  let size=wide?54:h===w?58:78,rows
  const room=(wide?h-pad-90:h-pad-110)-y
  do{ctx.font='600 '+size+'px "Cormorant Garamond"';rows=lines($('title').value,tw)}while(rows.length*size*1.14>room&&(size-=4)>24)
  ctx.fillStyle='#1f1b18'
  for(const row of rows){ctx.fillText(row,tx,y);y+=size*1.14}
  const foot=h-pad
  if(logo){const lw=wide?96:132;ctx.drawImage(logo,pad,foot-lw*logo.height/logo.width,lw,lw*logo.height/logo.width)}
  ctx.fillStyle='#1f1b18';ctx.font='600 '+(wide?30:40)+'px "Cormorant Garamond"';ctx.textBaseline='bottom';ctx.textAlign='right'
  ctx.fillText('Cái Bang Channel',w-pad,foot)
  ctx.textAlign='left'
 }
 $('video').onchange=()=>{own=null;$('file').value='';refreshFile();pick()}
 $('title').oninput=$('size').onchange=draw
 $('file').onchange=async()=>{
  const file=$('file').files[0]
  own=null
  if(file)try{own=await createImageBitmap(file)}catch{$('status').textContent='Không đọc được ảnh này.'}
  draw()
 }
 $('save').onclick=()=>canvas.toBlob(blob=>{
  const a=document.createElement('a')
  a.download='cai-bang-'+videoId(videos[$('video').value].video)+'.png'
  a.href=URL.createObjectURL(blob)
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),15000)
 },'image/png')
 $('copy').onclick=async()=>{
  const v=videos[$('video').value]
  const text='Bổn bang vừa có chuyện mới, mời chư vị ghé xem:\n'+$('title').value+'\n'+v.video
  try{await navigator.clipboard.writeText(text);$('status').textContent='Đã chép lời đăng.'}
  catch{chepTay('Chép lại lời đăng',text)}
 }
 if(videos.length)pick()
})().catch(()=>{document.getElementById('qb-status').textContent='Không tải được danh sách video.'})
