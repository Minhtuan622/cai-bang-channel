const clock=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Ho_Chi_Minh',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
const weatherNames={rain:'Mưa nhẹ',fog:'Sương',cloud:'Nhiều mây',wind:'Có gió',light:'Nắng',sky:'Trăng sao',meteor:'Sao băng',off:'Tắt hiệu ứng trời'}
const weatherArt={rain:'rain',fog:'fog',cloud:'cloud',wind:'wisps',light:'sun'}
const motives=new Set(['fire','lantern','moon','knot','flower','kite','drum','book','flag','wheat','lotus','rice','house','pine','tea'])
export function villageClock(date=new Date()){
 const time=clock.format(date)
 return {time,hour:Number(time.slice(0,2))}
}
export function villageLight(night,hour){
 if(night)return 'toi'
 if(hour>=5&&hour<10)return 'sang'
 if(hour>=15&&hour<18)return 'chieu'
 return 'trua'
}
export function villageContext(climate,night,date=new Date(),saver=false){
 const {time,hour}=villageClock(date)
 const lighting=villageLight(night,hour)
 const allowed=night?Object.keys(weatherNames):['rain','fog','cloud','wind','light','off']
 const effect=allowed.includes(climate?.choice)?climate.choice:'off'
 const source=effect==='off'?(climate?.source==='manual'?'Đã tắt hiệu ứng thời tiết':'Chưa có cảnh thời tiết'):
   climate.source==='manual'?'Cảnh bạn chọn':climate.source==='live'?'Theo dữ liệu thời tiết Bình Long (Open-Meteo)':'Cảnh ước lệ theo mùa và giờ Việt Nam'
 const weather=effect==='light'&&night?'Ánh đom đóm':weatherNames[effect]
 const event=climate?.festival
 const festival=event?.name&&event?.date?`${event.preview?'Trang trí thử: ':''}${event.name} · ${event.date}`:''
 return {time,lighting,effect,weather,source,festival,
   weatherArt:!saver&&!(night&&effect==='light')?weatherArt[effect]||'':'',
   festivalArt:!saver&&festival&&motives.has(event?.motif)?event.motif:''}
}
const localArt=id=>id?`url("${new URL('../img/muc/'+id+'.webp',import.meta.url).href}")`:'none'
export function installVillageAtmosphere(){
 const main=document.querySelector('main.lang,main[data-san]')
 if(!main||main.querySelector('.khong-khi-lang'))return
 const scene=main.querySelector('.tranh-hoi,.nen-san,#bai')
 const header=main.querySelector('.dinh,.khung-hoi,.ban-hoi')
 if(!scene||!header)return
 const bar=document.createElement('aside')
 bar.className='khong-khi-lang'
 bar.setAttribute('aria-label','Không khí hội làng')
 const time=document.createElement('span'),weather=document.createElement('span'),festival=document.createElement('span')
 time.className='gio-lang';weather.className='troi-lang';festival.className='le-lang'
 bar.append(time,weather,festival)
 if(main.matches('[data-san]'))header.after(bar)
 else header.before(bar)
 const decor=document.createElement('div')
 decor.className='khong-khi-canh'
 decor.setAttribute('aria-hidden','true')
 scene.append(decor)
 function update(){
  const state=villageContext(window.bangClimate,document.documentElement.classList.contains('night'),new Date(),window.bangSaver)
  const hue={sang:'Sớm',trua:'Ban ngày',chieu:'Chiều',toi:'Đêm'}
  time.textContent=`Giờ làng ${state.time} (Việt Nam) · Cảnh ${hue[state.lighting].toLowerCase()}`
  weather.textContent=state.weather+' · '+state.source
  festival.textContent=state.festival
  festival.hidden=!state.festival
  bar.dataset.lighting=state.lighting
  bar.style.setProperty('--le-lang',localArt(state.festivalArt))
  decor.dataset.sky=state.effect
  decor.hidden=state.effect==='off'
  decor.style.setProperty('--troi-lang',localArt(state.weatherArt))
 }
 update()
 document.addEventListener('bang-village-context',update)
 document.addEventListener('bang-theme',update)
 window.addEventListener('pageshow',update)
}
if(typeof document!=='undefined'){
 // Game pages load this through an asynchronous module import: DOMContentLoaded
 // may already have fired while readyState is still interactive. Schedule after
 // the map's own module also finishes its scene markup.
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',installVillageAtmosphere,{once:true})
 else setTimeout(installVillageAtmosphere,0)
}
