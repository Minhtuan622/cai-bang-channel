// Mô hình bột mềm định tính: đường biên cực liên tục, không phải mô phỏng vật liệu đo thực tế.
export const WIDTH=720,HEIGHT=600,NODES=32,MAX_PIECES=18,MAX_MARKS=12,MAX_WORKS=8
export const KEY='cb-to-he-v1',PALETTE=Object.freeze({
 son:['Đỏ son','#b46a56'],vang:['Vàng nghệ','#d5a653'],luc:['Xanh lá','#80936a'],
 cham:['Chàm','#647e92'],tim:['Tím sim','#967487'],trang:['Trắng gạo','#e9d7b8'],nau:['Nâu đất','#987655']
})
const pigment=v=>typeof v==='string'&&Object.hasOwn(PALETTE,v)
const TAU=Math.PI*2,clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),finite=Number.isFinite
const rad=(i)=>i*TAU/NODES,angular=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b))
export const defaultWork=()=>({name:'',stick:true,pieces:[]})
const plain=v=>!!v&&typeof v==='object'&&!Array.isArray(v)
const validId=v=>Number.isInteger(v)&&v>=1&&v<=99999
export function bounds(piece){
 const ps=vertices(piece)
 return {left:Math.min(...ps.map(p=>p.x)),right:Math.max(...ps.map(p=>p.x)),top:Math.min(...ps.map(p=>p.y)),bottom:Math.max(...ps.map(p=>p.y))}
}
export function vertices(p){
 return p.r.map((radius,i)=>({x:p.x+Math.cos(rad(i))*radius,y:p.y+Math.sin(rad(i))*radius}))
}
export function radiusAt(p,a){
 const k=((a/TAU*NODES)%NODES+NODES)%NODES,i=Math.floor(k),t=k-i
 return p.r[i]*(1-t)+p.r[(i+1)%NODES]*t
}
export function pointIn(p,x,y){
 const dx=x-p.x,dy=y-p.y
 return Math.hypot(dx,dy)<=radiusAt(p,Math.atan2(dy,dx))
}
export function hit(work,x,y){return [...work.pieces].reverse().find(p=>pointIn(p,x,y))||null}
export function constrain(p){
 const b=bounds({...p,x:0,y:0})
 return {...p,x:clamp(p.x,10-b.left,WIDTH-10-b.right),y:clamp(p.y,10-b.top,HEIGHT-10-b.bottom)}
}
export function makePiece(id,color,x,y,r=50){
 if(!validId(id)||!pigment(color)||![x,y,r].every(finite))return null
 return constrain({id,color,x,y,r:Array(NODES).fill(clamp(r,10,130)),marks:[]})
}
export function addPiece(work,color,x=360,y=300,size=50){
 if(work.pieces.length>=MAX_PIECES)return null
 const ids=new Set(work.pieces.map(p=>p.id));let id=1;while(ids.has(id))id++
 const p=makePiece(id,color,x,y,size)
 return p?{work:{...work,pieces:[...work.pieces,p]},id}:null
}
export function transformPiece(p,tool,from,to,strength=.6){
 if(![from.x,from.y,to.x,to.y,strength].every(finite))return p
 const dx=to.x-from.x,dy=to.y-from.y,d=Math.hypot(dx,dy)
 if(tool==='move')return constrain({...p,x:p.x+dx,y:p.y+dy})
 const k=clamp(strength,.15,1)
 let a=Math.atan2(from.y-p.y,from.x-p.x)
 if(Math.hypot(from.x-p.x,from.y-p.y)<8&&d>0)a=Math.atan2(dy,dx)
 if(tool==='roll'){
   if(d<.01)return p
   const target=Math.sqrt(p.r.reduce((acc,r)=>acc+r*r,0)/NODES)
   const f=1-Math.exp(-d*k/70)
   const rounded=p.r.map(r=>r+(target-r)*f)
   const scale=target/Math.sqrt(rounded.reduce((sum,r)=>sum+r*r,0)/NODES)
   return constrain({...p,r:rounded.map(r=>clamp(r*scale,10,130))})
 }
 if(tool==='shape'){
   if(d<.01)return p
   const delta=clamp((dx*Math.cos(a)+dy*Math.sin(a))*k,-25,25)
   const sigma=.5
   const shape=p.r.map((r,i)=>{
     const arc=angular(rad(i),a)
     // Kéo một vị trí làm bột căng ở đó và hơi co hai bên; ấn vào làm bột dồn sang bên.
     const pull=Math.exp(-arc*arc/(2*sigma*sigma))
     const flank=Math.exp(-Math.pow(Math.abs(arc)-.94,2)/.25)*.25
     return clamp(r+delta*(pull-flank),10,130)
   })
   // Giữ gần lượng bột ban đầu bằng hiệu chỉnh diện tích trên phần xa dấu ngón.
   // Một chút thay đổi diện tích vẫn hợp lý cho hình chiếu của khối bột ba chiều.
   const oldArea=p.r.reduce((n,r)=>n+r*r,0),newArea=shape.reduce((n,r)=>n+r*r,0)
   const correction=(oldArea-newArea)*.66/(2*shape.reduce((sum,r,i)=>sum+r*(1-Math.exp(-Math.pow(angular(rad(i),a),2)/.8)),0))
   const relaxed=shape.map((r,i)=>clamp(r+correction*(1-Math.exp(-Math.pow(angular(rad(i),a),2)/.8)),10,130))
   return constrain({...p,r:relaxed})
 }
 if(tool==='press'){
   if(!pointIn(p,to.x,to.y))return p
   const theta=Math.atan2(to.y-p.y,to.x-p.x),r=radiusAt(p,theta),rel=clamp(Math.hypot(to.x-p.x,to.y-p.y)/r,0,.86)
   const last=p.marks.at(-1),sample={a:theta,f:rel,s:clamp(k,.15,1)}
   // Tránh dấu trùng chồng dày khi con trỏ đứng yên.
   if(last&&Math.hypot((Math.cos(last.a)*last.f-Math.cos(sample.a)*sample.f)*r,(Math.sin(last.a)*last.f-Math.sin(sample.a)*sample.f)*r)<18)return p
   return {...p,marks:[...p.marks,sample].slice(-MAX_MARKS)}
 }
 return p
}
export function editPiece(work,id,fn){return {...work,pieces:work.pieces.map(p=>p.id===id?fn(p):p)}}
export function removePiece(work,id){return {...work,pieces:work.pieces.filter(p=>p.id!==id)}}
export function raisePiece(work,id){const p=work.pieces.find(p=>p.id===id);return p?{...work,pieces:[...work.pieces.filter(q=>q.id!==id),p]}:work}
export function colorPiece(work,id,color){return pigment(color)?editPiece(work,id,p=>({...p,color})):work}
export function validatePiece(v){
 if(!plain(v)||!validId(v.id)||!pigment(v.color)||![v.x,v.y].every(finite)||v.x<0||v.x>WIDTH||v.y<0||v.y>HEIGHT||!Array.isArray(v.r)||v.r.length!==NODES||v.r.some(r=>!finite(r)||r<10||r>130)||!Array.isArray(v.marks)||v.marks.length>MAX_MARKS)return null
 const marks=[]
 for(const m of v.marks){if(!plain(m)||![m.a,m.f,m.s].every(finite)||Math.abs(m.a)>Math.PI+.0001||m.f<0||m.f>.86||m.s<.15||m.s>1)return null;marks.push({a:m.a,f:m.f,s:m.s})}
 return constrain({id:v.id,color:v.color,x:v.x,y:v.y,r:[...v.r],marks})
}
export function validateWork(v){
 if(!plain(v)||typeof v.name!=='string'||v.name.length>40||typeof v.stick!=='boolean'||!Array.isArray(v.pieces)||v.pieces.length>MAX_PIECES)return null
 const pieces=[],ids=new Set()
 for(const p of v.pieces){const q=validatePiece(p);if(!q||ids.has(q.id))return null;ids.add(q.id);pieces.push(q)}
 return {name:v.name,stick:v.stick,pieces}
}
export function readShelf(storage){
 if(!storage)return {status:'unavailable',raw:null,works:[]}
 try{
   const raw=storage.getItem(KEY)
   if(raw===null)return {status:'ok',raw,works:[]}
   const invalid={status:'invalid',raw,works:[]}
   if(typeof raw!=='string'||raw.length>320000)return invalid
   let book;try{book=JSON.parse(raw)}catch{return invalid}
   if(!plain(book)||book.v!==1||!Array.isArray(book.works)||book.works.length>MAX_WORKS)return invalid
   const ids=new Set(),works=[]
   for(const item of book.works){
     if(!plain(item)||!validId(item.id)||ids.has(item.id))return invalid
     const w=validateWork(item.work);if(!w||!w.pieces.length)return invalid
     ids.add(item.id);works.push({id:item.id,work:w})
   }
   return {status:'ok',raw,works}
 }catch{return {status:'unavailable',raw:null,works:[]}}
}
export function writeShelf(storage,expected,works){
 if(!storage)return {status:'unavailable'}
 try{
   if(storage.getItem(KEY)!==expected)return {status:'conflict'}
   if(!Array.isArray(works)||works.length>MAX_WORKS)return {status:'invalid'}
   const ids=new Set(),valid=[]
   for(const item of works){if(!plain(item))return {status:'invalid'};const work=validateWork(item.work);if(!validId(item.id)||ids.has(item.id)||!work?.pieces.length)return {status:'invalid'};ids.add(item.id);valid.push({id:item.id,work})}
   const raw=JSON.stringify({v:1,works:valid})
   if(raw.length>320000)return {status:'invalid'}
   storage.setItem(KEY,raw);return storage.getItem(KEY)===raw?{status:'ok',raw,works:valid}:{status:'unavailable'}
 }catch{return {status:'unavailable'}}
}
export function saveWork(shelf,work,id=null){
 const w=validateWork(work)
 if(shelf.status!=='ok'||!w?.pieces.length)return null
 if(id!==null){
   if(!shelf.works.some(x=>x.id===id))return null
   return {id,works:shelf.works.map(x=>x.id===id?{id,work:w}:x)}
 }
 if(shelf.works.length>=MAX_WORKS)return null
 const ids=new Set(shelf.works.map(x=>x.id));let next=1;while(ids.has(next))next++
 return {id:next,works:[...shelf.works,{id:next,work:w}]}
}
export function workBounds(work){
 if(!work.pieces.length)return null
 const boxes=work.pieces.map(bounds)
 return {left:Math.min(...boxes.map(b=>b.left)),right:Math.max(...boxes.map(b=>b.right)),top:Math.min(...boxes.map(b=>b.top)),bottom:Math.max(...boxes.map(b=>b.bottom))}
}
