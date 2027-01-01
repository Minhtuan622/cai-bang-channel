(()=>{
 const base=new URL('../../',document.currentScript.src)
 const places={'bang-su.html':'Bang sử','quan-hung.html':'Quần hùng','thu-vien.html':'Tàng thư các','hau-truong.html':'Hậu trường','':'Tổng đàn','tuu-quan.html':'Tửu quán','dich-tram.html':'Dịch trạm','chuyen-giang-ho.html':'Chuyện giang hồ','nhat-ky-anh.html':'Nhật ký ảnh','ban-do.html':'Bản đồ hành tẩu','hoi-quan.html':'Hội quán','ve-que.html':'Về quê ăn Tết','do-nghe.html':'Đồ nghề hành tẩu','ve-cai-bang.html':'Về Cái Bang','so-tay.html':'Sổ tay bổn bang','gop-chuyen.html':'Góp chuyện','thoai-ban.html':'Thoại bản','ky-su.html':'Giang hồ ký sự','xin-que.html':'Xin quẻ','danh-thiep.html':'Danh thiếp','thanh-tuu.html':'Thành tựu','cao-thi.html':'Cáo thị','goc-vui.html':'Góc vui','nhay-sap.html':'Nhảy sạp','danh-du.html':'Đánh đu','rong-ran.html':'Rồng rắn lên mây'}
 const path=location.pathname.slice(base.pathname.length).replace(/^index\.html$/,'')
 const place=path.startsWith('chuyen/') && !document.querySelector('.lost')?'chuyen-giang-ho.html':path
 const dayMs=86400000
 // Vietnamese month starts from @dqcai/vn-lunar 1.0.1. a-l regular, m-x leap, capitals 30 days.
 const months='LaBcdEfGHiJKlAbCdeFrGhIJKlAbCdeFghIJKlABcDefGhiJKlABCdEqfGhiJKlABcDeFgHijKlABcDEfGhIjKlaBcODeFGhIjKlaBcDeFGhIJkLaBcdEfGhIJKwLaBcdEfgHIJkLAbCdeFghIJkLABcDefRghIjKLAbCDefGhiJkLAbCDeFgHijKlABcDEqFgHijKlAbCDeFgHIjKlaBcDeFgHIJkLaBncDeFgHIjKLaBcdEfgHIjKLAbCdeFgsHiJKLAbCdeFghIjKLAbCdEfGhiJkLAbCDeQfGhiJkLaBCdEFgHijKlAbCdEFgHiJKlaBcOdEfGHiJKlaBcDefGHiJKLaBcdEfgHtIJKlABcdEfgHiJKLaBcDeFghIjKLaBCdEfRghIjKlABcDEfGhiJkLaBcDEfGhIjKlAbCdPeFGhIjKlAbCdEfGhIJkLaBcDefGhIJKlABcoDefGhIJKlABcdEfgHiJkLABcDeFgsHiJkLABcDeFghIjKlABcDEfgHiJkLaBcDEqFgHiJkLaBcDeFGhIjKlAbCdeFGhIJkLaBcDpeFgHIJkLaBcDefGhIjKLAbCdEfgHtIjKLAbCdEfgHijKLAbCDeFghIjkLAbCDeFrGhIjKlAbCdEFgHiJkLaBcDeFgHIjKlAbCdpEfGHiJKlAbCdeFgHiJKLaBcDefGhIjKLAbCoDefgHiJKLaBCdEfgHijKLaBCdEfGsHijKLaBCdEfGhIjKlAbCdEFgHiJkLabCdEQfGhIJkLabCdEfGHiJKlAbCdeFgHiJKLaBcDpefGhIJKlABcDefgHiJKlABCdEfgHtiJkLABcDeFgHijKlABcDEfGhIjkLaBcDEfRGhIjKlaBcDeFGhIJkLabCdEfGhIJKlAbCdpEfgHIJkLAbCdefGhIJkLABcDefgHiJkLABnCdEfgHiJkLAbCDeFgHijKlA'
 function lunar(date){
   let n=Math.floor((date-Date.UTC(2024,0,11))/dayMs)
   if(n<0)return
   for(const code of months){
     const length=code<'a'?30:29
     if(n<length){
       const m=code.toLowerCase().charCodeAt(0)-97
       const phase=n<=14?n/28:.5+(n-14)/(2*(length-14))
       return {phase,label:(n+1)+'/'+(m%12+1)+(m>=12?' nhuận':'')+' âm lịch'}
     }
     n-=length
   }
 }
 const hours='Tý Sửu Dần Mão Thìn Tỵ Ngọ Mùi Thân Dậu Tuất Hợi'.split(' ')
 const stats=document.getElementById('foot-stats')
 const links=document.getElementById('foot-places')
 const key='cb-footsteps'
 function record(today){
   let list={},persistent=true
   try{list=JSON.parse(localStorage.getItem(key))||{}}catch{persistent=false}
   const days=new Set(Array.isArray(list.days)?list.days:[])
   const visited=new Set(Array.isArray(list.visited)?list.visited.filter(x=>Object.hasOwn(places,x)):[])
   if(Object.hasOwn(places,place)&&(!days.has(today)||!visited.has(place))){
     days.add(today)
     visited.add(place)
     try{localStorage.setItem(key,JSON.stringify({days:[...days],visited:[...visited]}))}catch{persistent=false}
   }
   if(!stats)return
   const first=[...days].sort()[0]
   stats.textContent=first?'Lần đầu ghé bang ngày '+first.split('-').reverse().join('/')+' · '+days.size+' ngày đồng hành · '+visited.size+'/'+Object.keys(places).length+' nơi đã ghé':'Chư vị chưa để lại dấu chân nào. Ghé Tổng đàn hay một góc của bang là có ngay.'
   links.replaceChildren()
   for(const [url,name] of Object.entries(places)){
     const link=document.createElement('a')
     link.href=url||'./'
     link.textContent=(visited.has(url)?'✓ ':'')+name
     link.classList.toggle('visited',visited.has(url))
     links.append(link)
   }
   if(!persistent)document.querySelector('#foot-info').textContent='Trình duyệt đang chặn lưu dấu chân.'
 }
 let previous
 function tick(force=false){
   const date=new Date(Date.now()+7*3600000)
   const today=date.toISOString().slice(0,10)
   const h=date.getUTCHours()
   if(previous!==today||force){
     previous=today
     record(today)
     window.bangMoon=lunar(date)
     document.dispatchEvent(new Event('bang-moon'))
   }
   for(const clock of document.querySelectorAll('.vn-clock')){
     clock.textContent='Giờ '+hours[Math.floor((h+1)/2)%12]+' · '+date.toISOString().slice(11,16)+' VN'+(window.bangMoon?'  /  '+window.bangMoon.label:'')
   }
 }
 tick()
 function schedule(){
   setTimeout(()=>{if(!document.hidden)tick();schedule()},60000-Date.now()%60000+20)
 }
 schedule()
 window.addEventListener('pageshow',e=>{if(e.persisted)tick(true)})
 window.addEventListener('storage',e=>{if(e.key===key&&stats)tick(true)})
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick(true)})
 let audioLoaded=false
 function loadAudio(){
   if(audioLoaded)return
   if(!document.querySelector('#land-sound, #rain')){
     try{
       const choice=localStorage.getItem('cb-sound')
       if(!choice||choice==='off')return
     }catch{return}
   }
   audioLoaded=true
   const script=document.createElement('script')
   script.src=new URL('assets/js/am-canh.js',base)
   document.head.append(script)
 }
 loadAudio()
 window.addEventListener('pageshow',loadAudio)
 window.addEventListener('storage',e=>{if(e.key==='cb-sound')loadAudio()})
})()
