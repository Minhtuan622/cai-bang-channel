const entries = [
  ['fog','day','Một sáng nhiều sương','Xe máy đi giữa hai hàng cây trong sương','Đường thẳng tắp mà chẳng thấy cuối đường đâu. Mấy chiếc xe chạy thêm một đoạn nữa là lẫn vào sương.'],
  ['window','day','Cửa sổ trên tường','Nắng vàng hắt hình khung cửa lên bức tường xanh','Chỗ này có hai cái cửa sổ. Một cái ở ngoài khung hình, cái còn lại thì lát nữa sẽ biến mất.'],
  ['branch','sky','Trăng mắc cành','Trăng lưỡi liềm lọt giữa những nhánh cây','Có một mảnh trăng nhỏ nằm ngay chạc cây. Bạn thấy chưa?'],
  ['flower','nature','Vàng cả một góc','Hoa vàng nở dưới tán lá','Nắng rọi qua nhụy hoa, in một cái bóng bé xíu lên cánh.'],
  ['lamp','sky','Đèn chưa lên','Cột đèn và dây điện cắt ngang trời xanh','Một sợi dây ngang, một sợi dây chéo. Ở giữa là ngọn đèn chưa sáng.'],
  ['roof','day','Chiều trên mái tôn','Mái tôn dưới nền trời hồng nhạt','Sát mái nhà, trời vẫn còn hồng. Cao hơn một chút đã ngả sang tím.'],
  ['clouds','sky','Vệt hồng cuối ngày','Ánh chiều sau những đám mây tím','Dưới chân mây, mấy đốm đèn trắng đã sáng lên.'],
  ['road','sky','Mây trên đường về','Những đám mây sáng màu trên con đường có xe chạy','Đèn xe đã bật mà trên kia mây vẫn còn nắng.'],
  ['moon','sky','Nguyệt thực toàn phần','Mặt Trăng với một viền sáng mỏng bên phải trong đêm nguyệt thực toàn phần 03/03/2026','Đêm 3 tháng 3 năm 2026. Nhìn kỹ một chút, bạn vẫn thấy cả vành trăng tròn phía sau viền sáng mỏng ấy.'],
  ["stream", "nature", "Qua ghềnh đá", "Nước tung bọt trắng giữa những tảng đá lớn", "Nước vừa lách qua được khe đá thì vỡ ra trắng xóa. Nhìn tấm này lâu một chút, cứ như nghe thấy tiếng nước."],
  ["kitten", "day", "Ai ở trong đó?", "Mèo con nhìn qua những sợi dây đan chéo", "Chưa thấy mặt đã thấy hai cái tai."],
  ["tower", "sky", "Một vạch giữa trời", "Cột ăng-ten nhô lên giữa trời cam", "Ngày 7 tháng 3 năm 2026. Cuối chiều, cả hàng cây lẫn cột ăng-ten cùng thành một màu."],
  ["street", "day", "Dưới hàng cây", "Chiếc dù đỏ bên đường rợp bóng cây", "Cái dù đỏ chỉ che được một góc vỉa hè. Phần còn lại, hàng cây lo."],
  ["rainbow", "sky", "Sau cơn mưa", "Cầu vồng trên vườn cây dưới mảng trời xám", "Một chân cầu vồng khuất sau vườn cây. Chân còn lại ở đâu nhỉ?"],
  ["bamboo", "nature", "Tre bên mái tôn", "Nhánh tre rủ xuống bức tường có dây leo", "Ngọn tre sà xuống sát mái tôn. Dây leo phía dưới cũng vừa kịp bò lên."],
  ["water", "day", "Nghỉ một vòng", "Một người ngồi quay lưng ở thành hồ bơi", "Ngồi trên bờ, chân vẫn ngâm dưới nước. Chắc thêm một lát nữa mới muốn lên hẳn."],
  ["sun", "sky", "Mặt trời sau mây", "Một phần Mặt Trời đỏ rực lộ ra dưới đám mây đen", "Ngày 9 tháng 5 năm 2026. Mây che gần kín Mặt Trời, chỉ chừa lại một đường cong sáng rực."],
  ["leaf", "nature", "Chiếc lá chưa mở", "Búp lá non cuộn lại giữa những chiếc lá xanh", "Ngày 7 tháng 3 năm 2026. Chiếc lá ở giữa vẫn còn cuộn tròn."],
  ["streetlight", "day", "Lúc phố lên đèn", "Đèn đường chiếu lên tán cây và những mái nhà", "Ánh đèn hắt lên từng chiếc lá. Thế mà nhìn xuống dưới, cả gốc cây lại tối om."],
  ["bluesky", "sky", "Khoảng trời lọt thỏm", "Những nhánh tre và tán cây viền quanh mây trắng", "Chỉ cần ngước lên, mấy nhánh cây đã làm sẵn một cái khung."],
  ["building", "day", "Những ô cửa", "Nắng nghiêng trên tòa nhà màu trắng và gạch đỏ", "Mấy sợi dây điện cứ đi chéo qua từng ô cửa ngay ngắn."],
  ["dusk", "nature", "Tre lúc chạng vạng", "Bụi tre cạnh mái tôn trong ánh chiều xanh", "Vẫn là bụi tre bên mái tôn. Đến chiều tối, cả bức tường cũng chuyển sang màu xanh."],
  ["glow", "sky", "Khe nắng", "Nắng cam lọt qua một khe hở giữa tầng mây xám", "Ngày 9 tháng 5 năm 2026. Trên kia còn một khoảng nắng nhỏ, vừa đủ để thấy mây dày đến đâu."],
  ["ride", "day", "Giờ tan tầm", "Xe máy nối nhau trên đường dưới đám mây hồng", "Đường về đã tối. Riêng đám mây phía trước vẫn còn sáng."],
  ["yard", "nature", "Một góc sân", "Cây xanh vươn cao phía trên mái tôn và tường trắng", "Chen giữa những tán lá là mấy nhánh cây dài rủ xuống, gần chạm mái."],
  ["pink", "sky", "Mây viền hồng", "Đỉnh những tầng mây sẫm hắt ánh hồng", "Phía dưới chỉ còn một vệt cam sát đường chân trời. Phía trên, từng mép mây ửng hồng."],
  ["roots", "nature", "Dưới vòm lá", "Ánh sáng lọt giữa những chùm rễ buông xuống trong đêm", "Mấy sợi rễ đung đưa trước quầng sáng trông như một tấm rèm thưa."],
  ["wall", "nature", "Chồi trên tường cao", "Chồi non trên thân cây đã tỉa, bên kia là một nhánh tre", "Trên đầu cành cụt ngủn cũng có mấy chiếc lá mới."]
]
const details={
 "kitten": [
  "iPhone 16 · ƒ/1.6 · 1/5 s · ISO 250",
  "2026-01-04"
 ],
 "street": [
  "iPhone 16 · ƒ/1.6 · 1/1117 s · ISO 40",
  "2026-02-16"
 ],
 "flower": [
  "iPhone 16 · ƒ/1.6 · 1/4329 s · ISO 32",
  "2026-02-17"
 ],
 "roof": [
  "iPhone 16 · ƒ/1.6 · 1/57 s · ISO 160",
  "2026-02-17"
 ],
 "water": [
  "iPhone 16 · ƒ/1.6 · 1/1517 s · ISO 40",
  "2026-02-20"
 ],
 "branch": [
  "iPhone 16 · ƒ/1.6 · 1/18 s · ISO 400",
  "2026-02-21"
 ],
 "roots": [
  "iPhone 16 · ƒ/1.6 · 1/9 s · ISO 400",
  "2026-03-01"
 ],
 "moon": [
  "DSC-HX90V · ƒ/8 · 1/4 s · ISO 1600",
  "2026-03-03"
 ],
 "leaf": [
  "DSC-HX90V · ƒ/6.3 · 1/60 s · ISO 800",
  "2026-03-07"
 ],
 "tower": [
  "DSC-HX90V · ƒ/6.3 · 1/250 s · ISO 320",
  "2026-03-07"
 ],
 "bluesky": [
  "iPhone 16 · ƒ/1.6 · 1/388 s · ISO 32",
  "2026-03-29"
 ],
 "yard": [
  "iPhone 16 · ƒ/1.6 · 1/3279 s · ISO 50",
  "2026-05-02"
 ],
 "glow": [
  "DSC-HX90V · ƒ/5.6 · 1/200 s · ISO 100",
  "2026-05-09"
 ],
 "sun": [
  "DSC-HX90V · ƒ/6.4 · 1/320 s · ISO 80",
  "2026-05-09"
 ],
 "wall": [
  "iPhone 16 · ƒ/1.6 · 1/10101 s · ISO 50",
  "2026-05-17"
 ],
 "clouds": [
  "DSC-HX90V · ƒ/5.6 · 1/60 s · ISO 800",
  "2026-05-24"
 ],
 "pink": [
  "DSC-HX90V · ƒ/5 · 1/100 s · ISO 800",
  "2026-05-24"
 ],
 "bamboo": [
  "iPhone 16 · ƒ/1.6 · 12667/39584376 s · ISO 50",
  "2026-06-15"
 ],
 "lamp": [
  "iPhone 16 · ƒ/1.6 · 1/14493 s · ISO 50",
  "2026-06-15"
 ],
 "dusk": [
  "iPhone 16 · ƒ/1.6 · 1/10 s · ISO 1600",
  "2026-06-29"
 ],
 "road": [
  "iPhone 16 · ƒ/1.6 · 1/231 s · ISO 32",
  "2026-08-22"
 ],
 "rainbow": [
  "iPhone 16 · ƒ/1.6 · 1/2012 s · ISO 32",
  "2026-08-22"
 ],
 "ride": [
  "iPhone 16 · ƒ/1.6 · 1/641 s · ISO 32",
  "2026-08-22"
 ],
 "window": [
  "iPhone 16 · ƒ/1.6 · 1/60 s · ISO 50",
  "2026-08-27"
 ],
 "building": [
  "iPhone 16 · ƒ/1.6 · 1/4065 s · ISO 40",
  "2026-09-13"
 ],
 "fog": [
  "iPhone 16 · ƒ/1.6 · 1/182 s · ISO 40",
  "2026-10-19"
 ],
 "streetlight": [
  "iPhone 16 · ƒ/1.6 · 1/5 s · ISO 320",
  "2026-10-25"
 ],
 "stream": [
  "",
  ""
 ]
}
for(const photo of entries)photo.push(...details[photo[0]])
const $ = s => document.querySelector(s)
const grid = $('.grid'), more = $('#more'), dialog = $('#photo-viewer')
const tabs = document.querySelectorAll('[data-filter]')
let items=entries, viewing=entries, index=0, expanded=false
const firstPage=6
const journalPhotoLabels={day:'Đời thường',sky:'Bầu trời',nature:'Cây cỏ & nước'}
let journalPhotoRecords=[],journalPhotoDisplayed=null
function journalPhotoContext(entry,records=[]){
  const category=journalPhotoLabels[entry[1]]||''
  const match=typeof entry[6]==='string'&&/^(\d{4})-(\d{2})-(\d{2})$/.exec(entry[6])
  const date=match?`${match[3]}/${match[2]}/${match[1]}`:''
  const camera=typeof entry[5]==='string'?entry[5].trim():''
  const caption=typeof entry[4]==='string'?entry[4].trim():''
  const related=records.filter(record=>record?.type==='post'&&record.photo===entry[0]&&typeof record.id==='string'&&record.id&&typeof record.title==='string'&&record.title.trim())
  return {category,date,camera,caption,related}
}
// Only the journal page exposes editorial context. Other album dialogs stay unchanged.
function renderJournalPhotoContext(entry){
  const meta=$('#photo-context-meta'), related=$('#photo-context-related'), info=$('#camera')
  if(!meta||!related)return
  const context=journalPhotoContext(entry,journalPhotoRecords)
  meta.replaceChildren()
  for(const value of [context.category,context.date&&'Ngày chụp: '+context.date].filter(Boolean))node('span',meta,value)
  meta.hidden=!meta.children.length
  info.textContent=context.camera?'Thiết bị: '+context.camera:''
  if(entry[7])videoLink(info,entry[7].video)
  if(entry[7]?.series)node('a',info,'Cùng câu chuyện →','quiet').href='hau-truong.html?nhom='+encodeURIComponent(entry[7].series)
  if(entry[7]?.type==='post'&&!context.related.some(record=>record.id===entry[7].id))node('a',info,'Đọc ký sự →','quiet').href='bai-viet.html?id='+encodeURIComponent(entry[7].id)
  info.hidden=!info.textContent.trim()
  related.replaceChildren()
  for(const record of context.related){
    const li=node('li',related)
    node('a',li,'Đọc ký sự: '+record.title+' →','quiet').href='bai-viet.html?id='+encodeURIComponent(record.id)
  }
  related.hidden=!related.children.length
}
if(grid)catalog.then(data=>{
  if(!Array.isArray(data))return
  journalPhotoRecords=data
  if(dialog.open&&journalPhotoDisplayed)renderJournalPhotoContext(journalPhotoDisplayed)
}).catch(()=>{/* The original photo and known context are still available offline. */})
const collections={
  travel:{
    name:'Du lịch',
    pages:[
      ['street','Anh em nhất trí đi đường nhỏ. Bên kia đường có bóng cây. Bên này có cái dù đỏ. Quán nước thì chưa thấy đâu.'],
      ['fog','Gặp sương, tầm mắt ngắn lại. Đường thu vào vừa bằng khoảng cách từ mình tới chiếc xe chạy phía trước.'],
      ['stream','Đến khúc này thì cứ men theo tiếng nước. Chưa thấy dòng suối đâu đã nghe tiếng nước đập vào đá rồi.'],
      ['rainbow','Mưa tạnh. Đang mải tìm đầu kia của cầu vồng thì màu đã nhạt đi một chút.'],
      ['ride','Đường về cũng là một phần của chuyến đi. Mấy chiếc xe đã bật đèn, trên cao vẫn còn nguyên một đám mây đầy nắng.']
    ]
  },
  daily:{
    name:'Đời thường',
    pages:[
      ['window','Cái cửa sổ thật nằm ngoài khung hình. Cái trong ảnh thì ngày nào có nắng mới hiện ra.'],
      ['kitten','Cao thủ lộ diện rồi nhé. Chẳng biết ai đang rình ai, chứ lúc đưa máy lên đã thấy hai con mắt này ngó lại.'],
      ['yard','Sau mái tôn là một khoảng xanh. Ngồi trong nhà cũng biết ngoài trời có gió hay không, cứ nhìn mấy ngọn cây là rõ.'],
      ['bamboo','Đây là góc sân lúc còn sáng. Nhớ để ý màu tường sau bụi tre nhé.'],
      ['dusk','Cũng bức tường ấy, cũng mái tôn và bụi tre ấy. Giữa hai tấm hình, trời đã kịp nhuộm xanh cả góc sân.']
    ]
  },
  thoughts:{
    name:'Tâm sự',
    pages:[
      ['clouds','Có những việc cứ hẹn đến khi rảnh mới làm. Rồi đến hôm rảnh thật, lại ngồi nghĩ xem nên bắt đầu từ đâu.'],
      ['lamp','Ví dụ như tập chụp ảnh. Định bụng đợi đi đâu xa mới mang máy theo. Còn cây đèn ngay trước mặt thì ngày nào cũng đi ngang.'],
      ['roof','Nếu hôm nay chỉ chụp được một góc mái nhà, bạn có giữ tấm hình đó không?'],
      ['pink','Chúng mình sẽ giữ. Có khi ngày mai lại đứng đúng chỗ cũ, chờ xem màu trời có khác hôm nay.'],
      ['wall','Như cái chồi bé xíu trên cành cây này. Có những thay đổi phải quay lại vài lần mới thấy. Bạn muốn thử việc gì trước?']
    ]
  }
}
let chapter=null
// Draw without replacement so every photograph gets a turn.
const bag=[]
let drawn=null
function draw(){
  if(!bag.length){
    bag.push(...entries)
    for(let i=bag.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1))
      ;[bag[i],bag[j]]=[bag[j],bag[i]]
    }
    if(bag[bag.length-1]===drawn) bag.unshift(bag.pop())
  }
  chapter=null
  drawn=bag.pop()
  viewing=[drawn]
  show(0)
}
if ($('#draw')) $('#draw').onclick=draw
$('#redraw').onclick=draw

