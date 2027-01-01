// Phòng chơi online cho Hội làng: hai máy nối nhau bằng mã phòng.
// Chủ phòng giữ thứ tự các nước; máy khách xin đi, chủ kiểm luật rồi báo cho cả hai.
export const CHU='ABCDEFGHJKMNPQRSTUVWXYZ23456789'
export const DAI_MA=6
export function taoMa(random=()=>{const a=new Uint32Array(1);crypto.getRandomValues(a);return a[0]/4294967296}){
  return Array.from({length:DAI_MA},()=>CHU[Math.floor(random()*CHU.length)]).join('')
}
// Nhận mã gõ tay hoặc cả liên kết mời.
export function docMa(raw){
  if(typeof raw!=='string'||raw.length>400)return null
  const trong=/[?&]phong=([^&#]*)/.exec(raw)
  const ma=(trong?trong[1]:raw).toUpperCase().replace(/[\s-]/g,'')
  return ma.length===DAI_MA&&[...ma].every(c=>CHU.includes(c))?ma:null
}
// Số ngẫu nhiên có hạt giống, để hai máy cùng thấy một sân.
export function rng(seed){
  let a=seed>>>0
  return ()=>{
    a=a+0x6D2B79F5>>>0
    let t=Math.imul(a^a>>>15,1|a)
    t=t+Math.imul(t^t>>>7,61|t)^t
    return ((t^t>>>14)>>>0)/4294967296
  }
}
export const hatGiong=()=>Math.floor(Math.random()*4294967295)

const gon=m=>{
  try{return m&&typeof m==='object'&&typeof m.t==='string'&&JSON.stringify(m).length<60000}
  catch{return false}
}

// Phần trao đổi không phụ thuộc mạng hay giao diện, để kiểm được bằng máy.
// vai 0 là chủ phòng, vai 1 là khách. Mỗi nước là một đối tượng nhỏ, hai máy áp theo cùng thứ tự.
export function taoPhien({vai,tro,gui,khoiDau,batDau,hopLe,apDung,nhanBao=()=>{},loi=()=>{}}){
  let viec=[],dau=vai===0?khoiDau():null,daBatDau=false,dong=false,hang=Promise.resolve()
  const xep=f=>hang=hang.then(()=>dong?null:f()).catch(loi)
  const trangThai=()=>({t:'ca',tro,dau,viec})
  function nhanViec(a,v){
    return xep(async()=>{
      let duoc=false
      try{duoc=!!a&&typeof a==='object'&&hopLe(a,v)}catch{}
      if(!duoc){if(v!==vai)gui({t:'khong'});return}
      const muc={a,v}
      viec.push(muc)
      gui({t:'di',n:viec.length-1,a,v})
      await apDung(a,{vai:v,nhanh:false})
    })
  }
  function chayLai(ds){
    return xep(async()=>{
      await batDau(dau,vai)
      for(const {a,v} of ds)await apDung(a,{vai:v,nhanh:true})
    })
  }
  function nhan(m){
    if(dong||!gon(m))return
    // Tin báo nhanh (ví dụ điểm đang chạy): không xếp hàng, không ghi vào ván.
    if(m.t==='bao'){if(daBatDau){try{nhanBao(m.a)}catch(e){loi(e)}}return}
    if(vai===0){
      if(m.t==='chao'){
        if(m.tro!==tro){gui({t:'khac',tro});return}
        xep(async()=>{
          if(!daBatDau){daBatDau=true;await batDau(dau,0)}
          gui(trangThai())
        })
      }else if(m.t==='xin')nhanViec(m.a,1)
      return
    }
    if(m.t==='khac'){loi(new Error('khac-tro'));return}
    if(m.t==='ca'&&m.tro===tro&&Array.isArray(m.viec)){
      dau=m.dau
      viec=m.viec.slice()
      daBatDau=true
      chayLai(viec.slice())
    }else if(m.t==='di'&&daBatDau){
      if(m.n!==viec.length){gui({t:'chao',tro});return}
      viec.push({a:m.a,v:m.v})
      xep(()=>apDung(m.a,{vai:m.v,nhanh:false}))
    }
  }
  return {
    nhan,
    noi(){if(vai===1)gui({t:'chao',tro})},
    di(a){
      if(dong||!daBatDau)return
      if(vai===0)nhanViec(a,0)
      else gui({t:'xin',a})
    },
    bao(a){if(!dong&&daBatDau)gui({t:'bao',a})},
    dong(){dong=true},
    xong:()=>hang
  }
}

// Đường truyền trong cùng trình duyệt (hai thẻ), dùng để chơi thử và kiểm tự động.
export function kenhTab(win){
  const toi=Math.random().toString(36).slice(2)
  function mo(ma){
    const bc=new win.BroadcastChannel('cb-phong-'+ma)
    return bc
  }
  function boc(bc,kia){
    let tin=()=>{},mat=()=>{},song=true
    const kenh={
      gui:m=>song&&bc.postMessage({tu:toi,den:kia,m}),
      onTin:f=>tin=f,
      onDong:f=>mat=f,
      dong(){if(!song)return;bc.postMessage({tu:toi,den:kia,loai:'roi'});song=false;bc.close()},
      _nhan(d){if(!song)return;if(d.loai==='roi'){mat()}else tin(d.m)}
    }
    return kenh
  }
  return {
    lamChu(ma,{mo:sanSang,coKhach}){
      const bc=mo(ma)
      let khach=null,id=null
      bc.onmessage=({data:d})=>{
        if(d.loai==='vao'){
          id=d.tu
          khach=boc({postMessage:x=>bc.postMessage(x),close(){}},id)
          bc.postMessage({tu:toi,den:id,loai:'moi'})
          coKhach(khach)
        }else if(d.den===toi&&d.tu===id)khach?._nhan(d)
      }
      win.setTimeout(sanSang,0)
      return {dong(){khach?.dong();bc.close()}}
    },
    vaoPhong(ma,{noi,loi}){
      const bc=mo(ma)
      let kenh=null
      const het=win.setTimeout(()=>loi('peer-unavailable'),3000)
      bc.onmessage=({data:d})=>{
        if(d.den!==toi)return
        if(d.loai==='moi'&&!kenh){win.clearTimeout(het);kenh=boc(bc,d.tu);noi(kenh)}
        else kenh?._nhan(d)
      }
      bc.postMessage({tu:toi,loai:'vao'})
      return {dong(){win.clearTimeout(het);if(kenh)kenh.dong();else bc.close()}}
    }
  }
}

// Đường truyền thật: WebRTC qua máy chủ môi giới PeerJS miễn phí.
let napThu
function napPeer(doc,win){
  if(win.Peer)return Promise.resolve(win.Peer)
  return napThu??=new Promise((xong,loi)=>{
    const s=doc.createElement('script')
    s.src=new URL('../vendor/peerjs.min.js',import.meta.url).href
    s.onload=()=>win.Peer?xong(win.Peer):loi(new Error('thu-vien'))
    s.onerror=()=>{napThu=null;s.remove();loi(new Error('thu-vien'))}
    doc.head.append(s)
  })
}
const TIEN_TO='caibang-hoilang-'
function bocPeer(c){
  let tin=()=>{},mat=()=>{},song=true
  const het=()=>{if(!song)return;song=false;mat()}
  c.on('data',m=>tin(m))
  c.on('close',het)
  c.on('error',het)
  c.on('iceStateChanged',s=>{if(s==='disconnected'||s==='failed'){het();c.close()}})
  return {gui:m=>{if(song&&c.open)c.send(m)},onTin:f=>tin=f,onDong:f=>mat=f,dong(){song=false;c.close()}}
}
export function kenhPeer(doc,win){
  function mo(tao,loi){
    let peer=null,dong=false
    napPeer(doc,win).then(Peer=>{
      if(dong)return
      peer=tao(Peer)
      peer.on('error',e=>loi(e.type))
      peer.on('disconnected',()=>{if(!dong&&!peer.destroyed)peer.reconnect()})
    }).catch(()=>loi('thu-vien'))
    return {dong(){dong=true;peer?.destroy()}}
  }
  return {
    lamChu(ma,{mo:sanSang,coKhach,loi}){
      let dangChoi=null
      return mo(Peer=>{
        const peer=new Peer(TIEN_TO+ma,{debug:0})
        peer.on('open',sanSang)
        peer.on('connection',c=>c.on('open',()=>{
          // Phòng chỉ có hai chỗ.
          if(dangChoi?.open){c.close();return}
          dangChoi=c
          coKhach(bocPeer(c))
        }))
        return peer
      },loi)
    },
    vaoPhong(ma,{noi,loi}){
      return mo(Peer=>{
        const peer=new Peer({debug:0})
        peer.on('open',()=>{
          const c=peer.connect(TIEN_TO+ma,{reliable:true,serialization:'json'})
          c.on('open',()=>noi(bocPeer(c)))
        })
        return peer
      },loi)
    }
  }
}

const LOI={
  'peer-unavailable':'Không thấy phòng này. Kiểm tra lại mã, và bạn kia phải đang mở phòng.',
  'unavailable-id':'Mã phòng đang có người dùng. Bấm Tạo phòng lần nữa.',
  'thu-vien':'Chưa tải được phần chơi online. Kiểm tra mạng rồi thử lại.',
  'browser-incompatible':'Trình duyệt này không hỗ trợ chơi online.',
  'khac-tro':'Phòng này đang chơi trò khác. Hãy mở đúng liên kết mời.'
}
export const loiChu=loai=>LOI[loai]||'Không nối được. Kiểm tra mạng rồi thử lại.'

function napCss(doc){
  if(doc.querySelector('link[data-phong]'))return
  const css=doc.createElement('link')
  css.rel='stylesheet'
  css.dataset.phong=''
  css.href=new URL('../css/phong.css',import.meta.url)
  doc.head.append(css)
}

// Hàng chọn một người hay hai người chung máy, cho các trò chưa có sẵn.
export function chonKieu(cha,{doi,lai,doc=document,mot='Một người'}){
  const hang=doc.createElement('div')
  hang.className='phong-kieu'
  hang.innerHTML='<label>Chơi <select><option value="mot"></option><option value="hai">Hai người · cùng máy</option></select></label><button type="button" hidden>Ván mới</button>'
  hang.querySelector('option').textContent=mot
  cha.append(hang)
  napCss(doc)
  const chon=hang.querySelector('select'),nut=hang.querySelector('button')
  chon.onchange=()=>doi(chon.value==='hai')
  nut.onclick=()=>lai()
  return {hang,chon,nut}
}

// Khung giao diện phòng, dùng chung cho mọi trò.
export function choiOnline({tro,sau,ten=['Người 1','Người 2'],loiNoi,ghiChu='',khoiDau=()=>({seed:hatGiong()}),batDau,hopLe,apDung,nhanBao,roi,doc=document,win=window}){
  const params=new URLSearchParams(win.location.search)
  const thu=params.get('kenh')==='tab'
  const kenh=thu?kenhTab(win):kenhPeer(doc,win)
  const khung=doc.createElement('section')
  khung.className='phong'
  khung.setAttribute('aria-label','Chơi online')
  khung.innerHTML=`<button type="button" class="phong-mo" aria-expanded="false">Chơi online</button>
<div class="phong-than" hidden>
<div class="phong-vao"><button type="button" class="phong-tao">Tạo phòng</button><span>hoặc</span><input type="text" aria-label="Mã phòng hoặc liên kết mời" placeholder="Mã phòng" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="400"><button type="button" class="phong-nhap">Vào phòng</button></div>
<div class="phong-cho" hidden><p>Mã phòng <b class="phong-ma"></b></p><button type="button" class="phong-moi">Chép liên kết mời</button></div>
<p class="phong-tin" role="status"></p>
<button type="button" class="phong-roi" hidden>Rời phòng</button>
<small>Hai máy nối nhau qua dịch vụ miễn phí PeerJS, không cần tài khoản. Người cùng phòng có thể thấy địa chỉ mạng của bạn.</small>
</div>`
  sau.after(khung)
  napCss(doc)
  const $=c=>khung.querySelector('.phong-'+c)
  const o=khung.querySelector('input'),than=$('than'),mo=$('mo')
  let vai=null,phien=null,mang=null,day=null,dangChoi=false,noiDuoc=false,ma='',hetGio=0
  const tin=t=>$('tin').textContent=t
  function hien(){
    $('vao').hidden=vai!==null
    $('cho').hidden=vai!==0
    $('roi').hidden=vai===null
    khung.classList.toggle('dang',dangChoi)
  }
  function moKhung(moRa){than.hidden=!moRa;mo.setAttribute('aria-expanded',String(moRa))}
  mo.onclick=()=>moKhung(than.hidden)
  function taoPhienMoi(){
    phien?.dong()
    phien=taoPhien({
      vai,tro,khoiDau,
      gui:m=>day?.gui(m),
      // Đánh dấu đang chơi trước khi dựng bàn, để bàn khoá đúng lượt ngay từ lần vẽ đầu.
      async batDau(d,v){dangChoi=true;await batDau(d,v);hien()},
      hopLe,apDung,nhanBao,
      loi(e){
        if(e?.message==='khac-tro'){dung(loiChu('khac-tro'));return}
        win.console?.error(e)
      }
    })
  }
  function gan(k){
    win.clearTimeout(hetGio)
    day=k
    noiDuoc=true
    k.onTin(m=>phien?.nhan(m))
    k.onDong(()=>{
      if(day!==k)return
      noiDuoc=false
      day=null
      tin(vai===0?'Bạn kia đã rời phòng. Giữ nguyên trang, bạn ấy vào lại bằng mã cũ là chơi tiếp.':'Mất kết nối với chủ phòng. Rời phòng rồi vào lại bằng mã cũ để chơi tiếp.')
    })
    tin('Đã nối. '+(loiNoi?loiNoi(vai):'Bạn cầm '+ten[vai]+(vai===0?', đi trước.':', đi sau.'))+(ghiChu?' '+ghiChu:''))
    phien.noi()
  }
  function dong(){
    win.clearTimeout(hetGio)
    phien?.dong()
    phien=null
    const m=mang
    mang=null
    day=null
    noiDuoc=false
    m?.dong()
  }
  function dung(loiNhan=''){
    const dangDo=dangChoi
    khung.classList.remove('duoc-moi')
    dong()
    vai=null
    dangChoi=false
    hien()
    tin(loiNhan)
    if(dangDo)roi()
  }
  function loiMang(loai){
    // Đã nối rồi thì lỗi môi giới không làm hỏng ván đang chơi.
    if(noiDuoc&&loai!=='unavailable-id')return
    if(vai===0&&dangChoi&&loai!=='unavailable-id'){tin(loiChu(loai));return}
    dung(loiChu(loai))
  }
  function tao(){
    dong()
    vai=0
    ma=taoMa()
    hien()
    $('ma').textContent=ma
    tin('Đang mở phòng…')
    taoPhienMoi()
    mang=kenh.lamChu(ma,{
      mo:()=>{if(vai===0&&!noiDuoc)tin('Đang chờ bạn vào. Gửi mã hoặc liên kết mời cho bạn.')},
      coKhach:gan,
      loi:loiMang
    })
    hetGio=win.setTimeout(()=>{if($('tin').textContent==='Đang mở phòng…')dung(loiChu())},20000)
  }
  function vao(){
    const m=docMa(o.value)
    if(!m){tin('Mã phòng gồm '+DAI_MA+' chữ và số. Kiểm tra lại giúp nhé.');o.focus();return}
    dong()
    vai=1
    ma=m
    hien()
    tin('Đang vào phòng '+m+'…')
    taoPhienMoi()
    mang=kenh.vaoPhong(m,{noi:gan,loi:loiMang})
    hetGio=win.setTimeout(()=>{if(!noiDuoc)dung(loiChu())},20000)
  }
  $('tao').onclick=tao
  $('nhap').onclick=vao
  o.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();vao()}}
  $('roi').onclick=()=>dung('Đã rời phòng.')
  $('moi').onclick=async()=>{
    const url=new URL(win.location.href)
    url.hash=''
    url.searchParams.set('phong',ma)
    try{
      await win.navigator.clipboard.writeText(url.href)
      tin('Đã chép liên kết mời. Gửi cho bạn qua Zalo hay Messenger.')
    }catch{tin('Liên kết mời: '+url.href)}
  }
  win.addEventListener('pagehide',()=>{if(vai!==null)dung()})
  const san=docMa(params.get('phong')||'')
  if(san){
    o.value=san
    // Người được mời chỉ cần vào phòng, nên nút đó nổi bật thay cho nút tạo phòng.
    khung.classList.add('duoc-moi')
    moKhung(true)
    tin('Bạn được mời vào phòng '+san+'. Bấm Vào phòng để chơi.')
    // Trên điện thoại khung này nằm dưới bàn chơi, nên cuộn tới cho người được mời thấy ngay.
    const toi=()=>win.setTimeout(()=>khung.scrollIntoView({block:'center'}),300)
    if(doc.readyState==='complete')toi()
    else win.addEventListener('load',toi,{once:true})
  }
  hien()
  return {
    di:a=>phien?.di(a),
    bao:a=>phien?.bao(a),
    dang:()=>dangChoi,
    vai:()=>vai,
    khung
  }
}
