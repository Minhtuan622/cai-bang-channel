// Mỗi trò có một chỗ lưu riêng. Cùng bộ kiểm tra dùng ở bàn chơi và sơ đồ Hội làng.
const key=id=>'cb-hoi-v1-'+id
const games=new Set(['co-tuong','co-ganh','o-an-quan','bau-cua','nem-con','danh-dao'])
const MAX_RAW=5000000,MAX_HISTORY=12000,MAX_PITS=10000,MAX_BETS=100000
const plain=v=>!!v&&typeof v==='object'&&!Array.isArray(v)
const int=(v,a,b)=>Number.isSafeInteger(v)&&v>=a&&v<=b
const finite=(v,a,b)=>Number.isFinite(v)&&v>=a&&v<=b
const optionalText=v=>v==null||typeof v==='string'&&v.length<=2000
function dense(v,l,valid){
  if(!Array.isArray(v)||v.length!==l)return false
  for(let i=0;i<l;i++)if(!Object.hasOwn(v,i)||!valid(v[i],i))return false
  return true
}
const pair=(v,max)=>dense(v,2,i=>int(i,0,max))&&v[0]!==v[1]
const positions=(v,max,limit)=>Array.isArray(v)&&v.length<=limit&&dense(v,v.length,i=>int(i,0,max))&&new Set(v).size===v.length
function chessBoard(b){
  if(!dense(b,90,p=>int(p,-7,7)))return false
  // Ván riêng đang chơi luôn còn hai tướng; không có phong/hậu hay quân ngoài 7 loại.
  // Một quân bị bắt sẽ giảm, chứ không làm tăng số quân cùng loại.
  const maxima=[0,1,2,2,2,2,2,5]
  for(const side of [-1,1]){
    const counts=Array(8).fill(0)
    for(const p of b)if(p*side>0)counts[Math.abs(p)]++
    if(counts[1]!==1||counts.some((n,i)=>n>maxima[i]))return false
  }
  return true
}
function boardSave(v,chess){
  if(!plain(v)||typeof v.duo!=='boolean'||!Array.isArray(v.history)||v.history.length<2||v.history.length>MAX_HISTORY)return false
  return dense(v.history,v.history.length,(h,i)=>{
    if(!plain(h)||h.side!==(i%2?-1:1))return false
    if(chess){
      // Một số bản cũ thiếu lời ghi hoặc chỉ có last; bàn hợp lệ vẫn chơi tiếp được.
      return chessBoard(h.b)&&optionalText(h.note)&&(h.move==null||pair(h.move,89))&&(h.last==null||pair(h.last,89))
    }
    if(!dense(h.b,25,p=>int(p,-1,1))||h.b.filter(p=>p!==0).length!==16||!(h.trap===null||int(h.trap,0,24)))return false
    return !i||pair(h.last,24)&&positions(h.ganh,24,16)&&positions(h.vay,24,16)
  })
}
function quanSave(v){
  if(!plain(v)||typeof v.duo!=='boolean'||!plain(v.state))return false
  const s=v.state
  if(!int(s.turn,0,1)||!(s.over==null||s.over===false)||!dense(s.pits,12,n=>int(n,0,MAX_PITS)))return false
  if(s.pits.reduce((sum,n)=>sum+n,0)>MAX_PITS||!dense(s.kings,2,k=>typeof k==='boolean'))return false
  // Nợ năm dân do rải lại quân có thể làm điểm bên chơi âm; không coi đó là lỗi.
  if(!dense(s.score,2,n=>int(n,-1000000,1000000))||!optionalText(v.last))return false
  if(!s.pits[0]&&!s.pits[6]&&!s.kings[0]&&!s.kings[1])return false
  // Một ván đã chốt nước luôn có dân để rải ở hàng đang đến lượt.
  return (s.turn?s.pits.slice(1,6):s.pits.slice(7,12)).some(n=>n>0)
}
function bauSave(s){
  if(!plain(s)||!int(s.balance,1,Number.MAX_SAFE_INTEGER)||!Array.isArray(s.bets)||s.bets.length>Math.min(s.balance,MAX_BETS))return false
  return dense(s.bets,s.bets.length,face=>int(face,0,5))&&Array.isArray(s.previous)&&[0,3].includes(s.previous.length)&&dense(s.previous,s.previous.length,face=>int(face,0,5))&&optionalText(s.result)
}
const slider=(v,min,max)=>v==null||int(v,min,max)||typeof v==='string'&&/^-?\d{1,4}$/.test(v)&&int(Number(v),min,max)
function shotSave(s,con){
  if(!plain(s)||!int(s.round,1,con?4:5)||!int(s.score,0,con?s.round:8)||!slider(s.aim,-100,100)||!slider(s.power,0,100)||!optionalText(s.message))return false
  if(con)return finite(s.tx,0,900)&&finite(s.ty,0,580)&&finite(s.wind,-500,500)
  return Array.isArray(s.coins)&&s.coins.length===8-s.score&&s.coins.length>0&&dense(s.coins,s.coins.length,c=>dense(c,2,(n,i)=>finite(n,0,i===0?900:580)))&&new Set(s.coins.map(c=>c.join(','))).size===s.coins.length
}
export function validateGameSave(id,data){
  switch(id){
    case 'co-tuong':return boardSave(data,true)
    case 'co-ganh':return boardSave(data,false)
    case 'o-an-quan':return quanSave(data)
    case 'bau-cua':return bauSave(data)
    case 'nem-con':return shotSave(data,true)
    case 'danh-dao':return shotSave(data,false)
    default:return false
  }
}
function local(){try{return globalThis.localStorage}catch{}}
export function inspectSave(id,storage=local()){
  if(!games.has(id)||!storage)return {status:'unavailable',raw:null,item:null}
  try{
    const raw=storage.getItem(key(id))
    if(raw===null)return {status:'missing',raw,item:null}
    const invalid={status:'invalid',raw,item:null}
    if(typeof raw!=='string'||raw.length>MAX_RAW)return invalid
    let item;try{item=JSON.parse(raw)}catch{return invalid}
    if(!plain(item)||!int(item.time,1,Number.MAX_SAFE_INTEGER)||!optionalText(item.detail)||!validateGameSave(id,item.data))return invalid
    return {status:'ok',raw,item}
  }catch{return {status:'unavailable',raw:null,item:null}}
}
export function read(id,valid=()=>true,storage=local()){
  const result=inspectSave(id,storage)
  try{if(result.status==='ok'&&valid(result.item.data))return result.item}catch{}
}
export function save(id,data,detail,storage=local()){
  try{
    const prior=inspectSave(id,storage)
    // Không tự xóa/ghi đè bản hỏng khi bàn mới mở, bắt đầu lượt hay kết ván.
    if(!['missing','ok'].includes(prior.status))return false
    if(data!==null&&data!==undefined&&(!validateGameSave(id,data)||!optionalText(detail)))return false
    if(storage.getItem(key(id))!==prior.raw)return false
    if(data){
      const raw=JSON.stringify({time:Date.now(),data,detail})
      if(raw.length>MAX_RAW)return false
      storage.setItem(key(id),raw);return storage.getItem(key(id))===raw
    }
    if(prior.raw!==null)storage.removeItem(key(id))
    return storage.getItem(key(id))===null
  }catch{return false}
}
export function discardInvalidSave(id,expectedRaw,storage=local()){
  try{
    const prior=inspectSave(id,storage)
    if(prior.status!=='invalid'||prior.raw!==expectedRaw||storage.getItem(key(id))!==expectedRaw)return false
    storage.removeItem(key(id));return storage.getItem(key(id))===null
  }catch{return false}
}
export function restoreBoard(id,size,storage=local()){
  if(!(id==='co-tuong'&&size===90||id==='co-ganh'&&size===25))return
  return read(id,()=>true,storage)?.data
}
// Chỉ hiện đường xử lý riêng khi ván cũ không thể phục hồi, không chứa dữ liệu thô.
export function installInvalidSaveNotice(id,doc=document,win=window){
  const prior=inspectSave(id)
  if(prior.status!=='invalid')return
  const parent=doc.querySelector('main.san .dieu-khien')||doc.querySelector('main.san')
  if(!parent)return
  const notice=doc.createElement('div');notice.id='van-luu-loi';notice.className='mach-nuoc'
  const message=doc.createElement('p');message.setAttribute('role','status')
  message.textContent='Ván lưu cũ không thể chơi tiếp. Ván trên bàn là ván mới; chưa ghi đè dữ liệu cũ. Bạn có thể chơi nhưng chưa lưu ván riêng cho đến khi bỏ bản lưu lỗi.'
  const remove=doc.createElement('button');remove.type='button';remove.textContent='Bỏ ván lưu lỗi'
  remove.onclick=()=>{
    if(!win.confirm('Bỏ riêng bản lưu lỗi của trò này? Ván đang mở và các trò khác không bị xóa.'))return
    if(discardInvalidSave(id,prior.raw)){remove.hidden=true;message.textContent='Đã bỏ bản lưu lỗi. Ván đang mở sẽ được lưu sau lượt chơi tiếp theo.'}
    else message.textContent='Bản lưu đã thay đổi hoặc chưa thể bỏ. Hãy tải lại trang để kiểm tra; chưa xóa dữ liệu.'
  }
  notice.append(message,remove);parent.prepend(notice)
}
