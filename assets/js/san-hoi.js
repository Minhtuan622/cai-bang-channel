import {finish,sound,clearResult} from './so-hoi.js'
import './ban-hoi.js'
import {save,read,installInvalidSaveNotice} from './giu-van.js'
import {momentPanel,shotMoment,chooseMoment} from './khoanh-khac.js'
import {taoHieuUng,tocDoXu,vanTocCon} from './san-hoi-song.js'
// Mô phỏng theo tọa độ SVG, không phụ thuộc tốc độ vẽ hay độ rộng màn hình.
const handX=740,handY=340
export function throwBall(x,y,wind,t){
  return [handX+(x-handX)*t+wind*t*t,handY+(y-handY)*t-310*t*(1-t)]
}
export function strike(x,y,coins){
  let px=450,py=510,dx=x-px,dy=y-py
  const distance=Math.hypot(dx,dy)
  let vx=dx/distance,vy=dy/distance,left=distance
  const frames=[],hits=[]
  while(left>0 && px>-35&&px<935&&py>-35&&py<615){
    const step=Math.min(3,left)
    px+=vx*step
    py+=vy*step
    left-=step
    for(const c of coins){
      const d=Math.hypot(c.x-px,c.y-py)
      if(d>=63||hits.includes(c))continue
      const nx=(c.x-px)/d,ny=(c.y-py)/d
      const dot=vx*nx+vy*ny
      if(dot<=0)continue
      hits.push(c)
      vx-=.52*dot*nx
      vy-=.52*dot*ny
      const speed=Math.hypot(vx,vy)
      left*=speed
      vx/=speed
      vy/=speed
    }
    frames.push([px,py,hits.length])
  }
  return {frames,hits}
}

// Chỉ hướng bật của xu theo pháp tuyến tại khung va chạm thật của mô phỏng.
export function contactMotion(shot,hitIndex){
  const coin=shot.hits[hitIndex]
  const frame=shot.frames.find(([, ,n])=>n>hitIndex)
  if(!coin||!frame)return [0,0]
  const dx=coin.x-frame[0],dy=coin.y-frame[1],distance=Math.hypot(dx,dy)
  return distance>0?[dx/distance*30,dy/distance*30]:[0,0]
}

// Vị trí cuối của quả còn và hướng lệch đều do cùng một mô hình quyết định.
export function throwOutcome(x,y,wind,tx,ty){
  const point=throwBall(x,y,wind,1)
  const dx=point[0]-tx,dy=point[1]-ty
  const hit=Math.hypot(dx,dy)<=40
  return {point,hit,message:hit?'Lọt vòng! +1 điểm.':Math.abs(dx)>Math.abs(dy)?
    (dx>0?'Lệch phải.':'Lệch trái.'):(dy>0?'Ném hơi thấp.':'Ném hơi cao.')}
}

// Hai cặp cùng hướng để có thể thu cả tám xu trong sáu lượt.
export function layout(offset){
  const pair=d=>[[450+d,246],[450+d*1.36,151]]
  return [...pair(-148+offset),...pair(148+offset),[378,95],[522,95],[450-offset,202],[450+offset,335]]
}

// Vị trí vật thể trên sân được mô tả trong cùng thang đo của hai thanh ngắm.
// Không bù gió hay dự đoán kết quả: người chơi vẫn tự chọn hướng và lực.
export function directionText(value){
  const n=Number(value)
  return n===0?'Giữa':(n<0?'Trái ':'Phải ')+Math.abs(n)
}
export function targetText(con,{tx,ty,wind,coins=[]}){
  const position=(x,y)=>directionText(Math.round((x-450)/4))+', lực tương ứng '+Math.round((420-y)/3.8)+'%'
  if(con){
    const breeze=wind?'Gió đẩy sang '+(wind<0?'trái':'phải')+' khoảng '+Math.abs(wind)/4+' đơn vị hướng.':'Lặng gió.'
    return 'Vị trí vòng trên sân: khoảng '+position(tx,ty)+'. '+breeze+' Vị trí này chưa bù gió.'
  }
  return 'Vị trí '+coins.length+' xu còn lại trên sân, xấp xỉ: '+coins.map(({x,y},i)=>'xu '+(i+1)+', '+position(x,y)).join('; ')+'.'
}

