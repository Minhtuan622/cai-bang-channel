// Khoảnh khắc chỉ lưu trong bộ nhớ của trang, từ lượt/nước thật đã kết thúc.
// Không chạm sổ hội, ván lưu, âm thanh, luật chơi hay tự động chia sẻ.
const games={'nem-con':'Ném còn','danh-dao':'Đánh đáo','co-ganh':'Cờ gánh','co-tuong':'Cờ tướng','o-an-quan':'Ô ăn quan'}
const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]))
const finitePoint=p=>Array.isArray(p)&&p.length>=2&&p.slice(0,2).every(n=>Number.isFinite(n)&&Math.abs(n)<=2000)
const copyPoint=p=>p.slice(0,2)
const int=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max
const roundNum=n=>Math.round(n*10)/10
const pieceNames=['','Tướng','Sĩ','Tượng','Mã','Xe','Pháo','Tốt']
const coord=(id,n)=>'ABCDEFGHI'[n%(id==='co-ganh'?5:9)]+((id==='co-ganh'?5:10)-Math.floor(n/(id==='co-ganh'?5:9)))
const color=(id,p)=>p>0?'Đỏ':id==='co-ganh'?'Chàm':'Đen'

// Một lượt có điểm cao hơn được chọn. Nếu bằng nhau, lấy lượt thực tế gần nhất.
export function chooseMoment(previous,next){
  return next&&(!previous||next.gain>=previous.gain)?next:previous
}
export function shotMoment(id,{round,limit,frames,target=null,coins=[],hits=[],gain}){
  const con=id==='nem-con'
  if(!con&&id!=='danh-dao')return null
  if(!int(round,1,con?5:6)||limit!==(con?5:6)||!int(gain,0,con?1:8)||
    !Array.isArray(frames)||frames.length<2||frames.length>2000||
    !frames.every(p=>finitePoint(p)&&int(p[2],0,gain))||
    frames.at(-1)[2]!==gain||frames.some((p,i)=>i>0&&p[2]<frames[i-1][2])||
    (con&&!finitePoint(target))||!Array.isArray(coins)||coins.length>8||!coins.every(finitePoint)||
    !Array.isArray(hits)||!hits.every(finitePoint)||(!con&&hits.length!==gain))return null
  if(!con&&hits.some(h=>!coins.some(c=>c[0]===h[0]&&c[1]===h[1])))return null
  return {kind:'shot',id,round,limit,gain,frames:frames.map(p=>[...copyPoint(p),p[2]]),
    target:con&&copyPoint(target),coins:coins.map(copyPoint),hits:hits.map(copyPoint)}
}
export function boardMoment(id,before,after,turnCount,result,duo){
  const ganh=id==='co-ganh',size=ganh?25:90
  if(!ganh&&id!=='co-tuong')return null
  if(!before||!after||![before.b,after.b].every(b=>Array.isArray(b)&&b.length===size&&b.every(p=>int(p,ganh?-1:-7,ganh?1:7)))||
    !int(turnCount,1,99999)||typeof result!=='string'||!result||result.length>90)return null
  const m=ganh?after.last:after.move
  if(!Array.isArray(m)||m.length!==2||!m.every(i=>int(i,0,size-1))||m[0]===m[1]||
    !before.b[m[0]]||after.b[m[0]]||after.b[m[1]]!==before.b[m[0]])return null
  const p=before.b[m[0]]
  return {kind:'board',id,round:turnCount,duo:!!duo,result,
    before:before.b.slice(),after:after.b.slice(),move:m.slice(),piece:p,
    changed:ganh?after.b.reduce((n,q,i)=>n+Number(i!==m[0]&&i!==m[1]&&q!==before.b[i]),0):Number(!!before.b[m[1]])}
}
export function quanMoment(before,frames,after,player,from,step,duo){
  const valid=s=>s&&Array.isArray(s.pits)&&s.pits.length===12&&s.pits.every(n=>int(n,0,70))&&
    Array.isArray(s.kings)&&s.kings.length===2&&s.kings.every(n=>typeof n==='boolean')&&
    Array.isArray(s.score)&&s.score.length===2&&s.score.every(n=>int(n,-10000,10000))
  if(!valid(before)||!valid(after)||!after.over||!int(player,0,1)||!int(from,1,11)||from===6||![-1,1].includes(step)||
    !Array.isArray(frames)||!frames.length||frames.length>2000||
    !frames.every(f=>Array.isArray(f)&&valid(f[0])&&int(f[1],-1,11)&&typeof f[2]==='string'&&f[2].length<80))return null
  const copy=(s,i,label)=>({pits:s.pits.slice(),kings:s.kings.slice(),score:s.score.slice(),i,label})
  const [a,b]=after.score
  const name=p=>duo?'Người '+(p+1):p?'Máy':'Bạn'
  return {kind:'quan',id:'o-an-quan',duo:!!duo,player,from,step,
    frames:[copy(before,from,'Trước lượt cuối'),...frames.map(f=>copy(...f)),copy(after,-1,'Kết ván · Đã cộng dân còn lại')],
    result:(a===b?'Hòa':name(Number(b>a))+' thắng')+' · '+a+' – '+b}
}
export function frameCount(m){return m.kind==='board'?2:m.frames.length}
export function momentOutcome(m){
  if(m.kind!=='shot')return m.result
  return m.id==='nem-con'?(m.gain?'Lọt vòng · 1 điểm':'Không lọt vòng'):m.gain?'Thu được '+m.gain+' xu':'Không thu được xu'
}
export function momentDetail(m){
  if(m.kind==='shot')return 'Lượt '+m.round+'/'+m.limit+' · '+momentOutcome(m)
  if(m.kind==='quan')return (m.duo?'Người '+(m.player+1):m.player?'Máy':'Bạn')+' rải sang '+((m.step===1)===(m.player===1)?'phải':'trái')
  return color(m.id,m.piece)+' · '+(m.id==='co-tuong'?pieceNames[Math.abs(m.piece)]+' ':'')+m.move.map(i=>coord(m.id,i)).join(' → ')
}
export function frameLabel(m,index){
  if(m.kind==='board')return index===0?'Trước nước cuối':'Sau nước cuối'
  if(m.kind==='quan')return m.frames[index].label
  return index===0?'Bắt đầu':index===m.frames.length-1?'Vị trí kết thúc':Math.round(index/(m.frames.length-1)*100)+'% quãng mô phỏng'
}
const line=(x1,y1,x2,y2,attrs='')=>'<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" '+attrs+'/>'
const circle=(x,y,r,attrs='')=>'<circle cx="'+roundNum(x)+'" cy="'+roundNum(y)+'" r="'+r+'" '+attrs+'/>'
const label=(x,y,value,attrs='')=>'<text x="'+x+'" y="'+y+'" '+attrs+'>'+escape(value)+'</text>'
function shotDrawing(m,index){
  const con=m.id==='nem-con',path=m.frames.slice(0,index+1).map(p=>p.slice(0,2).map(roundNum).join(',')).join(' ')
  const at=m.frames[index],count=at[2]
  return '<g clip-path="url(#play-clip)"><g transform="translate(77 195) scale(.80)"><rect width="900" height="580" fill="#f0e2c5"/>'+
    '<g stroke="#b79d75" stroke-width="1" opacity=".55">'+[100,200,300,400,500].map(y=>line(50,y,850,y)).join('')+'</g>'+
    (con?line(m.target[0],m.target[1]+67,m.target[0],580,'stroke="#986432" stroke-width="15"')+
      circle(...m.target,68,'fill="#f8f0d7" stroke="#8f3723" stroke-width="14"')+
      circle(...m.target,46,'fill="none" stroke="#925a2b" stroke-width="2" stroke-dasharray="6 6"'):
      m.coins.map(c=>{
        const n=m.hits.findIndex(h=>h[0]===c[0]&&h[1]===c[1])
        return circle(...c,32,'fill="'+(n>=0&&n<count?'#e6c67e':'#c3a365')+'" stroke="#694a2e" stroke-width="4"')+
          circle(...c,23,'fill="none" stroke="#fff5d7" stroke-width="3"')+
          (n>=0&&n<count?label(c[0],c[1]+10,'✓','text-anchor="middle" font-size="30" font-weight="bold" fill="#633f26"'):'')
      }).join('')+line(60,395,845,395,'stroke="#a38359" stroke-width="4" stroke-dasharray="14 9"'))+
    '<polyline points="'+path+'" fill="none" stroke="#87562c" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/>'+
    circle(m.frames[0][0],m.frames[0][1],9,'fill="#f5e4bd" stroke="#87562c" stroke-width="4"')+
    circle(at[0],at[1],con?18:21,'fill="#992f20" stroke="#fff1cf" stroke-width="5"')+
    '</g></g>'
}
function boardDrawing(m,index){
  const ganh=m.id==='co-ganh',w=ganh?5:9,h=ganh?5:10
  const step=ganh?93:46,ox=250,oy=ganh?220:218
  const point=i=>[ox+(i%w)*step,oy+Math.floor(i/w)*step]
  const b=index===0?m.before:m.after
  let grid=''
  for(let y=0;y<h;y++)grid+=line(ox,oy+y*step,ox+(w-1)*step,oy+y*step)
  for(let x=0;x<w;x++){
    const px=ox+x*step
    if(!ganh&&x>0&&x<w-1)grid+=line(px,oy,px,oy+4*step)+line(px,oy+5*step,px,oy+9*step)
    else grid+=line(px,oy,px,oy+(h-1)*step)
  }
  if(ganh){
    for(let i=0;i<25;i+=2)for(const d of [4,6]){
      const j=i+d
      if(j<25&&Math.floor(j/5)===Math.floor(i/5)+1&&Math.abs(i%5-j%5)===1)grid+=line(...point(i),...point(j))
    }
  }else{
    for(const y of [0,7])grid+=line(ox+3*step,oy+y*step,ox+5*step,oy+(y+2)*step)+
      line(ox+5*step,oy+y*step,ox+3*step,oy+(y+2)*step)
  }
  const radius=ganh?31:20
  const pieces=b.map((p,i)=>{
    if(!p)return ''
    const [x,y]=point(i)
    return circle(x,y,radius,'fill="'+(p>0?'#953b27':'#333e3f')+'" stroke="#f6e2ae" stroke-width="3"')+
      (ganh?'':label(x,y+5,pieceNames[Math.abs(p)],'font-size="13" font-weight="700" text-anchor="middle" fill="#fff2d0"'))
  }).join('')
  const [a,z]=m.move.map(point)
  return '<g clip-path="url(#play-clip)"><rect x="77" y="195" width="720" height="464" fill="#f0e2c5"/>'+
    '<g transform="translate(0 43) scale(1 .92)"><g stroke="#95734c" stroke-width="2.6">'+grid+'</g>'+
    '<g fill="#735637" font-size="13" font-weight="700" text-anchor="middle">'+Array.from({length:w},(_,x)=>label(ox+x*step,oy-radius-10,'ABCDEFGHI'[x])).join('')+
    Array.from({length:h},(_,y)=>label(ox-36,oy+y*step+5,String(h-y))).join('')+'</g>'+
    line(...a,...z,'stroke="#126b59" stroke-width="5" stroke-dasharray="10 5" opacity=".8"')+
    circle(...a,radius+6,'fill="none" stroke="#126b59" stroke-width="4" stroke-dasharray="5 4"')+
    pieces+circle(...z,radius+6,'fill="none" stroke="#126b59" stroke-width="4"')+'</g></g>'
}
function quanDrawing(m,index){
  const f=m.frames[index]
  const pit=i=>i===0?[139,432]:i===6?[737,432]:i<6?[234+(i-1)*101,355]:[234+(11-i)*101,510]
  return '<g clip-path="url(#play-clip)"><rect x="77" y="195" width="720" height="464" fill="#f0e2c5"/>'+
    '<rect x="96" y="281" width="682" height="302" rx="68" fill="#d5b787" stroke="#9c7447" stroke-width="5"/>'+
    f.pits.map((count,i)=>{
      const [x,y]=pit(i),active=f.i===i,king=i%6===0&&f.kings[i/6]
      return '<ellipse cx="'+x+'" cy="'+y+'" rx="'+(i%6?45:38)+'" ry="'+(i%6?63:117)+'" fill="'+(active?'#f7eac9':'#bfa071')+'" stroke="'+(active?'#126b59':'#846342')+'" stroke-width="'+(active?5:2)+'"/>'+
      (king?circle(x,y-30,18,'fill="#945f31" stroke="#f5dba9" stroke-width="3"'):'')+
      Array.from({length:Math.min(count,8)},(_,k)=>circle(x+(k%3-1)*18,y+(Math.floor(k/3)-1)*17+16,7,'fill="#75583e" stroke="#ead5aa" stroke-width="1.5"')).join('')+
      label(x,y+(king?61:69),count+(king?'+5':''),'fill="#654427" font-size="15" font-weight="700" text-anchor="middle"')
    }).join('')+
    label(438,253,(m.duo?'Người 2':'Máy')+' · '+f.score[1],'fill="#684224" font-size="24" text-anchor="middle"')+
    label(438,625,(m.duo?'Người 1':'Bạn')+' · '+f.score[0],'fill="#684224" font-size="24" text-anchor="middle"')+
    '</g>'
}
export function momentCardSvg(m,index=frameCount(m)-1,summary=''){
  index=Math.max(0,Math.min(frameCount(m)-1,Math.floor(index)))
  const detail=momentDetail(m),outcome=momentOutcome(m),drawing=m.kind==='shot'?shotDrawing(m,index):m.kind==='board'?boardDrawing(m,index):quanDrawing(m,index)
  const mode=m.kind==='shot'?'Sân hội':m.duo?'Hai người':'Đấu với máy'
  const subtitle=summary||outcome
  const wrap=(str,max=23)=>{const lines=[];let line='';for(const word of str.split(' ')){if(line&&(line+' '+word).length>max){lines.push(line);line=word}else line+=(line?' ':'')+word}if(line)lines.push(line);return lines}
  const detailLines=wrap(detail,21),outcomeLines=wrap(subtitle,22)
  const lines=m.kind==='shot'?(m.id==='nem-con'?['Quỹ đạo mô phỏng','Điểm của lượt: '+m.gain]:['Dấu đường quân cái','Xu thu ở lượt: '+m.gain]):
    m.kind==='board'?[m.id==='co-ganh'?'Quân đổi màu: '+m.changed:'Quân bị bắt: '+m.changed,'Nước '+m.round]:['Trình tự rải quân','Lượt kết thúc ván']
  return '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800" viewBox="0 0 1200 800" role="img" aria-labelledby="mom-title mom-desc">'+
   '<title id="mom-title">'+escape(games[m.id]+' · '+detail)+'</title><desc id="mom-desc">'+escape('Minh họa lượt thực tế. '+subtitle+'. '+frameLabel(m,index))+'</desc>'+
   '<defs><clipPath id="play-clip"><rect x="77" y="195" width="720" height="464" rx="5"/></clipPath><pattern id="grain" patternUnits="userSpaceOnUse" width="17" height="17"><path d="M0 4H17M0 14H17" stroke="#744421" opacity=".04" stroke-width=".8"/></pattern></defs>'+
   '<rect width="1200" height="800" fill="#f3e7cd"/><rect width="1200" height="800" fill="url(#grain)"/><rect x="30" y="30" width="1140" height="740" rx="6" fill="none" stroke="#a68253" stroke-width="2"/><rect x="40" y="40" width="1120" height="720" rx="3" fill="none" stroke="#a68253" opacity=".45"/>'+
   '<g font-family="Georgia,serif" fill="#3d2c1d">'+label(77,86,'CÁI BANG  /  HỘI LÀNG','font-size="20" font-weight="700" letter-spacing="5" fill="#825636"')+
   label(77,151,games[m.id],'font-size="64" font-weight="700"')+label(1121,88,mode,'font-size="22" text-anchor="end" fill="#825636"')+
   '<rect x="73" y="191" width="728" height="472" rx="8" fill="none" stroke="#a68253" stroke-width="2"/>'+drawing+
   label(78,696,frameLabel(m,index),'font-size="21" font-style="italic" fill="#805a34"')+
   '<path d="M833 195V658" stroke="#bc9f73" stroke-width="2"/>'+label(860,233,'KHOẢNH KHẮC','font-size="20" font-weight="700" letter-spacing="3" fill="#825636"')+
   '<g transform="translate(861 268)">'+detailLines.map((l,i)=>label(0,i*29,l,'font-size="23" font-weight="700" fill="#533824"')).join('')+
   lines.map((l,i)=>label(0,105+i*33,l,'font-size="20" fill="#805a34"')).join('')+
   '<path d="M0 154H258" stroke="#bc9f73" stroke-width="1.5"/>'+
   outcomeLines.map((l,i)=>label(0,184+i*29,l,'font-size="23" font-weight="700" fill="#8b3222"')).join('')+'</g>'+
   label(860,611,'MINH HỌA TỪ VÁN ĐÃ CHƠI','font-size="15" font-weight="700" letter-spacing=".5" fill="#825636"')+
   label(77,735,'KỶ NIỆM MỘT BUỔI HỘI LÀNG','font-size="16" letter-spacing="3" fill="#805a34"')+label(1121,735,'Cái Bang Channel','font-size="23" font-style="italic" text-anchor="end" fill="#805a34"')+'</g></svg>'
}

