(async()=>{
 if(window.top!==window.self){
  findId('connect').hidden=true
  findId('auth-status').textContent='Hãy mở trang quản trị trong một tab riêng.'
  return
 }
 let initial=await catalog
 const key='bang-draft-v1'
 const report=t=>findId('result').textContent=t
 let records=structuredClone(initial)
 const form=findId('edit'),list=findId('list')
 const types={event:'Bang sử · cột mốc',member:'Quần hùng · thành viên',post:'Ký sự',video:'Thoại bản / video',place:'Địa điểm',photo:'Ảnh triển lãm',news:'Cáo thị',note:'Lưu bút đã duyệt',friend:'Chuyện đã duyệt',gift:'Quà tay nải',quote:'Lời đề từ',behind:'Chuyện sau ống kính'}
 const categories={post:['Du ký','Chuyện thường nhật','Trà dư tửu hậu'],photo:['day','sky','nature'],video:['Du lịch','Đời thường','Tâm sự','YouTube']}
 const labels={day:'Đời thường',sky:'Bầu trời',nature:'Cây cỏ & nước'}
 const photos={"mastercube":"Đồng hồ ở Master Cube","fog":"Một sáng nhiều sương","window":"Cửa sổ trên tường","branch":"Trăng mắc cành","flower":"Vàng cả một góc","lamp":"Đèn chưa lên","roof":"Chiều trên mái tôn","clouds":"Vệt hồng cuối ngày","road":"Mây trên đường về","moon":"Nguyệt thực toàn phần","stream":"Qua ghềnh đá","kitten":"Ai ở trong đó?","tower":"Một vạch giữa trời","street":"Dưới hàng cây","rainbow":"Sau cơn mưa","bamboo":"Tre bên mái tôn","water":"Nghỉ một vòng","sun":"Mặt trời sau mây","leaf":"Chiếc lá chưa mở","streetlight":"Lúc phố lên đèn","bluesky":"Khoảng trời lọt thỏm","building":"Những ô cửa","dusk":"Tre lúc chạng vạng","glow":"Khe nắng","ride":"Giờ tan tầm","yard":"Một góc sân","pink":"Mây viền hồng","roots":"Dưới vòm lá","wall":"Chồi trên tường cao"}
 const api='https://api.github.com',repo='/repos/Minhtuan622/cai-bang-channel'
 const path=repo+'/contents/data/content.json'
 const auth=t=>findId('auth-status').textContent=t
 const status=t=>findId('publish-status').textContent=t
 let token='',busy=false,dirty=false
 const login=findId('login'),studio=findId('studio'),publish=findId('publish')
 function changes(){
  const before=new Map(initial.map(x=>[x.id,x]))
  const after=new Set(records.map(x=>x.id))
  const result=[]
  for(const x of records){
   const old=before.get(x.id)
   if(!old||Object.keys(x).length!==Object.keys(old).length||Object.keys(x).some(k=>JSON.stringify(x[k])!==JSON.stringify(old[k])))result.push((old?'Sửa':'Thêm')+' · '+types[x.type]+' · '+x.title)
  }
  for(const x of initial)if(!after.has(x.id))result.push('Gỡ · '+x.title)
  return result
 }
 function refresh(){
  const summary=findId('changes')
  summary.replaceChildren()
  const list=changes()
  findId('pending').textContent=list.length?'Xuất bản ('+list.length+') ↓':'Xuất bản ↓'
  for(const label of list)node('li',summary,label)
  publish.disabled=!token||!list.length||busy||dirty
  publish.textContent=list.length?'Xuất bản '+list.length+' thay đổi':'Xuất bản lên GitHub'
  status(dirty?'Hãy lưu mục đang sửa vào bản nháp trước.':!token?'Kết nối GitHub ở đầu trang để đăng trực tiếp.':!list.length?'Chưa có thay đổi để đăng.':'Kiểm tra danh sách trên trước khi đăng công khai.')
 }
 async function request(credential,url,body,method=body?'PUT':'GET'){
  const r=await fetch(api+url,{
   method,cache:'no-store',redirect:'error',credentials:'omit',
   headers:{Authorization:'Bearer '+credential,Accept:'application/vnd.github+json',...(body?{'Content-Type':'application/json'}:{})},
   body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(30000)
  })
  if(!r.ok)throw Object.assign(new Error(),{status:r.status})
  return r.json()
 }
 async function latest(credential,ref='main'){
  const file=await request(credential,path+'?ref='+ref)
  const data=file.encoding==='base64'?file:await request(credential,repo+'/git/blobs/'+file.sha)
  const bytes=Uint8Array.from(atob(data.content),c=>c.charCodeAt(0))
  const items=JSON.parse(new TextDecoder().decode(bytes))
  if(!Array.isArray(items)||!file.sha)throw Error()
  return {items,sha:file.sha}
 }
 // Ảnh trong bản nháp (data URL) thành tệp riêng, content.json chỉ giữ đường dẫn.
 async function separatePhotos(rows){
  const files=new Map(),previews={}
  const out=[]
  for(const x of rows){
   if(!x.photo?.startsWith('data:image/jpeg;base64,')){out.push(x);continue}
   const content=x.photo.split(',')[1]
   const hash=await crypto.subtle.digest('SHA-256',Uint8Array.from(atob(content),c=>c.charCodeAt(0)))
   const name='tai-len/'+[...new Uint8Array(hash).slice(0,8)].map(b=>b.toString(16).padStart(2,'0')).join('')+'.jpg'
   files.set(name,content);previews[name]=x.photo
   out.push({...x,photo:name})
  }
  return {rows:out,files,previews}
 }
 // Một commit duy nhất: thêm ảnh mới, bỏ ảnh không còn ai dùng, ghi content.json.
 async function commit(credential,head,rows,files,message){
  const base=await request(credential,repo+'/git/commits/'+head)
  const used=JSON.stringify(rows)
  const tree=[{path:'data/content.json',mode:'100644',type:'blob',content:JSON.stringify(rows,null,2)+'\n'}]
  for(const [name,content] of files){
   const blob=await request(credential,repo+'/git/blobs',{content,encoding:'base64'},'POST')
   tree.push({path:'assets/img/'+name,mode:'100644',type:'blob',sha:blob.sha})
  }
  const unused=new Set(initial.map(x=>x.photo).filter(p=>/^tai-len\/[0-9a-f]{16}\.jpg$/.test(p)&&!used.includes(p)))
  for(const name of unused)tree.push({path:'assets/img/'+name,mode:'100644',type:'blob',sha:null})
  const next=await request(credential,repo+'/git/trees',{base_tree:base.tree.sha,tree},'POST')
  const made=await request(credential,repo+'/git/commits',{message,tree:next.sha,parents:[head]},'POST')
  try{await request(credential,repo+'/git/refs/heads/main',{sha:made.sha,force:false},'PATCH')}
  catch(err){if(err.status===422)err.status=409;throw err}
 }
 function failure(error){
  return ({
   401:'Mã không hợp lệ hoặc đã hết hạn. Hãy kết nối lại.',
   403:'GitHub từ chối thao tác. Kiểm tra quyền Contents, hạn mức và quy tắc của nhánh main.',
   404:'Không truy cập được kho hoặc content.json. Kiểm tra kho đã cấp quyền.',
   409:'Có bản mới trên GitHub. Hãy tải bản nháp dự phòng và đối chiếu trước khi đăng lại.',
   422:'GitHub từ chối bản cập nhật. Kiểm tra quyền ghi, kích thước tệp và quy tắc nhánh main.'
  })[error.status]||'Không xác nhận được kết quả. Kiểm tra kết nối và lịch sử GitHub trước khi thử lại.'
 }
 function lock(value){
  busy=value
  studio.inert=value
  login.querySelector('button').disabled=value
  findId('offline').disabled=value
  findId('disconnect').disabled=value
 }
 function logout(){
  token=''
  findId('access').value=''
  findId('session').hidden=true
  findId('connect').hidden=false
  studio.hidden=true
  auth('')
  refresh()
 }
 findId('disconnect').onclick=logout
 window.addEventListener('pagehide',logout)
 window.addEventListener('beforeunload',e=>{
  if(dirty||busy){e.preventDefault();e.returnValue=true}
 })
 findId('offline').onclick=()=>{studio.hidden=false;studio.scrollIntoView()}
 login.querySelector('button').disabled=false
 login.onsubmit=async e=>{
  e.preventDefault()
  const code=findId('access').value.trim()
  findId('access').value=''
  if(busy)return
  if(!code.startsWith('github_pat_'))return auth('Chỉ dùng fine-grained token bắt đầu bằng github_pat_.')
  lock(true)
  auth('Đang kiểm tra quyền truy cập…')
  try{
   const user=await request(code,'/user')
   const info=await request(code,repo)
   if(!info.permissions?.push)return auth('Tài khoản này chưa có quyền ghi vào kho Cái Bang.')
   const {items}=await latest(code)
   if(JSON.stringify(initial)!==JSON.stringify(items)){
    if(changes().length||dirty){
     studio.hidden=false
     return auth('GitHub có nội dung mới. Tải bản nháp dự phòng trước khi bỏ nháp và kết nối lại.')
    }
    initial=items
    records=structuredClone(items)
    renderList()
    edit()
   }
   token=code
   findId('account').textContent='GitHub · @'+user.login
   findId('connect').hidden=true
   findId('session').hidden=false
   studio.hidden=false
   auth('Đã kết nối. GitHub kiểm tra quyền ghi khi xuất bản.')
  }catch(err){auth(failure(err))}
  finally{lock(false);refresh()}
 }
 publish.onclick=async()=>{
  if(!token||busy||dirty||!changes().length)return
  if(!await hoiBang('Đăng công khai toàn bộ thay đổi sau lên Cái Bang Channel?\n\n'+changes().join('\n'),'Đăng'))return
  lock(true)
  status('Đang kiểm tra bản trên GitHub…')
  let message
  try{
   const head=(await request(token,repo+'/git/ref/heads/main')).object.sha
   const {items}=await latest(token,head)
   const {rows,files,previews}=await separatePhotos(records)
   if(JSON.stringify(items)!==JSON.stringify(rows)){
    if(JSON.stringify(items)!==JSON.stringify(initial))throw {status:409}
    status(files.size?'Đang tải ảnh lên và xuất bản…':'Đang xuất bản…')
    await commit(token,head,rows,files,'Tổng quản đường · '+changes().length+' thay đổi nội dung')
   }
   window.anhVuaDang={...window.anhVuaDang,...previews}
   records=rows
   initial=structuredClone(records)
   try{localStorage.removeItem(key)}catch{}
   report('')
   edit(records.find(x=>x.id===selected))
   message='Đã lưu lên GitHub. GitHub Pages cần ít phút để cập nhật.'
  }catch(err){
   if(err.status===401)logout()
   message=failure(err)
   if(!token)auth(message)
  }finally{lock(false);refresh();status(message)}
 }
 findId('search').oninput=renderList
 findId('filter').onchange=renderList
 for(const [value,name] of Object.entries(types))node('option',findId('filter'),name).value=value
 findId('announce').onclick=async()=>{if(await canSwitch()){edit({},'news');form.parentElement.scrollIntoView()}}
 // Cạnh dài tối đa 1600 điểm ảnh và khoảng 250 KB. Vẽ lại qua canvas cũng bỏ luôn tọa độ GPS trong ảnh.
 async function shrink(file){
  const pic=await createImageBitmap(file)
  const c=document.createElement('canvas'),pen=c.getContext('2d')
  let side=Math.min(1600,Math.max(pic.width,pic.height)),quality=.82,out
  try{
   for(;;){
    const scale=side/Math.max(pic.width,pic.height)
    c.width=Math.max(1,Math.round(pic.width*scale));c.height=Math.max(1,Math.round(pic.height*scale))
    pen.fillStyle='#fff';pen.fillRect(0,0,c.width,c.height)
    pen.imageSmoothingQuality='high'
    pen.drawImage(pic,0,0,c.width,c.height)
    out=c.toDataURL('image/jpeg',quality)
    if(out.length*.75<=256000||side<=640)return out
    if(quality>.66)quality-=.08
    else side=Math.round(side*.85)
   }
  }finally{pic.close()}
 }
 // Tọa độ trong EXIF của ảnh JPEG, đọc ngay trên máy. Không có thì trả về null.
 async function readGps(file){
  try{
   const v=new DataView(await file.slice(0,262144).arrayBuffer())
   if(v.getUint16(0)!==0xffd8)return null
   for(let at=2;at+10<v.byteLength;at+=2+v.getUint16(at+2)){
    if(v.getUint16(at)!==0xffe1||v.getUint32(at+4)!==0x45786966)continue
    const tiff=at+10,le=v.getUint16(tiff)===0x4949
    const u16=o=>v.getUint16(tiff+o,le),u32=o=>v.getUint32(tiff+o,le)
    const tags=ifd=>new Map(Array.from({length:u16(ifd)},(_,i)=>[u16(ifd+2+i*12),ifd+10+i*12]))
    const pointer=tags(u32(4)).get(0x8825)
    if(pointer===undefined)return null
    const gps=tags(u32(pointer))
    const degrees=(ref,value)=>{
     const p=u32(gps.get(value))
     const n=[0,1,2].reduce((sum,i)=>sum+u32(p+i*8)/u32(p+i*8+4)/60**i,0)
     return 'SW'.includes(String.fromCharCode(v.getUint8(tiff+gps.get(ref))))?-n:n
    }
    const lat=degrees(1,2),lon=degrees(3,4)
    return Number.isFinite(lat)&&Number.isFinite(lon)&&(lat||lon)?{lat,lon}:null
   }
  }catch{}
  return null
 }
 // Điền sẵn tọa độ (mục Địa điểm) hoặc chọn địa điểm gần nhất (ảnh, ký sự, video).
 function placeFromGps(gps,type){
  if(!gps)return ''
  if(gps.lat<7||gps.lat>24||gps.lon<101||gps.lon>116)return ' Ảnh chụp ngoài khung bản đồ Việt Nam.'
  // Làm tròn khoảng 1 km: đủ cho bản đồ, không lộ đúng nhà.
  const lat=gps.lat.toFixed(2),lon=gps.lon.toFixed(2)
  if(type==='place'){
   form.elements.lat.value=lat;form.elements.lon.value=lon
   return ' Đã điền tọa độ '+lat+', '+lon+' (làm tròn khoảng 1 km).'
  }
  const select=form.elements.place
  if(!select)return ''
  const km=x=>Math.hypot((x.lat-gps.lat)*111,(x.lon-gps.lon)*111*Math.cos(gps.lat*Math.PI/180))
  const near=records.filter(x=>x.type==='place').sort((a,b)=>km(a)-km(b))[0]
  if(near&&km(near)<=10){
   if(select.value)return ''
   select.value=near.id
   return ' Đã gắn địa điểm “'+near.title+'” theo vị trí ảnh.'
  }
  return ' Ảnh chụp ở '+lat+', '+lon+', chưa có địa điểm nào gần đó. Muốn ghim, tạo mục Địa điểm rồi chọn ảnh này.'
 }
 async function canSwitch(){return !dirty||await hoiBang('Bỏ phần đang gõ chưa lưu?','Bỏ')}
 form.addEventListener('input',()=>{dirty=true;refresh()})
 try{
  const draft=JSON.parse(localStorage.getItem(key))
  if(draft&&Array.isArray(draft.records)&&JSON.stringify(draft.records)!==JSON.stringify(initial)){
   records=draft.records
   if(draft.base!==JSON.stringify(initial)){
    initial=JSON.parse(draft.base)
    report('Nháp dựa trên bản cũ. Hãy tải tệp dự phòng trước khi bỏ nháp.')
   }
  }
 }catch{}
 function persist(){
  try{localStorage.setItem(key,JSON.stringify({base:JSON.stringify(initial),records}));report('Đã lưu nháp trên thiết bị.')}
  catch{report('Bộ nhớ trình duyệt đầy. Tải tệp để giữ thay đổi trước khi đóng trang.')}
  renderList()
 }
 const fold=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replaceAll('đ','d')
 let selected
 const health=findId('health')
 let syncState
 statsReady.then(info=>{syncState=info;dashboard(records)})
 function dashboard(rows){
   health.replaceChildren()
   const counters=node('div',health,'','counts')
   for(const [kind,label] of [['video','Video'],['post','Ký sự'],['photo','Ảnh'],['member','Thành viên']]){
     const count=rows.filter(r=>r.type===kind).length+(kind==='photo'?Object.keys(photos).length-1:0)
     const chip=node('div',counters)
     node('strong',chip,String(count))
     node('span',chip,label)
   }
   growth(health)
   const updated=syncState?.updated
   const status=node('p',health,updated?'YouTube · Lần đồng bộ thành công gần nhất '+new Date(updated).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'})+' (giờ Việt Nam)':'Chưa có thời điểm đồng bộ.')
   if(syncState?.subscribers)status.append(' · '+syncState.subscribers+' người đăng ký')
   if(updated&&Date.now()-Date.parse(updated)>12*3600000)node('p',health,'Đã quá 12 giờ từ lần cập nhật gần nhất. Kiểm tra GitHub Actions.')
   const issues=node('details',health)
   const heading=node('summary',issues)
   let n=0
   for(const x of rows.filter(x=>x.type==='video')){
     const warnings=[]
     const id=videoId(x.video)
     if(!id)warnings.push('Kiểm tra đường dẫn')
     if(!categories.video.slice(0,3).includes(x.category))warnings.push('Chưa phân loại')
     if(!x.photo&&id&&!syncState?.videos?.[id]?.cover&&syncState?.updated)warnings.push('Thiếu ảnh bìa cục bộ')
     if(!warnings.length)continue
     n++
     const item=node('button',issues,warnings.join(' · ')+' — '+x.title)
     item.onclick=async()=>{if(await canSwitch())edit(x)}
   }
   heading.textContent=n?n+' video cần kiểm tra':'Không có cảnh báo video'
   if(!n)issues.hidden=true
 }
 function growth(box){
   const days=syncState?.history||[]
   if(!days.length)return
   const last=days.at(-1)
   const frame=node('div',box,'','khung-bang')
   frame.tabIndex=0
   frame.setAttribute('role','region')
   frame.setAttribute('aria-label','Tăng trưởng kênh YouTube')
   const table=node('table',frame,'','tang-truong')
   const head=node('tr',node('thead',table))
   for(const t of ['So với','Đăng ký','Lượt xem','Video'])node('th',head,t).scope='col'
   const body=node('tbody',table)
   const now=node('tr',body)
   node('th',now,'Hiện nay').scope='row'
   for(const t of [last.subscribers||'—',last.views.toLocaleString('vi-VN'),String(last.videos)])node('td',now,t)
   for(const [name,span] of [['Một tuần trước',7],['Một tháng trước',30]]){
     const limit=new Date(Date.parse(last.date)-span*86400000).toISOString().slice(0,10)
     const old=days.filter(d=>d.date<=limit).at(-1)
     const row=node('tr',body)
     node('th',row,name).scope='row'
     if(!old){node('td',row,'Chưa đủ số liệu, ghi từ '+days[0].date.split('-').reverse().join('/')).colSpan=3;continue}
     const diff=key=>{const d=Number(last[key])-Number(old[key]);return Number.isFinite(d)?(d>0?'+':'')+d.toLocaleString('vi-VN'):'—'}
     for(const key of ['subscribers','views','videos'])node('td',row,diff(key))
   }
 }
 function renderList(){
  list.replaceChildren()
  const term=fold(findId('search').value.trim())
  const type=findId('filter').value
  dashboard(records)
  const items=records.filter(x=>!type||x.type===type)
  const exact=items.filter(x=>fold(x.title).includes(term))
  const matches=term.length>2&&window.Fuse
    ?new Fuse(items.map(x=>fold(x.title)),{threshold:.28,ignoreLocation:true}).search(term).map(r=>items[r.refIndex])
    :[]
  const results=[...new Set([...exact,...matches])]
  findId('total').textContent=results.length+' / '+records.length+' mục'
  for(const x of results){
   const button=node('button',list)
   button.setAttribute('aria-pressed',String(x.id===selected))
   node('small',button,[types[x.type],x.date?.split('-').reverse().join('/')].filter(Boolean).join(' · '))
   node('span',button,x.title)
   button.onclick=async()=>{if(await canSwitch())edit(x)}
  }
  if(!list.children.length)node('p',list,'Không có mục phù hợp.')
 }
 function edit(old={},type=old.type||'post',uploaded=null){
  selected=old.id
  findId('writing-title').textContent=selected?'Chỉnh sửa':'Soạn mới'
  renderList()
  dirty=false;refresh()
  form.replaceChildren()
  const review=findId('review')
  review.replaceChildren()
  function field(name,label,kind='text',options){
   const tag=node('label',form,label)
   const input=node(options?'select':kind==='textarea'?'textarea':'input',tag)
   input.name=name
   if(options)for(const [value,text] of Object.entries(options))node('option',input,text).value=value
   else if(input.tagName==='INPUT')input.type=kind
   // Khóa kiểu số ('0', '1') đứng trước khóa rỗng, nên phải chọn lại mục mặc định.
   if(options&&Object.hasOwn(options,''))input.value=''
   if(old[name]!=null&&kind!=='file'&&(!options||Object.hasOwn(options,old[name])))input.value=old[name]
   return input
  }
  const select=field('type','Loại nội dung',null,types)
  select.value=type
  select.onchange=()=>{const current=Object.fromEntries(new FormData(form));edit({...old,...current,photo:image},select.value,uploaded);dirty=true;refresh()}
  if(categories[type]){
   const category=field('category','Chuyên mục',null,Object.fromEntries(categories[type].map(k=>[k,labels[k]||k])))
   if(!category.value)category.selectedIndex=0
  }
  field('title',type==='member'?'Tên thành viên':type==='note'?'Bút danh':type==='quote'?'Người nói':'Tiêu đề').required=true
  if(type==='member')field('role','Danh xưng trong bang').required=true
  field('text',type==='member'?'Lời chào nhân vật':'Nội dung','textarea').required=true
  if(['post','video','photo'].includes(type)){
    if(type!=='photo')field('milestone','Bang sử · Lời dẫn cho cột mốc (nếu có)')
    const series=field('series','Tủ du ký · dùng chung tên để ghép video, ký sự và ảnh')
    series.setAttribute('list','series-names')
    const names=node('datalist',form)
    names.id='series-names'
    for(const value of new Set(records.map(x=>x.series).filter(Boolean)))node('option',names).value=value
  }
  if(type==='news'){
   const kind=field('category','Loại cáo thị',null,{'':'Thông báo','Lịch lên sóng':'Lịch lên sóng','Chuyến đi':'Chuyến đi'})
   const date=field('date','Ngày diễn ra','date')
   kind.onchange=()=>date.required=!!kind.value
   kind.onchange()
  }else if(type==='event')field('date','Ngày ghi dấu','date').required=true
  else if(type==='video')field('date','Ngày đăng (video mới nhất hiện ở Tổng đàn)','date').required=true
  else if(!['member','quote'].includes(type))field('date','Ngày (nếu biết)','date')
  if(['video','post','photo'].includes(type))field('place','Địa điểm trên bản đồ',null,{'':'Không gắn',...Object.fromEntries(records.filter(x=>x.type==='place').map(x=>[x.id,x.title]))})
  if(type==='video')field('rubik','Chuyện Rubik?',null,{'':'Không','1':'Có, thêm vào Đại hội Rubik'})
  if(type==='news')field('home','Hiện ở Tổng đàn?',null,{'':'Có','0':'Không, chỉ ở Bảng cáo thị'})
  if(['video','post'].includes(type))field('que','Về quê ăn Tết?',null,{'':'Không',duong:'Tết Dương lịch 2027',am:'Tết Đinh Mùi 2027',cu:'Chuyện quê cũ'})
  if(type==='place'){
   for(const [key,title,min,max] of [['lat','Vĩ độ',7,24],['lon','Kinh độ',101,116]]){
    const n=field(key,title,'number')
    Object.assign(n,{min,max,step:'any',required:true})
   }
  }
  if(type==='photo')field('camera','Máy ảnh và thông số (nếu có)')
  if(!['member','note','quote'].includes(type)){
   const url=field('video','Liên kết YouTube','url')
   url.required=type==='video'
   url.oninput=()=>url.setCustomValidity(!url.value||/^https:\/\/(www\.)?(youtube\.com|youtu\.be)\//.test(url.value)?'':'Dùng liên kết https của YouTube.')
  }
  // Lựa chọn trong danh sách và ảnh đã xử lý là hai trạng thái độc lập.
  let image=old.photo||''
  const original=image&&!Object.hasOwn(photos,image)&&image!==uploaded?.src?image:''
  const picker=field('choice','Ảnh dùng cho bài',null,{
   '':'Không dùng ảnh',...(original?{'@original':'Ảnh ban đầu của bài'}:{}),...photos
  })
  const localOption=new Option('Ảnh vừa tải lên','@upload')
  const upload=field('upload','Tải ảnh từ máy','file')
  const refreshFile=fileField(upload)
  upload.accept='image/jpeg,image/png,image/webp'
  const reuse=node('button',form,'','anh-luu')
  reuse.type='button'
  const thumb=node('img',reuse)
  thumb.alt=''
  const name=node('span',reuse)
  node('strong',reuse,'Dùng lại ảnh này')
  const frame=node('figure',form,'','khung-anh')
  const preview=node('img',frame)
  const caption=node('figcaption',frame)
  const source=node('strong',caption)
  const size=node('span',caption)
  const msg=node('p',form)
  msg.setAttribute('role','status')
  preview.onload=()=>{size.textContent=preview.naturalWidth+' × '+preview.naturalHeight+' px'}
  preview.onerror=()=>{size.textContent='Không mở được ảnh'}
  function update(){
   const local=uploaded&&image===uploaded.src
   if(uploaded&&!localOption.parentNode)picker.add(localOption,1)
   picker.value=local?'@upload':original&&image===original?'@original':image
   reuse.hidden=!uploaded||local
   if(!reuse.hidden){
    thumb.src=uploaded.src
    name.textContent=uploaded.name
    // Cho phép chọn lại chính tệp này trong trình chọn của máy.
    upload.value=''
   }
   refreshFile(local?uploaded.name:uploaded?'Chọn ảnh khác':'Chưa chọn tệp')
   frame.hidden=!image
   if(image){
    const src=photoURL(image)
    if(preview.getAttribute('src')!==src){
     size.textContent=''
     preview.src=src
    }
    preview.alt=local?uploaded.name:picker.selectedOptions[0].textContent
    source.textContent=local?'Ảnh vừa tải lên':image===original?'Ảnh ban đầu':'Ảnh có sẵn'
   }
   review.replaceChildren()
   msg.textContent=''
  }
  picker.onchange=()=>{
   image=picker.value==='@upload'?uploaded.src:picker.value==='@original'?original:picker.value
   update()
  }
  reuse.onclick=()=>{
   picker.value='@upload'
   picker.dispatchEvent(new Event('input',{bubbles:true}))
   picker.dispatchEvent(new Event('change',{bubbles:true}))
   picker.focus({preventScroll:true})
  }
  update()
  const inspect=node('button',form,'Xem trước')
  inspect.type='button'
  inspect.onclick=()=>{
    const draft=Object.fromEntries(new FormData(form))
    draft.photo=image
    draft.title=draft.title.trim()||'Chưa đặt tên'
    draft.text=draft.text.trim()||'Chưa có nội dung'
    review.replaceChildren()
    node('p',review,'Bản xem trước · Chưa lưu')
    if(type==='member')node('strong',review,draft.role)
    if(type==='video'&&!image&&videoId(draft.video))videoCover(review,draft)
    showRecord(review,draft,true)
    review.querySelector('button.quiet')?.remove()
    if(draft.milestone)node('p',review,'Bang sử · '+draft.milestone)
    const back=node('button',review,'Sửa tiếp ↑','quiet')
    back.onclick=()=>form.elements.title.focus()
    review.scrollIntoView({block:'start'})
  }
  const save=node('button',form,'Lưu vào bản nháp','watch')
  upload.onchange=async()=>{
   const f=upload.files[0]
   if(!f)return
   // Chỉ cập nhật nếu vẫn đang soạn đúng mục này.
   save.disabled=inspect.disabled=select.disabled=picker.disabled=reuse.disabled=upload.disabled=true
   msg.textContent='Đang chuẩn bị ảnh…'
   try{
    if(f.size>41943040)throw Error()
    const gps=await readGps(f)
    const src=await shrink(f)
    if(!form.contains(upload))return
    const found=placeFromGps(gps,type)
    uploaded={src,name:f.name}
    image=src
    update()
    msg.textContent='Đã thu nhỏ ảnh còn khoảng '+Math.round(src.length*.75/1024)+' KB.'+found
   }catch{
    upload.value=''
    refreshFile(image===uploaded?.src?uploaded.name:'Chưa chọn tệp')
    msg.textContent='Không đọc được ảnh. Thử ảnh JPG, PNG hoặc WebP dưới 40 MB.'
   }finally{
    save.disabled=inspect.disabled=select.disabled=picker.disabled=reuse.disabled=upload.disabled=false
   }
  }
  if(old.id){
   const remove=node('button',form,'Gỡ khỏi bản nháp')
   remove.className='delete-item'
   remove.type='button'
   remove.onclick=async()=>{if(await hoiBang('Gỡ mục này khỏi bản nháp?','Gỡ')){
      // Mục từng gắn với địa điểm này được gỡ ghim, khỏi trỏ vào chỗ không còn.
      records=records.filter(x=>x.id!==old.id).map(x=>{if(x.place!==old.id)return x;const {place,...rest}=x;return rest})
      persist();edit()
     }}
  }
  form.onsubmit=e=>{
   e.preventDefault()
   if(save.disabled)return
   if(type==='photo'&&!image){msg.textContent='Cần chọn ảnh.';return}
   const record={id:old.id||crypto.randomUUID(),type}
   if(type==='video'&&old.published&&old.date===form.elements.date.value)record.published=old.published
   if(type==='place'&&old.album)record.album=old.album
   if(image)record.photo=image
   for(const [k,v] of new FormData(form))if(!['upload','choice'].includes(k)&&v.trim())record[k]=v.trim()
   if(record.video&&!youtubeLink.test(record.video)){msg.textContent='Kiểm tra lại liên kết YouTube.';return}
   if(type==='video'&&records.some(x=>x.type==='video'&&x.id!==record.id&&videoId(x.video)&&videoId(x.video)===videoId(record.video))){msg.textContent='Video này đã có trong Thoại bản.';return}
   if(!record.title||!record.text){msg.textContent='Điền tiêu đề và nội dung.';return}
   if(old.id)records[records.findIndex(x=>x.id===old.id)]=record
   else records.unshift(record)
   persist()
   edit(record)
   node('p',review,'Xem trước · Chưa đăng lên GitHub.')
   showRecord(review,record,true)
   review.querySelector('button.quiet')?.remove()
   node('a',review,'Kiểm tra và xuất bản ↓','quiet').href='#release'
   review.scrollIntoView()
  }
  if(old.id&&(innerWidth<=950||form.getBoundingClientRect().top<0))form.parentElement.scrollIntoView({block:'start'})
 }
 findId('new').onclick=async()=>{if(await canSwitch()){edit({},findId('filter').value||'post');form.parentElement.scrollIntoView()}}
 const json=()=>JSON.stringify(records,null,2)+'\n'
 findId('copy').onclick=async()=>{
  try{await navigator.clipboard.writeText(json());report('Đã sao chép. Mở GitHub để cập nhật content.json.')}
  catch{report('Trình duyệt không cho sao chép. Hãy dùng nút tải tệp.')}
 }
 findId('export').onclick=()=>{
  const a=document.createElement('a')
  a.download='content.json'
  a.href=URL.createObjectURL(new Blob([json()],{type:'application/json'}))
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),15000)
 }
 findId('reset').onclick=async()=>{if(await hoiBang('Bỏ toàn bộ thay đổi chưa đăng?','Bỏ')){localStorage.removeItem(key);dirty=false;location.reload()}}
 renderList()
 edit()
})().catch(()=>{findId('auth-status').textContent='Không mở được dữ liệu biên tập. Hãy tải lại trang.'})
