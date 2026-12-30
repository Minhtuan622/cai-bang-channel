(() => {
  const menu = document.querySelector('#menu')
  const toggle = document.querySelector('.toggle')
  const buttons = menu.querySelectorAll('.expand')
  const mobile = matchMedia('(max-width: 960px)')

  let timer, preview
  function expand(selected, hover=false) {
    clearTimeout(timer)
    preview=hover ? selected : null
    buttons.forEach(button => {
      const open = selected === button
      button.nextElementSibling.hidden = !open
      button.setAttribute('aria-expanded', String(open))
    })
  }

  function setMenu(open) {
    menu.classList.toggle('open', open)
    toggle.setAttribute('aria-expanded', String(open))
    expand(null)
  }

  toggle.onclick = event => {
    const open = !menu.classList.contains('open')
    setMenu(open)
    if (open && event.detail === 0) menu.querySelector('a').focus({preventScroll: true})
  }
  buttons.forEach(button => {
    const group=button.parentElement
    const panel=button.nextElementSibling
    group.addEventListener('pointerenter',e=>{
      if(mobile.matches||e.pointerType!=='mouse')return
      clearTimeout(timer)
      if(panel.hidden && !menu.querySelector('.subnav :focus-visible')){
        timer=setTimeout(()=>expand(button,true),100)
      }
    })
    group.addEventListener('pointerleave',e=>{
      if(mobile.matches||e.pointerType!=='mouse')return
      clearTimeout(timer)
      if(!menu.querySelector('.subnav :focus-visible'))timer=setTimeout(()=>expand(null),190)
    })
    // A click on a hover preview keeps it open. A second click closes it.
    button.onclick=()=>expand(panel.hidden||preview===button ? button : null)
    group.addEventListener('keydown',event=>{
      const links=Array.from(panel.querySelectorAll('a'))
      const index=links.indexOf(event.target)
      let next
      switch(event.key){
        case 'ArrowDown': next=(index+1)%links.length;break
        case 'ArrowUp': next=index<=0?links.length-1:index-1;break
        case 'Home': next=0;break
        case 'End': next=links.length-1;break
        default:return
      }
      event.preventDefault()
      expand(button)
      links[next].focus()
    })
  })
  document.addEventListener('click', event => {
    if (!event.target.closest('.toggle,.expand')) setMenu(false)
  })
  document.addEventListener('focusin', event => {
    if (event.target === toggle) return
    if (!menu.contains(event.target)) setMenu(false)
    else if (!mobile.matches && !event.target.closest('.nav-group')?.querySelector('.expand[aria-expanded=true]')) expand(null)
  })
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return
    const open = menu.querySelector('.expand[aria-expanded=true]')
    if (open) {
      expand(null)
      open.focus()
    } else if (menu.classList.contains('open')) {
      setMenu(false)
      toggle.focus()
    }
  })
  window.addEventListener('pageshow',e=>{if(e.persisted)setMenu(false)})
  mobile.addEventListener('change', () => setMenu(false))
})()

