// The iframe and the official player API are created only after a play gesture.
(()=>{

 const key=id=>'cb-watch-'+id
 const read=id=>{try{return JSON.parse(localStorage.getItem(key(id)))||{}}catch{return {}}}
 const fmt=t=>[Math.floor(t/3600)||null,Math.floor(t/60)%60,Math.floor(t%60)].filter(x=>x!==null).map((x,i)=>i?String(x).padStart(2,'0'):x).join(':')
 let api
 function load(){
   if(window.YT?.Player)return Promise.resolve(window.YT)
   if(!api)api=new Promise((resolve,reject)=>{
     window.onYouTubeIframeAPIReady=()=>resolve(window.YT)
     const script=document.createElement('script')
     script.src='https://www.youtube.com/iframe_api'
     script.onerror=()=>{api=null;reject()}
     document.head.append(script)
   })
   return api
 }
 function badges(){
   for(const el of document.querySelectorAll('[data-progress]')){
     const {done,time}=read(el.dataset.progress)
     el.textContent=done?'Đã xem':time?'Xem tiếp từ '+fmt(time):''
   }
 }
 function open(button){
   const id=button.dataset.play
   if(!/^[\w-]{11}$/.test(id))return
   const title=button.dataset.title||document.title
   const start=read(id).time||0
   const modal=document.createElement('dialog')
   modal.id='screen'
   modal.setAttribute('aria-labelledby','playing')
   modal.innerHTML='<div class="screen-head"><strong id="playing"></strong><button autofocus aria-label="Đóng trình phát">×</button></div><div class="stage-film"></div><div class="screen-tools"><button disabled>Truyền đoạn 0:00</button><a target="_blank" rel="noopener">Mở YouTube ↗</a></div><p role="status"></p>'
   const $=s=>modal.querySelector(s)
   $('#playing').textContent=title
   const slot=$('.stage-film'),share=$('.screen-tools button'),status=$('p')
   const frame=document.createElement('iframe')
   const url='https://www.youtube.com/watch?v='+id
   $('a').href=url+(start?'&t='+start+'s':'')
   frame.title=title
   frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen'
   frame.allowFullscreen=true
   frame.referrerPolicy='strict-origin-when-cross-origin'
   frame.src='https://www.youtube-nocookie.com/embed/'+id+'?autoplay=1&playsinline=1&rel=0&enablejsapi=1&origin='+encodeURIComponent(location.origin)+'&start='+start
   slot.append(frame)
   document.body.append(modal)
   modal.showModal()
   let player,timer,played=false,ended=false
   function update(){
     if(!player?.getCurrentTime)return
     const t=Math.floor(player.getCurrentTime()||0)
     share.textContent='Truyền đoạn '+fmt(t)
     if(!played)return
     try{localStorage.setItem(key(id),JSON.stringify({time:ended?0:t,done:ended,at:Date.now()}))}catch{}
   }
   const fail=()=>{status.textContent='Nếu video không phát tại đây, bạn có thể mở trực tiếp trên YouTube.'}
   const timeout=setTimeout(fail,8000)
   load().then(YT=>{
     if(!modal.open)return
     player=new YT.Player(frame,{events:{
       onReady(){clearTimeout(timeout);status.textContent='';share.disabled=false;timer=setInterval(update,1000)},
       onStateChange(e){
         if(e.data===1){played=true;ended=false}
         if(e.data===0)ended=true
         update()
       },
       onError(){clearTimeout(timeout);fail()}
     }})
   }).catch(fail)
   share.onclick=async()=>{
     const t=Math.floor(player.getCurrentTime()||0)
     const href=url+'&t='+t+'s'
     try{
       if(navigator.share)await navigator.share({url:href,title})
       else{await navigator.clipboard.writeText(href);status.textContent='Đã chép liên kết tại '+fmt(t)}
     }catch(e){if(e.name!=='AbortError')chepTay('Liên kết tại '+fmt(t),href)}
   }
   $('.screen-head button').onclick=()=>modal.close()
   modal.onclick=e=>{if(e.target===modal)modal.close()}
   function leave(){update();modal.close()}
   window.addEventListener('pagehide',leave)
   modal.onclose=()=>{
     window.removeEventListener('pagehide',leave)
     clearInterval(timer);clearTimeout(timeout);update()
     player?.destroy?.()
     modal.remove()
     badges()
     button.focus({preventScroll:true})
   }
 }
 document.addEventListener('click',e=>{
   const button=e.target.closest('[data-play]')
   if(button&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey){e.preventDefault();open(button)}
 })
 window.addEventListener('pageshow',badges)
 window.addEventListener('storage',badges)
 window.bangPlayer={badges,fmt}
 badges()
})()
