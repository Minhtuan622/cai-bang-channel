// CSS/JS có phiên bản theo nội dung. HTML và dữ liệu luôn ưu tiên mạng.
const KHO='cai-bang-v1',TOI_DA=240
const opened=caches.open(KHO)
self.addEventListener('install',e=>{
 self.skipWaiting()
 e.waitUntil(opened.then(c=>c.add('./')))
})
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
let writes=0
async function keep(cache,request,response){
 await cache.put(request,response)
 if(writes++%12)return
 const keys=await cache.keys()
 await Promise.all(keys.slice(0,Math.max(0,keys.length-TOI_DA)).map(key=>cache.delete(key)))
}
self.addEventListener('fetch',e=>{
 const {request}=e
 const url=new URL(request.url)
 if(request.method!=='GET'||url.origin!==location.origin||request.headers.has('range')||url.pathname.endsWith('/quan-tri.html'))return
 const immutable=/\/assets\/(css|js)\//.test(url.pathname)&&/^[a-f0-9]{12}$/.test(url.searchParams.get('v'))
 const task=(async()=>{
  const cache=await opened.catch(()=>null)
  if(cache&&immutable&&request.cache!=='reload'){
   const saved=await cache.match(request)
   if(saved)return {response:saved}
  }
  const load=async()=>{
   const response=await fetch(request)
   const write=response.ok&&cache?keep(cache,request,response.clone()).catch(()=>{}):null
   return {response,write}
  }
  // Ảnh và phông đã có thì hiện ngay, rồi âm thầm lấy bản mới cho lần sau.
  if(cache&&request.cache!=='reload'&&/\/assets\/(img|fonts)\//.test(url.pathname)){
   const saved=await cache.match(request)
   if(saved)return {response:saved,write:load().then(t=>t.write).catch(()=>{})}
  }
  try{
   return await load()
  }catch{
   const saved=await cache?.match(request)
   return {response:saved||(request.mode==='navigate'&&await cache?.match('./'))||Response.error()}
  }
 })()
 e.respondWith(task.then(t=>t.response))
 e.waitUntil(task.then(t=>t.write))
})