// Luồng kéo ngắm: chỉ giữ đúng con trỏ đang thao tác và giải phóng ngay khi buông/hủy.
export function bindAimPointer(field,ready,point){
  let drag=null
  function end(e){
    if(drag!==e.pointerId)return
    const pointer=drag
    drag=null
    if(field.hasPointerCapture(pointer))field.releasePointerCapture(pointer)
  }
  field.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0||drag!==null||!ready())return
    field.setPointerCapture(e.pointerId)
    drag=e.pointerId
    point(e)
  }
  field.onpointermove=e=>{if(drag===e.pointerId&&ready())point(e)}
  field.onpointerup=end
  field.onpointercancel=end
  field.onlostpointercapture=e=>{if(drag===e.pointerId)drag=null}
}

// Một chạm hợp lệ cũng kích hoạt nút khi trình duyệt không phát click sau khi kéo.
// Giữ click chuột/bàn phím và chặn click tương thích trùng với lần chạm vừa xử lý.
export function bindShotButton(button,fire,now=()=>performance.now()){
  let touch=null,lastTouch=null
  const moved=e=>Math.hypot(e.clientX-touch.x,e.clientY-touch.y)>12
  const remember=e=>{lastTouch={id:e.pointerId,x:e.clientX,y:e.clientY,at:now()}}
  button.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return
    if(e.pointerType!=='touch'){if(e.pointerType==='mouse')lastTouch=null;return}
    if(button.disabled||touch)return
    lastTouch=null
    touch={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false}
  }
  button.onpointermove=e=>{if(touch?.id===e.pointerId&&moved(e))touch.moved=true}
  button.onpointercancel=e=>{if(touch?.id===e.pointerId){remember(e);touch=null}}
  button.onlostpointercapture=e=>{if(touch?.id===e.pointerId){remember(e);touch=null}}
  button.onpointerup=e=>{
    if(touch?.id!==e.pointerId)return
    const r=button.getBoundingClientRect()
    const inside=e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom
    const valid=!touch.moved&&!moved(e)&&inside&&!button.disabled
    remember(e)
    touch=null
    if(valid)fire()
  }
  button.onclick=e=>{
    if(e.pointerType==='touch'&&e.isPrimary===false)return
    if(lastTouch){
      const recent=now()-lastTouch.at<1200
      const compatible=e.detail>0&&Math.hypot(e.clientX-lastTouch.x,e.clientY-lastTouch.y)<=16&&
        (!e.pointerType||e.sourceCapabilities?.firesTouchEvents)
      if(recent&&((e.pointerType==='touch'&&e.pointerId===lastTouch.id)||compatible)){
        lastTouch=null
        return
      }
    }
    if(!button.disabled)fire()
  }
}