// Phi thư uses the script URL to resolve links from chuyen/ and the 404 page.
;(()=>{
  const tasks=[
    ['weather','Hô phong hoán vũ','Đổi thời tiết trên tranh Tổng đàn','./#tong-dan'],
    ['secret','Tri kỷ áo vá','Tìm đủ ba tín vật trong Bí cảnh','./?bi-canh#tong-dan'],
    ['photo','Kẻ săn ánh sáng','Mở một tấm trong Nhật ký ảnh','nhat-ky-anh.html#nhat-ky'],
    ['story','Khách nghe chuyện','Mở một bài Giang hồ ký sự','ky-su.html'],
    ['map','Vạn dặm đường','Ghé từng điểm trên Bản đồ hành tẩu','ban-do.html#hanh-trinh'],
    ['fortune','Thiên cơ tử','Lắc ống quẻ ở Hội quán','xin-que.html'],
    ['card','Danh chấn giang hồ','Mang về hoặc truyền tay danh thiếp','danh-thiep.html'],
    ['guest','Nhất bút thành thơ','Cất một trang bản thảo ở Khách điếm','gop-chuyen.html#luu-but']
  ]
  const root=new URL('../../',document.currentScript.src)
  const boardURL=new URL('thanh-tuu.html',root).href
  const newsURL=new URL('cao-thi.html',root).href
  const memory=new Map()
  function read(key){
    try{return localStorage.getItem(key)??memory.get(key)}catch{return memory.get(key)}
  }
  function write(key,value){
    memory.set(key,value)
    try{localStorage.setItem(key,value)}catch{}
  }
  const preference=document.querySelector('#notify-setting')
  function bindNotifications(input){
    input.checked=read('cb-quiet')!=='1'
    input.onchange=()=>{
      write('cb-quiet',input.checked?'0':'1')
      if(preference)preference.checked=input.checked
    }
  }
  if(preference){
    bindNotifications(preference)
    window.addEventListener('pageshow',()=>bindNotifications(preference))
  }
  function medals(){
    return tasks.flatMap(([key,title])=>{
      const stamp=Number(read('cb-medal-'+key))
      return stamp?[{key,title,stamp,href:boardURL}]:[]
    }).sort((a,b)=>b.stamp-a.stamp)
  }
  const mailURL=new URL('dich-tram.html#hom-thu',root).href
  let arrivals=[]
  function checkMail(){
    const now=Date.now()
    const letters=[]
    try{
      for(const key of Object.keys(localStorage)){
        if(!key.startsWith('cb-envelope-'))continue
        const letter=JSON.parse(localStorage.getItem(key))
        if(letter&&!letter.opened&&letter.due<=now)letters.push(letter.due)
      }
    }catch{}
    const stamp=Math.max(0,...letters)
    arrivals=letters.length?[{mail:true,stamp,id:'delivery',href:mailURL,title:letters.length+' lá thư đã đến ngày mở'}]:[]
    update()
    if(!arrivals.length){
      const pending=queue.findIndex(item=>item.mail)
      if(pending!==-1)queue.splice(pending,1)
      if(active?.dataset.mail)dismiss()
    }
    if(arrivals.length&&!document.hidden&&stamp>Number(read('cb-delivery')||0)){
      write('cb-delivery',String(stamp))
      notify(arrivals[0])
    }
  }
  let news=[]
  try{
    const old=JSON.parse(read('cb-posts')||'[]')
    if(Array.isArray(old))news=old.filter(n=>typeof n?.title==='string').slice(0,10)
  }catch{}
  const bell=document.createElement('button')
  bell.id='courier'
  bell.setAttribute('aria-haspopup','dialog')
  bell.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21q2 2 4 0"/></svg><span hidden></span>'
  document.querySelector('header .toggle')?.before(bell)
  const badge=bell.querySelector('span')
  const displayTime=t=>t>1?new Date(t).toLocaleDateString('vi-VN'):'Đã nhận'
  const unread=(n,seen)=>n.stamp>seen&&n.stamp>Number(read('cb-read-'+(n.key||'news-'+n.id))||0)
  function update(){
    const seen=Number(read('cb-seen')||1)
    const count=[...medals(),...news,...arrivals].filter(n=>unread(n,seen)).length
    badge.hidden=!count
    badge.textContent=count
    bell.setAttribute('aria-label',count?'Phi thư · '+count+' tin chưa đọc':'Phi thư')
  }
  const queue=[]
  let active,timer,observer
  function pause(){clearTimeout(timer)}
  function resume(){
    pause()
    if(active&&!document.hidden&&!active.contains(document.activeElement))timer=setTimeout(dismiss,6500)
  }
  function dismiss(){
    pause()
    observer?.disconnect()
    active?.remove()
    active=null
    if(queue.length)requestAnimationFrame(deliver)
  }
  function mount(){
    if(!active)return
    const host=document.querySelector('dialog[open]')||document.body
    if(active.parentElement===host)return
    host.append(active)
    if(active.showPopover)active.showPopover()
    resume()
  }
  function deliver(){
    if(active||!queue.length)return
    const item=queue.shift()
    const notice=active=document.createElement('aside')
    notice.id='writ'
    if(item.mail)notice.dataset.mail='true'
    if(item.key)notice.dataset.medal=item.key
    if(notice.showPopover)notice.setAttribute('popover','manual')
    notice.innerHTML=`<div class="stamp" aria-hidden="true"><img alt=""></div>
      <div><small></small><strong role="status" aria-live="polite"></strong><a></a></div>
      <button aria-label="Đóng tin báo">×</button>`
    notice.querySelector('img').src=new URL('assets/img/small/logo.webp',root)
    const label=item.mail?'Dịch trạm báo tin':item.key?'Cái Bang phong tặng':'Cáo thị mới'
    notice.querySelector('small').textContent=label
    const link=notice.querySelector('a')
    link.href=item.href
    link.textContent=item.mail?'Đến hòm thư →':item.key?'Xem danh hiệu →':'Đọc cáo thị →'
    link.onclick=()=>{
      if(item.stamp)write('cb-read-'+(item.key||'news-'+item.id),String(item.stamp))
      update()
      notice.closest('dialog')?.close()
      dismiss()
    }
    notice.querySelector('button').onclick=dismiss
    notice.onpointerenter=pause
    notice.onpointerleave=resume
    notice.onfocusin=pause
    notice.onfocusout=()=>queueMicrotask(resume)
    notice.onkeydown=e=>{
      if(e.key==='Escape'){e.preventDefault();e.stopPropagation();dismiss()}
    }
    // Keep notices interactive when a native modal moves into the top layer.
    observer=new MutationObserver(mount)
    observer.observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']})
    mount()
    notice.querySelector('strong').textContent=item.title
  }
  function notify(item,replay=false){
    if(!replay&&read('cb-quiet')==='1')return
    queue.push(item)
    queueMicrotask(deliver)
  }
  document.addEventListener('visibilitychange',resume)
  window.addEventListener('pagehide',()=>{queue.length=0;dismiss()})
  checkMail()
  window.addEventListener('storage',event=>{
    if(event.key?.startsWith('cb-envelope-'))checkMail()
    if(event.key==='cb-posts'){
      try{news=JSON.parse(event.newValue||'[]')}catch{news=[]}
    }
    update()
  })
  bell.onclick=()=>{
    queue.length=0
    dismiss()
    const inbox=document.createElement('dialog')
    inbox.id='inbox'
    inbox.setAttribute('aria-labelledby','inbox-label')
    inbox.innerHTML=`<div class="letters">
      <button aria-label="Đóng phi thư" autofocus>×</button>
      <small>Hội quán Cái Bang</small><h2 id="inbox-label">Phi thư</h2>
      <label class="mute-letter"><input type="checkbox"> Hiện tin báo nổi</label>
      <div class="letters-body"></div>
      <a class="quiet">Thành tựu hành tẩu →</a></div>`
    const toggle=inbox.querySelector('input')
    bindNotifications(toggle)
    const body=inbox.querySelector('.letters-body')
    const seen=Number(read('cb-seen')||1)
    const all=[...medals(),...news,...arrivals].sort((a,b)=>b.stamp-a.stamp)
    for(const item of all){
      const row=document.createElement(item.key?'button':'a')
      row.innerHTML='<small></small><strong></strong><span></span>'
      row.querySelector('small').textContent=(unread(item,seen)?'Mới · ':'')+(item.mail?'Dịch trạm':item.key?'Danh hiệu · '+displayTime(item.stamp):'Cáo thị')
      row.querySelector('strong').textContent=item.title
      row.querySelector('span').textContent=item.key?'Xem lại':'Đọc tin →'
      if(item.key)row.onclick=()=>{inbox.close();notify(item,true)}
      else{row.href=item.mail?mailURL:newsURL;row.onclick=()=>inbox.close()}
      body.append(row)
    }
    if(!all.length)baoTrong(body,'Túi thư còn trống. Thử tìm ba tín vật trên tranh Tổng đàn nhé.')
    inbox.querySelector('a.quiet').href=boardURL
    inbox.querySelector('a.quiet').onclick=()=>inbox.close()
    inbox.querySelector('button').onclick=()=>inbox.close()
    inbox.onclick=e=>{if(e.target===inbox)inbox.close()}
    inbox.onclose=()=>inbox.remove()
    document.body.append(inbox)
    inbox.showModal()
    write('cb-seen',String(Date.now()))
    update()
  }
  document.addEventListener('mail-change',checkMail)
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkMail()})
  window.addEventListener('pageshow',e=>{if(e.persisted)checkMail()})
  function midnight(){
    setTimeout(()=>{
      checkMail()
      document.dispatchEvent(new Event('bang-midnight'))
      midnight()
    },86400000-(Date.now()+7*3600000)%86400000+50)
  }
  midnight()
  window.bangLetters={
    tasks,
    unlock(key){
      const task=tasks.find(t=>t[0]===key)
      if(!read('cb-medal-'+key))write('cb-medal-'+key,String(Date.now()))
      update()
      notify({key,title:task[1],stamp:Number(read('cb-medal-'+key)),href:boardURL})
    },
    bulletins(rows){
      const first=!read('cb-posts')
      const next=rows.slice(0,10).map(({id,title,date})=>{
        const previous=news.find(n=>n.id===id&&n.title===title&&n.date===date)
        return {id,title,date,stamp:previous?.stamp||(first?1:Date.now())}
      })
      const fresh=next.find(n=>!news.some(prev=>prev.id===n.id&&prev.stamp===n.stamp))
      news=next
      if(!first&&fresh)notify({...fresh,href:newsURL})
      write('cb-posts',JSON.stringify(next))
      update()
    }
  }
  update()
})()

