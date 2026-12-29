/* Private, visitor-initiated reads through the Sites browser API only. */
const DrivePicker = (() => {
  const connector = 'connector_5f3c8c41a1e54ad7a76272c89e2554fa'
  const origin = 'https://cai-bang-channel.c-i-bang-h-i-4784.chatgpt.site'
  const limit = 8 * 1024 * 1024
  const types = ['image/jpeg','image/png','image/webp']
  let sequence = 0
  const fail = (msg,login=false)=>Object.assign(new Error(msg),{login,known:true})
  const auth = () => fail('Hãy đăng nhập ChatGPT và cho phép kết nối Google Drive, rồi bấm Tìm ảnh. Nếu đã đăng nhập, hãy kiểm tra kết nối Drive trong ChatGPT.',true)

  async function rpc(method,params,signal){
    if(location.origin !== origin) throw fail('Hãy dùng Drive trên trang Sites.')
    const response = await fetch('/chatgpt_connectors/'+encodeURIComponent(connector),{
      method:'POST',cache:'no-store',credentials:'same-origin',redirect:'manual',signal,
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({jsonrpc:'2.0',id:++sequence,method,params})
    })
    if(response.type==='opaqueredirect'||[401,403].includes(response.status))throw auth()
    if(response.status===429)throw fail('Drive đang giới hạn lượt truy cập. Vui lòng thử lại sau.')
    const payload=await response.json().catch(()=>null)
    const result=payload?.result
    if(!response.ok||payload?.error||!result||result.isError){
      const info=JSON.stringify(payload?.error||result?.content||payload||'').slice(0,1800)
      if(/authenticat|login|sign.in|consent|not.connected|connect.+account|unauthorized|forbidden|oauth|permission.denied|access.denied|reauth|authorize/i.test(info))throw auth()
      throw fail('Chưa đọc được dữ liệu Drive. Bạn có thể thử lại hoặc chọn ảnh từ máy.')
    }
    if(method==='tools/list')return result
    if(result.structuredContent)return result.structuredContent
    for(const part of result.content||[]){
      if(part.type==='text'){
        try{return JSON.parse(part.text)}catch{}
      }
      if(part.type==='image')return {b64_string:part.data,mime_type:part.mimeType}
    }
    throw fail('Drive chưa trả về dữ liệu phù hợp. Hãy chọn ảnh khác.')
  }

  async function discover(signal){
    const {tools}=await rpc('tools/list',{},signal)
    if(!tools?.length)throw auth()
    const select=(suffix,keys)=>tools.find(t=>
      (t.name===suffix||t.name.endsWith('_'+suffix))&&
      keys.every(k=>Object.hasOwn(t.inputSchema?.properties||{},k)))
    const search=select('search',['query','item_type'])
    const fetchFile=select('fetch',['url','download_raw_file'])
    if(!search||!fetchFile) throw fail('Kết nối Drive chưa hỗ trợ tìm hoặc tải ảnh. Hãy chọn ảnh từ máy.')
    return {search,fetchFile}
  }
  function call(tool,args,signal){
    const present=Object.entries(args).filter(([k,v])=>v!==undefined&&Object.hasOwn(tool.inputSchema.properties,k))
    return rpc('tools/call',{name:tool.name,arguments:Object.fromEntries(present)},signal)
  }
  function metadata(row){
    const name=String(row.name||row.file_name||row.title||row.display_title||'Ảnh')
    let id=String(row.id||row.file_id||'')
    if(!id){
      try{
        const u=new URL(row.display_url||row.url||row.webViewLink)
        if(u.origin!=='https://drive.google.com')return null
        id=u.pathname.match(/^\/file\/d\/([a-zA-Z0-9_-]+)/)?.[1]||u.searchParams.get('id')||''
      }catch{return null}
    }
    const mime=row.mimeType||row.mime_type
    if(!/^[a-zA-Z0-9_-]+$/.test(id)||(mime&&!types.includes(mime)))return null
    if(!mime&&!/\.(webp|jpe?g|png)$/i.test(name))return null
    return {name,mime,id,size:Number(row.size||row.file_size_bytes||0)}
  }
  async function search(tool,term,page,signal){
    const data=await call(tool,{
      item_type:'image',query:term||undefined,page_token:page||undefined,topn:16,
      special_filter_query_str:"trashed = false and (mimeType = 'image/jpeg' or mimeType = 'image/png' or mimeType = 'image/webp')"
    },signal)
    const list=data.results||data.structuredContent?.results
    if(!Array.isArray(list)) throw fail('Không nhận được danh sách ảnh. Hãy thử tìm lại.')
    return {files:list.map(metadata).filter(Boolean),next:data.next_page_token||data.structuredContent?.next_page_token||null}
  }
  async function load(tool,file,signal){
    const large=fail('Ảnh lớn hơn 8 MB. Hãy chọn ảnh nhỏ hơn.')
    if(file.size>limit)throw large
    const data=await call(tool,{url:'https://drive.google.com/file/d/'+file.id+'/view',download_raw_file:true,include_base64:true},signal)
    const raw=data.b64_string||data.structuredContent?.b64_string
    const mime=data.mime_type||data.structuredContent?.mime_type||file.mime||({'png':'image/png','webp':'image/webp','jpg':'image/jpeg','jpeg':'image/jpeg'})[file.name.split('.').pop().toLowerCase()]
    if(!raw||!types.includes(mime))throw fail('Ảnh này chưa tải được qua Drive. Hãy chọn từ máy hoặc thử ảnh khác.')
    if(raw.length>4*Math.ceil(limit/3))throw large
    const bytes=Uint8Array.from(atob(raw),c=>c.charCodeAt(0))
    if(bytes.length>limit)throw large
    return new Blob([bytes],{type:mime})
  }
  function init(onPick){
    if(location.origin!==origin)return
    const $=s=>document.getElementById(s)
    $('hosted').hidden=true
    $('drive').hidden=false
    $('source-note').textContent='JPG, PNG hoặc WebP, tối đa 8 MB. Chỉ đọc Drive sau khi bạn chọn tìm ảnh.'
    const panel=$('picker'), results=$('results'), status=$('drive-status')
    let task,tools,term='',next=null
    function reset(){
      results.replaceChildren()
      $('next-page').hidden=true
      next=null
      tools=null
    }
    function open(){
      if(!panel.open)panel.showModal()
      $('keyword').focus()
    }
    $('drive').onclick=open
    panel.querySelector('.close').onclick=()=>panel.close()
    panel.onclose=()=>{
      task?.abort()
      $('keyword').value=''
      status.textContent=''
      $('connect').hidden=true
      reset()
    }
    async function run(fn){
      if(task)return
      const controller=new AbortController()
      task=controller
      const timer=setTimeout(()=>controller.abort(),45000)
      $('connect').hidden=true
      panel.setAttribute('aria-busy','true')
      try{await fn(controller.signal)}
      catch(e){
        if(panel.open){
          status.textContent=e.known?e.message:'Chưa kết nối được. Vui lòng thử lại hoặc chọn ảnh từ máy.'
          $('connect').hidden=!e.login
        }
      }finally{
        clearTimeout(timer)
        task=null
        panel.removeAttribute('aria-busy')
      }
    }
    function list(append){
      return run(async signal=>{
        if(!append){
          reset()
          term=$('keyword').value.trim()
        }
        status.textContent='Đang tìm ảnh…'
        if(!tools)tools=await discover(signal)
        const data=await search(tools.search,term,next,signal)
        if(signal.aborted)return
        next=data.next
        for(const file of data.files){
          const li=document.createElement('li'), b=document.createElement('button')
          b.type='button'
          b.textContent=file.name+(file.size?' · '+(file.size/1048576).toFixed(1)+' MB':'')
          b.onclick=()=>run(async signal=>{
            status.textContent='Đang tải ảnh đã chọn…'
            const blob=await load(tools.fetchFile,file,signal)
            if(!signal.aborted&&await onPick(blob,signal))panel.close()
            else if(panel.open)status.textContent='Không mở được ảnh này. Hãy chọn ảnh khác.'
          })
          li.append(b)
          results.append(li)
        }
        $('next-page').hidden=!next
        status.textContent=results.children.length?'Chọn một tấm trong danh sách.':next?'Trang này chưa có ảnh phù hợp. Hãy xem thêm.':'Không tìm thấy ảnh. Thử tên ngắn hơn nhé.'
      })
    }
    $('search').onsubmit=e=>{e.preventDefault();list(false)}
    $('next-page').onclick=()=>list(true)
    if(location.hash==='#drive')open()
  }
  return {init,limit,types}
})()
