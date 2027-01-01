// Rồng rắn lên mây: gom bạn nối đuôi, giữ khúc đuôi khỏi thầy thuốc.
import {mount,art,face} from './tro-nhanh.js'
import {sound} from './so-hoi.js'
import {rng} from './phong.js'

export const SIZE=10
const DIR={len:[0,-1],xuong:[0,1],trai:[-1,0],phai:[1,0]}
const same=(a,b)=>a[0]===b[0]&&a[1]===b[1]
const inside=p=>p.every(v=>v>=0&&v<SIZE)
const ahead=(p,d)=>[p[0]+DIR[d][0],p[1]+DIR[d][1]]
const opposite=(a,b)=>DIR[a][0]+DIR[b][0]===0&&DIR[a][1]+DIR[b][1]===0
export function stepTime(length){return Math.max(.2,.34-(length-3)*.006)}
export function chase(from,to){
  const dx=to[0]-from[0],dy=to[1]-from[1]
  return Math.abs(dx)>=Math.abs(dy)&&dx?[from[0]+Math.sign(dx),from[1]]:[from[0],from[1]+Math.sign(dy)]
}
// Gặp tường thì đầu rồng tự lượn sang bên còn trống và rộng hơn.
export function steer(head,dir,body){
  if(inside(ahead(head,dir)))return dir
  const room=d=>{
    let p=ahead(head,d),n=0
    while(inside(p)&&!body.slice(0,-1).some(b=>same(b,p))){n++;p=ahead(p,d)}
    return n
  }
  // Không bao giờ lượn ra ngoài sân; hết lối thì giữ hướng cũ và đâm tường.
  return Object.keys(DIR).filter(d=>d!==dir&&!opposite(d,dir)&&inside(ahead(head,d))).sort((a,b)=>room(b)-room(a))[0]||dir
}

export function create(random=Math.random){
  let body,old,dir,queue,child,doctor,from,score,wait,dead,started,beats,fresh,flash,now,kids,rest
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
    body=[[4,5],[3,5],[2,5]];old=body;dir='phai';queue=[];score=0;wait=0;dead=false;started=false;beats=0;fresh=0;now=0;kids=0;rest=0
    child=[7,5];doctor=null;from=null;flash={text:'',at:-9,cell:null}
  }
  function say(text,cell){flash={text,at:now,cell}}
  function die(){dead=true;old=body;from=doctor;sound('soft')}
  function advance(){
    if(queue.length)dir=queue.shift()
    dir=steer(body[0],dir,body)
    // Rồng vừa tự lượn: bỏ lệnh chờ nào giờ đã thành quay đầu.
    if(queue.length&&opposite(queue[0],dir))queue=[]
    const head=ahead(body[0],dir)
    const grow=child&&same(head,child)
    // Khúc đuôi cuối sẽ nhích đi nên đầu được phép chui vào chỗ đó.
    const solid=grow?body:body.slice(0,-1)
    if(!inside(head)||solid.some(b=>same(b,head))||doctor&&same(doctor,head))return die()
    old=body.slice();from=doctor
    body.unshift(head)
    if(grow){
      // Gom nhanh liên tiếp thì được thêm điểm.
      fresh=beats-rest<=14&&kids?fresh+1:0
      rest=beats;kids++
      const gain=10+Math.min(5,fresh)*4
      score+=gain;say('+'+gain,head);sound('coin')
      child=null;child=free(3)
      if(!child)dead=true
      if(kids===3){doctor=free(6);from=doctor;say('Thầy thuốc tới!',doctor);sound('drum')}
    }else body.pop()
    beats++
    if(doctor&&beats%3===0){
      const next=chase(doctor,body.at(-1))
      if(!same(next,head)&&!(child&&same(next,child)))doctor=next
    }
    if(doctor&&body.length>1&&body.slice(1).some(b=>same(b,doctor))){
      say('Mất đuôi!',doctor);sound('soft')
      body.length=Math.max(2,body.length-2)
      score=Math.max(0,score-15)
      doctor=null;doctor=free(7);from=doctor
    }
  }
  function tick(dt,t){
    now=t
    if(!started)return
    wait+=dt
    while(!dead&&wait>=stepTime(body.length)){wait-=stepTime(body.length);advance()}
  }
  function input(kind){
    if(!DIR[kind])return
    const last=queue.at(-1)||dir
    if(opposite(kind,last))return
    // Rồng đứng chờ tới khi người chơi chọn hướng đầu tiên.
    const first=!started
    started=true
    if(queue.length<2&&kind!==last)queue.push(kind)
    if(first)wait=stepTime(body.length)*.7
  }
  return {reset,tick,input,advance,score:()=>score,over:()=>dead,
    view:()=>({body,old,child,doctor,from,flash,now,kids,dir,next:queue[0]||dir,started,
      part:dead||!started?1:Math.min(1,wait/stepTime(body.length))})}
}

