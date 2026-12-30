// Luôn lấy bản mới trên mạng; mất mạng thì mở lại trang đã xem.
const KHO='cai-bang-v1',TOI_DA=120
self.addEventListener('install',e=>{
 self.skipWaiting()
 e.waitUntil(caches.open(KHO).then(c=>c.add('./')))
})
self.addEventListener('activate',e=>e.waitUntil(
 caches.keys().then(names=>Promise.all(names.filter(n=>n.startsWith('cai-bang-')&&n!==KHO).map(n=>caches.delete(n))))
  .then(()=>self.clients.claim())
))
async function keep(request,response){
 const cache=await caches.open(KHO)
 await cache.put(request,response)
 const keys=await cache.keys()
 for(const old of keys.slice(0,Math.max(0,keys.length-TOI_DA)))await cache.delete(old)
}
self.addEventListener('fetch',e=>{
 const {request}=e
 const url=new URL(request.url)
 // Không giữ trang quản trị, video hay yêu cầu ra ngoài.
 if(request.method!=='GET'||url.origin!==location.origin||request.headers.has('range')||url.pathname.endsWith('/quan-tri.html'))return
 e.respondWith(fetch(request).then(response=>{
  if(response.ok)e.waitUntil(keep(request,response.clone()))
  return response
 }).catch(async()=>{
  const saved=await caches.match(request)
  if(saved)return saved
  if(request.mode==='navigate')return caches.match('./')
  return Response.error()
 }))
})
