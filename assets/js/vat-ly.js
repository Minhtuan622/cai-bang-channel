// Vật lý nhỏ dùng chung cho hội làng. Đơn vị: px và giây, trục y hướng xuống.
export const G=980

export const dungYen=()=>typeof document!=='undefined'&&
  (document.documentElement.classList.contains('still')||matchMedia('(prefers-reduced-motion: reduce)').matches)

// Dao động tắt dần bắt đầu từ biên: e^(-ζωt)·cos(ωd·t).
export function loXo(t,{tanSo=3,tatDan=.25}={}){
  const w=2*Math.PI*tanSo,z=Math.min(.99,Math.max(0,tatDan))
  return Math.exp(-z*w*t)*Math.cos(w*Math.sqrt(1-z*z)*t)
}
// Cùng dao động đó nhưng bắt đầu từ vị trí cân bằng, dùng khi vật bị đánh trúng.
export function lacTatDan(t,{tanSo=3,tatDan=.18}={}){
  const w=2*Math.PI*tanSo,z=Math.min(.99,Math.max(0,tatDan))
  return Math.exp(-z*w*t)*Math.sin(w*Math.sqrt(1-z*z)*t)
}

// Một bước của vật rơi: trọng lực, lực cản không khí, nảy mất năng lượng, ma sát khi lăn.
// Trả về tốc độ lúc đập đất (0 nếu bước này không đập).
export function roi(v,dt,{g=G,ax=0,can=0,san=Infinity,nay=.3,maSat=.6,lan=5}={}){
  v.vx+=(ax-can*v.vx)*dt
  v.vy+=(g-can*v.vy)*dt
  v.x+=v.vx*dt
  v.y+=v.vy*dt
  if(v.y<san||v.vy<0)return 0
  v.y=san
  if(v.vy>Math.max(40,g*dt*2)){
    const cham=v.vy
    v.vy=-cham*nay
    v.vx*=maSat
    return cham
  }
  v.vy=0
  v.vx*=Math.max(0,1-lan*dt)
  return 0
}

// Phản xạ vận tốc theo pháp tuyến với hệ số nảy. Đang đi ra xa thì giữ nguyên.
export function bat(vx,vy,nx,ny,nay=.5){
  const d=vx*nx+vy*ny
  return d>=0?[vx,vy]:[vx-(1+nay)*d*nx,vy-(1+nay)*d*ny]
}

// Trượt chậm dần đều do ma sát: s = v0·t − a·t²/2.
export function truot(v0,a){
  const thoiGian=v0/a
  return {thoiGian,quang:v0*v0/(2*a),tai(t){const s=Math.max(0,Math.min(t,thoiGian));return v0*s-a*s*s/2}}
}

// Hột được xóc lên, rơi theo trọng lực, mỗi lần chạm bàn nảy thấp hơn rồi nằm yên.
export function tungHot({v0=520,g=1900,nay=.48,buoc=1/60}={}){
  const mau=[],cham=[]
  let h=0,v=v0,t=0
  while(t<3){
    mau.push([t,h])
    t+=buoc
    v-=g*buoc
    h+=v*buoc
    if(h>0)continue
    h=0
    cham.push(t)
    if(-v<=90)break
    v=-v*nay
  }
  mau.push([t,0])
  return {mau,cham,thoiGian:t}
}
// Đường ném xiên giữa hai điểm: ngang đều, dọc là parabol, đỉnh cao hơn đường thẳng một đoạn.
export function nemXien(dx,dy,dinh,so=10){
  return Array.from({length:so+1},(_,i)=>{
    const u=i/so,cao=4*u*(1-u)
    return {x:dx*u,y:dy*u-dinh*cao,cao}
  })
}

// Lò xo góc (độ): kéo góc hiện tại về góc đích theo đường ngắn nhất.
export function loXoGoc(s,dich,dt,{cung=90,can=12}={}){
  const lech=((dich-s.goc)%360+540)%360-180
  s.van+=(cung*lech-can*s.van)*dt
  s.goc+=s.van*dt
  return s.goc
}

// Dây/dải lụa: đầu buộc theo vật, phần còn lại chịu trọng lực và sức cản không khí.
// Mỗi điểm giữ vận tốc riêng nên khung hình nhanh chậm, kể cả trùng giờ, đều không làm dây văng mất.
export function taoDay(n,x,y,dai){
  return Array.from({length:n},(_,i)=>({x,y:y+i*dai,vx:0,vy:0}))
}
export function buocDay(day,neoX,neoY,dt,{dai,g=G,gioX=0,gioY=0,can=3}={}){
  day[0].x=neoX
  day[0].y=neoY
  if(!(dt>0))return day
  const giu=Math.exp(-can*dt)
  for(let i=1;i<day.length;i++){
    const p=day[i],x=p.x,y=p.y
    // Vận tốc tiến dần về vận tốc gió, cộng trọng lực, rồi kéo lại đúng chiều dài.
    p.x+=(gioX+(p.vx-gioX)*giu)*dt
    p.y+=(gioY+(p.vy-gioY)*giu+g*dt)*dt
    const truoc=day[i-1],dx=p.x-truoc.x,dy=p.y-truoc.y,d=Math.hypot(dx,dy)||1
    p.x=truoc.x+dx/d*dai
    p.y=truoc.y+dy/d*dai
    p.vx=(p.x-x)/dt
    p.vy=(p.y-y)/dt
  }
  return day
}
export function duongDay(day){
  const f=n=>Math.round(n*10)/10
  let d='M'+f(day[0].x)+' '+f(day[0].y)
  for(let i=1;i<day.length-1;i++){
    const a=day[i],b=day[i+1]
    d+=' Q'+f(a.x)+' '+f(a.y)+' '+f((a.x+b.x)/2)+' '+f((a.y+b.y)/2)
  }
  const cuoi=day.at(-1)
  return d+' L'+f(cuoi.x)+' '+f(cuoi.y)
}

// Một vòng lặp chung: việc nào trả về false thì được gỡ; hết việc thì dừng hẳn.
export function vongViec(win=globalThis){
  const viec=new Set()
  let khung=0,truoc=0
  function chay(now){
    const dt=Math.max(0,Math.min(.05,truoc?(now-truoc)/1000:1/60))
    truoc=now
    for(const v of [...viec])if(v(dt)===false)viec.delete(v)
    if(viec.size)khung=win.requestAnimationFrame(chay)
    else{khung=0;truoc=0}
  }
  return {
    them(v){viec.add(v);if(!khung)khung=win.requestAnimationFrame(chay);return v},
    bo(v){viec.delete(v)},
    xoa(){viec.clear();if(khung)win.cancelAnimationFrame(khung);khung=0;truoc=0}
  }
}
