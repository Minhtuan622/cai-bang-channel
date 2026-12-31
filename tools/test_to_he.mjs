import {test} from 'node:test'
import assert from 'node:assert/strict'
import {WIDTH,HEIGHT,NODES,MAX_PIECES,MAX_WORKS,MAX_MARKS,KEY,PALETTE,defaultWork,makePiece,addPiece,hit,transformPiece,editPiece,removePiece,raisePiece,colorPiece,validateWork,validatePiece,readShelf,writeShelf,saveWork,bounds,workBounds} from '../assets/js/to-he-core.js'
const base=()=>makePiece(1,'son',360,300,48)
const from={x:408,y:300},to={x:445,y:300}
const squareArea=p=>p.r.reduce((n,r)=>n+r*r,0)
const spread=p=>Math.max(...p.r)-Math.min(...p.r)
const storage=()=>{const values=new Map();return {getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v),values}}
test('Kéo ra và véo vào tạo hình khác nhau, thay đổi cục bộ thay vì chọn mẫu',()=>{
 const p=base(),pull=transformPiece(p,'shape',from,to,1),pinch=transformPiece(p,'shape',from,{x:382,y:300},1)
 assert.equal(p.r.length,NODES);assert.equal(spread(p),0)
 assert.ok(pull.r[0]>p.r[0]+20);assert.ok(pull.r[NODES/2]<pull.r[0]);assert.ok(pull.r[5]<p.r[5])
 assert.ok(pinch.r[0]<p.r[0]-20);assert.ok(pinch.r[5]>pinch.r[0])
 assert.ok(Math.abs(squareArea(pull)/squareArea(p)-1)<.1)
 assert.ok(Math.abs(squareArea(pinch)/squareArea(p)-1)<.1)
})
test('Vo tròn giảm độ méo và gần giữ lượng bột, điều chỉnh lực có ý nghĩa',()=>{
 const p=base(),lite=transformPiece(p,'shape',from,to,.2),strong=transformPiece(p,'shape',from,to,1)
 assert.ok(spread(strong)>spread(lite)*2)
 const rolled=transformPiece(strong,'roll',from,{x:490,y:335},.8)
 assert.ok(spread(rolled)<spread(strong)/2);assert.ok(Math.abs(squareArea(rolled)/squareArea(strong)-1)<.001)
})
test('Dấu vân tay nằm trong bột, không trùng lặp khi ấn cùng điểm',()=>{
 const p=base(),q=transformPiece(p,'press',{x:360,y:300},{x:360,y:300},.8)
 assert.equal(q.marks.length,1);assert.equal(q.marks[0].s,.8)
 assert.equal(transformPiece(q,'press',{x:360,y:300},{x:360,y:300},.8),q)
 assert.equal(transformPiece(q,'press',{x:500,y:300},{x:500,y:300},.8),q)
 let v=q
 for(let i=0;i<60;i++){const a=i*1.5,x=360+Math.cos(a)*33,y=300+Math.sin(a)*33;v=transformPiece(v,'press',{x,y},{x,y},.6)}
 assert.equal(v.marks.length,MAX_MARKS);assert.ok(validatePiece(v))
})
test('Ghép nhiều màu, chọn khối trên, tô lại và tách khối mà không ảnh hưởng khối kia',()=>{
 let w=addPiece(defaultWork(),'son',360,300,60).work
 let result=addPiece(w,'vang',360,300,30);w=result.work
 assert.equal(hit(w,360,300).id,result.id)
 w=raisePiece(w,1);assert.equal(hit(w,360,300).id,1)
 w=colorPiece(w,result.id,'cham');assert.equal(w.pieces.find(p=>p.id===result.id).color,'cham')
 const moved=editPiece(w,result.id,p=>transformPiece(p,'move',{x:360,y:300},{x:90,y:200},1))
 assert.equal(moved.pieces.find(p=>p.id===1).x,360);assert.equal(moved.pieces.find(p=>p.id===result.id).x,90)
 assert.equal(removePiece(moved,result.id).pieces.length,1)
})
test('Giới hạn 18 khối và không vượt mặt bàn sau hàng nghìn thao tác',()=>{
 let w=defaultWork()
 for(let i=0;i<MAX_PIECES;i++)w=addPiece(w,Object.keys(PALETTE)[i%7],i*40,i*30,48).work
 assert.equal(addPiece(w,'son'),null)
 for(let i=0;i<2500;i++){
   const p=w.pieces[i%MAX_PIECES],a=i*1.43,q={x:p.x+60*Math.cos(a),y:p.y+60*Math.sin(a)}
   const t={x:q.x+(i%2?300:-300),y:q.y+(i%3?80:-300)}
   w=editPiece(w,p.id,p=>transformPiece(p,i%5===0?'move':i%3===0?'roll':'shape',q,t,1))
 }
 assert.ok(validateWork(w));const b=workBounds(w)
 assert.ok(b.left>=9.999&&b.top>=9.999&&b.right<=WIDTH-9.999&&b.bottom<=HEIGHT-9.999)
 for(const p of w.pieces){assert.ok(p.r.every(x=>x>=10&&x<=130&&Number.isFinite(x)));assert.ok(bounds(p).left>=9.999)}
})
test('Dữ liệu hỏng và thuộc tính không hợp lệ bị từ chối; tên chỉ là chữ thường',()=>{
 const w=addPiece(defaultWork(),'son').work
 for(const p of [{...w.pieces[0],color:['son']},{...w.pieces[0],r:Array(4).fill(40)},{...w.pieces[0],r:Array(NODES).fill(Infinity)},{...w.pieces[0],x:1000},{...w.pieces[0],marks:[{a:9,f:.5,s:.5}]}])assert.equal(validateWork({...w,pieces:[p]}),null)
 assert.equal(validateWork({...w,name:'x'.repeat(41)}),null)
 assert.equal(validateWork({...w,pieces:[w.pieces[0],w.pieces[0]]}),null)
 assert.equal(validateWork({...w,private:'never'}).private,undefined)
 assert.equal(addPiece(w,['son']),null)
})
test('Chỉ lưu khi được yêu cầu, mở lại chính xác và không ghi đè tab khác',()=>{
 const s=storage();let shelf=readShelf(s)
 const w={...addPiece(defaultWork(),'son').work,name:'Gà con'}
 assert.equal(shelf.raw,null)
 let next=saveWork(shelf,w);assert.equal(s.getItem(KEY),null)
 shelf=writeShelf(s,shelf.raw,next.works);assert.equal(shelf.status,'ok')
 assert.deepEqual(readShelf(s).works,[{id:next.id,work:w}])
 const changed={...w,name:'Chim non'}
 const edit=saveWork(shelf,changed,next.id)
 assert.equal(edit.works.length,1)
 const copy=saveWork(shelf,changed);assert.equal(copy.works.length,2)
 assert.equal(writeShelf(s,shelf.raw,edit.works).status,'ok')
 assert.equal(writeShelf(s,shelf.raw,copy.works).status,'conflict')
 assert.equal(readShelf(s).works[0].work.name,'Chim non')
})
test('Giỏ có giới hạn, bản lưu hỏng không bị thay, trình duyệt từ chối ghi',()=>{
 const s=storage(),w=addPiece(defaultWork(),'son').work
 let shelf=readShelf(s)
 for(let i=0;i<MAX_WORKS;i++){const n=saveWork(shelf,w);shelf=writeShelf(s,shelf.raw,n.works);assert.equal(shelf.status,'ok')}
 assert.equal(saveWork(shelf,w),null)
 s.setItem(KEY,'{bad');const invalid=readShelf(s);assert.equal(invalid.status,'invalid');assert.equal(saveWork(invalid,w),null);assert.equal(s.getItem(KEY),'{bad')
 assert.equal(readShelf({getItem(){throw Error('denied')}}).status,'unavailable')
 assert.equal(writeShelf({getItem(){return null},setItem(){throw Error('quota')}},null,[{id:1,work:w}]).status,'unavailable')
})
