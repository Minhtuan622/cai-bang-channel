import {mountHeritage} from './ky-uc-tuoi-tho.js'
// Sáu người chủ hội hư cấu. Chỉ đọc thông báo đang hiện trên bàn chơi.
export const hosts=Object.freeze({
 'co-tuong':{name:'Ông đồ Lâm',place:'Sân đình',seal:'棋',welcome:'Mời khách ngồi. Trà còn ấm, bàn cờ còn rộng. Đi một nước thong thả cũng là thú vui.'},
 'co-ganh':{name:'Bác Dậu',place:'Bến nước',seal:'石',welcome:'Ngồi lên đây nào! Bên bờ nước, bác đã dọn một phiến đá vừa đủ cho hai người đấu trí.'},
 'o-an-quan':{name:'Chị Mận',place:'Gốc đa',seal:'豆',welcome:'Nào, ngồi xuống với chị. Rải từng viên sỏi cho đều, nghe tiếng lách cách cũng vui như được điểm.'},
 'bau-cua':{name:'Cô Liễu',place:'Quán hội',seal:'福',welcome:'Ghé chiếu chơi vui thôi nhé, khách ơi. Ở quán này chỉ có điểm trong trò chơi, không có tiền hay phần thưởng quy đổi.'},
 'danh-dao':{name:'Anh Tí',place:'Sân đất',seal:'土',welcome:'Đứng sau vạch cùng anh nhé. Đừng vội, nhìn kỹ sân đất và mấy đồng xu rồi hẵng đánh.'},
 'nem-con':{name:'Chị Nếp',place:'Cổng làng',seal:'風',welcome:'Ngẩng đầu lên xem, vòng còn đang đợi kia. Chị sẽ nhắc hướng gió, còn đường ném là do em chọn.'}
})
const done=text=>/thắng|Hòa|Đã phá thế/.test(text)
export function hostLine(id,{status='',hint='',result='',weather='',busy=false}={}){
 switch(id){
  case 'co-tuong':
   if(status.startsWith('Xem lại'))return 'Khách đang xem lại thế cờ. Thử nhìn một lượt xem quân nào được bảo vệ và đường nào đang bỏ ngỏ.'
   if(done(status))return 'Ván đã khép rồi. Hãy tìm một nước khiến mình hài lòng, hoặc một nước muốn làm khác ở lần sau.'
   if(status.includes('Máy đang tính'))return 'Đợi đối thủ đi xong đã. Trong lúc chờ, cứ nhìn xem quanh tướng mình có đường nào hở.'
   if(status.includes('Bị chiếu'))return 'Tướng đang bị chiếu. Hãy chọn một nước hợp lệ đưa tướng ra khỏi thế bị chiếu trước khi tính chuyện khác.'
   if(status.includes('Chiếu bí trong một nước'))return 'Bài này chỉ cần một nước. Thử hình dung những ô thoát của tướng đối phương trước khi chọn quân.'
   if(hint.includes('nước đi'))return 'Đã chọn quân rồi đấy. Trước khi đặt quân xuống, thử nhìn cả điểm đến lẫn đường đối phương có thể đáp lại.'
   return 'Bắt quân chưa chắc đã hay. Xem đường đi của xe, pháo và mã, đồng thời giữ đường giữa hai tướng không bị bỏ trống.'
  case 'co-ganh':
   if(status.startsWith('Xem lại'))return 'Xem lại từng nước nhé. Chú ý những lần quân đổi màu vì gánh hoặc bị vây.'
   if(done(status))return 'Xong một ván! Bác thường xem lại lúc đội quân đổi màu nhiều nhất để học cho lượt sau.'
   if(status.includes('Máy đang tính'))return 'Đợi bên kia đi xong nào. Nhìn thử những quân của mình còn đường ra không.'
   if(hint.includes('Bẫy mở'))return 'Bẫy mở rồi! Theo luật ván này, phải đi vào điểm có vòng son để gánh; đừng tìm một điểm khác.'
   if(hint.startsWith('Đi từ '))return 'Chọn điểm hợp lệ rồi. Xem có hai quân bên kia kẹp hai phía điểm đến không, hoặc nhóm nào sẽ hết đường ra.'
   return 'Đi một quân mà đổi được cả đôi thì vui lắm. Trước khi đi, cũng đừng để nhóm quân mình hết đường ra.'
  case 'o-an-quan':
   if(done(status))return 'Hai nhà quan đã sạch quân, ván này khép lại rồi. Chị mong em nhớ được một cách đếm sỏi hay.'
   if(status.includes('Rải quân về bên nào?'))return 'Đã nhấc một ô rồi. Thử đếm trước từng sỏi theo cả hai hướng; ô trống ngay sau nước rải có thể báo một cơ ăn quân.'
   if(/Máy · Đang chọn ô|· (Đang rải|Rải|Ăn|Nhấc)/.test(status))return 'Chờ lượt rải xong đã nhé. Theo dõi từng ô mà sỏi ghé qua để biết vì sao lượt còn tiếp hoặc dừng lại.'
   return 'Chọn ô dân thuộc hàng đang đến lượt. Trước khi chọn hướng, nhìn xem các ô trống và hai ô quan nằm ở đâu.'
  case 'bau-cua':
   if(result.includes('Đang lắc'))return 'Hột đang lắc, mình cứ đợi nhé. Cô chẳng biết trước hình nào sẽ hiện ra.'
   if(result.includes('Hết điểm'))return 'Hết điểm thì mình dừng nghỉ cũng được. Chỉ là điểm vui trong trò chơi, không cần gỡ lại hay đổi thành tiền.'
   if(/Thêm \d+ điểm|Mất \d+ điểm|Hòa điểm/.test(result))return 'Kết quả vừa rồi chỉ thuộc lần lắc ấy. Lần tới vẫn là ngẫu nhiên, không có hình nào được định sẵn hay cần phải gỡ điểm.'
   if(result.startsWith('Đã đặt'))return 'Nhìn các hình đã chọn nhé. Em có thể rút hoặc bỏ hết lựa chọn trước khi lắc; đây chỉ là điểm vui.'
   return 'Sáu hình đều là hình vui ngày hội. Mỗi lần lắc là ngẫu nhiên, không có cách đoán chắc; chơi hay nghỉ đều được.'
  case 'danh-dao':
   if(status==='Hết ván')return 'Hết lượt rồi! Dù còn xu trên sân hay đã thu hết, anh mời em ngắm lại đường đánh nào mình thấy vừa tay nhất.'
   if(busy)return 'Đáo còn đang chạy. Đợi nó dừng xem đường nào đã chạm xu trước nhé!'
   if(result.includes('Trượt rồi'))return 'Trượt cũng không sao. Nhìn đường chấm so với đồng xu gần nhất, rồi thử sửa hướng hoặc lực từng chút.'
   if(result.includes('Thu được'))return 'Khá lắm! Nếu hai xu còn lại nằm gần cùng một đường, thử ngắm qua xu gần và để thêm chút lực cho xu xa.'
   return 'Nhìn đường chấm từ sau vạch. Hướng và lực quyết định đáo đi tới đâu; xu gần có thể làm đáo chậm lại.'
  case 'nem-con':
   if(status==='Hết ván')return 'Hết lượt ném rồi! Em thử nhớ lại lúc gió đổi chiều mình đã ngắm như thế nào nhé.'
   if(busy)return 'Quả còn đang bay. Đợi hết đường ném rồi ta lại xem gió.'
   if(weather.includes('→'))return 'Gió thổi sang phải ở lượt này. Đặt tâm ngắm chếch trái so với giữa vòng, dựa vào độ lệch gió đang ghi trên bảng.'
   if(weather.includes('←'))return 'Gió thổi sang trái ở lượt này. Đặt tâm ngắm chếch phải so với giữa vòng, dựa vào độ lệch gió đang ghi trên bảng.'
   if(weather==='Lặng gió')return 'Lượt này lặng gió. Thử đặt tâm ngắm đúng giữa vòng, chỉnh lực để tâm lên đúng độ cao.'
   return 'Nhìn hướng gió và vòng trên cột trước khi ném. Tâm ngắm cao hơn khi lực tăng.'
  default:return ''
 }
}
export function currentView(root,id){
 const read=selector=>root.querySelector(selector)?.textContent?.trim()||''
 const chess=id==='co-tuong'||id==='co-ganh'
 return {
  status:read(chess?'#bao':'#luot'),
  hint:read('#goi-y'),
  result:read('#tin'),
  weather:read('#phong'),
  busy:Boolean(root.querySelector('#choi')?.disabled)
 }
}
export function enhanceHost(root){
 const id=root?.dataset.san
 const host=hosts[id]
 if(!host)return false
 // Giữ đúng nút và hộp thoại có sẵn của ban-hoi.js, không tạo hộp thoại thứ hai.
 const story=root.querySelector('.chuyen-hoi')
 const open=root.querySelector('.tien-ich-hoi button[aria-haspopup="dialog"]')
 const title=story?.querySelector('h2')
 const original=story?.querySelectorAll('p')
 const heading=story?.querySelector('h3')
 if(!story||!open||!title||!heading||original.length!==2||story.classList.contains('co-chu-hoi'))return false
 const make=(tag,text,cls)=>{
  const el=root.ownerDocument.createElement(tag)
  if(text)el.textContent=text
  if(cls)el.className=cls
  return el
 }
 story.classList.add('co-chu-hoi')
 open.textContent='Gặp '+host.name
 open.setAttribute('aria-label','Gặp '+host.name+' · Chuyện xưa và mẹo chơi')
 const place=make('p',host.place+' · Nhân vật hư cấu','chu-hoi-noi')
 const seal=make('span',host.seal,'chu-hoi-an')
 seal.setAttribute('aria-hidden','true')
 title.textContent=host.name
 title.before(place,seal)
 const welcome=make('p',host.welcome,'chu-hoi-chao')
 const tip=make('section','','chu-hoi-goi-y')
 const tipTitle=make('h3','Lời nhắc theo ván')
 const line=make('p')
 tip.append(tipTitle,line)
 title.after(welcome,tip)
 const notes=make('details','','chu-hoi-tich')
 const summary=make('summary','Chuyện xưa và mẹo chơi')
 const cultural=make('h3','Chuyện xưa tích cũ')
 if(id==='bau-cua')original[1].textContent='Mỗi lần lắc là một lần ngẫu nhiên. Hình vừa ra không làm lần sau dễ hay khó trúng hơn. Điểm chỉ dùng để vui trong trò chơi, không mua bán hay đổi thưởng.'
 notes.append(summary,cultural,original[0],heading,original[1])
 story.append(notes)
 function refresh(){
  const next=hostLine(id,currentView(root,id))
  if(line.textContent!==next)line.textContent=next
 }
 function update(){
  refresh()
  notes.open=false
 }
 // Nút cũ vẫn dùng showModal(); chỉ bổ sung lời nhắc ngay khi được mở.
 open.addEventListener('click',update)
 // Máy hoặc hiệu ứng có thể hoàn tất trong lúc khách đọc chuyện. Không đổi
 // mục chuyện đang mở, chỉ cập nhật dòng nhắc nếu trạng thái thật đổi.
 const Observer=root.ownerDocument.defaultView?.MutationObserver
 if(Observer){
  const observer=new Observer(()=>{if(story.open)refresh()})
  for(const selector of ['#bao','#goi-y','#luot','#tin','#phong','#choi']){
   const target=root.querySelector(selector)
   if(target)observer.observe(target,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['disabled']})
  }
 }
 update()
 return true
}
if(typeof document!=='undefined'){
 const init=()=>{
  const root=document.querySelector('main.san[data-san]')
  const ready=enhanceHost(root)
  if(ready)mountHeritage(root)
  return ready
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true})
 else if(!init())document.addEventListener('DOMContentLoaded',init,{once:true})
}
