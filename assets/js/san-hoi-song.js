// Chuyển động vật lý cho ném còn và đánh đáo. Chỉ vẽ thêm, không đổi đường bay hay cách tính điểm.
import {bat,roi,lacTatDan,loXoGoc,taoDay,buocDay,duongDay,truot,vongViec} from './vat-ly.js'

// Quả còn: đường bay dài 0,92 giây nên trọng lực của sân là 620 / 0,92² px/s².
export const GIAY_BAY=.92,TRONG_LUC_SAN=620/GIAY_BAY**2
const BONG=17,VONG=68,DAT=568
const MAU_TUA=['#b4311a','#da9726','#136865']
const DAU_TUA=[[-43,85],[-16,90],[35,85]]

export function vanTocCon(x,y,wind,t){
  return [(x-740+2*wind*t)/GIAY_BAY,(y-340-310*(1-2*t))/GIAY_BAY]
}
// Tâm quả cách tâm vòng hơn 40 (không lọt trọn) nhưng còn trong tầm vành thì đập vào vành.
export function chamVanh(px,py,tx,ty){
  const d=Math.hypot(px-tx,py-ty)
  return d>40&&d<VONG+BONG
}
// Tua vải nằm xuôi theo luồng khí tương đối, thêm sức nặng của chính nó.
export function huongTua(vx,vy,gio=0){
  return Math.atan2(260-vy,gio-vx)*180/Math.PI-90
}
// Vận tốc xu bị đánh: phần động lượng quân cái mất đi theo pháp tuyến va chạm.
export function tocDoXu(shot,hitIndex,normal,t,giay=.7){
  const i=Math.max(1,shot.frames.findIndex(([, ,n])=>n>hitIndex))
  const [ax,ay]=shot.frames[i-1],[bx,by]=shot.frames[i]
  const d=Math.hypot(bx-ax,by-ay)||1
  const cos=Math.max(0,(bx-ax)/d*normal[0]+(by-ay)/d*normal[1])
  const cai=2*shot.frames.length*3*(1-t)/giay
  return Math.max(110,Math.min(620,.52*cos*cai))
}
// Xu trượt không xuyên qua xu khác còn nằm trên sân.
export function quangTruot(x,y,normal,quang,khac){
  let s=0
  while(s<quang){
    const next=Math.min(quang,s+4)
    const px=x+normal[0]*next,py=y+normal[1]*next
    if(khac.some(c=>Math.hypot(c.x-px,c.y-py)<48&&Math.hypot(c.x-x,c.y-y)>=48))break
    s=next
  }
  return s
}

const NS='http://www.w3.org/2000/svg'

