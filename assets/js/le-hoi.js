(()=>{
// Vietnamese lunar calendar, generated offline with @dqcai/vn-lunar 1.0.1.
// Each row contains MMDD for Tet, Hung Kings, Doan Ngo, Mid-Autumn, Nguyen Tieu, Phat Dan, Vu Lan.
const lunarDates=[
  '0129040705311006021205120906', // 2025
  '0217042606190925030305310827', // 2026
  '0206041606090915022005200816', // 2027
  '0126040405281003020905090903', // 2028
  '0213042306160922022705270824', // 2029
  '0202041206050912021605160813', // 2030
  '0123040106241001020606040901', // 2031
  '0211041906120919022505230820', // 2032
  '0131040906010908021405130809', // 2033
  '0219042806200926030506010828', // 2034
  '0208041706100916022205220818', // 2035
  '0128040605301004021105100905', // 2036
  '0215042406180924030105290825', // 2037
  '0204041306070913021805180815', // 2038
  '0124040305271002020705070903', // 2039
  '0212042006140920022605250822', // 2040
  '0201041006030909021505140811', // 2041
  '0122042906220928020506020830', // 2042
  '0210041906110917022405230819', // 2043
  '0130040705311005021305120808', // 2044
  '0217042606190925030305310827', // 2045
  '0206041506080915022005200816', // 2046
  '0126040405291004020905090904', // 2047
  '0214042206150922022805270824', // 2048
  '0202041106040911021605160813', // 2049
  '0123040106230930020606040831', // 2050
  '0211042006130919022505240820', // 2051
  '0201040906010907021505130809', // 2052
  '0218042806200926030406010828', // 2053
  '0208041706100916022205210818', // 2054
  '0128040605301005021105110906', // 2055
  '0215042406170924022905280825', // 2056
  '0204041306060913021805170814', // 2057
  '0124040206251002020705070902', // 2058
  '0212042106140921022605260822', // 2059
  '0202041006030909021605140810', // 2060
  '0121033106220928020406020829', // 2061
  '0209041906110917022305230819', // 2062
  '0129040806011006021205120809', // 2063
  '0217042606190925030205300827', // 2064
  '0205041506080914021905190816', // 2065
  '0126040405281003020905080904', // 2066
  '0214042306160923022805270824', // 2067
  '0203041106040911021705160812', // 2068
  '0123040106230929020605050831', // 2069
  '0211042006130919022505240820', // 2070
  '0131040906020908021405140810', // 2071
  '0219042706200926030406010828', // 2072
  '0207041606100916022105210818', // 2073
  '0127040505301005021005100905', // 2074
  '0215042406170924030105290826', // 2075
  '0205041306060912021905170814', // 2076
  '0124040206241001020705070901', // 2077
  '0212042106140920022605260822', // 2078
  '0202041106040910021605150811', // 2079
  '0122033006220927020506020829', // 2080
  '0209041806110917022305230819', // 2081
  '0129040705311006021205120808', // 2082
  '0217042606190926030305310827', // 2083
  '0206041406070914022005190816', // 2084
  '0126040305271003020905080903', // 2085
  '0214042206150922022805270823', // 2086
  '0203041206050911021705170813', // 2087
  '0124040106230929020705050830', // 2088
  '0210042006130918022405240820', // 2089
  '0130040906020908021305140810', // 2090
  '0218042806210927030406010829', // 2091
  '0207041606090916022105200817', // 2092
  '0127040505291005021005090905', // 2093
  '0215042406170924030105280825', // 2094
  '0205041306060913021905180814', // 2095
  '0125040206240930020805070901', // 2096
  '0212042106140920022605260821', // 2097
  '0201041106040909021505150811', // 2098
  '0121042906220928020406030830', // 2099
]
// Label, emblem, palette, date and a short inscription.
const holidays={
 year:['Tết Dương lịch','fire','gold','01/01','Năm mới, đường mới. Hẹn nhau ở quán cũ.'],
 tet:['Tết Nguyên đán','lantern','red','Mùng 1 tháng Giêng','Xuân về, mời chư vị chén trà đầu năm.'],
 full:['Tết Nguyên tiêu','moon','red','Rằm tháng Giêng','Trăng đầu năm soi lối về nhà.'],
 love:['Lễ Tình nhân','knot','rose','14/02','Có người cùng đi, đường xa cũng gần.'],
 women:['Quốc tế Phụ nữ','flower','rose','08/03','Tặng những người phụ nữ ta thương một nhành hoa.'],
 youth:['Ngày thành lập Đoàn','kite','jade','26/03','Tuổi trẻ còn bao nẻo đường để đi.'],
 hung:['Giỗ Tổ Hùng Vương','drum','gold','10/03 âm lịch','Dù ai đi ngược về xuôi, nhớ ngày Giỗ Tổ mùng mười tháng ba.'],
 book:['Ngày Sách và Văn hóa đọc Việt Nam','book','jade','21/04','Một trang sách mở ra muôn dặm đường.'],
 april:['Ngày Thống nhất','flag','red','30/04','Non sông liền một dải.'],
 may:['Quốc tế Lao động','wheat','gold','01/05','Mời những đôi tay cần mẫn nghỉ một tuần trà.'],
 victory:['Chiến thắng Điện Biên Phủ','drum','red','07/05','Nhớ về Điện Biên.'],
 birthday:['Ngày sinh Chủ tịch Hồ Chí Minh','lotus','rose','19/05','Tháng Năm, sen nở làng Sen.'],
 buddha:['Đại lễ Phật đản','lotus','gold','Rằm tháng Tư','Sen nở giữa mùa hạ.'],
 children:['Quốc tế Thiếu nhi','kite','jade','01/06','Thả diều thôi, hôm nay ai cũng được làm trẻ con.'],
 ngo:['Tết Đoan Ngọ','rice','jade','05/05 âm lịch','Bánh ú đã gói, mời khách ghé nhà.'],
 family:['Ngày Gia đình Việt Nam','house','gold','28/06','Nhà còn đợi cơm, nhớ về sớm nhé.'],
 memory:['Ngày Thương binh – Liệt sĩ','candle','bronze','27/07','Thành kính tưởng nhớ và tri ân.'],
 august:['Cách mạng Tháng Tám','flag','red','19/08','Nhớ mùa thu tháng Tám.'],
 parents:['Lễ Vu Lan','lotus','rose','Rằm tháng Bảy','Một bông hồng cài áo, một lòng nhớ mẹ cha.'],
 sep:['Quốc khánh','flag','red','02/09','Việt Nam trong tim mỗi người.'],
 school:['Ngày khai giảng','book','jade','05/09','Tiếng trống đầu năm gọi bạn đến trường.'],
 moon:['Tết Trung thu','moon','gold','Rằm tháng Tám','Trăng tròn, trà nóng, bánh chia đều.'],
 capital:['Ngày Giải phóng Thủ đô','flag','red','10/10','Hà Nội mùa thu, cờ bay trên phố.'],
 vnwomen:['Ngày Phụ nữ Việt Nam','lotus','rose','20/10','Gửi một đóa sen đến những người phụ nữ Việt Nam.'],
 teachers:['Ngày Nhà giáo Việt Nam','book','jade','20/11','Một chữ cũng là thầy, nửa chữ cũng là thầy.'],
 army:['Ngày thành lập Quân đội Nhân dân Việt Nam','flag','red','22/12','Gửi lời tri ân người lính.'],
 christmas:['Giáng sinh','pine','jade','24 – 25/12','Đêm đông, quán nhỏ vẫn sáng đèn.']
}
const events=Object.fromEntries(Object.entries(holidays).map(([id,[name]])=>[id,name]))
const solarDays={101:'year',214:'love',308:'women',326:'youth',421:'book',430:'april',501:'may',
 507:'victory',519:'birthday',601:'children',628:'family',727:'memory',819:'august',902:'sep',
 905:'school',1010:'capital',1020:'vnwomen',1120:'teachers',1222:'army',1224:'christmas',1225:'christmas',1231:'year'}
const localDate=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Ho_Chi_Minh'})
function festival(date){
  const [y,m,d]=localDate.format(date).split('-').map(Number)
  const solar=solarDays[m*100+d]
  const days=lunarDates[y-2025]?.match(/.{4}/g)||[]
  const delta=days.map(s=>(Date.UTC(y,m-1,d)-Date.UTC(y,Number(s.slice(0,2))-1,Number(s.slice(2))))/86400000)
  if(delta[0]===0)return 'tet'
  if(delta[1]===0)return 'hung'
  if(solar)return solar
  const exact=['tet','hung','ngo','moon','full','buddha','parents'][delta.indexOf(0)]
  if(exact)return exact
  if(delta[0]>=-5&&delta[0]<=6)return 'tet'
  if(delta[3]>=-2&&delta[3]<0)return 'moon'
  return ''
}
const stage=document.querySelector('.weather')
const root=new URL('../../',document.currentScript.src)
const select=document.querySelector('#festival-setting')||document.createElement('select')
const choices={auto:'Theo lịch Việt Nam',off:'Tắt trang trí',...events}
for(const [key,label] of Object.entries(choices))select.add(new Option(label,key))
const query=new URL(location.href).searchParams.get('le')
try{
  const prior=sessionStorage.getItem('cb-fest-preview')
  if(localStorage.getItem('cb-fest')==='off')select.value='off'
  if(Object.hasOwn(events,prior))select.value=prior
}catch{}
if(Object.hasOwn(events,query)){
  select.value=query
  try{sessionStorage.setItem('cb-fest-preview',query)}catch{}
}
let control
if(stage && !stage.closest(".scene-preview")){
 const group=document.createElement('div')
 group.className='scene-tools'
 group.append(stage.querySelector('label'))
 stage.append(group)
 control=document.createElement('label')
 control.className='fest-picker'
 control.innerHTML=`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">
 <path d="M12 1v3M8 4h8M8 17h8M12 17v5m-3-3v2m6-2v2"/>
 <ellipse cx="12" cy="10.5" rx="9" ry="6.5"/><ellipse cx="12" cy="10.5" rx="4" ry="6.5"/></svg><span aria-hidden="true"></span>`
 const choice=select.cloneNode(true)
 choice.setAttribute('aria-label','Trang trí lễ Tết')
 choice.onchange=()=>choose(choice.value)
 control.append(choice)
 group.prepend(control)
}
const ink=id=>new URL('assets/img/muc/'+id+'.webp',root).href
// Riềm thưa, chừa khoảng trống hai bên mỗi hình.
function border(id){
 const tile=document.createElement('canvas')
 tile.width=148;tile.height=36
 const event=current
 load(ink(id)).then(img=>{
  if(current!==event)return
  const width=32*img.width/img.height
  tile.getContext('2d').drawImage(img,74-width/2,1,width,32)
  document.documentElement.style.setProperty('--fest-edge','url("'+tile.toDataURL()+'")')
 }).catch(()=>{})
}
const mark=id=>'url("'+ink(id)+'")'
const motif=id=>({memory:'lotus',family:'tea',full:'lantern'}[id]||holidays[id][1])
const second={tet:'cake',year:'lantern',moon:'tea',hung:'house',school:'book',teachers:'flower',victory:'flag',full:'lotus',family:'tea',youth:'bamboo',children:'kite',parents:'flower',christmas:'pine',ngo:'rice'}
const seasons=[['peach','meadow'],['summer','pond'],['maple','wheat'],['bare','reed']]
const vnHour=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Ho_Chi_Minh',hour:'2-digit',hourCycle:'h23'})
const read=k=>{try{return localStorage.getItem(k)}catch{return null}}
let sky,branch,grass,stamp,autoMode
const toggle=document.querySelector('#season-on')
if(toggle){
 toggle.checked=read('cb-season')!=='off'
 toggle.onchange=()=>{
  try{localStorage.setItem('cb-season',toggle.checked?'auto':'off')}catch{}
  refreshFest()
 }
}
function weather(){
 try{
  const data=JSON.parse(read('cb-binh-long'))
  if(data&&Number.isFinite(data.time)&&Date.now()>=data.time&&Date.now()-data.time<1800000&&['clear','rain','fog','wind','cloud'].includes(data.mode))return data.mode
 }catch{}
}
let pending=false,retry=0
async function forecast(){
 if(pending||weather()||Date.now()<retry||window.bangSaver)return
 pending=true
 retry=Date.now()+300000
 try{
  const result=await fetch('https://api.open-meteo.com/v1/forecast?latitude=11.65&longitude=106.61&current=weather_code,wind_speed_10m',{referrerPolicy:'no-referrer',signal:AbortSignal.timeout(6000)})
  if(!result.ok)return
  const {weather_code:c,wind_speed_10m:v}=(await result.json()).current
  if(!Number.isFinite(c))return
  const mode=c>=50?'rain':c>=45?'fog':v>=20?'wind':c>=2?'cloud':'clear'
  localStorage.setItem('cb-binh-long',JSON.stringify({time:Date.now(),mode}))
  refreshFest()
 }catch{}finally{pending=false}
}
function climate(event){
 const now=new Date(),hour=Number(vnHour.format(now))
 const month=Number(localDate.format(now).slice(5,7))
 const night=document.documentElement.classList.contains('night')
 const period=night?'night':'day'
 const saved=read(night?'bang-weather-night':'bang-weather')
 const modes=night?['auto','rain','fog','cloud','wind','light','sky','meteor','off']:['auto','rain','fog','cloud','wind','light','off']
 const manual=modes.includes(saved)?saved:'auto'
 const real=weather()
 if(manual==='auto')forecast()
 const mode=real||(hour<7?'fog':month>=5&&month<=10&&hour>=14&&hour<18?'rain':'clear')
 autoMode=mode==='clear'?(night?'sky':'light'):mode
 const choice=manual==='auto'?autoMode:manual
 sky=({rain:'rain',fog:'fog',cloud:'cloud',wind:'wisps',light:night?'glow':'sun',sky:'stars',meteor:'meteor'})[choice]
 const season=Math.floor(((month+10)%12)/3)
 ;[branch,grass]=read('cb-season')==='off'?[]:seasons[season]
 const style=document.documentElement.style
 style.setProperty('--canh',branch?mark(branch):'none')
 style.setProperty('--grass',grass?mark(grass):'none')
 style.setProperty('--air',['fog','sun','wisps','cloud','rain'].includes(sky)?mark(sky):'none')
 window.bangClimate={period,autoMode,live:!!real,choice,source:manual!=='auto'?'manual':real?'live':'season',
   festival:event?{name:holidays[event][0],date:holidays[event][3],motif:motif(event),preview:select.value!=='auto'}:null}
 const source=document.querySelector('#weather-source')
 if(source)source.textContent=manual!=='auto'?'Đang dùng cảnh bạn chọn.':real?'Thời tiết Bình Long · Open-Meteo':'Đang dùng cảnh theo mùa và giờ Việt Nam.'
}
const chip=document.createElement('span')
chip.className='fest-chip'
document.querySelector('.vn-clock')?.after(chip)
const end=document.createElement('p')
end.className='fest-end'
document.querySelector('.farewell')?.prepend(end)
let current
function refreshFest(){
  const event=select.value==='auto'?festival(new Date()):select.value==='off'?'':select.value
  if(control){
    control.querySelector('select').value=select.value
    control.querySelector('span').textContent=events[event]||'Lễ hội'
    control.title=events[event]||'Trang trí lễ Tết'
  }
  climate(event)
  document.dispatchEvent(new Event('bang-village-context'))
  const next=[event,branch,sky,document.documentElement.classList.contains('night')].join('/')
  if(next===stamp)return
  stamp=next
  current=event
  for(const result of painted.values())result.then(url=>setTimeout(()=>URL.revokeObjectURL(url),30000),()=>{})
  painted.clear()
  document.dispatchEvent(new Event('bang-climate'))
  const html=document.documentElement
  html.removeAttribute('data-festival')
  html.removeAttribute('data-palette')
  html.style.removeProperty('--fest-edge')
  html.style.removeProperty('--fest-mark')
  html.style.removeProperty('--fest-scene')
  chip.textContent=end.textContent=''
  if(!event){queueMicrotask(dressAll);return}
  const [name,icon,palette,date,line]=holidays[event]
  html.dataset.festival=event
  html.dataset.palette=palette
  // Hình biểu tượng của dịp lễ, in chìm hai đầu thanh menu.
  border(motif(event))
  html.style.setProperty('--fest-mark',mark(motif(event)))
  chip.textContent=name+' · '+date
  end.textContent=line
  queueMicrotask(dressAll)
}
// Điểm thêm vào tranh thủy mặc. Mỗi bức: [chỗ treo...], [chỗ đặt...], mỗi chỗ là [ngang, dọc, cỡ] theo tỉ lệ tranh.
const spots={
 'giang-ho':[[[.48,0,1],[.95,0,.75]],[[.52,1,.8]]],
 'hoi-quan':[[[.41,0,1.1],[.55,0,.8]],[[.43,1,1]]],
 'hoi-du-ky':[[[.42,0,1],[.9,0,.9]],[[.9,1,.9]]],
 'hoi-doi-thuong':[[[.86,0,.95]],[[.9,1,.9]]],
 'hoi-tam-su':[[[.64,0,.9],[.9,0,1]],[[.89,1,.85]]],
 'len-duong':[[[.37,0,1],[.52,0,.75]],[[.45,1,.85]]],
 'quan-nuoc':[[[.5,0,.6],[.84,0,.65]],[[.9,1,.55]]],
 'the-chuyen':[[[.45,0,.85],[.9,0,.9]],[[.1,1,.85]]],
 'the-hoi-quan':[[[.57,0,.85],[.85,0,.8]],[[.92,1,.8]]],
 'the-nhat-ky':[[[.3,0,.65],[.66,0,.65]],[[.93,1,.7]]],
 'doi':[[[.34,0,1],[.92,0,.8]],[[.56,1,.9]]],
}
const painting=url=>{
 const m=url&&url.match(/(?:^|\/)([a-z-]+?)(-dem)?\.webp$/)
 return m&&Object.hasOwn(spots,m[1])?{name:m[1],night:Boolean(m[2])}:null
}
const paints=new Map()
function load(src){
 if(paints.has(src))return paints.get(src)
 const job=new Promise((done,fail)=>{
  const i=new Image()
  i.decoding='async'
  i.onload=()=>done(i)
  i.onerror=()=>{paints.delete(src);fail()}
  i.src=src
 })
 if(src.includes('/img/muc/'))paints.set(src,job)
 return job
}
// Góc cành, chân cỏ và khoảng trời trống riêng cho từng bố cục.
const framing={
 'giang-ho':[1,.37,.53], 'hoi-quan':[1,.51,.47], 'doi':[1,.64,.62],
 'hoi-du-ky':[0,.96,.68], 'hoi-doi-thuong':[1,.07,.52],
 'hoi-tam-su':[1,.93,.4], 'len-duong':[1,.53,.63],
 'quan-nuoc':[0,.96,.53], 'the-chuyen':[1,.04,.47],
 'the-hoi-quan':[0,.92,.66], 'the-nhat-ky':[1,.08,.46]
}
const painted=new Map()
function paint(url,event,original){
 const key=stamp+' '+url
 if(!painted.has(key))painted.set(key,(async()=>{
  const {name,night}=painting(url)
  const [right,foot,horizon]=framing[name]
  const air=sky,icon=event&&motif(event)
  const ids=[event==='tet'&&branch?'mai':branch,grass,air==='glow'||air==='stars'||air==='meteor'?null:air,icon,event&&(second[event]||icon)]
  const [base,twig,plants,cloud,fest,object]=await Promise.all([original||load(url),...ids.map(i=>i&&load(ink(i)).catch(()=>null))])
  const w=base.naturalWidth,h=base.naturalHeight
  const layer=document.createElement('canvas')
  layer.width=w;layer.height=h
  const pen=layer.getContext('2d')
  pen.drawImage(base,0,0)
  function draw(img,x,y,size,alpha=1,flip=false,anchor=.5){
   if(!img)return
   const height=h*size,width=height*img.width/img.height
   pen.save()
   pen.globalAlpha=alpha
   pen.translate(w*x,h*y)
   pen.scale(flip?-1:1,1)
   pen.drawImage(img,-width/2,-height*anchor,width,height)
   pen.restore()
  }
  if(cloud){
   const fog=air==='fog',rain=air==='rain'
   draw(cloud,horizon,fog?.72:.15,fog?.58:.72,night?.2:rain?.53:.32)
   if(rain){
    pen.fillStyle='#26344426';pen.fillRect(0,0,w,h)
    pen.strokeStyle='#cfdbee66';pen.lineWidth=h/900
    pen.beginPath()
    for(let i=0;i<420;i++){
     const x=w*((i*.61803)%1),y=h*((i*i*.389)%1)
     pen.moveTo(x,y);pen.lineTo(x-h*.009,y+h*.033)
    }
    pen.stroke()
   }
  }else if(night&&air){
   for(let i=1;i<60;i++){
    const x=w*(horizon+.34*Math.sin(i*8)),y=h*((i*.3741)%(air==='glow'?.28:.43)+(air==='glow'?.58:0))
    pen.fillStyle=air==='glow'?'#ffda75ba':'#fff5dcb0'
    pen.beginPath();pen.arc(x,y,h*(.0008+i%4*.0005),0,7);pen.fill()
   }
   if(air==='meteor'){
    pen.strokeStyle='#fff3d2aa';pen.lineWidth=h/600
    pen.beginPath();pen.moveTo(w*horizon,h*.03);pen.lineTo(w*horizon-h*.16,h*.19);pen.stroke()
   }
  }
  if(night)pen.filter='brightness(65%) saturate(75%)'
  // Lật cành để rủ từ mép tranh.
  pen.save();pen.translate(right?w:0,0);pen.scale(right?-1:1,-1)
  if(twig)pen.drawImage(twig,-.03*h,-.29*h,.39*h,.34*h)
  pen.restore()
  draw(plants,foot,1.035,.26,.91,right,1)
  if(fest){
   const [top,bottom]=spots[name]
   const hangs=['lantern','moon','knot','pine'].includes(icon)
   if(hangs||['fire','kite'].includes(icon)){
    top.forEach(([x,,s],i)=>{
     const y=i?.05:.085
     if(hangs){
      pen.strokeStyle='#774020';pen.lineWidth=h*.003
      pen.beginPath();pen.moveTo(x*w,0);pen.lineTo(x*w,y*h);pen.stroke()
     }
     draw(fest,x,y,s*(i?.19:.26),1,false,0)
    })
   }
   for(const [x,y,s] of bottom){
    draw(object,name==='doi'?.87:x,y+.01,s*(icon==='flag'?.37:.26),1,false,1)
    if(!hangs&&ids[3]!==ids[4])draw(fest,name==='doi'?.71:x-.09,1,.18,1,false,1)
   }
  }
  const blob=await new Promise(done=>layer.toBlob(done,'image/jpeg',.9))
  return URL.createObjectURL(blob)
 })())
 return painted.get(key)
}
// Dùng cùng bản tranh khi in danh thiếp và thiệp góp chuyện lên canvas.
window.bangLandscape=async src=>{
 const url=absolute(src)
 if(!current&&!branch&&!sky)return url
 try{return await paint(url,current)}catch{return url}
}
const absolute=src=>new URL(src,location.href).href
async function dress(img){
 const src=img.getAttribute('src')
 if(!src)return
 if(!src.startsWith('blob:')){
  if(!painting(src)){delete img.dataset.goc;return}
  img.dataset.goc=src
  img.dataset.gocSet=img.getAttribute('srcset')||''
 }else if(img.dataset.phu===stamp)return
 const goc=img.dataset.goc
 if(!goc)return
 if(!current&&!branch&&!sky){
  delete img.dataset.phu
  if(!src.startsWith('blob:'))return
  if(img.dataset.gocSet)img.srcset=img.dataset.gocSet
  img.src=goc
  return
 }
 // Ghép trên ảnh trình duyệt đã chọn theo kích thước màn hình.
 const event=current,version=stamp
 try{
  let url
  if(src.startsWith('blob:')){
   url=await paint(img.dataset.chosen||absolute(goc),event)
  }else{
   await img.decode()
   if(version!==stamp||img.getAttribute('src')!==src)return
   const chosen=img.currentSrc||absolute(goc)
   img.dataset.chosen=chosen
   // srcset có thể trả naturalWidth theo CSS thay vì số điểm ảnh thật.
   url=await paint(chosen,event,img.srcset?null:img)
  }
  if(version!==stamp||img.dataset.goc!==goc||img.getAttribute('src')!==src)return
  img.dataset.phu=version
  img.removeAttribute('srcset')
  img.src=url
 }catch{}
}
const watched=new WeakSet()
const pendingImages=new WeakSet()
function schedule(img){
 if(pendingImages.has(img))return
 pendingImages.add(img)
 const start=()=>{pendingImages.delete(img);if(img.isConnected)dress(img)}
 if(window.requestIdleCallback)requestIdleCallback(start,{timeout:500})
 else setTimeout(start,32)
}
function dressImage(img){
 if(!img.dataset.day&&!img.dataset.goc&&!painting(img.getAttribute('src')))return
 if(!watched.has(img)){
  watched.add(img)
  new MutationObserver(()=>{
   if(!img.getAttribute('src')?.startsWith('blob:'))schedule(img)
  }).observe(img,{attributes:true,attributeFilter:['src','srcset']})
 }
 if(img.getAttribute('src'))schedule(img)
}
const foot=document.querySelector('footer.wrap')
let showFoot=false
if(foot&&window.IntersectionObserver&&!document.querySelector('.mast')){
 const observer=new IntersectionObserver(entries=>{
  if(!entries[0].isIntersecting)return
  showFoot=true
  observer.disconnect()
  foot.classList.add('near')
  dressGrounds()
 },{rootMargin:'240px'})
 observer.observe(foot)
}else{
 showFoot=true
 foot?.classList.add('near')
}
// Tranh làm nền bằng CSS: ghép rồi đưa lại qua biến --t-<tên tranh>.
const grounds=[['.community','hoi-quan'],['.lead','giang-ho'],['.mast,footer.wrap','doi']]
async function dressGrounds(){
 const night=document.documentElement.classList.contains('night')
 const event=current,version=stamp
 for(const [where,name] of grounds){
  if(version!==stamp)return
  if(name==='doi'&&!showFoot)continue
  const variable=`--t-${name}${night?'-dem':''}`
  for(const v of [`--t-${name}`,`--t-${name}-dem`])document.documentElement.style.removeProperty(v)
  if((!event&&!branch&&!sky)||!document.querySelector(where)||(where==='.lead'&&(night||innerWidth>760)))continue
  try{
   const compact=window.bangSaver||(name==='doi'&&!document.querySelector('.mast')&&innerWidth*devicePixelRatio<=1600)
   const url=await paint(new URL('assets/img/'+(compact?'small/':'')+name+(night?'-dem':'')+'.webp',root).href,event)
   if(version===stamp)document.documentElement.style.setProperty(variable,`url("${url}")`)
  }catch{}
 }
}
function dressAll(){
 document.querySelectorAll('img').forEach(dressImage)
 dressGrounds()
}
new MutationObserver(list=>{
 for(const change of list)for(const node of change.addedNodes){
  if(node.nodeName==='IMG')dressImage(node)
  else node.querySelectorAll?.('img').forEach(dressImage)
 }
}).observe(document.body,{childList:true,subtree:true})
document.addEventListener('bang-theme',refreshFest)
matchMedia('(max-width:760px)').addEventListener('change',dressGrounds)

function choose(value){
 select.value=value
 try{
  if(Object.hasOwn(events,value))sessionStorage.setItem('cb-fest-preview',value)
  else{
   sessionStorage.removeItem('cb-fest-preview')
   localStorage.setItem('cb-fest',value)
  }
 }catch{}
 const url=new URL(location.href)
 url.searchParams.delete('le')
 history.replaceState(history.state,'',url)
 refreshFest()
}
select.onchange=()=>choose(select.value)
refreshFest()
window.addEventListener('storage',refreshFest)
document.addEventListener('bang-choice',refreshFest)
setInterval(()=>{if(!document.hidden)refreshFest()},60000)
document.addEventListener('visibilitychange',refreshFest)
window.addEventListener('pageshow',e=>{
 if(!e.persisted)return
 try{select.value=sessionStorage.getItem('cb-fest-preview')||localStorage.getItem('cb-fest')||'auto'}catch{}
 refreshFest()
})
})()
