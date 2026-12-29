(()=>{
  const hero=document.querySelector('.hero')
  const stage=document.createElement('div')
  stage.className='weather'
  stage.innerHTML=`<canvas aria-hidden="true"></canvas>
    <label title="Thời tiết giang hồ">
      <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true">
        <path d="M3 8h9a3 3 0 1 0-3-3M2 12h17a3 3 0 1 0-3-3M5 16h9a3 3 0 1 1-3 3"/>
      </svg>
      <span aria-hidden="true"></span><select aria-label="Thời tiết giang hồ"></select>
    </label>`
  const canvas=stage.querySelector('canvas'), ctx=canvas.getContext('2d')
  if(!ctx)return
  hero.append(stage)
  const select=stage.querySelector('select')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const modes={auto:'Tự động',fog:'Sương sớm',light:'Nắng chiều',wind:'Lá bay',rain:'Mưa phùn',off:'Tắt hiệu ứng'}
  for(const [key,name] of Object.entries(modes))select.add(new Option(name,key))
  try{
    const saved=localStorage.getItem('bang-weather')
    if(Object.hasOwn(modes,saved))select.value=saved
  }catch{}
  let visible=false,night,mode,w,h,t=0,last=0,timer
  const particles=Array.from({length:130},()=>({
    x:Math.random(),y:Math.random(),z:Math.random(),phase:Math.random()*6.28
  }))

  function refresh(){
    night=document.documentElement.classList.contains('night')
    const hour=new Date().getHours()
    const auto=night?'light':hour<9?'fog':hour<13?'wind':hour<15?'rain':'light'
    mode=select.value==='auto'?auto:select.value
    modes.light=night?'Đom đóm':'Nắng chiều'
    select.querySelector('[value=light]').text=modes.light
    select.options[0].text='Tự động · '+modes[auto]
    stage.querySelector('span').textContent=modes[mode]
    stage.dataset.effect=mode==='light' && night?'fireflies':mode
    resume()
  }
  function glow(x,y,rx,ry,color){
    ctx.save()
    ctx.translate(x,y)
    ctx.scale(rx,ry)
    const fill=ctx.createRadialGradient(0,0,0,0,0,1)
    fill.addColorStop(0,color)
    fill.addColorStop(1,'transparent')
    ctx.fillStyle=fill
    ctx.fillRect(-1,-1,2,2)
    ctx.restore()
  }
  function paint(){
    ctx.clearRect(0,0,w,h)
    if(mode==='off')return
    if(mode==='fog'){
      for(let i=0;i<7;i++){
        glow(w*(.1+i*.145+.12*Math.sin(t*.14+i)),h*(.55+.19*Math.cos(i*4+t*.09)),
          w*.43,h*(.1+i*.018),night?'#dcddd942':'#fff8e782')
      }
      return
    }
    if(mode==='rain'){
      ctx.fillStyle=night?'#27364a30':'#38465530'
      ctx.fillRect(0,0,w,h)
    }
    if(mode==='light'&&!night){
      glow(w*.72,0,w*.46,h*1.25,'#ffb54360')
      ctx.save()
      ctx.transform(1,0,-.65,1,w*.75,0)
      for(const x of [-.12,-.04,.13]){
        glow(w*(x+.022*Math.sin(t*.24+x*8)),0,w*.071,h*1.15,'#fff7c687')
      }
      ctx.restore()
    }
    const count=Math.min(particles.length,Math.ceil(Math.max(w,630)/(mode==='rain'?8:mode==='wind'?98:39)))
    for(let i=0;i<count;i++){
      const {x,y,z,phase}=particles[i]
      const a=t*(.6+z)+phase
      if(mode==='rain'){
        const fall=y+t*(.65+z*.6)
        const py=(fall%1)*(h+25)-20
        const px=((x+Math.floor(fall)*.37+1-py*.23/w)%1)*w
        const len=6+z*14
        ctx.strokeStyle=night||i%3?'#f5f4e284':'#47423e65'
        ctx.lineWidth=.65+z*.55
        ctx.beginPath()
        ctx.moveTo(px,py)
        ctx.lineTo(px-.23*len,py+len)
        ctx.stroke()
      }else if(mode==='wind'){
        ctx.save()
        ctx.translate((1-(x+t*.046*(1+z))%1)*(w+50)-25+12*Math.sin(a),
          ((y+t*.064*(1+z))%1)*(h+50)-25+14*Math.cos(a))
        ctx.rotate(a*.85+Math.sin(a))
        ctx.scale(.65+z,.85+.6*Math.cos(a*2))
        ctx.fillStyle=['#a85821d9','#c97a2be0','#797943da'][i%3]
        ctx.beginPath()
        ctx.moveTo(-8,0)
        ctx.quadraticCurveTo(-1,-6,8,0)
        ctx.quadraticCurveTo(0,5,-8,0)
        ctx.fill()
        ctx.restore()
      }else{
        const px=w*x+18*Math.cos(a*.55),py=h*(.44+y*.51)+14*Math.sin(a*.8)
        ctx.globalAlpha=.55+.45*Math.sin(a*1.7)
        if(night)glow(px,py,10+6*z,10+6*z,'#ffca44bd')
        ctx.fillStyle='#fffac6'
        ctx.beginPath()
        ctx.arc(px,py,.7+z*1.5,0,Math.PI*2)
        ctx.fill()
        ctx.globalAlpha=1
      }
    }
  }
  function frame(){
    const now=performance.now()
    t+=Math.min(.12,(now-last)/1000)
    last=now
    paint()
    if(mode!=='off'&&!reduced.matches)timer=setTimeout(frame,mode==='fog'?90:42)
  }
  function resume(){
    clearTimeout(timer)
    if(!visible||document.hidden||!w)return
    last=performance.now()
    frame()
  }
  new ResizeObserver(()=>{
    w=canvas.clientWidth
    h=canvas.clientHeight
    const ratio=Math.min(devicePixelRatio,1.5,1400/w)
    canvas.width=Math.round(w*ratio)
    canvas.height=Math.round(h*ratio)
    ctx.setTransform(ratio,0,0,ratio,0,0)
    resume()
  }).observe(stage)
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting
    resume()
  }).observe(stage)
  select.onchange=()=>{
    window.bangAward?.('weather')
    try{localStorage.setItem('bang-weather',select.value)}catch{}
    refresh()
  }
  reduced.addEventListener('change',resume)
  document.addEventListener('bang-theme',refresh)
  document.addEventListener('visibilitychange',refresh)
  setInterval(()=>{if(!document.hidden&&select.value==='auto')refresh()},60000)
  refresh()
})()