if(typeof document!=='undefined'){
  let ngau=Math.random
  const game=create(()=>ngau()),friends=[26,27,28].map(n=>art('member-'+n)),head=art('member-29'),doc=art('member-30')
  game.seed=s=>{ngau=s==null?Math.random:rng(s)}
  const cell=600/SIZE,mid=([x,y])=>[x*cell+cell/2,y*cell+cell/2]
  const calm=matchMedia('(prefers-reduced-motion: reduce)')
  const slide=(a,b,t)=>{const p=mid(a),q=mid(b);return [p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]}
  game.draw=c=>{
    const {body,old,child,doctor,from,flash,now,kids,next,started,part:gliding}=game.view()
    const still=calm.matches||document.documentElement.classList.contains('still')
    // Giảm chuyển động: đi từng ô, không trượt.
    const part=still?1:gliding
    const bob=i=>still?0:Math.sin(now*5+i*.9)*2
    // Nền sân phẳng, chỉ chấm nhẹ để mắt không bị rối khi rồng chạy.
    c.fillStyle='#ecdfc1';c.fillRect(0,0,600,600)
    c.fillStyle='#b9945f55'
    for(let x=1;x<SIZE;x++)for(let y=1;y<SIZE;y++){c.beginPath();c.arc(x*cell,y*cell,2.5,0,7);c.fill()}
    // Thân rồng đi qua đúng các khúc cua, đầu và đuôi trượt dần giữa hai ô.
    const last=body.length-1
    const points=body.map((p,i)=>i===0||i===last?slide(old[i]||p,p,part):mid(p))
    const path=i=>i===last&&old[last]&&body.length===old.length?[mid(body[last]),points[last]]:[points[i]]
    c.lineCap=c.lineJoin='round'
    c.beginPath()
    points.forEach((p,i)=>{for(const q of path(i))c[i?'lineTo':'moveTo'](...q)})
    c.strokeStyle='#8a4a1c';c.lineWidth=36;c.stroke()
    c.strokeStyle='#d98f36';c.lineWidth=28;c.stroke()
    for(let i=last;i>0;i--){
      const [x,y]=slide(old[i]||body[i],body[i],part)
      face(c,friends[i%3],x,y+bob(i),i===last?22:25,'#6b7753')
    }
    if(child){
      const [x,y]=mid(child),pulse=still?0:(now%1.2)/1.2
      c.strokeStyle='rgba(214,150,44,'+(1-pulse)*.9+')';c.lineWidth=4
      c.beginPath();c.arc(x,y,27+pulse*16,0,7);c.stroke()
      face(c,friends[(kids+body.length)%3],x,y+bob(0),26,'#d6962c')
    }
    if(doctor){
      const [x,y]=slide(from||doctor,doctor,part)
      face(c,doc,x,y,28,'#952e18')
      c.fillStyle='#952e18';c.font='700 17px Manrope,sans-serif';c.textAlign='center';c.fillText('Thầy',x,y+44)
    }
    const [hx,hy]=slide(old[0],body[0],part)
    // Mũi tên báo hướng sắp đi, thấy ngay khi vừa vuốt.
    c.save();c.translate(hx,hy);c.rotate({phai:0,xuong:Math.PI/2,trai:Math.PI,len:-Math.PI/2}[next])
    c.fillStyle='#952e18';c.beginPath();c.moveTo(48,0);c.lineTo(34,-12);c.lineTo(34,12);c.fill();c.restore()
    face(c,head,hx,hy,31,'#952e18')
    c.textAlign='center'
    if(!started){
      c.fillStyle='#5a3a1e';c.font='700 38px "Cormorant Garamond",serif'
      c.fillText('Vuốt hoặc bấm hướng để đi',300,150)
    }
    const age=now-flash.at
    if(age<.9&&flash.text&&flash.cell){
      const [x,y]=mid(flash.cell),rise=still?0:age*45
      c.globalAlpha=1-age/.9
      if(!still){c.strokeStyle='#d6962c';c.lineWidth=5;c.beginPath();c.arc(x,y,26+age*60,0,7);c.stroke()}
      c.font='700 36px "Cormorant Garamond",serif';c.lineWidth=6;c.strokeStyle='#fff4dc'
      const tx=Math.max(110,Math.min(490,x)),ty=Math.max(40,y-34-rise)
      c.strokeText(flash.text,tx,ty);c.fillStyle='#952e18';c.fillText(flash.text,tx,ty)
      c.globalAlpha=1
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
      if(Math.max(Math.abs(dx),Math.abs(dy))<18)return
      act(Math.abs(dx)>Math.abs(dy)?(dx>0?'phai':'trai'):(dy>0?'xuong':'len'))
      from=[e.clientX,e.clientY]
    })
    canvas.addEventListener('pointerup',()=>{from=null})
    canvas.addEventListener('pointercancel',()=>{from=null})
  }
  mount({id:'rong-ran',name:'Rồng rắn lên mây',marks:[80,220,500],game,
    intro:'Vuốt để dẫn đầu rồng đi gom bạn. Đừng đâm vào thân mình, và coi chừng thầy thuốc.'})
}
