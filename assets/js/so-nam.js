// Sổ cuối năm: gom video, bài viết và cột mốc trong năm từ kho nội dung, nên tự cập nhật khi có chuyện mới.
(async()=>{

  const so=document.getElementById('nam-so'),dem=document.getElementById('nam-dem')
  const tao=(the,cha,chu,lop)=>{
    const e=document.createElement(the)
    if(chu)e.textContent=chu
    if(lop)e.className=lop
    cha.append(e)
    return e
  }
  let kho,trang
  try{
    kho=await fetch('data/so-nam.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw 0;return r.json()})
    trang=await fetch('chuyen/index.json',{cache:'no-cache'}).then(r=>r.ok?r.json():[]).catch(()=>[])
  }catch{so.textContent='Không tải được nội dung. Hãy tải lại trang.';return}
  const years=Object.keys(kho).sort().reverse()
  const requested=new URLSearchParams(location.search).get('nam')
  const NAM=years.includes(requested)?requested:years[0]
  if(!NAM){baoTrong(so,'Chưa có chuyện nào được ghi.');return}
  const {rows:muc,books,heading}=kho[NAM]
  const tabs=document.querySelector('.nam-tabs')
  document.querySelector('h1').textContent='Sổ cuối năm '+NAM
  document.title='Sổ cuối năm '+NAM+' · Cái Bang Channel'
  if(heading){
    document.querySelector('.chapters .eyebrow').textContent=heading[0]
    document.querySelector('.chapters .note').textContent=heading[1]
  }
  for(const year of years){
    const a=tao('a',tabs,year)
    a.href='?nam='+year
    if(year===NAM)a.setAttribute('aria-current','page')
  }
  tao('a',tabs,'Tủ du ký →').href='chuyen/du-ky.html'
  const loai={video:'Video',post:'Ký sự',event:'Cột mốc',photo:'Ảnh',behind:'Hậu trường'}
  const soLuong=k=>muc.filter(x=>x.type===k).length
  for(const [so_,ten] of [[soLuong('video'),'video'],[soLuong('post'),'ký sự'],[soLuong('event'),'cột mốc'],[soLuong('photo'),'ảnh'],[soLuong('behind'),'hậu trường']]){
    if(!so_)continue
    const o=tao('div',dem)
    tao('dt',o,ten);tao('dd',o,String(so_))
  }
  so.replaceChildren()
  if(books.length){
    tao('h2',so,'Du ký có chuyện năm '+NAM)
    const shelf=tao('div',so,'','nam-tabs')
    for(const book of books)tao('a',shelf,book.name+' →').href='chuyen/'+book.key+'.html'
  }
  let thang,ds
  for(const x of muc){
    const t=Number(x.date.slice(5,7))
    if(t!==thang){
      thang=t
      const khoi=tao('section',so,'','nam-thang')
      tao('h2',khoi,'Tháng '+t)
      ds=tao('ol',khoi)
    }
    const li=tao('li',ds)
    const id=x.video?.match(/(?:[?&]v=|youtu\.be\/|\/shorts\/)([\w-]{11})/)?.[1]
    const href=x.type==='photo'?'nhat-ky-anh.html?anh='+encodeURIComponent(x.id):trang.includes(x.id)?'chuyen/'+x.id+'.html':x.type==='post'?'bai-viet.html?id='+encodeURIComponent(x.id):x.video||''
    const anh=id?'assets/img/small/video/'+id+(x.published?'.jpg':'.webp'):x.photo?.startsWith('data:image/jpeg;')?x.photo:x.photo?.startsWith('tai-len/')?'assets/img/'+x.photo:x.photo?'assets/img/small/thumb/'+x.photo+'.webp':''
    if(anh){
      const img=tao('img',li)
      img.alt='';img.loading='lazy';img.src=anh
      img.onerror=()=>img.remove()
    }
    const chu=tao('div',li)
    tao('p',chu,[x.date.slice(8)+'/'+x.date.slice(5,7),loai[x.type],x.category].filter(Boolean).join(' · '),'eyebrow')
    const h=tao('h3',chu)
    if(href)tao('a',h,x.title).href=href
    else h.textContent=x.title
    if(x.milestone)tao('p',chu,x.milestone,'nam-loi')
    if(x.type!=='video'&&x.text)tao('p',chu,x.text.split('\n')[0],'nam-loi')
  }
})()
