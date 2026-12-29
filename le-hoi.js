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
const footer=document.querySelector('footer')
const ribbon=document.createElement('div')
ribbon.className='fest-ribbon'
document.querySelector('header').after(ribbon)
const end=document.createElement('div')
end.className='fest-end wrap'
footer.before(end)
const picker=document.createElement('label')
picker.className='calendar-select'
picker.append('Trang trí lễ hội ')
const select=document.createElement('select')
select.setAttribute('aria-label','Lịch lễ hội')
picker.append(select)
footer.append(picker)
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
const art=document.createElement('div')
art.className='fest-art'
art.setAttribute('aria-hidden','true')
let control
if(stage){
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
 stage.append(art)
}
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
function star(r,inner,n=5){
  return repeat(n*2,i=>{
    const a=i*Math.PI/n,s=i%2?inner:r
    return (s*Math.sin(a)).toFixed(2)+','+(-s*Math.cos(a)).toFixed(2)+' '
  })
}
const cord='<path d="M80 0V69" stroke="#9a5330" stroke-width="3"/>'
const tassel=`<g stroke="#a32717" stroke-width="3"><path d="M80 163v32"/>
<path fill="#bd3820" d="M76 185h8l5 36-9-2-9 2z"/><circle cx="80" cy="181" r="5" fill="#ffcd5b"/>
<path d="M77 194l-2 24m6-24 2 24" stroke="#f19747" stroke-width="1.5"/></g>`
const branch=`<path d="M-6 4Q39 30 86 27L139 4M39 21L14 56M73 27l28 23 39 4" stroke="#513122" stroke-width="5" fill="none"/>
${[[28,21],[86,28],[118,14],[20,51],[119,53],[53,22],[101,44]].map(([x,y],i)=>`<g transform="translate(${x} ${y}) rotate(${i*25}) scale(${i%2?.64:1})">
${repeat(5,j=>`<ellipse transform="rotate(${72*j})" cy="-8" rx="6" ry="8" fill="#ffd657" stroke="#db8525"/>`)}
<circle r="4" fill="#ac4720"/></g>`).join('')}`
const lantern=`<g class="lit">
<ellipse cx="80" cy="115" rx="64" ry="49" fill="url(#silk)" stroke="#872913" stroke-width="3"/>
${[24,46].map(rx=>`<ellipse cx="80" cy="115" rx="${rx}" ry="49" fill="none" stroke="#ffd272" stroke-width="2"/>`).join('')}
<path d="M56 67h48M56 163h48" stroke="#74371d" stroke-width="12"/>
<path d="M56 67h48M56 163h48" stroke="#fac565" stroke-width="4"/>
<path d="M31 115q49-27 98 0-49 27-98 0" fill="#98221c" stroke="#ffce65"/>
<circle cx="80" cy="115" r="8" fill="#ffdd78"/></g>`
const moon=`<g transform="translate(80 116)" class="lit">
<circle r="61" fill="none" stroke="#e99130" stroke-width="5" stroke-dasharray="4 3"/>
<polygon points="${star(61,23.3)}" fill="url(#silk)" stroke="#ffd566" stroke-width="4"/>
${repeat(5,i=>`<path transform="rotate(${72*i})" d="M0-59L14-18 0 0-14-18Z" stroke="#ffcb65" fill="${i%2?'#dc421a':'#ffb83f'}" stroke-width="1.5"/>`)}
<circle r="11" fill="#ffd972" stroke="#983828" stroke-width="3"/></g>`
const drum=`<g transform="translate(80 115)" class="lit">
<circle r="60" fill="#704521" stroke="#f5c36a" stroke-width="3"/>
${[55,43,38,15].map(r=>`<circle r="${r}" fill="none" stroke="#e4a754" stroke-width="2"/>`).join('')}
${repeat(24,i=>`<path d="M-6-45L0-54 6-45Z" transform="rotate(${15*i})" fill="#d6a159"/>`)}
<polygon points="${star(36,17,14)}" fill="#f8c669"/><circle r="12" fill="#f9d78d"/></g>`
const flag=`<path d="M7 29 80 3 153 29" fill="none" stroke="#986435" stroke-width="2"/>
<path d="M2 29H158" stroke="#b58446" stroke-width="6"/>
<path d="M5 32h150v100H5z" fill="#da251d"/><polygon transform="translate(80 82)" points="${star(30,11.46)}" fill="#ff0"/>`
const rice=`<g stroke="#d0b568" stroke-width="3" stroke-linejoin="round">
<path fill="#374d31" d="M12 122L81 55l65 80-64 36Z"/>
<path fill="#7f9346" d="M12 122L81 55l1 116Z"/>
<path fill="#536d36" d="M82 171L81 55l65 80Z"/>
<path fill="none" d="M29 105l53 32 48-23M54 81l28 35 27-26M81 56v113"/></g>`
function firework(x,y,r,color){
 return `<g transform="translate(${x} ${y}) scale(${r})" class="lit">
 ${repeat(18,i=>`<path transform="rotate(${20*i})" d="M0-9Q4-24 0-${i%2?38:54}m-1-7v-2" fill="none" stroke="${i%2?color:'#e9992d'}" stroke-width="4" stroke-linecap="round"/>`)}
 </g>`
}
const lotus=`<g transform="translate(80 150)" stroke="#80382f" stroke-width="2">
${[-68,68,-44,44,-22,22,0].map((a,i)=>`<path transform="rotate(${a})" d="M0 0Q-37-26 0-80Q37-26 0 0" fill="${i<4?'#c55561':'#ffad99'}"/>`).join('')}
<path d="M0 3Q-28 28-69 4Q-33-7 0 3Q35-7 69 4Q26 28 0 3" fill="#63845c"/>
<ellipse rx="14" ry="7" fill="#ffce5e"/></g>`
const flower=`<g transform="translate(80 116)">
${repeat(9,i=>`<ellipse transform="rotate(${40*i})" cy="-31" rx="18" ry="32" fill="${i%2?'#f2a18f':'#ce5864'}" stroke="#84332d" stroke-width="2"/>`)}
<circle r="22" fill="#ffcc60" stroke="#a54a34" stroke-width="4"/></g>`
const kite=`<g stroke="#623826" stroke-width="3" stroke-linejoin="round">
<path d="M80 47 141 93 80 171 19 93Z" fill="#edbc46"/>
<path d="M80 47 141 93 80 102 19 93 80 171 80 47" fill="#c43e2d"/>
<path d="M19 93Q80 68 141 93L80 102Z" fill="#549687"/></g>`
const book=`<g stroke="#633923" stroke-width="4" stroke-linejoin="round">
<path d="M9 75H151V163H9Z" fill="#396c65"/>
<path d="M80 157Q48 138 16 149V63Q50 55 80 75Q110 55 144 63V149Q105 138 80 157V75" fill="#fff0cb"/>
${repeat(4,i=>`<path transform="translate(0 ${i*13})" d="M27 82q19-3 40 8m26 0q18-10 40-8" fill="none" stroke="#9e693b" stroke-width="3"/>`)}
<path d="M89 72v54l8-10 8 5V65" stroke="none" fill="#bf3921"/></g>`
const wheat=`<g fill="#f3bf55" stroke="#865126" stroke-width="2">${[-32,0,32].map(a=>`<g transform="translate(80 164) rotate(${a})">
<path stroke-width="4" d="M0 0v-96"/><ellipse cy="-100" rx="7" ry="14"/>
${repeat(4,i=>`<g transform="translate(0 ${-80+i*16})"><ellipse cx="-10" rx="7" ry="14" transform="rotate(-38 -10 0)"/><ellipse cx="10" rx="7" ry="14" transform="rotate(38 10 0)"/></g>`)}</g>`).join('')}</g>`
const pine=`<path d="M80 168v-40" stroke="#71402b" stroke-width="14"/>
<path fill="#266255" stroke="#dfb760" stroke-width="3" d="M80 48 37 99H55L24 130H47L12 159H148L113 130H136L105 99H123Z"/>
<polygon transform="translate(80 54)" points="${star(22,9)}" fill="#ffca55"/>
<path d="M47 92Q71 115 111 95M42 124Q86 151 119 121" fill="none" stroke="#ffd78e" stroke-width="5"/>
<circle cx="72" cy="113" r="7" fill="#e94932"/><circle cx="99" cy="144" r="7" fill="#ef6040"/>`
const candle=`<path fill="#efd6a5" stroke="#b6783b" stroke-width="3" d="M62 103h36v60H62z"/>
<path d="M80 102Q50 94 83 44Q80 62 93 75Q106 98 80 102" fill="#e9992d"/><path d="M80 103Q64 95 82 74Q93 96 80 103" fill="#fff5bd"/>
<path d="M40 161h80l-10 10H50Z" fill="#975728"/>`
const house=`<path d="M29 97H131V165H29Z" fill="#ffd696" stroke="#7a4026" stroke-width="4"/>
<path d="M4 100Q30 96 80 51Q130 96 156 100L138 110H22Z" fill="#a53924" stroke="#7a4026" stroke-width="4"/>
<path d="M65 166v-42h30v42" fill="#693727"/>`
const knot=`<g transform="translate(80 112) rotate(45)" fill="none" stroke="#c8383e" stroke-width="14">
${repeat(4,i=>`<rect transform="rotate(${90*i})" x="-44" y="-44" width="44" height="44" rx="14"/>`)}</g>
<path d="M80 85l27 27-27 27-27-27z" fill="#eaa134" stroke="#8c2c20" stroke-width="4"/>`
const icons={lotus,flower,kite,book,wheat,pine,candle,house,knot,lantern,moon,drum,rice,flag,
 fire:firework(60,80,.9,'#ee6436')+firework(115,133,.7,'#ffcc67')}
