// Tư liệu hội làng và một ghi chú tự nguyện, tách khỏi trạng thái ván chơi.
const hoiAn={
 label:'Trung tâm Quản lý Bảo tồn Di sản Văn hóa Hội An · Tết Bính Thân 2016',
 url:'https://hoianheritage.danang.gov.vn/vi/news/Tin-tuc-su-kien/hoat-dong-tro-choi-dan-gian-tre-em-trong-dip-tet-nguyen-dan-binh-than-2016-537.html'
}
const baoTang={
 label:'Bảo tàng Lịch sử Quốc gia · Chương trình Vui xuân Tân Mão 2011',
 url:'https://baotanglichsu.vn/VI/Articles/3091/7598/ron-rang-cac-hoat-dong-vui-xuan-tai-bao-tang-dan-toc-hoc-viet-nam.html'
}
export const heritage=Object.freeze({
 'co-tuong':{
  name:'Cờ tướng', object:'Quân cờ trên sân đình', place:'Hà Nội · Hội cờ Chùa Vua',
  fact:'Trong hội cờ Chùa Vua, ngoài bàn cờ nhỏ dành cho kỳ thủ, ván cờ có thể được tái hiện bằng thẻ cờ hoặc bằng 32 người đứng trên sân làm quân cờ.',
  distinction:'Đây là một cách tổ chức hội cờ được ghi nhận tại Việt Nam; không phải khẳng định về nơi cờ tướng ra đời. Bàn của Cái Bang là cờ bàn.',
  prompt:'Bạn có nhớ ai đã dạy mình nước cờ đầu tiên, hay âm thanh của một quân cờ khi đặt xuống bàn?',
  sources:[{label:'Cục Thể dục thể thao · Hội cờ Chùa Vua, 2019',url:'https://tdtt.gov.vn/the-thao-trong-nuoc/id/23640/thi-dau-co-nguoi-net-van-hoa-doc-dao-tai-le-hoi-chua-vua'}]
 },
 'co-ganh':{
  name:'Cờ gánh', object:'Hai mặt quân cờ', place:'Hội An · Tết Bính Thân',
  fact:'Trong kế hoạch vui Tết 2016 tại vườn tượng An Hội, cờ gánh là một trong những trò dành cho trẻ em. Tư liệu của Trường Mầm non Thủy Tiên mô tả bàn vuông 16 ô nhỏ và quân có hai mặt phân biệt: quân bị gánh, bị vây sẽ đổi bên.',
  distinction:'Ghi nhận Hội An cho thấy trò chơi được gìn giữ ở xứ Quảng. Tư liệu này không đủ để xác định ai sáng tạo ra cờ gánh hay nơi ra đời đầu tiên.',
  prompt:'Nếu từng chơi, bạn đã dùng quân gì — vỏ sò, sỏi hay một vật khác? Bạn thường ngồi ở đâu?',
  sources:[hoiAn,{label:'Trường Mầm non Thủy Tiên · Cách chơi cờ gánh',url:'https://mnthuytiencuchi.hcm.edu.vn/tro-choi-dan-gian/tro-choi-co-ganh/ctmb/44910/349193'}]
 },
 'o-an-quan':{
  name:'Ô ăn quan', object:'Viên sỏi và ô quan', place:'Việt Nam · Một dị bản được ghi lại',
  fact:'Cục Du lịch Quốc gia Việt Nam mô tả bàn gồm hai hàng, mỗi hàng năm ô dân, cùng hai ô quan ở đầu bàn. Tư liệu này tính viên quan lớn bằng mười viên sỏi.',
  distinction:'Ở Hội làng Cái Bang, một quan được tính bằng năm dân theo luật đang hiển thị trên bàn. Hai cách tính không phải là một; ngày nay có thể gặp những luật chơi khác nhau.',
  prompt:'Bạn nhớ bàn ô ăn quan được kẻ bằng phấn, bằng que trên đất, hay trên một mặt gỗ? Viên quan của bạn trông thế nào?',
  sources:[{label:'Cục Du lịch Quốc gia Việt Nam · Ô ăn quan',url:'https://vietnamtourism.vn/index.php/about/items/2295'}]
 },
 'bau-cua':{
  name:'Bầu cua', object:'Những hình con vật trên chiếu', place:'Hội An · Ngày Tết',
  fact:'Trung tâm bảo tồn di sản Hội An từng đưa trò mang tên bầu cua tôm cá vào kế hoạch sinh hoạt dân gian dịp Tết 2016 tại vườn tượng An Hội.',
  distinction:'Tên gọi và hình tượng có thể khác giữa những nơi chơi. Tư liệu sự kiện không xác lập nguồn gốc đầu tiên. Hội làng Cái Bang chỉ có điểm ảo trong trò, không đổi tiền hay nhận thưởng.',
  prompt:'Khi nghĩ về ngày Tết, bạn nhớ những hình vẽ, màu giấy hay không gian sinh hoạt nào nhất?',
  sources:[hoiAn]
 },
 'danh-dao':{
  name:'Đánh đáo', object:'Đồng đáo trên sân đất', place:'Hà Nội · Vui xuân Tân Mão',
  fact:'Chương trình Vui xuân Tân Mão 2011 ở Bảo tàng Dân tộc học Việt Nam giới thiệu các hình thức gọi là đáo mẹt, đáo cọc và đáo đĩa, bên cạnh nhiều trò dân gian khác.',
  distinction:'Đây là những tên biến thể được ghi nhận tại một chương trình bảo tàng. Sân Cái Bang mô phỏng lối đánh thu xu; không đại diện cho luật của tất cả biến thể, cũng không xác định được nơi đánh đáo ra đời.',
  prompt:'Bạn từng thấy sân chơi được vạch thế nào, và người chơi dùng vật gì làm đáo?',
  sources:[baoTang]
 },
 'nem-con':{
  name:'Ném còn', object:'Quả còn nhiều múi vải', place:'Cao Bằng · Hội xuân Tày, Nùng',
  fact:'Theo nghiên cứu về mùa xuân ở Cao Bằng, đồng bào Tày, Nùng dùng những hạt nhồi trong quả còn gửi gắm mong ước no đủ. Bảo tàng Lâm Đồng còn giới thiệu cả cách ném qua vòng cao và lối tung bắt giữa người chơi.',
  distinction:'Ý nghĩa của màu vải, hạt và cuộc ném phụ thuộc cộng đồng và lễ hội. Sân Cái Bang chọn phần chơi ném qua vòng, không mô phỏng nghi lễ và không suy rộng một phong tục cho mọi nơi.',
  prompt:'Bạn đã từng nhìn thấy một quả còn, hay một trò ném qua vòng ở hội xuân? Điều gì còn đọng lại trong trí nhớ?',
  sources:[{label:'Viện Dân tộc học và Tôn giáo học · Mùa xuân của người Tày, Nùng ở Cao Bằng',url:'https://iars.vass.gov.vn/tin-khoa-hoc/mua-xuan-cua-nguoi-tay-nung-o-vung-bien-gioi-tinh-cao-bang-561348'},{label:'Bảo tàng Lâm Đồng · Giới thiệu trò chơi dân gian',url:'https://baotanglamdong.com.vn/about/gioi-thieu-mot-so-tro-choi-dan-gian'}]
 }
})
export const noteLimit=400
const storageKey=id=>Object.hasOwn(heritage,id)?'cb-ky-uc-v1:'+id:null
const valid=text=>typeof text==='string'&&text.length<=noteLimit&&text.trim().length>0
export function memoryStore(getStorage){
 const snapshot=id=>{
  const key=storageKey(id)
  if(!key)return {ok:false,text:'',raw:undefined}
  try{
   const raw=getStorage().getItem(key)
   if(raw===null)return {ok:true,text:'',raw}
   return valid(raw)?{ok:true,text:raw,raw}:{ok:false,text:'',raw}
  }catch{return {ok:false,text:'',raw:undefined}}
 }
 // Compare the exact observed note before a write, then verify the result.
 // localStorage has no cross-tab atomic compare-and-write operation.
 const commit=(id,expected,value)=>{
  const key=storageKey(id)
  if(!key||(value!==null&&!valid(value)))return 'invalid'
  if(expected===undefined)return 'unavailable'
  try{
   const storage=getStorage()
   if(storage.getItem(key)!==expected)return 'conflict'
   if(value===null)storage.removeItem(key)
   else storage.setItem(key,value.trim())
   return storage.getItem(key)===(value===null?null:value.trim())?'ok':'unavailable'
  }catch{return 'unavailable'}
 }
 return {snapshot,commit}
}
export function mountHeritage(root){
 const id=root?.dataset.san
 const card=Object.hasOwn(heritage,id)?heritage[id]:null
 const dialog=root?.querySelector('.chuyen-hoi.co-chu-hoi')
 if(!card||!dialog||dialog.querySelector('.ky-uc'))return false
 const doc=root.ownerDocument,win=doc.defaultView
 const make=(tag,text='',cls='')=>{
  const node=doc.createElement(tag)
  if(text)node.textContent=text
  if(cls)node.className=cls
  return node
 }
 const section=make('section','','ky-uc')
 section.setAttribute('aria-labelledby','ky-uc-title')
 const flag=make('p','Tư liệu văn hóa · '+card.place,'ky-uc-nhan')
 const heading=make('h3',card.object,'ky-uc-tieu-de')
 heading.id='ky-uc-title'
 const fact=make('p',card.fact)
 const distinction=make('p',card.distinction,'ky-uc-ghichu')
 const list=make('ul','','ky-uc-nguon')
 list.setAttribute('aria-label','Nguồn tư liệu')
 for(const {label,url} of card.sources){
  const li=make('li'),link=make('a',label+' ↗')
  link.href=url
  link.target='_blank'
  link.rel='noopener noreferrer'
  link.setAttribute('aria-label',label+' (mở thẻ mới)')
  li.append(link);list.append(li)
 }
 section.append(flag,heading,fact,distinction,list)
 const details=make('details','','ky-uc-nho')
 const summary=make('summary','Ký ức tuổi thơ · Viết lại điều bạn nhớ')
 const prompt=make('p',card.prompt,'ky-uc-hoi')
 const privacy=make('p','Không cần ghi tên hay thông tin riêng tư của bất kỳ ai. Mỗi trò có một ghi chú, chỉ lưu trong trình duyệt này. Không gửi hoặc đăng lên trang.','ky-uc-rieng')
 privacy.id='ky-uc-rieng'
 const label=make('label','Ghi chú của bạn')
 label.htmlFor='ky-uc-note'
 const input=make('textarea')
 input.id='ky-uc-note'
 input.rows=4
 input.maxLength=noteLimit
 input.autocomplete='off'
 input.setAttribute('aria-describedby','ky-uc-rieng ky-uc-count')
 const count=make('p','0 / '+noteLimit,'ky-uc-count')
 count.id='ky-uc-count'
 const controls=make('div','','ky-uc-actions')
 const button=text=>{const b=make('button',text);b.type='button';return b}
 const save=button('Lưu trên máy'),copy=button('Chép nội dung'),erase=button('Xóa ghi chú')
 controls.append(save,copy,erase)
 const status=make('p','','ky-uc-status')
 status.setAttribute('role','status')
 details.append(summary,prompt,privacy,label,input,count,controls,status)
 section.append(details)
 // Bên dưới lời nhắc nhân vật, không che mặt chơi hay tạo hộp thoại mới.
 const story=dialog.querySelector('.chu-hoi-tich')
 if(story)story.before(section)
 else dialog.append(section)

 const store=memoryStore(()=>win.localStorage)
 const initial=store.snapshot(id)
 let saved=initial.text,observedRaw=initial.raw,confirmErase=false,unreadable=!initial.ok
 input.value=saved
 if(!initial.ok)status.textContent='Không đọc được ghi chú đã lưu; bạn vẫn có thể chép nội dung đã nhập.'
 function cancelErase(){
  confirmErase=false
  erase.textContent='Xóa ghi chú'
 }
 function refresh(){
  count.textContent=input.value.length+' / '+noteLimit
  save.disabled=!valid(input.value)||input.value.trim()===saved
  copy.disabled=!valid(input.value)
  erase.disabled=!input.value&&!saved&&!unreadable
 }
 input.addEventListener('input',()=>{
  cancelErase()
  status.textContent=input.value.trim()===saved?'':'Chưa lưu thay đổi.'
  refresh()
 })
 save.addEventListener('click',()=>{
  cancelErase()
  const result=store.commit(id,observedRaw,input.value)
  if(result==='ok'){
   saved=input.value.trim();observedRaw=saved
   unreadable=false
   input.value=saved
   status.textContent='Đã lưu riêng trên trình duyệt này.'
  }else status.textContent=result==='conflict'?'Ghi chú đã thay đổi ở tab khác. Bản đang nhập vẫn còn; hãy chép lại trước khi tải lại trang.':'Không lưu được. Hãy chép nội dung nếu muốn giữ lại.'
  refresh()
 })
 copy.addEventListener('click',async()=>{
  cancelErase()
  if(!valid(input.value))return
  try{
   await win.navigator.clipboard.writeText(input.value.trim())
   status.textContent='Đã chép ghi chú. Bạn tự chọn có chia sẻ hay không.'
  }catch{
   input.focus();input.select()
   status.textContent='Đã chọn nội dung. Dùng lệnh Sao chép trên thiết bị của bạn.'
  }
 })
 erase.addEventListener('click',()=>{
  if(!confirmErase){
   confirmErase=true
   erase.textContent='Xác nhận xóa'
   status.textContent='Chọn “Xác nhận xóa” để bỏ ghi chú này. Thao tác khác sẽ hủy yêu cầu.'
   return
  }
  cancelErase()
  const result=store.commit(id,observedRaw,null)
  if(result==='ok'){
   input.value='';saved='';observedRaw=null;unreadable=false
   status.textContent='Đã xóa ghi chú của trò này.'
  }else status.textContent=result==='conflict'?'Ghi chú đã thay đổi ở tab khác. Chưa xóa bản nào; hãy chép nội dung đang nhập trước khi tải lại trang.':'Không xóa được ghi chú đã lưu; nội dung được giữ nguyên.'
  refresh()
 })
 const abandonErase=()=>{
  if(confirmErase){cancelErase();status.textContent=input.value.trim()===saved?'':'Chưa lưu thay đổi.'}
 }
 details.addEventListener('toggle',()=>{if(!details.open)abandonErase()})
 dialog.addEventListener('close',abandonErase)
 refresh()
 return true
}
