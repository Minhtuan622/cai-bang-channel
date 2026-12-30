// Sổ cuối năm: gom video, bài viết và cột mốc trong năm từ kho nội dung, nên tự cập nhật khi có chuyện mới.
(async()=>{
  const NAM='2026'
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
    kho=await fetch('data/content.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw 0;return r.json()})
    trang=await fetch('chuyen/index.json',{cache:'no-cache'}).then(r=>r.ok?r.json():[]).catch(()=>[])
  }catch{so.textContent='Không tải được nội dung. Hãy tải lại trang.';return}
  const loai={video:'Video',post:'Ký sự',event:'Cột mốc'}
  const muc=kho.filter(x=>loai[x.type]&&x.date?.startsWith(NAM)).sort((a,b)=>a.date.localeCompare(b.date))
  if(!muc.length){baoTrong(so,'Năm này chưa có chuyện nào được ghi.');return}
  const soLuong=k=>muc.filter(x=>x.type===k).length
  for(const [so_,ten] of [[soLuong('video'),'video'],[soLuong('post'),'ký sự'],[soLuong('event'),'cột mốc']]){
    if(!so_)continue
    const o=tao('div',dem)
    tao('dt',o,ten);tao('dd',o,String(so_))
  }
  so.replaceChildren()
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
    const href=trang.includes(x.id)?'chuyen/'+x.id+'.html':x.type==='post'?'bai-viet.html?id='+encodeURIComponent(x.id):x.video||''
    const anh=id?'assets/img/small/video/'+id+(x.published?'.jpg':'.webp'):x.type==='post'&&x.photo?'assets/img/small/thumb/'+x.photo+'.webp':''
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
    if(x.type!=='video'&&x.text)tao('p',chu,x.text.split('\n')[0],'nam-loi')
  }
})()
