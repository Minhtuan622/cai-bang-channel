(()=>{
// Vietnamese lunar calendar, generated offline with @dqcai/vn-lunar 1.0.1.
// Each row contains MMDD for Tet, Hung Kings, Doan Ngo and Mid-Autumn.
const lunarDates=[
  '0129040705311006', // 2025
  '0217042606190925', // 2026
  '0206041606090915', // 2027
  '0126040405281003', // 2028
  '0213042306160922', // 2029
  '0202041206050912', // 2030
  '0123040106241001', // 2031
  '0211041906120919', // 2032
  '0131040906010908', // 2033
  '0219042806200926', // 2034
  '0208041706100916', // 2035
  '0128040605301004', // 2036
  '0215042406180924', // 2037
  '0204041306070913', // 2038
  '0124040305271002', // 2039
  '0212042006140920', // 2040
  '0201041006030909', // 2041
  '0122042906220928', // 2042
  '0210041906110917', // 2043
  '0130040705311005', // 2044
  '0217042606190925', // 2045
  '0206041506080915', // 2046
  '0126040405291004', // 2047
  '0214042206150922', // 2048
  '0202041106040911', // 2049
  '0123040106230930', // 2050
  '0211042006130919', // 2051
  '0201040906010907', // 2052
  '0218042806200926', // 2053
  '0208041706100916', // 2054
  '0128040605301005', // 2055
  '0215042406170924', // 2056
  '0204041306060913', // 2057
  '0124040206251002', // 2058
  '0212042106140921', // 2059
  '0202041006030909', // 2060
  '0121033106220928', // 2061
  '0209041906110917', // 2062
  '0129040806011006', // 2063
  '0217042606190925', // 2064
  '0205041506080914', // 2065
  '0126040405281003', // 2066
  '0214042306160923', // 2067
  '0203041106040911', // 2068
  '0123040106230929', // 2069
  '0211042006130919', // 2070
  '0131040906020908', // 2071
  '0219042706200926', // 2072
  '0207041606100916', // 2073
  '0127040505301005', // 2074
  '0215042406170924', // 2075
  '0205041306060912', // 2076
  '0124040206241001', // 2077
  '0212042106140920', // 2078
  '0202041106040910', // 2079
  '0122033006220927', // 2080
  '0209041806110917', // 2081
  '0129040705311006', // 2082
  '0217042606190926', // 2083
  '0206041406070914', // 2084
  '0126040305271003', // 2085
  '0214042206150922', // 2086
  '0203041206050911', // 2087
  '0124040106230929', // 2088
  '0210042006130918', // 2089
  '0130040906020908', // 2090
  '0218042806210927', // 2091
  '0207041606090916', // 2092
  '0127040505291005', // 2093
  '0215042406170924', // 2094
  '0205041306060913', // 2095
  '0125040206240930', // 2096
  '0212042106140920', // 2097
  '0201041106040909', // 2098
  '0121042906220928', // 2099
]
const events={
  tet:'Tết Nguyên đán',hung:'Giỗ Tổ Hùng Vương',april:'Ngày Thống nhất',may:'Quốc tế Lao động',
  ngo:'Tết Đoan Ngọ',sep:'Quốc khánh',moon:'Tết Trung thu',year:'Tết Dương lịch'
}
const localDate=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Ho_Chi_Minh'})
function festival(date){
  const [y,m,d]=localDate.format(date).split('-').map(Number)
  const solar={101:'year',430:'april',501:'may',902:'sep',1231:'year'}[m*100+d]
  const days=lunarDates[y-2025]?.match(/.{4}/g)||[]
  const delta=days.map(s=>(Date.UTC(y,m-1,d)-Date.UTC(y,Number(s.slice(0,2))-1,Number(s.slice(2))))/86400000)
  if(delta[0]>=-5&&delta[0]<=6)return 'tet'
  if(delta[1]===0)return 'hung'
  if(solar)return solar
  if(delta[2]===0)return 'ngo'
  if(delta[3]>=-2&&delta[3]<=0)return 'moon'
  return ''
}
const stage=document.querySelector('.weather')
if(!stage)return
const group=document.createElement('div')
group.className='scene-tools'
group.append(stage.querySelector('label'))
stage.append(group)
const control=document.createElement('label')
control.className='fest-picker'
control.innerHTML=`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">
<path d="M12 1v3M8 4h8M8 17h8M12 17v5m-3-3v2m6-2v2"/>
<ellipse cx="12" cy="10.5" rx="9" ry="6.5"/><ellipse cx="12" cy="10.5" rx="4" ry="6.5"/></svg>
<span aria-hidden="true"></span><select aria-label="Trang trí lễ Tết"></select>`
group.prepend(control)
const select=control.querySelector('select')
const choices={auto:'Theo lịch Việt Nam',...events,off:'Tắt trang trí'}
for(const [key,label] of Object.entries(choices))select.add(new Option(label,key))
const query=new URL(location.href).searchParams.get('le')
try{if(localStorage.getItem('cb-fest')==='off')select.value='off'}catch{}
if(Object.hasOwn(events,query))select.value=query
const art=document.createElement('div')
art.className='fest-art'
art.setAttribute('aria-hidden','true')
stage.append(art)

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
let current
function refreshFest(){
  const event=select.value==='auto'?festival(new Date()):select.value==='off'?'':select.value
  if(event===current)return
  current=event
  art.hidden=!event
  control.querySelector('span').textContent=events[event]||'Lễ hội'
  control.title=events[event]||'Trang trí lễ Tết'
  if(!event){art.replaceChildren();return}
  const national=['april','may','sep'].includes(event)
  const object={tet:lantern,moon,hung:drum,ngo:rice}[event]
  const item=national?flag:event==='year'?firework(60,66,.9,'#ee6436')+firework(115,133,.7,'#ffcc67'):cord+tassel+object
  art.innerHTML=`<svg viewBox="0 0 160 228" xmlns="http://www.w3.org/2000/svg">
    <defs><radialGradient id="silk"><stop stop-color="#ffab38"/><stop offset=".65" stop-color="#de391c"/><stop offset="1" stop-color="#94161a"/></radialGradient></defs>
    <g class="${national?'banner':'pendant'}">${item}</g>${event==='tet'?branch:''}</svg>`
}
select.onchange=()=>{
  // A preview lasts for this visit only. Keep only the on/off preference.
  if(!events[select.value]){
    try{localStorage.setItem('cb-fest',select.value)}catch{}
  }
  const url=new URL(location.href)
  url.searchParams.delete('le')
  history.replaceState(history.state,'',url)
  refreshFest()
}
refreshFest()
setInterval(()=>{if(!document.hidden)refreshFest()},60000)
document.addEventListener('visibilitychange',refreshFest)
})()