if(typeof document!=='undefined'){
  const get=id=>document.getElementById(id)
  const con=!!get('cot'),field=get('bai'),button=get('choi'),power=get('luc'),aim=get('huong')
  const controls=[power,aim,button],limit=con?5:6
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
  const shift=(id,x,y,extra='')=>get(id).setAttribute('transform','translate('+x+' '+y+') '+extra)
  const title=button.textContent
  const svgNS='http://www.w3.org/2000/svg'
  const impact=document.createElementNS(svgNS,'g')
  impact.setAttribute('class','dau-va-cham')
  ;(con?field.firstElementChild:get('dat')).append(impact)
  function showContact(x,y,hit,instant){
    const ring=document.createElementNS(svgNS,'circle')
    for(const [attr,value] of Object.entries({cx:x,cy:y,r:9,'stroke-width':3,fill:'none'}))ring.setAttribute(attr,value)
    ring.setAttribute('class',hit?'cham':'lech')
    impact.append(ring)
    if(!instant&&hit)ring.animate([{opacity:.55},{opacity:1}],{duration:170,easing:'ease-out'})
  }
  const still=()=>reduced.matches||document.documentElement.classList.contains('still')
  const hieuUng=taoHieuUng(field,{con,limit,still})
  let round,score,busy=false,over=false,wind,tx,ty,coins,x,y
  function guide(keepContact=false){
    x=450+aim.value*4
    y=420-3.8*power.value
    get('huong-so').textContent=aim.value==0?'Giữa':(aim.value<0?'← ':'→ ')+Math.abs(aim.value)
    get('luc-so').textContent=power.value+'%'
    aim.setAttribute('aria-valuetext',directionText(aim.value))
    power.setAttribute('aria-valuetext',power.value+' phần trăm')
    shift('tam',x,y)
    field.classList.remove('tha')
    if(keepContact!==true)impact.replaceChildren()
    get('net').setAttribute('d',con?'M'+handX+' '+handY+' Q'+(handX+x)/2+' '+((handY+y)/2-155)+' '+x+' '+y:'M450 510 L'+x+' '+y)
  }
  const id=con?'nem-con':'danh-dao'
  const recap=momentPanel(id)
  let bestMoment=null
  function begin(saved){
    impact.replaceChildren()
    hieuUng.datLai()
    recap.clear()
    bestMoment=null
    clearResult()
    if(!saved)save(id,null)
    score=round=wind=0
    over=false
    button.textContent=title
    aim.value=0
    power.value=50
    if(saved){
      round=saved.round
      score=saved.score
      aim.value=saved.aim
      power.value=saved.power
    }
    if(!con){
      get('tien').replaceChildren()
      const offset=Math.round(Math.random()*36)-18
      coins=(saved?.coins??layout(offset)).map(([x,y])=>{
        const el=document.createElementNS('http://www.w3.org/2000/svg','image')
        el.setAttribute('href','assets/img/muc/coin.webp')
        el.setAttribute("transform",`translate(${x} ${y}) skewX(-20) translate(${-x} ${-y})`)
        for(const [key,v] of Object.entries({x:x-32,y:y-32,width:64,height:64}))el.setAttribute(key,v)
        get('tien').append(el)
        return {x,y,el}
      })
    }
    if(saved)return next(saved.message,saved)
    next('Chạm vào '+(con?'vòng để ngắm, rồi bấm Ném.':'đồng xu để ngắm, rồi bấm Đánh.'))
  }
  function next(message,saved){
    over=round===limit||(!con&&!coins.length)
    get('diem').textContent='Điểm '+score+'/'+(con?5:8)
    get('luot').textContent=over?'Hết ván':'Lượt '+(round+1)+'/'+limit
    get('tin').textContent=message+(over?' '+(score===(con?5:8)?'Trọn vẹn!':'Bạn được '+score+' điểm.'):'')
    get('tam').style.display=get('net').style.display=over?'none':''
    busy=false
    power.disabled=aim.disabled=over
    button.disabled=false
    if(over){
      field.classList.remove('tha')
      save(id,null)
      button.textContent='Chơi lại'
      get('phong').textContent=''
      get('vi-tri-vat').textContent='Ván đã kết thúc.'
      hieuUng.veLuot(round,true)
      hieuUng.ketVan(score===(con?5:8))
      finish(id,'score',con?'Lọt vòng '+score+'/5 lần':'Thu được '+score+'/8 xu',score)
      recap.show(bestMoment,con?'Kết ván · '+score+'/5 lần lọt vòng':'Kết ván · '+score+'/8 xu')
      return
    }
    if(con){
      // Giữ chân cột trong khoảng sân trống giữa hai tay.
      tx=round?290+Math.random()*265:345
      ty=round?124+Math.random()*140:178
      wind=[0,34,68,102,136][round]*(Math.random()<.5?-1:1)
      if(saved)({tx,ty,wind}=saved)
      get('phong').textContent=wind?'Gió '+(wind>0?'→ ':'← ')+['','¼','½','¾','1'][round]+' vòng':'Lặng gió'
      shift('cot',tx,ty)
      for(const pole of get('cot').querySelectorAll('path[data-start]')){
        pole.setAttribute('d',pole.dataset.start+'V'+(568-ty))
      }
    }else get('phong').textContent='Còn '+coins.length+' xu'
    get('vi-tri-vat').textContent=targetText(con,{tx,ty,wind,coins})
    hieuUng.veLuot(round,false)
    hieuUng.canh(tx,ty,wind)
    if(round&&!saved)save(id,{round,score,wind,tx,ty,message,aim:aim.value,power:power.value,
      coins:coins?.map(c=>[c.x,c.y])},'Lượt '+(round+1)+'/'+limit+' · '+score+' điểm')
    guide(!con&&round>0&&!saved)
  }
  function point(e){
    // Cùng ma trận với lớp vẽ, kể cả khi đổi khổ hoặc toàn màn hình.
    const plane=con?field.firstElementChild:get('dat')
    const pos=new DOMPoint(e.clientX,e.clientY).matrixTransform(plane.getScreenCTM().inverse())
    aim.value=Math.round((pos.x-450)/4)
    power.value=Math.round((420-pos.y)/3.8)
    guide()
  }
  bindAimPointer(field,()=>!busy&&!over,point)
  power.oninput=aim.oninput=guide
  bindShotButton(button,()=>{
    if(busy)return
    if(over){begin();return}
    busy=true
    impact.replaceChildren()
    const pointsBefore=score
    round++
    for(const c of controls)c.disabled=true
    get('net').style.display=get('tam').style.display='none'
    const instant=still()
    hieuUng.batDau()
    const start=performance.now(),duration=con?920:700
    field.classList.add('tha')
    const shot=con?null:strike(x,y,coins)
    const dx=x+wind-tx,dy=y-ty
    const outcome=con?throwOutcome(x,y,wind,tx,ty):null
    let shown=0
    function frame(now){
      const t=instant?1:clamp((now-start)/duration,0,1)
      if(con){
        const [a,b]=throwBall(x,y,wind,t)
        const size=1.46-1.02*t
        const turn=instant?0:hieuUng.conBay(a,b,size,...vanTocCon(x,y,wind,t),now)
        shift('vat',a,b,'scale('+size+') rotate('+turn+')')
      }else{
        const index=Math.round((shot.frames.length-1)*(2*t-t*t))
        const [a,b,n]=shot.frames[index]
        shift('vat',a,b,'skewX(-20) rotate('+Math.round(instant?0:hieuUng.lan(a,b))+')')
        while(shown<n){
          const coin=shot.hits[shown]
          const [dx,dy]=contactMotion(shot,shown++)
          showContact(coin.x,coin.y,true,instant)
          if(!instant)sound('coin')
          if(instant)coin.el.remove()
          else{
            const normal=[dx/30,dy/30]
            hieuUng.xuBat(coin,normal,tocDoXu(shot,shown-1,normal,t),coins.filter(c=>!shot.hits.includes(c)))
          }
        }
      }
      if(t<1){requestAnimationFrame(frame);return}
      let message
      if(con){
        const {hit,point}=outcome
        showContact(...point,hit,instant)
        if(hit){score++;sound('drum')}else sound('cloth')
        message=outcome.message
        hieuUng.ghi(round-1,hit)
      }else{
        if(instant||!shown)sound(shown?'coins':'wood')
        score+=shown
        coins=coins.filter(c=>!shot.hits.includes(c))
        message=shown?'Thu được '+shown+' xu.':'Trượt rồi!'
        hieuUng.ghi(round-1,shown>0)
        if(!instant)hieuUng.dungLai()
      }
      get('tin').textContent=message
      const gain=score-pointsBefore
      const trace=con?Array.from({length:61},(_,n)=>[...throwBall(x,y,wind,n/60),n===60?gain:0]):[[450,510,0],...shot.frames]
      bestMoment=chooseMoment(bestMoment,shotMoment(id,{round,limit,frames:trace,gain,target:con?[tx,ty]:null,
        coins:con?[]:[...coins,...shot.hits].map(c=>[c.x,c.y]),hits:con?[]:shot.hits.map(c=>[c.x,c.y])}))
      // Chờ vật rơi, lăn hay lắc xong theo vật lý rồi mới sang lượt.
      const settle=con&&!instant?hieuUng.sauNem({x,y,wind,hit:outcome.hit}):Promise.resolve()
      settle.then(()=>setTimeout(()=>next(message),instant?0:con?320:620))
    }
    requestAnimationFrame(frame)
  })
  begin(read(id)?.data)
  installInvalidSaveNotice(id)
}
