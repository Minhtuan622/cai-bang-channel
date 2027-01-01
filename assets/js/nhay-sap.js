// Nhảy sạp: bấm đúng bên, đúng nhịp khi dấu chân chạm vạch.
import {mount,art,face} from './tro-nhanh.js'
import {sound} from './so-hoi.js'
import {rng} from './phong.js'

export const LEAD=1.7
export function beatGap(n){return Math.max(.36,.78-n*.0045)}
export function judge(delta){
  const d=Math.abs(delta)
  return d<=.075?'dep':d<=.16?'duoc':'truot'
}
export function multiplier(combo){return Math.min(4,1+Math.floor(combo/10))}
export function nextNote(notes,n,random=Math.random){
  const prev=notes.at(-1)
  // Cứ sáu nhịp nghỉ một nhịp; càng về sau càng hay có nhịp đôi.
  const gap=beatGap(n)*(n%7===6?2:n>24&&random()<.18?.75:1)
  const side=prev&&random()<.65?1-prev.side:random()<.5?0:1
  return {at:(prev?prev.at:0)+gap,side}
}

export function create(random=Math.random){
  let notes,made,score,combo,lives,now,flash,step
  function fill(){while(!notes.length||notes.at(-1).at<now+LEAD+1){notes.push(nextNote(notes,made++,random))}}
  function reset(){
    notes=[{at:LEAD+.3,side:0}];made=1;score=0;combo=0;lives=3;now=0;step=0
    flash={text:'',at:-9,side:0};fill()
  }
  function miss(text,side){combo=0;lives--;flash={text,at:now,side};sound('soft')}
  function tick(dt,t){
    now=t
    while(notes.length&&now-notes[0].at>.16){const n=notes.shift();miss('Kẹp chân!',n.side)}
    fill()
  }
  function input(kind,t){
    now=t
    const side=kind==='phai'?1:0,note=notes[0]
    step=side
    const grade=note&&note.side===side?judge(note.at-now):'truot'
    if(grade==='truot'){
      // Bấm sớm đúng bên thì bỏ luôn nhịp đó, không phạt hai lần.
      if(note&&note.at-now<.34)notes.shift()
      miss(note&&note.side!==side?'Nhầm chân!':'Lỡ nhịp!',side)
    }else{
      notes.shift();combo++
      score+=(grade==='dep'?3:1)*multiplier(combo)
      flash={text:grade==='dep'?'Đẹp!':'Được',at:now,side}
      sound('wood')
    }
    fill()
  }
  return {reset,tick,input,
    notes:()=>notes,score:()=>score,lives:()=>Math.max(0,lives),combo:()=>combo,over:()=>lives<=0,
    view:()=>({notes,now,flash,step,combo})}
}

if(typeof document!=='undefined'){
  let ngau=Math.random
  const game=create(()=>ngau()),faces=[art('member-27'),art('member-28')]
  game.seed=s=>{ngau=s==null?Math.random:rng(s)}
  const hit=505,top=170
  function pole(c,y1,x1,x2,y2){
    c.lineCap='round'
    c.strokeStyle='#5a3a1e';c.lineWidth=13;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke()
    c.strokeStyle='#c99b52';c.lineWidth=8;c.stroke()
    c.strokeStyle='#5a3a1e';c.lineWidth=13;c.setLineDash([3,58]);c.stroke();c.setLineDash([])
  }
  game.draw=c=>{
    const {notes,now,flash,step,combo}=game.view()
    c.fillStyle='#efe0c2';c.fillRect(0,0,600,600)
    // Hai đôi sào khép dần theo nhịp kế tiếp rồi bật ra.
    const wait=notes[0]?Math.max(0,notes[0].at-now):1
    const open=16+34*Math.min(1,wait/.5)
    for(const x of [80,340]){pole(c,78-open/2,x,x+180,78-open/2);pole(c,78+open/2,x,x+180,78+open/2)}
    const hop=now-flash.at<.18?14:0
    face(c,faces[step],step?430:170,80-hop,34,'#952e18')
    c.fillStyle='#d9c29a55';c.fillRect(90,top,160,430);c.fillRect(350,top,160,430)
    for(const [x,label] of [[170,'Trái'],[430,'Phải']]){
      c.strokeStyle='#952e18';c.lineWidth=4;c.beginPath();c.arc(x,hit,38,0,7);c.stroke()
      c.fillStyle='#5a3a1e';c.font='600 20px Manrope,sans-serif';c.textAlign='center';c.fillText(label,x,580)
    }
    for(const n of notes){
      const y=hit-(n.at-now)/LEAD*(hit-top)
      if(y<top||y>600)continue
      const x=n.side?430:170
      c.fillStyle=n.side?'#6b7753':'#c97a2b'
      c.beginPath();c.ellipse(x,y,25,30,0,0,7);c.fill()
      c.fillStyle='#fff4dc';c.beginPath();c.ellipse(x,y+3,10,16,0,0,7);c.fill()
    }
    c.textAlign='center';c.fillStyle='#952e18'
    if(now-flash.at<.5&&flash.text){c.font='700 40px "Cormorant Garamond",serif';c.fillText(flash.text,flash.side?430:170,hit-60)}
    if(combo>4){c.font='700 34px "Cormorant Garamond",serif';c.fillText(combo+' liền',300,300);c.fillText('×'+multiplier(combo),300,338)}
  }
  game.status=()=>'Chân còn '+'●'.repeat(game.lives())+'○'.repeat(3-game.lives())
  game.images=faces
  game.keys={ArrowLeft:'trai',ArrowRight:'phai',f:'trai',j:'phai',F:'trai',J:'phai'}
  game.bind=(canvas,act)=>canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0)return
    const r=canvas.getBoundingClientRect()
    act(e.clientX-r.left<r.width/2?'trai':'phai')
  })
  mount({id:'nhay-sap',name:'Nhảy sạp',marks:[80,250,600],game,
    intro:'Dấu chân chạm vòng đỏ thì bấm đúng bên. Ba lần kẹp chân là hết.'})
}