const companions={
  flag:['drum','lotus'],book:['flower','wheat'],candle:['lotus','lotus'],lantern:['flower','knot'],
  moon:['lantern','moon'],flower:['lotus','flower'],kite:['fire','kite'],wheat:['wheat','flag'],
  drum:['drum','flag'],lotus:['lotus','flower'],pine:['pine','fire'],house:['lantern','house'],
  fire:['fire','lantern'],rice:['rice','wheat'],knot:['flower','knot']
}
const defs=document.createElementNS('http://www.w3.org/2000/svg','svg')
defs.classList.add('fest-defs')
defs.setAttribute('aria-hidden','true')
document.body.prepend(defs)
const seal='<svg aria-hidden="true" class="fest-emblem" viewBox="0 0 160 160"><use href="#fest-sign" y="-34"/></svg>'
const flourish=`<svg aria-hidden="true" class="fest-cloud" viewBox="0 0 210 42">
<path d="M0 30H145Q160 30 160 21C160 7 142 8 142 17Q142 22 148 22H48M85 15h32C130 15 125 4 138 4Q160-3 167 17Q181 7 190 20H209M130 37H186Q199 37 191 28H173" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`
const headings=[...document.querySelectorAll('main section>h2,main .row>h2,main .bar>h2,main article.prose h1,main .desk-title h2,main .diary h1,main .route h1,main .welcome h1,main .mast h1')].filter(h=>!h.closest('dialog'))
const main=document.querySelector('main')
const rails=document.createElement('div')
rails.className='fest-rails'
rails.setAttribute('aria-hidden','true')
main.before(rails)
let current
function refreshFest(){
  const event=select.value==='auto'?festival(new Date()):select.value==='off'?'':select.value
  if(control){
    control.querySelector('select').value=select.value
    control.querySelector('span').textContent=events[event]||'Lễ hội'
    control.title=events[event]||'Trang trí lễ Tết'
  }
  if(event===current)return
  current=event
  const html=document.documentElement
  html.removeAttribute('data-festival')
  html.removeAttribute('data-palette')
  for(const el of [ribbon,art,end,rails,defs])el.replaceChildren()
  document.querySelectorAll('.fest-detail').forEach(node=>node.remove())
  if(!event)return
  const [name,icon,palette,date,line]=holidays[event]
  html.dataset.festival=event
  html.dataset.palette=palette
  const [side,accent]=companions[icon]
  defs.innerHTML=`<defs><radialGradient id="silk"><stop stop-color="#ffab38"/><stop offset=".65" stop-color="#de391c"/><stop offset="1" stop-color="#94161a"/></radialGradient>
  <g id="fest-sign">${icons[icon]}</g><g id="fest-side">${icons[side]}</g><g id="fest-accent">${icons[accent]}</g></defs>`
  const banner=['flag','fire','candle'].includes(icon)
  const pendant=`<svg viewBox="0 0 160 228" aria-hidden="true">
  <g class="${banner?'banner':'pendant'}">${banner?'':cord+tassel}<use href="#fest-sign"/></g>${event==='tet'?branch:''}</svg>`
  if(stage)art.innerHTML=pendant
  ribbon.innerHTML=`${flourish}${seal}<div><strong>${name}</strong><small>${date}</small></div>${seal}${flourish}`
  const sideSeal=seal.replace('#fest-sign','#fest-side')
  const accentSeal=seal.replace('#fest-sign','#fest-accent')
  rails.innerHTML=sideSeal+sideSeal
  let index=0
  for(const h of headings){
    const mark=document.createElement('span')
    mark.className='fest-detail'
    mark.setAttribute('aria-hidden','true')
    mark.innerHTML=index++%2?sideSeal:accentSeal
    h.append(mark)
  }
  end.innerHTML=`${flourish}<div>${sideSeal}<p>${line}</p></div>${flourish}`
}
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
setInterval(()=>{if(!document.hidden)refreshFest()},60000)
document.addEventListener('visibilitychange',refreshFest)
window.addEventListener('pageshow',e=>{
 if(!e.persisted)return
 try{select.value=sessionStorage.getItem('cb-fest-preview')||localStorage.getItem('cb-fest')||'auto'}catch{}
 refreshFest()
})
})()
