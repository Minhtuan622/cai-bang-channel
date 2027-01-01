// Rồng rắn lên mây: gom bạn nối đuôi, giữ khúc đuôi khỏi thầy thuốc.
import {mount,art,face} from './tro-nhanh.js'
import {sound} from './so-hoi.js'

export const SIZE=12
const DIR={len:[0,-1],xuong:[0,1],trai:[-1,0],phai:[1,0]}
const same=(a,b)=>a[0]===b[0]&&a[1]===b[1]
export function stepTime(length){return Math.max(.125,.27-(length-3)*.006)}
export function chase(from,to){
  const dx=to[0]-from[0],dy=to[1]-from[1]
  return Math.abs(dx)>=Math.abs(dy)&&dx?[from[0]+Math.sign(dx),from[1]]:[from[0],from[1]+Math.sign(dy)]
}

export function create(random=Math.random){
  let body,dir,queue,child,doctor,score,wait,dead,beats,fresh,flash,now,kids,rest
  function free(min=0){
    const cells=[]
    for(let x=0;x<SIZE;x++)for(let y=0;y<SIZE;y++){
      const p=[x,y]
      if(body.some(b=>same(b,p))||child&&same(child,p)||doctor&&same(doctor,p))continue
      if(Math.abs(x-body[0][0])+Math.abs(y-body[0][1])>=min)cells.push(p)
    }
    return cells.length?cells[Math.floor(random()*cells.length)]:null
  }
  function reset(){
    body=[[5,6],[4,6],[3,6]];dir='phai';queue=[];score=0;wait=-.8;dead=false;beats=0;fresh=0;now=0;kids=0;rest=0
    child=[8,6];doctor=null;flash={text:'',at:-9}
  }
  function advance(){
    if(queue.length)dir=queue.shift()
    const head=[body[0][0]+DIR[dir][0],body[0][1]+DIR[dir][1]]
    const grow=child&&same(head,child)
    // Khúc đuôi cuối sẽ nhích đi nên đầu được phép chui vào chỗ đó.
    const solid=grow?body:body.slice(0,-1)
    if(head.some(v=>v<0||v>=SIZE)||solid.some(b=>same(b,head))||doctor&&same(doctor,head)){dead=true;sound('soft');return}
    body.unshift(head)
    if(grow){
      // Gom nhanh liên tiếp thì được thêm điểm.
      fresh=beats-rest<=14&&kids?fresh+1:0
      rest=beats;kids++
      const gain=10+Math.min(5,fresh)*4
      score+=gain;flash={text:'+'+gain,at:now};sound('coin')
      child=null;child=free(3)
      if(!child)dead=true
      if(kids===3){doctor=free(7);flash={text:'Thầy thuốc tới!',at:now};sound('drum')}
    }else body.pop()
    beats++
    if(doctor&&beats%3===0){
      const next=chase(doctor,body.at(-1))
      if(!same(next,head)&&!(child&&same(next,child)))doctor=next
    }
    if(doctor&&body.length>1&&body.slice(1).some(b=>same(b,doctor))){
      body.length=Math.max(2,body.length-2)
      score=Math.max(0,score-15)
      flash={text:'Bị bắt mất đuôi!',at:now};sound('soft')
      doctor=null;doctor=free(8)
    }
  }
  function tick(dt,t){
    now=t;wait+=dt
    while(!dead&&wait>=stepTime(body.length)){wait-=stepTime(body.length);advance()}
  }
  function input(kind){
    const last=queue.at(-1)||dir
    if(!DIR[kind]||queue.length>1||kind===last)return
    if(DIR[kind][0]+DIR[last][0]===0&&DIR[kind][1]+DIR[last][1]===0)return
    queue.push(kind)
  }
  return {reset,tick,input,advance,score:()=>score,over:()=>dead,
    view:()=>({body,child,doctor,flash,now,kids,dir})}
}

if(typeof document!=='undefined'){
  const game=create(),friends=[26,27,28].map(n=>art('member-'+n)),head=art('member-29'),doc=art('member-30')
  const cell=50,mid=([x,y])=>[x*cell+25,y*cell+25]
  game.draw=c=>{
    const {body,child,doctor,flash,now,kids}=game.view()
    c.fillStyle='#e9dcbb';c.fillRect(0,0,600,600)
    c.fillStyle='#dfcda5'
    for(let x=0;x<SIZE;x++)for(let y=x%2;y<SIZE;y+=2)c.fillRect(x*cell,y*cell,cell,cell)
    c.strokeStyle='#c97a2b';c.lineWidth=26;c.lineCap=c.lineJoin='round'
    c.beginPath();body.forEach((p,i)=>c[i?'lineTo':'moveTo'](...mid(p)));c.stroke()
    for(let i=body.length-1;i>0;i--)face(c,friends[i%3],...mid(body[i]),i===body.length-1?19:22,i===body.length-1?'#c97a2b':'#6b7753')
    if(child){
      const [x,y]=mid(child)
      face(c,friends[(kids+body.length)%3],x,y+(Math.floor(now*3)%2?-3:0),22,'#d6a62c')
    }
    if(doctor){face(c,doc,...mid(doctor),25,'#952e18')}
    face(c,head,...mid(body[0]),27,'#952e18')
    if(now-flash.at<1&&flash.text){
      c.textAlign='center';c.font='700 42px "Cormorant Garamond",serif';c.lineWidth=6;c.strokeStyle='#fff4dc'
      c.strokeText(flash.text,300,60);c.fillStyle='#952e18';c.fillText(flash.text,300,60)
    }
  }
  game.status=()=>'Đoàn có '+game.view().body.length+' người'
  game.images=[...friends,head,doc]
  game.keys={ArrowUp:'len',ArrowDown:'xuong',ArrowLeft:'trai',ArrowRight:'phai',w:'len',s:'xuong',a:'trai',d:'phai',W:'len',S:'xuong',A:'trai',D:'phai'}
  game.bind=(canvas,act)=>{
    let from=null
    canvas.addEventListener('pointerdown',e=>{from=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)})
    canvas.addEventListener('pointermove',e=>{
      if(!from)return
      const dx=e.clientX-from[0],dy=e.clientY-from[1]
      if(Math.max(Math.abs(dx),Math.abs(dy))<22)return
      act(Math.abs(dx)>Math.abs(dy)?(dx>0?'phai':'trai'):(dy>0?'xuong':'len'))
      from=[e.clientX,e.clientY]
    })
    canvas.addEventListener('pointerup',()=>{from=null})
    canvas.addEventListener('pointercancel',()=>{from=null})
  }
  mount({id:'rong-ran',name:'Rồng rắn lên mây',marks:[80,220,500],game,
    intro:'Vuốt để dẫn đầu rồng đi gom bạn. Đừng đâm tường hay đâm vào đuôi, và coi chừng thầy thuốc.'})
}
