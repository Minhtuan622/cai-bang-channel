(()=>{
 const form=document.querySelector('#compose')
 const {alias,body,delay,due}=form.elements
 const sent=document.querySelector('#sent')
 const list=document.querySelector('#mail-list')
 const dialog=document.querySelector('#reading')
 const day=86400000,zone=7*3600000
 const iso=t=>new Date(t+zone).toISOString().slice(0,10)
 const display=t=>iso(t).split('-').reverse().join('/')
 const midnight=date=>Date.parse(date+'T00:00:00+07:00')
 function schedule(){
   const now=Date.now()
   due.min=iso(now+day)
   if(delay.value==='pick')return
   if(delay.value==='year'){
     const next=new Date(now+zone)
     const month=next.getUTCMonth()
     next.setUTCFullYear(next.getUTCFullYear()+1)
     if(next.getUTCMonth()!==month)next.setUTCDate(0)
     due.value=iso(next.getTime()-zone)
   }else due.value=iso(now+day*Number(delay.value))
 }
 delay.onchange=()=>{
   if(delay.value==='pick'){due.value='';due.focus()}
   schedule()
 }
 due.oninput=()=>{delay.value='pick'}
 const read=key=>JSON.parse(localStorage.getItem(key))
 const write=(key,item)=>localStorage.setItem(key,JSON.stringify(item))
 function refresh(){
   schedule()
   render()
   document.dispatchEvent(new Event('mail-change'))
 }
 function openLetter(key){
   try{
     const item=read(key)
     if(!item||item.due>Date.now()){refresh();return}
     if(!item.opened){
       item.opened=Date.now()
       write(key,item)
     }
     dialog.querySelector('small').textContent='Viết ngày '+display(item.created)+' · Mở ngày '+display(item.opened)
     dialog.querySelector('p').textContent=item.body
     dialog.querySelector('strong').textContent=item.alias
     dialog.showModal()
     dialog.scrollTop=0
     refresh()
   }catch{sent.textContent='Không mở được thư. Kiểm tra quyền lưu dữ liệu của trình duyệt.'}
 }
 dialog.querySelector('.fold').onclick=()=>dialog.close()
 dialog.onclose=()=>{dialog.querySelector('p').textContent=''}
 function render(){
   list.replaceChildren()
   try{
     const items=Object.keys(localStorage).filter(k=>k.startsWith('cb-envelope-')).map(key=>({key,...read(key)}))
     if(!items.length)list.textContent='Chưa có thư. Viết vài dòng cho mình ở trên nhé.'
     const now=Date.now()
     const rank=l=>l.opened?2:l.due>now?1:0
     for(const item of items.sort((a,b)=>rank(a)-rank(b)||a.due-b.due)){
       const row=document.createElement('div')
       const pending=item.due>now
       row.innerHTML='<span class="wax" aria-hidden="true">封</span><div><strong></strong><small></small></div><button class="unseal"></button><button class="discard">Xóa</button>'
       row.querySelector('strong').textContent=item.alias
       row.querySelector('small').textContent='Viết '+display(item.created)+' · '+(item.opened?'Đã mở '+display(item.opened):'Hẹn '+display(item.due))
       const action=row.querySelector('.unseal')
       action.disabled=pending
       action.textContent=pending?'Chờ '+Math.round((item.due-midnight(iso(now)))/day)+' ngày':item.opened?'Đọc lại':'Bóc sáp'
       action.onclick=()=>openLetter(item.key)
       if(item.opened)row.querySelector('.wax').textContent='✓'
       row.querySelector('.discard').onclick=async()=>{
         if(!await hoiBang('Xóa vĩnh viễn lá thư ký tên '+item.alias+'?','Xóa'))return
         localStorage.removeItem(item.key)
         refresh()
       }
       list.append(row)
     }
   }catch{list.textContent='Không đọc được hòm thư. Hãy kiểm tra quyền lưu dữ liệu của trình duyệt.'}
 }
 form.onsubmit=e=>{
   e.preventDefault()
   const created=Date.now()
   const item={created,due:midnight(due.value),alias:alias.value.trim(),body:body.value.trim()}
   if(!item.alias||!item.body){sent.textContent='Bạn nhớ viết lời nhắn và ký tên nhé.';return}
   if(!(item.due>created)){sent.textContent='Chọn một ngày từ ngày mai nhé.';schedule();return}
   try{
     write('cb-envelope-'+crypto.randomUUID(),item)
   }catch{sent.textContent='Chưa lưu được thư. Kiểm tra dung lượng và quyền lưu trên trình duyệt.';return}
   sent.textContent='Đã đóng dấu. Hẹn bạn ngày '+display(item.due)+'.'
   form.reset()
   refresh()
 }
 window.addEventListener('storage',e=>{if(e.key?.startsWith('cb-envelope-')||!e.key)render()})
 document.addEventListener('bang-midnight',refresh)
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})
 window.addEventListener('pageshow',refresh)
 schedule()
 render()
})()
