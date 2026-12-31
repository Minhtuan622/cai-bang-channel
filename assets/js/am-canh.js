// Non-musical nature sounds, synthesized on demand. No media downloads.
(()=>{
 const rain=document.querySelector('#rain')
 let raining=false
 const field=document.querySelector('#land-sound')
 const volume=document.querySelector('#loudness')
 const button=document.createElement('button')
 button.id='hush'
 button.hidden=true
 document.body.append(button)
 let context,gain,source,active,choice='off',level=35
 const names={rain:'Mưa ngoài hiên',brook:'Suối chảy',bamboo:'Lá trúc',summer:'Ve hè',cricket:'Dế đêm'}
 function save(key,value){try{localStorage.setItem(key,value)}catch{}}
 function buffer(type){
   const rate=24000,duration=16
   const data=context.createBuffer(2,rate*duration,rate)
   const tau=Math.PI*2
   for(let channel=0;channel<2;channel++){
     const a=data.getChannelData(channel)
     let low=0,mid=0,swirl=0
     for(let i=0;i<a.length;i++){
       const noise=Math.random()*2-1,t=i/rate
       low+=.055*(noise-low)
       mid+=.46*(noise-mid)
       swirl+=.0001*(noise-swirl)
       const gust=.55+.25*Math.sin(t*tau/8)+.16*Math.sin(t*tau*7/16+channel)
       if(type==='rain')a[i]=(.16*noise+.2*mid+.12*low)*(.7+.3*gust)+(Math.random()<.0012?.3*noise:0)
       if(type==='brook')a[i]=.58*low+.19*mid+.035*noise
       if(type==='bamboo')a[i]=(.65*low+.12*(noise-mid))*(gust+swirl*11)
       if(type==='summer')a[i]=low*.18+(.08*noise+.10*Math.sin(t*tau*3940+mid*2))*gust*(.7+.3*Math.sin(t*tau*91))
       if(type==='cricket')a[i]=low*.1
     }
     // Droplets and short trains of insect pulses.
     for(let t=.2;t<duration-.6;t+=type==='brook'?.03+Math.random()*.11:.64+Math.random()*.9){
       const drops=type==='brook'
       if(!drops&&type!=='cricket')break
       const f=drops?450+Math.random()*850:3650+channel*690
       const amp=(drops?.024:.05)*(.4+Math.random()*.6)
       const count=drops?1:3+Math.floor(Math.random()*3)
       for(let j=0;j<count;j++){
         const offset=Math.round((t+j*.065)*rate)
         const n=Math.round(rate*(drops?.068:.039))
         for(let i=0;i<n;i++){
           const p=i/n
           a[offset+i]+=amp*Math.sin(Math.PI*p)**2*Math.sin(tau*f*i/rate*(1+p*(drops?.35:.016)))
         }
       }
     }
     const overlap=rate*.12
     for(let i=0;i<overlap;i++){
       const k=i/overlap
       a[i]=a[i]*k+a[a.length-overlap+i]*(1-k)
     }
   }
   return data
 }
 function setVolume(){
   if(volume){
     volume.value=level
     document.querySelector('output[for=loudness]').textContent=level+'%'
   }
   if(gain)gain.gain.setTargetAtTime(level/100,context.currentTime,.035)
 }
 function stop(){
   if(source){source.stop();source.disconnect();source=null}
   if(context)context.close().catch(()=>{})
   context=gain=active=null
 }
 function show(){
   if(rain){
     rain.setAttribute('aria-pressed',String(raining))
     rain.textContent=raining?'Tắt tiếng mưa':'Bật tiếng mưa'
     document.querySelector('.window').classList.toggle('wet',raining)
   }
   button.hidden=document.documentElement.hasAttribute("data-am-hoi")||raining||choice==='off'||document.hidden
   button.textContent=context?.state==='running'?'Ⅱ  Tắt âm cảnh':'▷  Phát âm cảnh'
   button.title=names[active]||'Âm cảnh giang hồ'
 }
 function play(){
   if(field)field.value=choice
   if(document.documentElement.hasAttribute('data-am-hoi')||document.hidden||(!raining&&choice==='off')){stop();show();return}
   const type=raining?'rain':choice==='auto'?(document.documentElement.classList.contains('night')?'cricket':'brook'):choice
   try{
     if(!context){
       context=new AudioContext()
       gain=context.createGain()
       gain.gain.value=0
       gain.connect(context.destination)
       context.onstatechange=show
       setVolume()
     }
     context.resume().catch(show)
     if(active!==type){
       if(source){source.stop();source.disconnect()}
       source=context.createBufferSource()
       source.buffer=buffer(type)
       source.loop=true
       source.loopEnd=source.buffer.duration-.12
       source.connect(gain)
       source.start()
       active=type
     }
     show()
   }catch{
     stop()
     button.hidden=false
     button.textContent='Không phát được · Tắt'
   }
 }
 function sync(){
   try{
     const saved=localStorage.getItem('cb-sound')
     choice=saved==='auto'||Object.hasOwn(names,saved)?saved:'off'
     level=Math.min(100,Math.max(0,Number(localStorage.getItem('cb-volume')??35)))
   }catch{}
   setVolume()
   play()
 }
 function choose(value){
   choice=value
   save('cb-sound',choice)
   play()
 }
 if(rain)rain.onclick=()=>{raining=!raining;play()}
 if(field){
   field.onchange=()=>choose(field.value)
   volume.oninput=volume.onchange=()=>{level=Number(volume.value);setVolume();save('cb-volume',level)}
 }
 button.onclick=()=>{if(context?.state==='suspended')play();else choose('off')}
 document.addEventListener('bang-am-hoi',play)
 document.addEventListener('bang-theme',()=>{if(choice==='auto')play()})
 document.addEventListener('visibilitychange',()=>document.hidden?play():sync())
 window.addEventListener('pagehide',stop)
 window.addEventListener('pageshow',e=>{if(e.persisted)sync()})
 window.addEventListener('storage',e=>{if(['cb-sound','cb-volume'].includes(e.key))sync()})
 sync()
})()
