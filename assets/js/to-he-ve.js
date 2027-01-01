import {WIDTH,HEIGHT,NODES,PALETTE,vertices,radiusAt,workBounds} from './to-he-core.js'
const TAU=Math.PI*2
function tone(hex,amount){
 const n=parseInt(hex.slice(1),16),rgb=[n>>16,(n>>8)&255,n&255]
 const mix=amount>=0?255:0,f=Math.abs(amount)
 return '#'+rgb.map(v=>Math.round(v+(mix-v)*f).toString(16).padStart(2,'0')).join('')
}
function contour(ctx,p){
 const points=vertices(p),last=points.at(-1),first=points[0]
 ctx.beginPath();ctx.moveTo((last.x+first.x)/2,(last.y+first.y)/2)
 for(let i=0;i<NODES;i++){const a=points[i],b=points[(i+1)%NODES];ctx.quadraticCurveTo(a.x,a.y,(a.x+b.x)/2,(a.y+b.y)/2)}
 ctx.closePath()
}
function grain(ctx,p){
 // Hạt bột ổn định theo ID; không nhấp nháy khi nặn.
 let seed=p.id*371+1837
 const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 // Các lớp sắc tố loang mờ, không phủ bóng nhựa hay highlight sắc nét.
 for(let i=0;i<25;i++){
   const a=rand()*TAU,r=Math.sqrt(rand())*radiusAt(p,a)*.87
   const x=p.x+Math.cos(a)*r,y=p.y+Math.sin(a)*r,size=4+rand()*10
   const wash=ctx.createRadialGradient(x,y,0,x,y,size)
   wash.addColorStop(0,i%3===0?'rgba(249,220,175,.095)':'rgba(90,54,38,.045)')
   wash.addColorStop(1,'rgba(90,54,38,0)')
   ctx.fillStyle=wash;ctx.beginPath();ctx.arc(x,y,size,0,TAU);ctx.fill()
 }
 for(let i=0;i<185;i++){
   const a=rand()*TAU,r=Math.sqrt(rand())*radiusAt(p,a)*.95
   ctx.fillStyle=i%4===0?'rgba(255,244,218,.18)':'rgba(73,42,27,.075)'
   const x=p.x+Math.cos(a)*r,y=p.y+Math.sin(a)*r
   ctx.beginPath();ctx.arc(x,y,.45+rand()*1.35,0,TAU);ctx.fill()
 }
}
function finger(ctx,p,mark,night){
 const r=radiusAt(p,mark.a)*mark.f,x=p.x+Math.cos(mark.a)*r,y=p.y+Math.sin(mark.a)*r
 const size=10+mark.s*9
 ctx.save();ctx.translate(x,y);ctx.rotate(mark.a+.25);ctx.scale(.75,1)
 const g=ctx.createRadialGradient(-2,3,0,0,0,size)
 g.addColorStop(0,night?'rgba(43,21,13,.28)':'rgba(76,43,23,.22)')
 g.addColorStop(.65,'rgba(55,28,18,.10)');g.addColorStop(1,'rgba(64,37,17,0)')
 ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,size,0,TAU);ctx.fill()
 ctx.lineWidth=.75
 for(let i=0;i<5;i++){
   const rr=(i+1)*size/6
   ctx.strokeStyle=i%2?'rgba(238,205,157,.19)':'rgba(81,47,30,.15)'
   ctx.beginPath();ctx.ellipse(0,1,rr,rr*1.13,0,.05,Math.PI*1.73);ctx.stroke()
 }
 ctx.restore()
}
function stick(ctx,work){
 const b=workBounds(work);if(!work.stick||!b)return
 const x=(b.left+b.right)/2,y=b.bottom-12,low=Math.min(HEIGHT-10,y+100)
 if(low-y<8)return
 ctx.save();ctx.lineCap='round'
 ctx.strokeStyle='rgba(60,35,17,.23)';ctx.lineWidth=10;ctx.beginPath();ctx.moveTo(x+2,y+5);ctx.lineTo(x+2,low+3);ctx.stroke()
 const g=ctx.createLinearGradient(x-4,0,x+4,0);g.addColorStop(0,'#8c5f35');g.addColorStop(.45,'#d0b17a');g.addColorStop(1,'#a16e3c')
 ctx.strokeStyle=g;ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,low);ctx.stroke();ctx.restore()
}
export function renderWork(ctx,work,{selected=null,night=false,cursor=null,paper=false,nhun=[]}={}){
 ctx.clearRect(0,0,WIDTH,HEIGHT)
 if(paper){ctx.fillStyle='#f4e6cb';ctx.fillRect(0,0,WIDTH,HEIGHT)}
 stick(ctx,work)
 // Khối đang rơi hoặc đang lún: co giãn quanh đáy khối, chỉ trong lúc chuyển động.
 const dang=p=>nhun.find(v=>v.id===p.id)
 const theo=(p,n)=>{
   const day=p.y+Math.max(...p.r)
   ctx.translate(p.x,day+n.dy);ctx.scale(n.sx,n.sy);ctx.translate(-p.x,-day)
 }
 for(const p of work.pieces){
   const base=PALETTE[p.color][1],radius=Math.max(...p.r),lx=p.x-radius*.28,ly=p.y-radius*.35
   const n=dang(p)
   ctx.save()
   if(n)theo(p,n)
   contour(ctx,p)
   ctx.shadowColor=night?'rgba(12,6,5,.52)':'rgba(71,36,13,.32)';ctx.shadowBlur=6;ctx.shadowOffsetX=3;ctx.shadowOffsetY=5+(n?Math.max(0,-n.dy)*.6:0)
   const g=ctx.createRadialGradient(lx,ly,1,p.x,p.y,radius*1.08)
   g.addColorStop(0,tone(base,night?.17:.28));g.addColorStop(.43,tone(base,night?.02:.12));g.addColorStop(.73,tone(base,night?-.16:-.04));g.addColorStop(1,tone(base,night?-.35:-.25))
   ctx.fillStyle=g;ctx.fill();ctx.shadowColor='transparent';ctx.shadowBlur=0;ctx.shadowOffsetX=0;ctx.shadowOffsetY=0
   ctx.save();contour(ctx,p);ctx.clip()
   grain(ctx,p)
   // Nếp sáng và vân ngón tay chìm trong khối, không vẽ ra ngoài.
   for(const m of p.marks)finger(ctx,p,m,night)
   ctx.restore()
   contour(ctx,p);ctx.strokeStyle=tone(base,-.37)+'a0';ctx.lineWidth=1.2;ctx.stroke()
   ctx.restore()
 }
 if(selected!==null){
   const p=work.pieces.find(v=>v.id===selected)
   if(p){ctx.save();const n=dang(p);if(n)theo(p,n);contour(ctx,p);ctx.lineWidth=2.8;ctx.setLineDash([8,6]);ctx.strokeStyle=night?'#fce6b8':'#ffeecb';ctx.stroke();ctx.lineDashOffset=7;ctx.strokeStyle=night?'#503624':'#815332';ctx.stroke();ctx.restore()}
 }
 if(cursor){
   ctx.save();ctx.lineWidth=2;ctx.strokeStyle='#fff3d2';ctx.beginPath();ctx.arc(cursor.x,cursor.y,12,0,TAU);ctx.stroke()
   ctx.strokeStyle='#68472d';ctx.lineWidth=1;ctx.beginPath();ctx.arc(cursor.x,cursor.y,9,0,TAU);ctx.stroke();ctx.restore()
 }
}