// Hộp hỏi lại và hộp chép tay theo giao diện của bang, thay cho confirm/prompt của trình duyệt.
;(()=>{
  function mo(tieuDe,noiDung,nut,chep){
    const hop=document.createElement('dialog')
    hop.className='hoi-bang'
    hop.innerHTML='<h2></h2><form method="dialog"><div class="hang"></div></form>'
    hop.querySelector('h2').textContent=tieuDe
    const form=hop.querySelector('form'),hang=form.lastChild
    const than=document.createElement(chep===undefined?'p':'textarea')
    if(chep===undefined)than.textContent=noiDung
    else{than.value=chep;than.readOnly=true;than.rows=3;than.setAttribute('aria-label',tieuDe)}
    form.prepend(than)
    for(const [chu,gia,lop] of nut){
      const b=document.createElement('button')
      b.value=gia;b.className=lop;b.textContent=chu
      hang.append(b)
    }
    document.body.append(hop)
    hop.showModal()
    if(chep!==undefined){than.focus();than.select()}
    else hang.firstChild.focus()
    return new Promise(xong=>hop.addEventListener('close',()=>{hop.remove();xong(hop.returnValue==='co')},{once:true}))
  }
  window.hoiBang=(noiDung,dongY='Đồng ý')=>mo('Xin hỏi lại',noiDung,[['Thôi','khong','thoi'],[dongY,'co','dong-y']])
  window.chepTay=(tieuDe,chu)=>mo(tieuDe,'',[['Đóng','co','dong-y']],chu)
})()

