import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import test from 'node:test'

const helper=fs.readFileSync(new URL('../assets/js/gop-chuyen-handoff.js',import.meta.url),'utf8')
const channel=fs.readFileSync(new URL('../assets/js/channel.js',import.meta.url),'utf8')
const page=fs.readFileSync(new URL('../pages/goc-vui/gop-chuyen.html',import.meta.url),'utf8')
const home=fs.readFileSync(new URL('../pages/hoi-quan/hoi-quan.html',import.meta.url),'utf8')
const card=fs.readFileSync(new URL('../assets/js/gop-chuyen.js',import.meta.url),'utf8')
const guestScript=channel.slice(channel.indexOf("if(findId('guest')&&window.bangContribution)"),channel.indexOf("\nwindow.addEventListener('DOMContentLoaded'"))
function setup(saved=null,{writeFails=false,storageFails=false}={}){
 const storage=new Map(saved===null?[]:[['bang-guest-draft',saved]])
 const clip=[],fallback=[],awards=[]
 const by={value:''},words={value:''},purpose={value:'private'},listeners={}
 const ids={
  guest:{elements:{by,words,purpose},reportValidity:()=>!!words.value,addEventListener:(name,fn)=>listeners[name]=fn},
  'guest-preview':{textContent:''},'forget-note':{hidden:true},'guest-status':{textContent:''},'guest-fields':{disabled:true},'keep-note':{},'copy-guest':{}
 }
 const window={bangAward:name=>awards.push(name)}
 const ctx=vm.createContext({window,findId:id=>ids[id],localStorage:{
  getItem:key=>storage.get(key)||null,
  setItem:(key,value)=>{if(storageFails)throw Error('blocked');storage.set(key,value)},
  removeItem:key=>{if(storageFails)throw Error('blocked');storage.delete(key)}
 },navigator:{clipboard:{writeText:async value=>{if(writeFails)throw Error('blocked');clip.push(value)}}},chepTay:(title,text)=>fallback.push({title,text})})
 vm.runInContext(helper,ctx)
 const api=window.bangContribution
 vm.runInContext(guestScript,ctx)
 return {storage,clip,fallback,awards,api,by,words,purpose,ids,change:()=>listeners.input()}
}
test('Hội quán links directly to the three exact contribution sections',()=>{
 for(const id of ['soan-thiep','luu-but','bang-huu']){
  assert(home.includes('href="gop-chuyen.html#'+id+'"'))
  assert(page.includes('id="'+id+'"'))
 }
 assert(page.indexOf('gop-chuyen-handoff.js')<page.indexOf('gop-chuyen.js'))
 assert(page.indexOf('gop-chuyen-handoff.js')<page.indexOf('channel.js'))
 assert(page.includes('id="guest-fields" disabled'))
 assert(page.includes('name="card-purpose" value="private" checked'))
 assert(page.includes('name="purpose" value="private" checked'))
})
test('draft can be anonymous, only bounded nonblank text is valid',()=>{
 const {api}=setup()
 const draft=api.guestDraft('','  <script> thử </script>  ')
 assert.equal(draft.by,'')
 assert.equal(draft.words,'<script> thử </script>')
 assert.equal(api.guestDraft('a','   '),null)
 assert.equal(api.guestDraft('a'.repeat(45),'hello'),null)
 assert.equal(api.guestDraft('','a'.repeat(601)),null)
 assert.equal(api.guestDraft(null,'hello'),null)
})
test('private is the default, even with unrecognised intent; ask requires separate confirmation',()=>{
 const {api}=setup(),draft=api.guestDraft('','Chuyện nhỏ')
 for(const purpose of ['private',undefined,'invalid']){
  for(const msg of [api.guestMessage(draft,purpose),api.cardMessage(purpose)]){
   assert.match(msg,/không đăng công khai/)
   assert(!msg.includes('—'))
  }
 }
 for(const msg of [api.guestMessage(draft,'ask'),api.cardMessage('ask')]){
  assert.match(msg,/chỉ đăng sau khi tôi xác nhận riêng/)
 }
})
test('real guest handler previews edits as text and saves draft locally without copying',()=>{
 const {ids,storage,clip,by,words,change,purpose}=setup()
 assert.equal(ids['guest-fields'].disabled,false)
 words.value='<img src=x onerror=alert(1)>'
 by.value=''
 purpose.value='ask'
 change()
 assert.equal(ids['guest-preview'].textContent,words.value)
 ids['keep-note'].onclick()
 assert.deepEqual(JSON.parse(storage.get('bang-guest-draft')),{by:'',words:words.value})
 assert.equal(clip.length,0)
 assert.match(ids['guest-status'].textContent,/Chưa gửi đi/)
 assert.equal(ids['forget-note'].hidden,false)
})
test('restores a saved draft but not any remembered permission',()=>{
 const {by,words,purpose,ids}=setup(JSON.stringify({by:'Bút danh',words:'Lời kể',purpose:'ask'}))
 assert.equal(by.value,'Bút danh')
 assert.equal(words.value,'Lời kể')
 assert.equal(purpose.value,'private')
 assert.equal(ids['guest-preview'].textContent,'Lời kể\n— Bút danh')
 assert.equal(ids['forget-note'].hidden,false)
})
test('copy is explicit, preserves local draft, includes the current chosen purpose and does not send',async()=>{
 const {ids,storage,clip,words,purpose}=setup()
 words.value='Giữ riêng'
 ids['keep-note'].onclick()
 words.value='Nội dung đã sửa'
 purpose.value='ask'
 await ids['copy-guest'].onclick()
 assert.equal(clip.length,1)
 assert.match(clip[0],/Nội dung đã sửa/)
 assert.match(clip[0],/chỉ đăng sau khi tôi xác nhận riêng/)
 assert.equal(JSON.parse(storage.get('bang-guest-draft')).words,'Giữ riêng')
 assert.match(ids['guest-status'].textContent,/Chưa gửi đi/)
 let cancelled=false
 ids.guest.onsubmit({preventDefault:()=>cancelled=true})
 assert(cancelled)
})
test('clipboard denial opens the existing manual-copy dialog with the same text and no send',async()=>{
 const {ids,words,clip,fallback}=setup(null,{writeFails:true})
 words.value='Nhắn riêng'
 await ids['copy-guest'].onclick()
 assert.equal(clip.length,0)
 assert.equal(fallback.length,1)
 assert.match(fallback[0].text,/không đăng công khai/)
 assert.match(fallback[0].text,/Nhắn riêng/)
})
test('delete removes only saved draft, leaving editing intact; storage denial stays honest',()=>{
 let ctx=setup(JSON.stringify({by:'',words:'Bản lưu'}))
 ctx.words.value='Đang gõ'
 ctx.ids['forget-note'].onclick()
 assert.equal(ctx.storage.size,0)
 assert.equal(ctx.words.value,'Đang gõ')
 assert.equal(ctx.ids['forget-note'].hidden,true)
 ctx=setup(null,{storageFails:true})
 ctx.words.value='Lời nhắn'
 ctx.ids['keep-note'].onclick()
 assert.match(ctx.ids['guest-status'].textContent,/Không lưu được/)
 assert.equal(ctx.storage.size,0)
})
test('card has explicit local copy and stale output disables it; no new upload or send API',()=>{
 assert(card.includes('copyNote.onclick=async()=>'))
 assert(card.includes('if(!output)return'))
 assert(card.includes('save.disabled=share.disabled=copyNote.disabled=true'))
 assert(card.includes('save.disabled=copyNote.disabled=false'))
 assert(card.includes('navigator.clipboard.writeText(text)'))
 assert(!helper.match(/fetch\(|XMLHttpRequest|sendBeacon|localStorage/))
 assert(page.includes('Gửi tin nhắn không có nghĩa là đồng ý đăng.'))
})
test('real postcard handler only copies after a valid prepared photo; changing purpose clears receipt',async()=>{
 const clip=[],fallback=[],share=[],events={},ids={},revoked=[]
 const purpose={value:'private'}
 const canvasCtx=new Proxy({measureText:value=>({width:value.length*14})},{get:(target,key)=>key in target?target[key]:()=>{}})
 for(const id of ['card','story','author','save','share','export-status','copy-card-note','card-handoff-status','counter','file-status','local','remove','file','card-purpose']){
  ids[id]={value:'',textContent:'',disabled:false,hidden:false,addEventListener:(name,fn)=>events[id+':'+name]=fn}
 }
 Object.assign(ids.card,{height:1150,getContext:()=>canvasCtx,setAttribute:()=>{},toBlob:fn=>fn(new Blob(['card'],{type:'image/jpeg'}))})
 const document={getElementById:id=>ids[id],documentElement:{classList:{contains:()=>false}},querySelector:()=>purpose,
 addEventListener:()=>{},fonts:{ready:Promise.resolve()}}
 const window={bangLandscape:async src=>src}
 class MockImage{
  constructor(){this.naturalWidth=200;this.naturalHeight=200}
  async decode(){}
 }
 const context=vm.createContext({window,document,Image:MockImage,Blob,File,
 URL:{createObjectURL:()=> 'blob:local',revokeObjectURL:id=>revoked.push(id)},
 setTimeout:fn=>{fn();return 1},clearTimeout:()=>{},
 navigator:{canShare:()=>true,share:async payload=>share.push(payload),clipboard:{writeText:async content=>clip.push(content)}},
 chepTay:(title,text)=>fallback.push({title,text})})
 vm.runInContext(helper,context)
 vm.runInContext(card,context)
 await ids['copy-card-note'].onclick()
 assert.equal(clip.length,0)
 assert(ids['copy-card-note'].disabled)
 ids.story.value='Một chuyện nhỏ'
 ids.file.onchange({target:{files:[new File(['image'],'sample.png',{type:'image/png'})],value:'sample.png'}})
 await new Promise(resolve=>setImmediate(resolve))
 assert.equal(ids['copy-card-note'].disabled,false)
 await ids['copy-card-note'].onclick()
 assert.match(clip[0],/không đăng công khai/)
 assert.match(ids['card-handoff-status'].textContent,/Chưa gửi đi/)
 assert.equal(share.length,0)
 purpose.value='ask'
 events['card-purpose:change']()
 assert.equal(ids['card-handoff-status'].textContent,'')
 await ids['copy-card-note'].onclick()
 assert.match(clip[1],/chỉ đăng sau khi tôi xác nhận riêng/)
 assert.deepEqual(revoked,['blob:local'])
 assert.equal(fallback.length,0)
 ids.remove.onclick()
 assert(ids['copy-card-note'].disabled)
 await ids['copy-card-note'].onclick()
 assert.equal(clip.length,2)
})
