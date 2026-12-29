(async()=>{
 const initial=await catalog
 const key='bang-draft-v1'
 const report=t=>findId('result').textContent=t
 let records=structuredClone(initial)
 const form=findId('edit'),list=findId('list')
 const types={post:'Ký sự',video:'Thoại bản / video',place:'Địa điểm',photo:'Ảnh triển lãm',news:'Cáo thị',note:'Lưu bút đã duyệt',friend:'Chuyện đã duyệt',gift:'Quà tay nải'}
 const categories={post:['Du ký','Chuyện thường nhật','Trà dư tửu hậu'],photo:['day','sky','nature'],video:['Du lịch','Đời thường','Tâm sự']}
 const labels={day:'Đời thường',sky:'Bầu trời',nature:'Cây cỏ & nước'}
 const photos={"mastercube":"Đồng hồ ở Master Cube","fog":"Một sáng nhiều sương","window":"Cửa sổ trên tường","branch":"Trăng mắc cành","flower":"Vàng cả một góc","lamp":"Đèn chưa lên","roof":"Chiều trên mái tôn","clouds":"Vệt hồng cuối ngày","road":"Mây trên đường về","moon":"Nguyệt thực toàn phần","stream":"Qua ghềnh đá","kitten":"Ai ở trong đó?","tower":"Một vạch giữa trời","street":"Dưới hàng cây","rainbow":"Sau cơn mưa","bamboo":"Tre bên mái tôn","water":"Nghỉ một vòng","sun":"Mặt trời sau mây","leaf":"Chiếc lá chưa mở","streetlight":"Lúc phố lên đèn","bluesky":"Khoảng trời lọt thỏm","building":"Những ô cửa","dusk":"Tre lúc chạng vạng","glow":"Khe nắng","ride":"Giờ tan tầm","yard":"Một góc sân","pink":"Mây viền hồng","roots":"Dưới vòm lá","wall":"Chồi trên tường cao"}
 try{
  const draft=JSON.parse(localStorage.getItem(key))
  if(draft&&draft.base===JSON.stringify(initial))records=draft.records
  else if(draft) report('Dữ liệu trên GitHub đã đổi. Đã mở bản mới nhất.')
 }catch{}
 function persist(){
  try{localStorage.setItem(key,JSON.stringify({base:JSON.stringify(initial),records}));report('Đã lưu nháp trên thiết bị.')}
  catch{report('Bộ nhớ trình duyệt đầy. Tải tệp để giữ thay đổi trước khi đóng trang.')}
  renderList()
 }
 function renderList(){
  list.replaceChildren()
  records.forEach(x=>{
   node('button',list,types[x.type]+' · '+x.title).onclick=()=>edit(x)
  })
 }
 function edit(old={},type=old.type||'post'){
  form.replaceChildren()
  const review=findId('review')
  review.replaceChildren()
  function field(name,label,kind='text',options){
   const tag=node('label',form,label)
   const input=node(options?'select':kind==='textarea'?'textarea':'input',tag)
   input.name=name
   if(options)for(const [value,text] of Object.entries(options))node('option',input,text).value=value
   else if(input.tagName==='INPUT')input.type=kind
   if(old[name]&&kind!=='file')input.value=old[name]
   return input
  }
  const select=field('type','Loại nội dung',null,types)
  select.value=type
  select.onchange=()=>edit(old,select.value)
  if(categories[type]){
   const category=field('category','Chuyên mục',null,Object.fromEntries(categories[type].map(k=>[k,labels[k]||k])))
   if(!category.value)category.selectedIndex=0
  }
  field('title',type==='note'?'Bút danh':'Tiêu đề').required=true
  field('text','Nội dung','textarea').required=true
  if(type==='news'){
   const kind=field('category','Loại cáo thị',null,{'':'Thông báo','Lịch lên sóng':'Lịch lên sóng','Chuyến đi':'Chuyến đi'})
   const date=field('date','Ngày diễn ra','date')
   kind.onchange=()=>date.required=!!kind.value
   kind.onchange()
  }else if(type==='video')field('date','Ngày đăng (video mới nhất hiện ở Tổng đàn)','date').required=true
  else field('date','Ngày (nếu biết)','date')
  if(type==='video')field('rubik','Chuyện Rubik?',null,{'':'Không','1':'Có, thêm vào Đại hội Rubik'})
  if(['video','post'].includes(type))field('que','Về quê ăn Tết?',null,{'':'Không',duong:'Tết Dương lịch 2027',am:'Tết Đinh Mùi 2027',cu:'Chuyện quê cũ'})
  if(type==='place'){
   for(const [key,title,min,max] of [['lat','Vĩ độ',7,24],['lon','Kinh độ',101,116]]){
    const n=field(key,title,'number')
    Object.assign(n,{min,max,step:'any',required:true})
   }
  }
  if(type==='photo')field('camera','Máy ảnh và thông số (nếu có)')
  if(!['photo','note'].includes(type)){
   const url=field('video','Liên kết YouTube','url')
   url.required=type==='video'
   url.oninput=()=>url.setCustomValidity(!url.value||/^https:\/\/(www\.)?(youtube\.com|youtu\.be)\//.test(url.value)?'':'Dùng liên kết https của YouTube.')
  }
  let image=old.photo||''
  const preview=node('img',form)
  const update=()=>{
   preview.hidden=!image
   if(image)preview.src=photoURL(image)
  }
  update()
  const picker=field('choice','Ảnh có sẵn',null,{'':'Không dùng ảnh',...photos})
  picker.value=image
  picker.onchange=()=>{image=picker.value;update()}
  const upload=field('upload','Hoặc chọn ảnh mới (tối đa 8 MB)','file')
  upload.accept='image/jpeg,image/png,image/webp'
  const msg=node('p',form)
  const save=node('button',form,'Lưu vào bản nháp','watch')
  upload.onchange=async()=>{
   const f=upload.files[0]
   if(!f)return
   save.disabled=true
   try{
    if(f.size>8388608)throw Error()
    const pic=await createImageBitmap(f)
    const c=document.createElement('canvas'),scale=Math.min(1,1440/Math.max(pic.width,pic.height))
    c.width=pic.width*scale;c.height=pic.height*scale
    c.getContext('2d').drawImage(pic,0,0,c.width,c.height)
    pic.close()
    image=c.toDataURL('image/jpeg',.81)
    picker.selectedIndex=-1
    update()
    msg.textContent='Đã xử lý ảnh trên máy.'
   }catch{msg.textContent='Không đọc được ảnh. Thử ảnh khác dưới 8 MB.'}
   finally{save.disabled=false}
  }
  if(old.id){
   const remove=node('button',form,'Gỡ khỏi bản nháp')
   remove.type='button'
   remove.onclick=()=>{if(confirm('Gỡ mục này khỏi bản nháp?')){records=records.filter(x=>x!==old);persist();edit()}}
  }
  form.onsubmit=e=>{
   e.preventDefault()
   if(type==='photo'&&!image){msg.textContent='Cần chọn ảnh.';return}
   const record={album:old.album,id:old.id||crypto.randomUUID(),type,photo:image}
   for(const [k,v] of new FormData(form))if(!['upload','choice'].includes(k)&&v.trim())record[k]=v.trim()
   if(!record.title||!record.text){msg.textContent='Điền tiêu đề và nội dung.';return}
   if(old.id)records[records.indexOf(old)]=record
   else records.unshift(record)
   persist()
   edit(record)
   node('p',review,'Đã thêm vào bản nháp. Chưa đăng lên GitHub.')
   showRecord(review,record,true);review.scrollIntoView()
  }
  if(old.id)form.scrollIntoView({block:'start'})
 }
 findId('new').onclick=()=>{edit();form.scrollIntoView()}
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
 findId('reset').onclick=()=>{if(confirm('Bỏ toàn bộ thay đổi chưa đăng?')){localStorage.removeItem(key);location.reload()}}
 renderList()
 edit()
})()