// Lời nhắn khi chưa có gì: tay nải đặt xuống nghỉ chân.
;(()=>{
  const hinh=new URL('../img/muc/',document.currentScript.src)
  window.baoTrong=(cho,chu)=>{
    const hop=document.createElement('div'),anh=new Image(),p=document.createElement('p')
    hop.className='trong'
    const icon=cho.closest('#inbox')?'letter':({pins:'lost',news:'stall',friends:'tea',notes:'brush',tales:'river','nam-so':'book'})[cho.id]||'bundle'
    anh.src=new URL(icon+'.webp',hinh);anh.alt='';anh.width=72;anh.height=72
    p.textContent=chu
    hop.append(anh,p)
    cho.replaceChildren(hop)
  }
})()

// Về đầu trang chỉ xuất hiện khi đầu trang đã khuất.
;(()=>{
  const header=document.querySelector('header.wrap')
  if(!header||!window.IntersectionObserver||document.querySelector('#studio'))return
  const back=document.createElement('a')
  back.className='ve-dau'
  back.href='#top'
  if(!document.getElementById('top'))document.body.id='top'
  back.title='Về đầu trang'
  back.setAttribute('aria-label',back.title)
  back.hidden=true
  document.body.append(back)
  new IntersectionObserver(([entry])=>{
    back.hidden=entry.isIntersecting||entry.boundingClientRect.bottom>=0
  },{rootMargin:'280px 0px 0px'}).observe(header)
})()
