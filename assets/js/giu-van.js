// Mỗi trò có một chỗ lưu riêng. Chỉ ghi khi đã chốt nước đi.
const key=id=>'cb-hoi-v1-'+id
export function read(id,valid=()=>true){
  try{
    const item=JSON.parse(localStorage.getItem(key(id)))
    if(item?.time && item.data && valid(item.data))return item
  }catch{}
}
export function save(id,data,detail){
  try{
    if(data)localStorage.setItem(key(id),JSON.stringify({time:Date.now(),data,detail}))
    else localStorage.removeItem(key(id))
  }catch{}
}
export function restoreBoard(id,size){
  return read(id,({history,duo})=>typeof duo==='boolean' && Array.isArray(history) &&
    history.length>1 && history.every(({b,side,last,ganh,vay},i)=>
      Array.isArray(b)&&b.length===size&&b.every(Number.isInteger)&&side===(i%2?-1:1)&&
      (size===90||!i||[last,ganh,vay].every(Array.isArray))))?.data
}