function downloadBlob(blob,name,doc,win){
  let url
  const link=doc.createElement('a')
  try{
    if(!('download' in link))return false
    url=win.URL.createObjectURL(blob)
    link.href=url
    link.download=name
    link.hidden=true
    doc.body.append(link)
    link.click()
    win.setTimeout(()=>win.URL.revokeObjectURL(url),1000)
    return true
  }catch{
    if(url)win.URL.revokeObjectURL(url)
    return false
  }finally{link.remove()}
}
async function toPng(blob,doc,win){
  const url=win.URL.createObjectURL(blob)
  try{
    const img=new win.Image()
    await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=reject;img.src=url})
    const canvas=doc.createElement('canvas')
    canvas.width=1200;canvas.height=800
    const ctx=canvas.getContext('2d')
    if(!ctx)return null
    ctx.drawImage(img,0,0)
    return await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
  }catch{return null}finally{win.URL.revokeObjectURL(url)}
}
export async function downloadMoment(m,summary,format='png',{doc=globalThis.document,win=globalThis.window}={}){
  const svg=new win.Blob([momentCardSvg(m,frameCount(m)-1,summary)],{type:'image/svg+xml;charset=utf-8'})
  let png=null
  if(format==='png')try{png=await toPng(svg,doc,win)}catch{}
  const extension=png?'png':'svg'
  return downloadBlob(png||svg,'ky-niem-'+m.id+'.'+extension,doc,win)?extension:null
}