document.querySelectorAll('[data-album]').forEach(button=>{
  button.onclick=()=>{
    chapter=collections[button.dataset.album]
    viewing=chapter.pages.map(([key])=>entries.find(entry=>entry[0]===key))
    show(0)
  }
})
function setImage(img,entry,small=false) {
  img.decoding='async'
  img.src=small?thumbnail(entry[0]):photoURL(entry[0])
  img.alt=entry[3]
  img.dataset.photo=entry[0].startsWith('data:')?'uploaded':entry[0]
}
// Show the existing preview while the original is decoded. Ignore stale loads.
let imageRequest=0
function displayPhoto(entry){
  const request=++imageRequest
  const target=$('#photo-viewer figure img')
  const url=photoURL(entry[0])
  if(url===thumbnail(entry[0])){
    setImage(target,entry)
    return
  }
  setImage(target,entry,true)
  const original=new Image()
  original.fetchPriority='high'
  original.src=url
  original.decode().then(()=>{
    if(request===imageRequest && dialog.open) target.src=url
  }).catch(()=>{/* Keep the preview if the network drops. */})
}
function show(i){
  const one=viewing.length===1
  $('#redraw').hidden=!one||Boolean(grid)
  $('#prev').hidden=$('#next').hidden=$('output').hidden=one
  index=(i+viewing.length)%viewing.length
  const entry=viewing[index]
  if(document.getElementById('nhat-ky'))window.bangAward?.('photo')
  displayPhoto(entry)
  const info=$('#camera')
  if(grid){journalPhotoDisplayed=entry;renderJournalPhotoContext(entry)}
  else{
    info.textContent=[entry[5],entry[6]].filter(Boolean).join(' · ')
    if(entry[7])videoLink(info,entry[7].video)
    if(entry[7]?.series)node('a',info,'Cùng câu chuyện →','quiet').href='hau-truong.html?nhom='+encodeURIComponent(entry[7].series)
    if(entry[7]?.type==='post')node('a',info,'Đọc ký sự →','quiet').href='bai-viet.html?id='+encodeURIComponent(entry[7].id)
  }
  $('#photo-viewer h3').textContent=entry[2]
  $('#chapter-name').textContent=one&&!grid?'Rút từ tay nải':chapter?.name||''
  $('#photo-viewer figcaption p').textContent=chapter?chapter.pages[index][1]:entry[4]
  $('output').textContent=(index+1)+' / '+viewing.length
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop=0
}
function render(){
  grid.replaceChildren()
  items.slice(0,expanded?items.length:firstPage).forEach((entry,i)=>{
    const b=document.createElement('button')
    b.setAttribute('aria-haspopup','dialog')
    const pic=new Image()
    pic.loading=i<3?'eager':'lazy'
    setImage(pic,entry,true)
    const title=document.createElement('strong')
    title.textContent=entry[2]
    b.append(pic,title)
    const context=journalPhotoContext(entry)
    const meta=[context.category,context.date].filter(Boolean).join(' · ')
    if(meta)node('span',b,meta,'journal-photo-meta')
    if(context.caption)node('span',b,context.caption,'journal-photo-caption')
    b.onclick=()=>{chapter=null; viewing=items.slice(); show(i)}
    grid.append(b)
  })
  more.hidden=items.length<=firstPage
  more.textContent=expanded?'Thu gọn':'Xem tất cả '+items.length+' ảnh'
  more.setAttribute('aria-expanded',String(expanded))
}
tabs.forEach(t=>t.onclick=()=>{
  const filter=t.dataset.filter
  items=entries.filter(e=>filter==='all'||e[1]===filter)
  tabs.forEach(btn=>btn.setAttribute('aria-pressed',String(btn===t)))
  expanded=filter!=='all'
  render()
})
if (more) more.onclick=()=>{
  expanded=!expanded
  render()
  if(expanded)grid.children[firstPage].focus()
  else $('#nhat-ky').scrollIntoView()
}
$('.close').onclick=()=>dialog.close()
$('#prev').onclick=()=>show(index-1)
$('#next').onclick=()=>show(index+1)
dialog.onkeydown=e=>{
  if(viewing.length===1) return
  if(e.key==='ArrowLeft')show(index-1)
  if(e.key==='ArrowRight')show(index+1)
}
dialog.onclick=e=>{
  if(e.target!==dialog)return
  const r=dialog.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) dialog.close()
}
let start
$('#photo-viewer figure img').ontouchstart=e=>{start=e.touches.length===1?e.touches[0].clientX:null}
$('#photo-viewer figure img').ontouchend=e=>{
  const d=e.changedTouches[0].clientX-start
  if(viewing.length>1 && start!==null && Math.abs(d)>60)show(index+(d<0?1:-1))
  start=null
}
if (grid) render()

const viewer=$('#photo-viewer')
const full=$('#full')
function labelFull(){
 full.textContent=document.fullscreenElement||viewer.classList.contains('wide')?'Thu nhỏ':'Toàn màn hình'
}
full.onclick=async()=>{
 if(document.fullscreenElement)await document.exitFullscreen()
 else if(viewer.classList.contains('wide'))viewer.classList.remove('wide')
 else{
  viewer.classList.add('wide')
  try{await document.documentElement.requestFullscreen()}catch{/* Keep viewport mode on mobile. */}
 }
 labelFull()
}
document.addEventListener('fullscreenchange',()=>{
 if(!document.fullscreenElement)viewer.classList.remove('wide')
 labelFull()
})
viewer.onclose=()=>{
 imageRequest++
 if(document.fullscreenElement&&viewer.classList.contains('wide'))document.exitFullscreen()
 viewer.classList.remove('wide')
 labelFull()
}
