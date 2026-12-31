// Dấu triện là cách nhìn khác của Sổ thành tích, không có kho lưu thứ hai.
const games=[
 {id:'co-tuong',name:'Cờ tướng',seal:'Kỳ',place:'Sân đình',goal:'Hoàn thành một ván cờ tướng.'},
 {id:'o-an-quan',name:'Ô ăn quan',seal:'Quan',place:'Gốc đa',goal:'Hoàn thành một ván ô ăn quan.'},
 {id:'co-ganh',name:'Cờ gánh',seal:'Gánh',place:'Bến nước',goal:'Hoàn thành một ván cờ gánh.'},
 {id:'nem-con',name:'Ném còn',seal:'Còn',place:'Cổng làng',goal:'Hoàn thành đủ lượt ném trong một ván.',max:5},
 {id:'danh-dao',name:'Đánh đáo',seal:'Đáo',place:'Sân đất',goal:'Hoàn thành một ván đánh đáo.',max:8},
 {id:'bau-cua',name:'Bầu cua',seal:'Hội',place:'Quán hội',goal:'Trải nghiệm trọn một lượt mô phỏng. Không xét điểm hay thắng thua.'}
]
const fields=['count','win','loss','tie','duo','best']
function valid(game,row){
 if(!row||typeof row!=='object'||Array.isArray(row)||!fields.every(key=>Object.hasOwn(row,key)&&Number.isSafeInteger(row[key])&&row[key]>=0))return false
 const {count,win,loss,tie,duo,best}=row
 if(game.max)return win===0&&loss===0&&tie===0&&duo===0&&best<=game.max&&(count>0||best===0)
 if(duo>count||win>count-duo||loss>count-duo-win||tie!==count-duo-win-loss)return false
 return game.id==='bau-cua'?duo===0&&(count>0||best===0):best===0
}

export function derivePassport(records={}){
 const invalid=[]
 const stamps=games.map(game=>{
  const row=records?.[game.id]
  const accepted=valid(game,row)
  if(row!==undefined&&!accepted)invalid.push(game.id)
  return {...game,earned:accepted&&row.count>0,perfect:accepted&&!!game.max&&row.count>0&&row.best===game.max}
 })
 const count=stamps.filter(stamp=>stamp.earned).length
 const boards=stamps.slice(0,3).filter(stamp=>stamp.earned).length
 const dexterity=stamps.filter(stamp=>stamp.perfect).length
 const milestones=[
  {name:'Bạn cờ ba sân',detail:'Hoàn thành cả cờ tướng, ô ăn quan và cờ gánh.',value:boards,max:3},
  {name:'Đôi tay khéo',detail:'Ném còn lọt vòng 5/5 và đánh đáo thu đủ 8/8 xu.',value:dexterity,max:2},
  {name:'Lữ khách hội làng',detail:'Hoàn thành trải nghiệm cả sáu trò.',value:count,max:6}
 ].map(item=>({...item,earned:item.value===item.max}))
 return {stamps,count,milestones,invalid}
}

export function readPassport(storage){
 const records={}
 let unavailable=false
 for(const {id} of games){
  try{
   const raw=storage.getItem('cb-so-hoi-'+id)
   if(raw!==null)try{records[id]=JSON.parse(raw)}catch{records[id]=null}
  }catch{unavailable=true}
 }
 return {...derivePassport(records),unavailable}
}

const root=typeof document!=='undefined'&&document.querySelector('#dau-trien')
if(root){
 const get=id=>document.getElementById(id)
 const list=get('dau-trien-list'),achievements=get('dau-trien-moc')
 function node(tag,text,className){
  const element=document.createElement(tag)
  element.textContent=text
  if(className)element.className=className
  return element
 }
 function refresh(){
  let book
  try{book=readPassport(localStorage)}catch{book={...derivePassport(),unavailable:true}}
  get('dau-trien-progress').value=book.count
  get('dau-trien-count').textContent=book.count+'/6 dấu triện'
  get('dau-trien-note').textContent=book.unavailable?'Trình duyệt đang chặn đọc sổ. Chưa thể xác nhận dấu triện.':
   book.invalid.length?'Một số dữ liệu ván chơi không hợp lệ nên không được tính dấu.':
   'Dấu triện được ghi từ ván đã hoàn thành trên trình duyệt này, kể cả những ván cũ.'
  list.replaceChildren(...book.stamps.map(stamp=>{
   const li=node('li','',stamp.earned?'da-dong':'chua-dong')
   const anchor=node('a','')
   anchor.href=stamp.id+'.html'
   const seal=node('span',stamp.seal,'hinh-trien')
   seal.setAttribute('aria-hidden','true')
   const title=node('strong',stamp.name)
   const place=node('span',stamp.place,'noi-dong')
   const state=node('span',stamp.earned?'Đã đóng dấu':'Chưa đóng dấu','trang-thai-trien')
   const detail=node('small',stamp.goal)
   anchor.append(seal,title,place,state,detail)
   li.append(anchor)
   return li
  }))
  achievements.replaceChildren(...book.milestones.map(item=>{
   const li=node('li','')
   li.append(node('strong',item.name),node('span',item.earned?'Đã đạt · '+item.value+'/'+item.max:'Chưa đạt · '+item.value+'/'+item.max),node('small',item.detail))
   return li
  }))
 }
 refresh()
 window.addEventListener('pageshow',refresh)
 window.addEventListener('storage',event=>{if(event.key===null||event.key.startsWith('cb-so-hoi-'))refresh()})
 root.hidden=false
}
