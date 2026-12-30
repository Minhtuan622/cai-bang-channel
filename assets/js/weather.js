(()=>{
  const hero=document.querySelector('.hero, .scene-preview')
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
  const dayModes={auto:'Theo trời',cloud:'Trời nhiều mây',fog:'Sương sớm',light:'Nắng chiều',wind:'Lá bay',rain:'Mưa phùn',off:'Tắt hiệu ứng'}
  const nightModes={auto:'Theo trời',cloud:'Trời nhiều mây',sky:'Trăng sao',meteor:'Sao băng',light:'Đom đóm',fog:'Sương đêm',wind:'Gió trúc',rain:'Mưa đêm',off:'Tắt hiệu ứng'}
  const chosen={day:'auto',night:'auto'}
  function loadWeather(){
    chosen.day=chosen.night='auto'
    try{
      const old=localStorage.getItem('bang-weather')
      if(Object.hasOwn(dayModes,old))chosen.day=old
      const dark=localStorage.getItem('bang-weather-night')
      if(Object.hasOwn(nightModes,dark))chosen.night=dark
      else if(old==='off'){
        chosen.night='off'
        localStorage.setItem('bang-weather-night','off')
      }
    }catch{}
  }
  loadWeather()
  let visible=false,night,mode,w,h,t=0,last=0,timer
  const particles=Array.from({length:130},()=>({
    x:Math.random(),y:Math.random(),z:Math.random(),phase:Math.random()*6.28
  }))
  const painting=hero.querySelector('img')
  let artWidth,artHeight,offset,epoch=0
  function refresh(){
    const dark=document.documentElement.classList.contains('night')
    const modes=dark?nightModes:dayModes
    const auto=window.bangClimate?.autoMode||(dark?'sky':'light')
    if(night!==dark){
      night=dark
      select.replaceChildren()
      for(const [key,name] of Object.entries(modes))select.add(new Option(name,key))
      select.value=chosen[dark?'night':'day']
      epoch=t
    }
    shadeMoon()
    const next=select.value==='auto'?auto:select.value
    if(next!==mode)epoch=t
    mode=next
    select.options[0].text='Theo trời · '+modes[auto]
    select.parentElement.querySelector('span').textContent=modes[mode]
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
  // Coordinates are fractions of the original 3:1 ink painting, before object-fit cropping.
  // Shade the embedded full moon on a separate layer, even with weather off.
  const shade=document.createElement('canvas')
  shade.className='moon-shade'
  shade.hidden=true
  shade.width=shade.height=240
  shade.setAttribute('aria-hidden','true')
  stage.prepend(shade)
  function shadeMoon(){
    if(!w)return
    const phase=window.bangMoon?.phase??.5
    shade.hidden=!night||phase===.5
    if(shade.hidden)return
    const size=artHeight*94/480
    shade.style.cssText='width:'+size+'px;height:'+size+'px;left:'+(offset+artWidth*848/1440-size/2)+'px;top:'+(h-artHeight+artHeight*80/480-size/2)+'px'
    const c=shade.getContext('2d')
    c.clearRect(0,0,240,240)
    c.save()
    c.translate(120,120)
    if(phase>.5)c.scale(-1,1)
    const k=Math.cos(phase*Math.PI*2)
    // Feather into the sky so the hidden limb doesn't leave a bright ring.
    const sky=c.createRadialGradient(0,0,69,0,0,120)
    sky.addColorStop(0,'#142436')
    sky.addColorStop(1,'#14243600')
    c.fillStyle=sky
    c.fillRect(-120,-120,240,240)
    c.globalCompositeOperation='destination-out'
    c.beginPath()
    c.arc(0,0,67,Math.PI/2,-Math.PI/2,true)
    for(let i=0;i<=100;i++){
      const a=i*Math.PI/100
      c.lineTo(67*k*Math.sin(a),-67*Math.cos(a))
    }
    c.closePath()
    c.fillStyle='#000'
    c.fill()
    c.restore()
  }
  document.addEventListener('bang-moon',shadeMoon)
  function moonlit(){
    const X=x=>offset+x*artWidth
    const Y=y=>h-(1-y)*artHeight
    const mx=X(.589),my=Y(.166)
    const clear=mode!=='rain'
    const tau=t-epoch
    if(clear){
      const radius=artHeight*(.245+.017*Math.sin(t*.48))
      if((window.bangMoon?.phase??.5)>.08&&(window.bangMoon?.phase??.5)<.92)glow(mx,my,radius,radius,'#b9dbff45')
      // Keep stars off the hat, bamboo and mountain silhouettes.
      for(let i=0;i<78;i++){
        const {x,y,z,phase}=particles[i]
        const u=.365+x*.306,v=.016+y*(u>.596?.125:.379)
        if(((u-.589)*3)**2+(v-.166)**2<.0048)continue
        const px=X(u),py=Y(v)
        if(px<0||px>w||py<0)continue
        const flicker=.5+.5*Math.sin(t*(.6+z)+phase)
        ctx.globalAlpha=(.25+.72*flicker)*(mode==='fog'?.6:1)
        ctx.fillStyle='#dbedff'
        const r=.45+z*.72
        if(z>.87){
          glow(px,py,6,6,'#a2cfff88')
          ctx.fillRect(px-.4,py-3*flicker,.8,6*flicker)
          ctx.fillRect(px-3*flicker,py-.4,6*flicker,.8)
        }
        ctx.beginPath()
        ctx.arc(px,py,r,0,2*Math.PI)
        ctx.fill()
      }
      ctx.globalAlpha=1
    }
    // Warm windows and their broken reflections follow the inn, even when cropped.
    for(const [u,v] of [[.391,.873],[.408,.824],[.427,.849],[.471,.94]]){
      const px=X(u)
      if(px<0)continue
      ctx.globalAlpha=.7+.22*Math.cos(t*2+u*110)
      glow(px,Y(v),h*.032,h*.027,'#ffb552b0')
      ctx.fillStyle='#ffd89580'
      for(let j=0;j<6;j++){
        const wave=Math.sin(2*t+j*3.5+u*98)
        ctx.fillRect(px+wave*2-3,Y(.951+j*.008),4+wave*3,1)
      }
    }
    ctx.globalAlpha=1
    if(mode==='sky'||mode==='meteor'||mode==='fog'){
      const dense=mode==='fog'
      for(let i=0;i<(dense?7:3);i++){
        const u=.36+i*.044+.056*Math.sin(.16*t+i*2)
        glow(X(u),Y(.54+.066*(i%4)+.02*Math.cos(t*.23+i)),
          artWidth*.142,artHeight*(dense?.098:.058),dense?'#badbff62':'#b4d6ff32')
      }
    }
    if((mode==='meteor'||(mode==='sky'&&select.value==='auto'))&&!reduced.matches){
      const interval=mode==='meteor'?5:22
      const cycle=Math.floor(tau/interval)
      const f=(tau%interval)/1.42
      if(f<1){
        const x=X(.555-.128*f+.012*Math.sin(cycle*3))
        const y=Y(.025+.278*f+.022*Math.cos(cycle*2))
        const dx=artWidth*.075,dy=-artHeight*.163
        const tail=ctx.createLinearGradient(x,y,x+dx,y+dy)
        tail.addColorStop(0,'#f4fcff')
        tail.addColorStop(.32,'#a5dbff94')
        tail.addColorStop(1,'#a5dbff00')
        ctx.globalAlpha=Math.sin(Math.PI*f)
        ctx.fillStyle=tail
        ctx.beginPath()
        ctx.moveTo(x,y-1)
        ctx.lineTo(x+dx,y+dy)
        ctx.lineTo(x,y+1)
        ctx.fill()
        glow(x,y,10,10,'#bce6ffb5')
        ctx.fillStyle='#fff'
        ctx.fillRect(x-1,y-1,2.5,2.5)
        ctx.globalAlpha=1
      }
    }
    if(mode==='light'){
      for(let i=0;i<25;i++){
        const {x,y,z,phase}=particles[i]
        const a=t*(.38+.35*z)+phase
        const px=X(.39+x*.33)+Math.sin(a)*h*.065
        const py=Y(.62+y*.34)+Math.cos(a*1.7)*h*.047
        if(px<0||px>w)continue
        ctx.globalAlpha=.12+.86*(.5+.5*Math.sin(a*2.4))**2
        glow(px,py,8+z*8,8+z*8,'#e0ee72ae')
        ctx.fillStyle='#fff6ab'
        ctx.beginPath()
        ctx.arc(px,py,.9+1.25*z,0,Math.PI*2)
        ctx.fill()
      }
      ctx.globalAlpha=1
    }
    if(mode==='wind'){
      for(let i=0;i<14;i++){
        const {x,y,z,phase}=particles[i]
        const a=phase+t*(1+z)
        const f=(x+tau*(.072+.04*z))%1
        ctx.save()
        ctx.translate(X(1.03-.67*f),Y(.08+y*.48+.46*f)+h*.044*Math.sin(a))
        ctx.rotate(-.45+.9*Math.cos(a))
        ctx.scale(.58+z*.7,.35+.75*Math.sin(a))
        ctx.fillStyle=i%2?'#94b6d2c4':'#47657aea'
        ctx.beginPath()
        ctx.moveTo(-12,1)
        ctx.quadraticCurveTo(-3,-6,12,0)
        ctx.quadraticCurveTo(-1,2,-12,1)
        ctx.fill()
        ctx.restore()
      }
    }
    if(mode==='rain'){
      ctx.fillStyle='#07112342'
      ctx.fillRect(0,0,w,h)
      glow(mx,my,h*.27,h*.12,'#3a506b88')
      const drops=Math.min(particles.length,Math.max(68,Math.ceil(w/7)))
      for(let i=0;i<drops;i++){
        const {x,y,z}=particles[i]
        const fall=y+t*(.72+z*.7)
        const py=fall%1*(h+18)-18
        const px=((x+Math.floor(fall)*.37+1-py*.17/w)%1)*w
        const len=6+z*13
        ctx.strokeStyle=z>.6?'#c1dfff70':'#b9d9fa44'
        ctx.lineWidth=.52+z*.6
        ctx.beginPath()
        ctx.moveTo(px,py)
        ctx.lineTo(px-.17*len,py+len)
        ctx.stroke()
      }
    }
  }
  function paint(){
    ctx.clearRect(0,0,w,h)
    if((mode==='off'||mode==='cloud'))return
    if(night)return moonlit()
    if(mode==='fog'){
      for(let i=0;i<7;i++){
        glow(w*(.1+i*.145+.12*Math.sin(t*.14+i)),h*(.55+.19*Math.cos(i*4+t*.09)),
          w*.43,h*(.1+i*.018),'#fff8e782')
      }
      return
    }
    if(mode==='rain'){
      ctx.fillStyle='#38465530'
      ctx.fillRect(0,0,w,h)
    }
    if(mode==='light'){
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
        ctx.strokeStyle=i%3?'#f5f4e284':'#47423e65'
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
        ctx.fillStyle='#fffac6'
        ctx.beginPath()
        ctx.arc(px,py,.7+z*1.5,0,Math.PI*2)
        ctx.fill()
        ctx.globalAlpha=1
      }
    }
  }
  let scrolled=-1000
  addEventListener('scroll',()=>{scrolled=performance.now()},{passive:true})
  function frame(){
    const now=performance.now()
    // Đang cuộn thì nhường máy cho việc cuộn, tranh trời đứng yên trong chốc lát.
    if(now-scrolled<150){last=now;timer=setTimeout(frame,150);return}
    t+=Math.min(.12,(now-last)/1000)
    last=now
    paint()
    const slow=mode==='fog'||(night&&mode==='sky'&&(select.value!=='auto'||(t-epoch)%22>1.42))
    if(mode!=='off'&&mode!=='cloud'&&!reduced.matches)timer=setTimeout(frame,slow?90:mode==='light'?66:42)
  }
  function resume(){
    clearTimeout(timer)
    if(!visible||document.hidden||!w)return
    if(!painting.complete){ctx.clearRect(0,0,w,h);return}
    last=performance.now()
    frame()
  }
  new ResizeObserver(()=>{
    w=canvas.clientWidth
    h=canvas.clientHeight
    artWidth=Math.max(w,h*3)
    artHeight=artWidth/3
    offset=(w-artWidth)*parseFloat(getComputedStyle(painting).objectPosition)/100
    shadeMoon()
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
  const fields={}
  function setWeather(period,value){
    window.bangAward?.('weather')
    chosen[period]=value
    try{
      localStorage.setItem('bang-weather-night',chosen.night)
      localStorage.setItem('bang-weather',chosen.day)
    }catch{}
    document.dispatchEvent(new Event('bang-choice'))
    if(period===(night?'night':'day')){
      select.value=value
      refresh()
    }
  }
  for(const [period,modes] of Object.entries({day:dayModes,night:nightModes})){
    const field=document.getElementById('weather-'+period)
    if(!field)continue
    fields[period]=field
    for(const [key,name] of Object.entries(modes))field.add(new Option(name,key))
    field.value=chosen[period]
    field.onchange=()=>setWeather(period,field.value)
  }
  select.onchange=()=>setWeather(night?'night':'day',select.value)
  window.addEventListener('pageshow',e=>{
    if(!e.persisted)return
    loadWeather()
    for(const [period,field] of Object.entries(fields))field.value=chosen[period]
    night=undefined
    refresh()
  })
  painting.addEventListener('load',resume)
  reduced.addEventListener('change',resume)
  document.addEventListener('bang-climate',refresh)
  document.addEventListener('bang-theme',refresh)
  document.addEventListener('visibilitychange',refresh)
  setInterval(()=>{if(!document.hidden&&select.value==='auto')refresh()},60000)
  refresh()
})()
