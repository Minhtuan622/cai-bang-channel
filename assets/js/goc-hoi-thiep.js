// Bưu thiếp chỉ chứa cảnh đang xem và mã bố cục đã kiểm chứng. Không lấy tên diều/người dùng.
export const CORNER_CARD_WIDTH=1200,CORNER_CARD_HEIGHT=960
const svgNS='http://www.w3.org/2000/svg'
const assets=new Set(['hien-ngay.webp','hien-dem.webp',
 ...['am-tra','ban-co','binh-hoa','chieu-moi','chieu-cham','chieu-hoa','den-tre','den-giay','den-dau','giay-dieu','dieu-thoi','dieu-en','dieu-tam-giac'].map(s=>'v2/'+s+'.webp')])
export function cornerAssetPath(raw){
 const prefix='assets/img/san/goc-hoi/'
 return typeof raw==='string'&&raw.startsWith(prefix)&&assets.has(raw.slice(prefix.length))?raw:null
}
function svgNode(doc,tag,attrs={},text){
 const n=doc.createElementNS(svgNS,tag)
 for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v))
 if(text!==undefined)n.textContent=text
 return n
}
export function cardScene(scene,night){
 const clone=scene.cloneNode(true)
 for(const n of clone.querySelectorAll('[hidden]'))n.remove()
 clone.querySelector(night?'.corner-day-view':'.corner-night-view')?.remove()
 if(!night)clone.querySelector('.corner-lamp-glow')?.remove()
 else {
  for(const n of clone.querySelectorAll('.corner-unlit:not(#corner-kite-mount)'))n.setAttribute('style','filter:brightness(.60) saturate(.66)')
  clone.querySelector('#corner-kite-mount')?.setAttribute('opacity','.78')
 }
 for(const n of clone.querySelectorAll('[data-corner-lamp]'))n.setAttribute('style',night?'filter:saturate(.80) brightness(.94)':'filter:saturate(.76) brightness(.92)')
 for(const [k,v] of Object.entries({x:36,y:90,width:1128,height:752,viewBox:'0 0 720 480'}))clone.setAttribute(k,String(v))
 return clone
}
async function embedImage(raw,win){
 const path=cornerAssetPath(raw)
 if(!path)throw new Error('Ảnh ngoài danh mục')
 const url=new win.URL(path,win.location.href)
 if(url.origin!==win.location.origin)throw new Error('Ảnh khác nguồn')
 const controller=new win.AbortController(),timer=win.setTimeout(()=>controller.abort(),12000)
 let blob
 try{
  const response=await win.fetch(url.href,{credentials:'omit',redirect:'error',cache:'force-cache',referrerPolicy:'no-referrer',signal:controller.signal})
  if(!response.ok)throw new Error('Không đọc được tranh')
  blob=await response.blob()
 }finally{win.clearTimeout(timer)}
 if(blob.size<1||blob.size>2*1024*1024||blob.type!=='image/webp')throw new Error('Định dạng tranh không hợp lệ')
 const bytes=new Uint8Array(await blob.arrayBuffer())
 let binary=''
 for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192))
 return 'data:image/webp;base64,'+win.btoa(binary)
}
export async function buildCornerCard(scene,code,night,{doc=document,win=window}={}){
 if(typeof code!=='string'||!/^GH1-[0-3][0-2][0-3][01]-(?:NONE|CD1-[0-9]{5}-[0-9]{2})-[0-9]{2}$/.test(code))throw new Error('Mã không hợp lệ')
 const picture=cardScene(scene,night) // Chụp trạng thái ngay trước mọi yêu cầu bất đồng bộ.
 const images=[...picture.querySelectorAll('image')]
 if(images.length>9)throw new Error('Quá nhiều lớp tranh')
 const paths=new Map()
 for(const n of images){const href=n.getAttribute('href');if(!cornerAssetPath(href))throw new Error('Ảnh ngoài danh mục');if(!paths.has(href))paths.set(href,embedImage(href,win))}
 await Promise.all(images.map(async n=>{const raw=n.getAttribute('href');n.setAttribute('href',await paths.get(raw))}))
 const card=svgNode(doc,'svg',{xmlns:svgNS,width:CORNER_CARD_WIDTH,height:CORNER_CARD_HEIGHT,viewBox:'0 0 1200 960'})
 card.append(svgNode(doc,'title',{},'Ghé hiên bằng hữu · Cái Bang'))
 card.append(svgNode(doc,'rect',{width:1200,height:960,fill:'#f0e2c8'}))
 card.append(svgNode(doc,'rect',{x:13,y:13,width:1174,height:934,fill:'none',stroke:'#9b7a50','stroke-width':2}))
 card.append(svgNode(doc,'rect',{x:19,y:19,width:1162,height:922,fill:'none',stroke:'#b9a17a','stroke-width':1}))
 card.append(svgNode(doc,'text',{x:36,y:63,'font-family':'Georgia, serif','font-size':42,fill:'#513922'},'Ghé hiên bằng hữu'))
 card.append(svgNode(doc,'text',{x:1164,y:60,'font-family':'Georgia, serif','font-size':17,'text-anchor':'end',fill:'#74583e'},night?'HỘI LÀNG · CẢNH ĐÊM':'HỘI LÀNG · CẢNH NGÀY'))
 card.append(picture)
 card.append(svgNode(doc,'text',{x:36,y:883,'font-family':'Georgia, serif','font-size':21,fill:'#62472d'},'Cái Bang · Góc hiên do bạn tự bài trí'))
 card.append(svgNode(doc,'text',{x:36,y:914,'font-family':'monospace','font-size':20,fill:'#754f30'},code))
 return new win.XMLSerializer().serializeToString(card)
}
function deadline(win,fn,ms=10000){
 return new Promise(resolve=>{
  let done=false;const finish=value=>{if(done)return;done=true;win.clearTimeout(timer);resolve(value)}
  const timer=win.setTimeout(()=>finish(null),ms)
  try{fn(finish)}catch{finish(null)}
 })
}
export async function cornerCardPng(svg,{doc=document,win=window}={}){
 let url
 try{
  const canvas=doc.createElement('canvas');canvas.width=CORNER_CARD_WIDTH;canvas.height=CORNER_CARD_HEIGHT
  const ctx=canvas.getContext('2d')
  if(!ctx||typeof canvas.toBlob!=='function')return null
  url=win.URL.createObjectURL(new win.Blob([svg],{type:'image/svg+xml;charset=utf-8'}))
  const img=new win.Image()
  const loaded=await deadline(win,done=>{img.onload=()=>done(true);img.onerror=()=>done(false);img.src=url})
  if(!loaded)return null
  ctx.drawImage(img,0,0,CORNER_CARD_WIDTH,CORNER_CARD_HEIGHT)
  return await deadline(win,done=>canvas.toBlob(done,'image/png'))
 }catch{return null}
 finally{if(url)win.URL.revokeObjectURL(url)}
}
export function downloadCornerCard(blob,filename,{doc=document,win=window}={}){
 const url=win.URL.createObjectURL(blob),a=doc.createElement('a')
 a.href=url;a.download=filename;a.hidden=true;doc.body.append(a)
 try{a.click()}finally{a.remove();win.setTimeout(()=>win.URL.revokeObjectURL(url),3000)}
}
