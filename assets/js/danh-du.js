// Đánh đu: nhún đúng lúc đu qua đáy để bay cao, với lấy giải treo.
import {mount,art,face,sprite} from './tro-nhanh.js'
import {sound} from './so-hoi.js'

const G=9.87,RAD=Math.PI/180
export const TIME=40,MAX=140
export const PRIZES=[45,65,85,105,125]
export function amplitude(theta,omega){
  return Math.acos(Math.max(-1,1-(omega*omega/2+G*(1-Math.cos(theta)))/G))/RAD
}
// Độ lệch giờ so với lúc qua đáy, tính bằng giây.
export function judge(theta,omega){
  const t=Math.abs(theta/(omega||1e-6))
  return t<=.08?'dep':t<=.17?'duoc':'truot'
}
export function pumped(amp,grade){
  return Math.max(12,Math.min(MAX,amp+(grade==='dep'?13:grade==='duoc'?7:-9)))
}
// Đổi biên độ nhưng giữ nguyên vị trí và chiều đu.
export function withAmplitude(theta,omega,amp){
  const a=Math.max(amp*RAD,Math.abs(theta))
  return Math.sign(omega||1)*Math.sqrt(Math.max(0,2*G*(Math.cos(theta)-Math.cos(a))))
}

export function create(){
  let theta,omega,score,combo,left,taken,round,used,now,flash
  function reset(){
    theta=-22*RAD;omega=0;score=0;combo=0;left=TIME;taken=0;round=0;used=false;now=0
    flash={text:'',at:-9}
  }
  function tick(dt,t){
    now=t;left-=dt
    for(let i=0;i<4;i++){
      const step=dt/4,before=omega
      omega+=(-G*Math.sin(theta)-.025*omega)*step
      theta+=omega*step
      // Tới đỉnh: tính điểm theo độ cao rồi mở lượt nhún mới.
      if(before*omega<0){
        const amp=Math.abs(theta)/RAD
        score+=Math.floor(amp/20)
        used=false
        while(taken<PRIZES.length&&amp>=PRIZES[taken]-1){
          taken++;score+=20+round*10
          flash={text:'Được giải!',at:now};sound('coins')
        }
        if(taken===PRIZES.length){
          taken=0;round++;left+=Math.max(0,13-3*round)
          flash={text:'Đủ năm giải!',at:now};sound('cheer')
          // Treo giải mới: đu lắng xuống, lấy đà lại từ đầu.
          theta=Math.sign(theta)*35*RAD;omega=0
          break
        }
      }
    }
  }
  function input(kind,t){
    now=t
    if(used)return
    used=true
    const grade=judge(theta,omega)
    combo=grade==='dep'?combo+1:0
    if(grade==='dep')score+=Math.min(10,combo)
    omega=withAmplitude(theta,omega,pumped(amplitude(theta,omega),grade))
    flash={text:grade==='dep'?(combo>1?'Đúng đà ×'+combo:'Đúng đà!'):grade==='duoc'?'Khá':'Lỗi nhịp',at:now}
    sound(grade==='truot'?'soft':'wood')
  }
  return {reset,tick,input,score:()=>score,over:()=>left<=0,
    view:()=>({theta,omega,left,taken,round,flash,now})}
}

if(typeof document!=='undefined'){
  const game=create(),rider=art('member-29'),prizes=['lantern','flag','gourd','cake','drum'].map(art),bamboo=art('bamboo')
  const px=300,py=250,len=215
  const point=(a,r=len)=>[px+Math.sin(a)*r,py+Math.cos(a)*r]
  game.draw=c=>{
    const {theta,left,taken,flash,now,round}=game.view()
    c.fillStyle='#efe6d2';c.fillRect(0,0,600,600)
    c.fillStyle='#d8bd8c';c.fillRect(0,515,600,85)
    sprite(c,bamboo,60,470,190)
    c.strokeStyle='#5a3a1e';c.lineWidth=16;c.lineCap='round'
    for(const x of [150,450]){c.beginPath();c.moveTo(x,540);c.lineTo(px+(x-px)*.25,py);c.stroke()}
    c.beginPath();c.moveTo(px-55,py);c.lineTo(px+55,py);c.stroke()
    // Giải treo xen kẽ hai bên, càng cao càng khó với.
    PRIZES.forEach((deg,i)=>{
      const [x,y]=point((i%2?-1:1)*deg*RAD,len+12)
      c.globalAlpha=i<taken?.18:1
      sprite(c,prizes[i],x,y,56)
    })
    c.globalAlpha=1
    const [x,y]=point(theta)
    c.strokeStyle='#7a5230';c.lineWidth=5
    for(const d of [-14,14]){c.beginPath();c.moveTo(px+d,py);c.lineTo(x+d,y);c.stroke()}
    c.lineWidth=10;c.beginPath();c.moveTo(x-24,y);c.lineTo(x+24,y);c.stroke()
    face(c,rider,x,y-26,30,'#952e18')
    // Vạch đáy: sáng lên đúng lúc nên nhún.
    const near=judge(theta,game.view().omega)
    c.strokeStyle=near==='dep'?'#952e18':near==='duoc'?'#c97a2b':'#8a644266'
    c.lineWidth=near==='truot'?3:9;c.beginPath();c.moveTo(px,py+len+18);c.lineTo(px,py+len+42);c.stroke()
    c.textAlign='center';c.fillStyle='#5a3a1e';c.font='700 44px "Cormorant Garamond",serif'
    c.fillText(Math.ceil(Math.max(0,left))+' giây',300,56)
    c.font='600 20px Manrope,sans-serif';c.fillText('Lượt giải '+(round+1),300,88)
    if(now-flash.at<.9&&flash.text){c.fillStyle='#952e18';c.font='700 40px "Cormorant Garamond",serif';c.fillText(flash.text,300,140)}
  }
  game.status=()=>'Giải '+game.view().taken+'/'+PRIZES.length
  game.images=[rider,bamboo,...prizes]
  game.keys={' ':'nhun',Enter:'nhun',ArrowUp:'nhun',ArrowDown:'nhun'}
  game.bind=(canvas,act)=>canvas.addEventListener('pointerdown',e=>{if(e.button===0)act('nhun')})
  mount({id:'danh-du',name:'Đánh đu',marks:[250,600,1200],game,
    intro:'Chạm đúng lúc đu qua đáy để bay cao hơn. Với đủ năm giải thì được thêm giờ.'})
}
