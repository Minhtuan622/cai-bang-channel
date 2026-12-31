// Mã chỉ chứa loại trò và các nước đi từ bàn khai cuộc. Không chứa tên, giờ hay dữ liệu cá nhân.
const prefixes=new Set(['oaq','cg','ct'])
const maxTurns=500
export function turnCode(game,turns){
  if(!prefixes.has(game)||!Array.isArray(turns)||turns.length>maxTurns||
    turns.some(m=>!Array.isArray(m)||m.length!==2||m.some(i=>!Number.isInteger(i)||i<0||i>89)))return null
  return 'CB2-'+game.toUpperCase()+'-'+turns.map(m=>m.map(i=>i.toString(36).padStart(2,'0')).join('')).join('')
}
export function readTurnCode(code,game,rules){
  if(typeof code!=='string'||code.length>2016||!prefixes.has(game))return null
  const parsed=code.trim().match(/^CB2-(OAQ|CG|CT)-((?:[0-9a-z]{4}){0,500})$/i)
  if(!parsed||parsed[1].toLowerCase()!==game)return null
  const body=parsed[2]
  const turns=[],history=[rules.start()]
  try{
    for(let i=0;i<body.length;i+=4){
      const m=[parseInt(body.slice(i,i+2),36),parseInt(body.slice(i+2,i+4),36)]
      if(m.some(n=>n>89)||rules.ended(history)||!rules.legal(history.at(-1),m))return null
      history.push(rules.advance(history.at(-1),m))
      turns.push(m)
    }
    // Chỉ bàn đang chơi mới được chuyển giao lượt.
    if(rules.ended(history))return null
    return {history,turns}
  }catch{return null}
}
export const sameMove=(a,b)=>a[0]===b[0]&&a[1]===b[1]
export function repeated(history,signature){
  const key=signature(history.at(-1))
  return history.filter(s=>signature(s)===key).length>=3
}
export function handoff(game,title,rules,flow){
  const key='ban-bang-huu'
  const panel=document.createElement('section')
  panel.className=key
  panel.setAttribute('aria-label','Bàn chơi bằng hữu')
  panel.innerHTML='<div><button type="button" aria-haspopup="dialog">Bàn bằng hữu</button><button type="button" hidden>Về ván riêng</button></div><p role="status"></p>'
  const [open,leave]=panel.querySelectorAll('button')
  const summary=panel.querySelector('p')
  const mode=document.getElementById('kieu')
  mode.querySelector('[value=two]').textContent='Hai người · cùng máy'
  document.querySelector('main.san .dieu-khien .chon').after(panel)
  const sheet=document.createElement('link')
  sheet.rel='stylesheet'
  sheet.href=new URL('../css/ban-bang-huu.css',import.meta.url)
  document.head.append(sheet)

  const dialog=document.createElement('dialog')
  dialog.className='ban-bang-huu-dialog'
  dialog.setAttribute('aria-labelledby','ten-ban-bang-huu')
  dialog.innerHTML=`<form method="dialog" class="bbh-head"><h2 id="ten-ban-bang-huu">Bàn bằng hữu</h2><button aria-label="Đóng" autofocus>×</button></form>
  <p class="bbh-caption"></p>
  <div class="bbh-section">
    <h3>Chuyển lượt cho bạn</h3><p>Mỗi người có một bản sao. Chơi xong lượt rồi gửi lại mã mới; không phải ván trực tuyến.</p>
    <label for="bbh-send">Mã ván hiện tại</label><textarea id="bbh-send" rows="2" readonly spellcheck="false"></textarea>
    <button type="button" id="bbh-copy">Chép mã ván</button><p id="bbh-note" role="status"></p>
  </div>
  <div class="bbh-section">
    <h3>Nhận lượt từ bạn</h3><label for="bbh-receive">Dán mã ván</label>
    <textarea id="bbh-receive" rows="3" maxlength="2016" autocomplete="off" spellcheck="false" placeholder="CB2-…"></textarea>
    <div class="bbh-actions"><button type="button" id="bbh-preview">Kiểm tra mã</button><button type="button" id="bbh-import" disabled>Mở bản sao</button></div>
    <p id="bbh-result" role="status"></p>
  </div>
  <p class="bbh-foot">Bản sao nhận được không ghi đè ván riêng, không cộng điểm hoặc dấu triện. Hãy giữ mã gần nhất để tiếp tục.</p>`
  document.querySelector('main.san').append(dialog)
  const q=id=>dialog.querySelector('#bbh-'+id)
  dialog.querySelector('.bbh-caption').textContent=title+' · Có thể chọn hai người thay lượt trên cùng máy hoặc chuyển mã ván giữa hai thiết bị.'
  let proposed
  function refresh(){
    const state=flow.current()
    const copy=flow.isolated()
    const canSend=state&&state.ready&&state.turns
    const generated=canSend&&turnCode(game,state.turns)
    const code=generated&&readTurnCode(generated,game,rules)?generated:null
    q('send').value=code||''
    q('copy').disabled=!code
    q('note').textContent=code?'Chỉ gửi mã khi đã chốt lượt.':state?.reason||(generated?'Biên bản không thể chuyển giao an toàn. Hãy chơi ván mới.':'Hãy chọn Hai người và chốt lượt trước khi gửi.')
    leave.hidden=!copy
    summary.textContent=copy?'Bạn đang chơi bản sao bằng hữu · Ván riêng được giữ nguyên.':'Hai người trên cùng máy, hoặc chuyển lượt bằng mã.'
  }
  function clearPreview(){
    proposed=null
    q('import').disabled=true
    q('result').textContent=''
  }
  open.onclick=()=>{
    refresh()
    clearPreview()
    q('receive').value=''
    dialog.showModal()
  }
  leave.onclick=()=>{if(flow.leave())refresh();else summary.textContent='Hãy chờ lượt hoàn tất hoặc thoát chế độ xem lại trước khi về ván riêng.'}
  q('copy').onclick=async()=>{
    const value=q('send').value
    if(!value)return
    try{await navigator.clipboard.writeText(value);q('note').textContent='Đã chép. Bạn tự gửi mã cho bằng hữu.'}
    catch{q('send').focus();q('send').select();q('note').textContent='Hãy sao chép mã đã chọn.'}
  }
  q('receive').oninput=clearPreview
  q('preview').onclick=()=>{
    clearPreview()
    proposed=readTurnCode(q('receive').value,game,rules)
    if(!proposed){q('result').textContent='Mã không hợp lệ, sai trò, quá dài hoặc ván đã kết thúc.';return}
    q('result').textContent='Mã hợp lệ · '+proposed.turns.length+' lượt · '+rules.describe(proposed.history.at(-1))+'. Ván riêng vẫn được giữ nguyên.'
    q('import').disabled=false
  }
  q('import').onclick=()=>{
    if(!proposed)return
    if(!flow.enter(proposed)){q('result').textContent='Hãy chờ lượt hiện tại hoàn tất và thoát chế độ xem lại.';return}
    clearPreview()
    dialog.close()
    refresh()
    open.focus()
  }
  refresh()
  return {refresh}
}