// Khung tùy chọn xuất hiện bên dưới bàn chơi; không bọc/mở khóa vùng điều khiển.
export function momentPanel(game,{doc=globalThis.document,win=globalThis.window}={}){
  const root=doc?.querySelector('main[data-san="'+game+'"]')
  if(!root)return {show(){},clear(){}}
  const section=doc.createElement('section')
  section.className='khoanh-khac'
  section.hidden=true
  section.innerHTML='<span class="kk-seal" aria-hidden="true">記</span><div><h2>Khoảnh khắc của ván</h2><p data-kk-caption></p></div><button type="button" data-kk-open aria-haspopup="dialog" aria-controls="kk-dialog">Xem kỷ niệm</button>'
  const dialog=doc.createElement('dialog')
  dialog.id='kk-dialog'
  dialog.className='kk-dialog'
  dialog.setAttribute('aria-labelledby','kk-heading')
  dialog.innerHTML='<div class="kk-heading"><div><p>THIỆP KỶ NIỆM · HỘI LÀNG</p><h2 id="kk-heading">Xem lại khoảnh khắc</h2></div><button type="button" data-kk-close aria-label="Đóng kỷ niệm">×</button></div><p data-kk-explain></p><div class="kk-picture" data-kk-picture></div><div class="kk-scrubber"><label for="kk-frame">Khung mô phỏng</label><output id="kk-position" for="kk-frame"></output><input id="kk-frame" type="range" min="0" max="1" step="1" value="1" aria-describedby="kk-position"></div><div class="kk-actions"><button type="button" data-kk-png>Tải thiệp PNG</button><button type="button" data-kk-svg>Tải bản SVG</button></div><p class="kk-note">Thiệp là sơ đồ kết quả của ván thật, không phải ảnh chụp màn hình. Lưu trên thiết bị của bạn; không gửi đi tự động.</p><p role="status" data-kk-status></p>'
  root.append(section,dialog)
  const get=sel=>dialog.querySelector(sel),open=section.querySelector('[data-kk-open]'),range=get('#kk-frame')
  const status=get('[data-kk-status]')
  let data=null,summary='',busy=false,request=0
  function render(){
    if(!data)return
    const index=Number(range.value)
    // Chuỗi SVG do bộ vẽ nội bộ sinh từ tọa độ/nhãn đã kiểm chứng, không nạp SVG từ người dùng.
    get('[data-kk-picture]').innerHTML=momentCardSvg(data,index,summary)
    get('#kk-position').textContent=frameLabel(data,index)
  }
  open.onclick=()=>{
    if(!data||dialog.open)return
    range.value=String(frameCount(data)-1)
    status.textContent=''
    render()
    dialog.showModal()
    get('[data-kk-close]').focus()
  }
  get('[data-kk-close]').onclick=()=>dialog.close()
  dialog.addEventListener('close',()=>{if(!section.hidden)open.focus()})
  range.oninput=render
  const actions=dialog.querySelectorAll('.kk-actions button')
  async function save(format){
    if(!data||busy)return
    const target=data,label=summary,ticket=++request
    busy=true
    actions.forEach(btn=>btn.disabled=true)
    status.textContent='Đang tạo thiệp từ khung kết thúc…'
    let actual=null
    try{actual=await downloadMoment(target,label,format,{doc,win})}catch{}
    if(ticket!==request)return
    busy=false
    actions.forEach(btn=>btn.disabled=false)
    if(data===target)status.textContent=actual==='png'?'Đã yêu cầu trình duyệt lưu thiệp PNG.':actual==='svg'?'Đã yêu cầu trình duyệt lưu thiệp SVG.':'Chưa tải được thiệp. Bạn có thể thử lại với bản SVG.'
  }
  get('[data-kk-png]').onclick=()=>save('png')
  get('[data-kk-svg]').onclick=()=>save('svg')
  return {
    clear(){
      data=null;summary='';section.hidden=true
      if(dialog.open)dialog.close()
      get('[data-kk-picture]').replaceChildren()
      status.textContent=''
    },
    show(moment,result=''){
      if(!moment||moment.id!==game)return
      data=moment;summary=String(result)
      range.max=String(frameCount(data)-1)
      range.value=range.max
      section.querySelector('[data-kk-caption]').textContent=momentDetail(data)+(result?' · '+result:data.kind==='shot'?'':' · '+momentOutcome(data))
      get('[data-kk-explain]').textContent=(moment.kind==='shot'?'Lượt được ghi trong lần mở trang này. ':moment.kind==='board'?'Hai thế cờ của nước cuối. ':'Những khung rải quân của lượt cuối. ')+(result||momentOutcome(data))+'. Kéo thanh để xem lại; tải thiệp sẽ dùng khung kết thúc.'
      section.hidden=false
    }
  }
}