export function taoHieuUng(field,{con,limit,still}){
  const doc=field.ownerDocument,svg=field.querySelector('svg')
  const el=(tag,attrs={},cha)=>{
    const node=doc.createElementNS(NS,tag)
    for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v)
    cha?.append(node)
    return node
  }
  const viec=vongViec(doc.defaultView)
  const vat=doc.getElementById('vat')
  const lop=el('g',{class:'lop-hat','aria-hidden':'true'},svg)
  // Dải tua nằm ngay dưới quả còn.
  const tua=con?el('g',{class:'tua-con'}):null
  if(tua)svg.insertBefore(tua,vat)

  const pips=doc.createElement('div')
  pips.className='cham-luot'
  pips.setAttribute('aria-hidden','true')
  doc.getElementById('luot').parentElement.after(pips)
  let ketQua=[],soNguoi=1
  // Hai người chơi luân phiên: chấm của người thứ hai có màu riêng.
  function datSoNguoi(n){soNguoi=n}
  function veLuot(round,over){
    pips.replaceChildren(...Array.from({length:limit*soNguoi},(_,i)=>{
      const p=doc.createElement('i')
      p.className=i<round?(ketQua[i]===undefined?'qua':ketQua[i]?'trung':'truot'):i===round&&!over?'nay':''
      if(soNguoi===2&&i%2)p.classList.add('hai')
      return p
    }))
  }

  // Hạt: bụi, cánh hoa, giấy điều. Mỗi hạt có trọng lực và lực cản riêng.
  function hat(x,y,vx,vy,{mau,r=3,g=TRONG_LUC_SAN,can=1.5,song=.7,san=Infinity,giay=false}){
    if(still())return
    const node=giay?el('rect',{x:-r,y:-r/2,width:r*2,height:r,fill:mau},lop):el('circle',{r,fill:mau},lop)
    const p={x,y,vx,vy}
    let tuoi=0,quay=Math.random()*360
    const xoay=(Math.random()-.5)*720
    viec.them(dt=>{
      tuoi+=dt
      roi(p,dt,{g,can,san,nay:.1,maSat:.2})
      quay+=xoay*dt
      node.setAttribute('transform','translate('+p.x.toFixed(1)+' '+p.y.toFixed(1)+')'+
        (giay?' rotate('+quay.toFixed(0)+') scale(1 '+Math.cos(tuoi*11+xoay).toFixed(2)+')':''))
      node.setAttribute('opacity',Math.max(0,1-(tuoi/song)**2).toFixed(2))
      if(tuoi<song&&node.isConnected)return true
      node.remove()
      return false
    })
  }
  function toe(x,y,so,{mau,toc=200,len=0,...them}){
    for(let i=0;i<so;i++){
      const a=Math.random()*Math.PI*2,v=toc*(.35+Math.random()*.65)
      hat(x,y,Math.cos(a)*v,Math.sin(a)*v-len,{mau:Array.isArray(mau)?mau[i%mau.length]:mau,...them})
    }
  }
  function chu(x,y,noiDung){
    if(still())return
    const node=el('text',{class:'diem-bay','text-anchor':'middle'},lop)
    node.textContent=noiDung
    let tuoi=0
    viec.them(dt=>{
      tuoi+=dt
      node.setAttribute('x',x)
      node.setAttribute('y',(y-70*(1-Math.exp(-3*tuoi))).toFixed(1))
      node.setAttribute('opacity',Math.max(0,1-Math.max(0,tuoi-.6)/.4).toFixed(2))
      if(tuoi<1&&node.isConnected)return true
      node.remove()
      return false
    })
  }

  // Ném còn: dải lụa trên vòng và vệt gió cho thấy gió mạnh chừng nào.
  let co=null,gio=0,vong=[450,178],lac=null
  const coNen=con?el('path',{class:'co-gio'}):null
  const vetGio=con?el('g',{class:'vet-gio'}):null
  if(con){
    const cot=doc.getElementById('cot')
    svg.insertBefore(vetGio,cot)
    svg.insertBefore(coNen,cot.nextSibling)
  }
  let moc=0
  const nen=dt=>{
    if(still())return false
    moc+=dt
    const giat=1+.22*Math.sin(moc*5.3)+.13*Math.sin(moc*11.7)
    buocDay(co,vong[0],vong[1]-VONG-8,dt,{dai:9,g:TRONG_LUC_SAN,gioX:gio*4*giat,gioY:Math.sin(moc*13)*Math.abs(gio)*.9,can:3.2})
    coNen.setAttribute('d',duongDay(co))
    for(const v of vetGio.children){
      let x=+v.dataset.x+gio*3.2*dt*(+v.dataset.k)
      if(x>960)x=-60
      if(x<-60)x=960
      v.dataset.x=x
      v.setAttribute('transform','translate('+x.toFixed(1)+' '+v.dataset.y+')')
    }
    return true
  }
  function canh(tx,ty,wind){
    if(!con)return
    gio=wind
    vong=[tx,ty]
    viec.bo(nen)
    viec.bo(lac)
    co=taoDay(9,tx,ty-VONG-8,9)
    // Khung đầu (và khi tắt chuyển động): dải lụa nghiêng đúng góc cân bằng giữa gió và trọng lực.
    const goc=Math.atan2(wind*4*3.2,TRONG_LUC_SAN)
    co.forEach((p,i)=>{p.x=tx+Math.sin(goc)*9*i;p.y=ty-VONG-8+Math.cos(goc)*9*i})
    coNen.setAttribute('d',duongDay(co))
    vetGio.replaceChildren()
    if(still())return
    const so=wind?3+Math.round(Math.abs(wind)/34)*2:0
    for(let i=0;i<so;i++){
      const dai=30+Math.random()*46
      const v=el('path',{d:'M0 0q'+dai/2+' -5 '+dai+' 0',opacity:(.22+Math.random()*.3).toFixed(2)},vetGio)
      v.dataset.x=Math.random()*900
      v.dataset.y=(50+Math.random()*350).toFixed(0)
      v.dataset.k=(.7+Math.random()*.6).toFixed(2)
      v.setAttribute('transform','translate('+v.dataset.x+' '+v.dataset.y+')')
    }
    viec.them(nen)
  }

  // Quả còn đang bay: góc quả là lò xo góc đuổi theo luồng khí, tua là dây Verlet.
  let bong=null
  function neo(i){
    const r=bong.goc.goc*Math.PI/180,[lx,ly]=DAU_TUA[i]
    return [bong.x+(lx*Math.cos(r)-ly*Math.sin(r))*bong.s,bong.y+(lx*Math.sin(r)+ly*Math.cos(r))*bong.s]
  }
  function veTua(dt){
    const phan=Math.max(1,Math.ceil(dt/(1/90)))
    for(let k=0;k<phan;k++)bong.day.forEach((day,i)=>{
      const [x,y]=neo(i)
      buocDay(day,x,y,dt/phan,{dai:10*bong.s,g:TRONG_LUC_SAN,gioX:gio*4,can:5})
    })
    bong.day.forEach((day,i)=>{
      tua.children[i].setAttribute('d',duongDay(day))
      tua.children[i].setAttribute('stroke-width',(8*bong.s).toFixed(1))
    })
  }
  function batDau(){
    bong=null
    tua?.replaceChildren()
  }
  function conBay(x,y,s,vx,vy,nay){
    const dich=huongTua(vx,vy,gio*4)
    if(!bong){
      bong={x,y,s,goc:{goc:0,van:0},truoc:nay,day:null}
      bong.day=DAU_TUA.map((_,i)=>{const [nx,ny]=neo(i);return taoDay(7,nx,ny,10*s)})
      for(const mau of MAU_TUA)el('path',{stroke:mau},tua)
    }
    const dt=Math.min(.034,Math.max(.001,(nay-bong.truoc)/1000))
    Object.assign(bong,{x,y,s,truoc:nay})
    loXoGoc(bong.goc,dich,dt,{cung:120,can:11})
    veTua(dt)
    return bong.goc.goc
  }

  // Sau khi tới vòng, quả còn tiếp tục chịu trọng lực: đập vành, rơi, nảy rồi lăn dừng.
  function lacCot(bien){
    const cot=doc.getElementById('cot'),goc='translate('+vong[0]+' '+vong[1]+') '
    const chan=DAT-vong[1]
    let t=0
    viec.bo(lac)
    lac=viec.them(dt=>{
      t+=dt
      const a=bien*lacTatDan(t,{tanSo:2.6,tatDan:.14})
      cot.setAttribute('transform',goc+(t<1.6?'rotate('+a.toFixed(2)+' 0 '+chan+')':''))
      return t<1.6
    })
  }
  function sauNem({x,y,wind,hit}){
    if(still()||!bong)return Promise.resolve()
    const [tx,ty]=vong
    let [vx,vy]=vanTocCon(x,y,wind,1)
    const v={x:bong.x,y:bong.y,vx,vy}
    if(hit){
      // Vòng nằm xa, qua vòng rồi quả còn mất dần đà ngang.
      v.vx*=.45
      lacCot(vx<0?-1.1:1.1)
      toe(tx,ty,22,{mau:['#ffd36b','#e4572e','#fff3cf','#2f8f83'],toc:330,len:120,r:5,can:2.6,song:1.3,giay:true})
      chu(tx,ty-VONG-14,'+1')
    }else if(chamVanh(v.x,v.y,tx,ty)){
      const d=Math.hypot(v.x-tx,v.y-ty),chieu=d<VONG?-1:1
      const nx=chieu*(v.x-tx)/d,ny=chieu*(v.y-ty)/d
      ;[v.vx,v.vy]=bat(v.vx,v.vy,nx,ny,.45)
      v.vx+=nx*70
      v.vy+=ny*70
      lacCot(vx<0?-3:3)
      toe(v.x,v.y,8,{mau:'#ffe6a8',toc:170,r:2.5,song:.45})
    }
    return new Promise(xong=>{
      let t=0,yen=0
      viec.them(dt=>{
        t+=dt
        const cham=roi(v,dt,{g:TRONG_LUC_SAN,ax:v.y<DAT-BONG?2*wind/GIAY_BAY**2:0,san:DAT-BONG,nay:.28,maSat:.55,lan:3.5})
        if(cham>90)toe(v.x,DAT-4,Math.min(12,3+Math.round(cham/80)),{mau:'#c9a36b',toc:cham*.22,len:60,r:3,can:4,song:.55,san:DAT})
        const tren=v.y>=DAT-BONG-.5
        // Trên đất quả còn lăn theo đúng quãng đã đi; trên không tua kéo quả xuôi theo gió.
        if(tren){bong.goc.goc+=v.vx*dt/BONG*180/Math.PI;bong.goc.van=0}
        else loXoGoc(bong.goc,huongTua(v.vx,v.vy,gio*4),dt,{cung:60,can:8})
        Object.assign(bong,{x:v.x,y:v.y,s:Math.max(.38,bong.s-.05*dt)})
        veTua(dt)
        vat.setAttribute('transform','translate('+v.x.toFixed(1)+' '+v.y.toFixed(1)+') scale('+bong.s.toFixed(3)+') rotate('+bong.goc.goc.toFixed(1)+')')
        yen=tren&&Math.abs(v.vx)<14?yen+dt:0
        if(yen<.18&&t<1.9)return true
        xong()
        return false
      })
    })
  }

  // Đánh đáo: tọa độ mặt đất được chiếu ra màn bằng cùng ma trận với lớp #dat.
  const chieu=(x,y)=>[.85*x+.31*y+39.4,.65*y+41.5]
  let buiCuoi=null,gocCai=0
  function lan(a,b){
    if(buiCuoi){
      const d=Math.hypot(a-buiCuoi[0],b-buiCuoi[1])
      gocCai+=d/34*180/Math.PI
      if(d<1)return gocCai
    }else gocCai=0
    if(!buiCuoi||Math.hypot(a-buiCuoi[2],b-buiCuoi[3])>26){
      const [x,y]=chieu(a,b)
      toe(x,y+8,2,{mau:'#d8b98a',toc:46,len:30,r:3.5,g:120,can:4,song:.5})
      buiCuoi=[a,b,a,b]
    }else{buiCuoi[0]=a;buiCuoi[1]=b}
    return gocCai
  }
  function xuBat(coin,normal,v0,khac){
    const ma=truot(v0,1500),quang=quangTruot(coin.x,coin.y,normal,ma.quang,khac)
    const [sx,sy]=chieu(coin.x,coin.y)
    toe(sx,sy,9,{mau:['#ffe7a0','#fff6da'],toc:220,len:50,r:2.4,can:2,song:.35})
    chu(sx,sy-18,'+1')
    let t=0,dung=0
    viec.them(dt=>{
      t+=dt
      const s=Math.min(quang,ma.tai(t))
      // Hết đà thì xu lắc quanh mép, càng lúc càng nhanh và thấp rồi nằm yên.
      if(s>=quang||t>=ma.thoiGian)dung+=dt
      const nghieng=dung?1-.3*Math.exp(-7*dung)*Math.abs(Math.sin(26*dung+60*dung*dung)):1
      const x=coin.x+normal[0]*s,y=coin.y+normal[1]*s
      coin.el.setAttribute('transform','translate('+x.toFixed(1)+' '+y.toFixed(1)+') scale(1 '+nghieng.toFixed(3)+') skewX(-20) translate('+(-coin.x)+' '+(-coin.y)+')')
      coin.el.setAttribute('opacity',Math.max(0,1-Math.max(0,dung-.28)/.22).toFixed(2))
      if(dung<.5&&coin.el.isConnected)return true
      coin.el.remove()
      return false
    })
  }
  function dungLai(){
    buiCuoi=null
    if(still())return
    const anh=vat.firstElementChild
    let t=0
    viec.them(dt=>{
      t+=dt
      const s=1-.34*Math.exp(-6*t)*Math.abs(Math.sin(24*t+55*t*t))
      if(t<.75){anh.setAttribute('transform','scale(1 '+s.toFixed(3)+')');return true}
      anh.removeAttribute('transform')
      return false
    })
  }

  function ketVan(tron){
    if(!tron||still())return
    for(let i=0;i<60;i++)hat(100+Math.random()*700,-20-Math.random()*140,(Math.random()-.5)*90,Math.random()*80,
      {mau:['#ffd36b','#e4572e','#fff3cf','#2f8f83'][i%4],r:6,g:260,can:1.7,song:2.6,giay:true})
  }
  function datLai(){
    viec.xoa()
    lop.replaceChildren()
    batDau()
    buiCuoi=null
    vetGio?.replaceChildren()
    vat.firstElementChild?.removeAttribute('transform')
    ketQua=[]
  }
  return {datSoNguoi,datLai,batDau,conBay,sauNem,canh,lan,xuBat,dungLai,ketVan,veLuot,ghi(i,trung){ketQua[i]=trung}}
}
