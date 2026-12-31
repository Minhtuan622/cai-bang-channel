import test from 'node:test'
import assert from 'node:assert/strict'
import {kiteCardSvg,downloadKiteCard,downloadKiteCardSvg,encodeKiteDesign,decodeKiteDesign,kiteDrawing,defaultKite} from '../assets/js/xuong-dieu.js'
const shapes=['diamond','swallow','delta'],colors=['red','mustard','indigo','jade','paper','ink'],patterns=['plain','halves','chevron','sun'],tails=['bows','ribbon','double','none']
test('all 1728 postcard designs carry exact canonical code and drawing geometry, deterministic dimensions',()=>{
 for(const shape of shapes)for(const primary of colors)for(const secondary of colors)for(const pattern of patterns)for(const tail of tails){
  const design={id:null,name:'',shape,primary,secondary,pattern,tail}
  const code=encodeKiteDesign(design),card=kiteCardSvg(design),drawing=kiteDrawing(decodeKiteDesign(code))
  assert.equal(typeof card,'string')
  assert.match(card,/width="1200"/);assert.match(card,/height="800"/);assert.match(card,/viewBox="0 0 1200 800"/)
  assert.ok(card.includes(code))
  assert.match(card,new RegExp('id="kite-card-code"[^>]*font-size="43"[^>]*>'+code+'</text>'))
  assert.ok(card.includes(drawing.body))
  assert.ok(card.includes(drawing.fill))
  for(const part of [...drawing.parts,...drawing.tail])for(const key of ['d','fill','stroke']){
   if(part[key]!==undefined)assert.ok(card.includes(String(part[key])),`Missing exact ${key} in ${code}`)
  }
  assert.equal(kiteCardSvg({...design,id:'dieu-12',name:'Private QA',history:['local'],member:'local'}),card)
  assert.ok(!/<(?:script|foreignObject|iframe|image|a)\b/i.test(card))
  assert.ok(!/\b(?:href|src)\s*=/i.test(card))
 }
})
test('postcard never reads personal metadata and only accepts known design presets',()=>{
 const safe=defaultKite()
 const card=kiteCardSvg(safe)
 const design={...safe}
 for(const name of ['id','name','history','member'])Object.defineProperty(design,name,{get(){assert.fail('Card accessed '+name)}})
 assert.equal(kiteCardSvg(design),card)
 assert.equal(kiteCardSvg(null),null)
 assert.equal(kiteCardSvg({...safe,primary:'not-a-color'}),null)
 assert.equal(kiteCardSvg({...safe,shape:['diamond']}),null)
 assert.equal(kiteCardSvg({...safe,tail:'not-a-tail'}),null)
})

test('local conversion requests a download only when called, cleans object URLs on PNG, SVG fallback and failure',async()=>{
 function fake({png=true,throwClick=false,load=true}={}){
  const created=new Map(),revoked=[],clicks=[],timers=new Map()
  let nextUrl=0,nextTimer=0,removed=0
  const doc={body:{append(){}},createElement(tag){
   if(tag==='canvas')return {width:0,height:0,getContext:()=>({drawImage(){}}),toBlob(done){done(png?new Blob(['fixture'],{type:'image/png'}):null)}}
   if(tag==='a')return {download:'',hidden:false,href:'',click(){if(throwClick)throw Error('blocked');clicks.push({filename:this.download,url:this.href})},remove(){removed++}}
   assert.fail('Unexpected DOM element '+tag)
  }}
  const win={Blob,Image:class{set src(value){assert(created.has(value));if(load)this.onload?.();else this.onerror?.()}},
   URL:{createObjectURL(blob){const url='blob:synthetic-'+(++nextUrl);created.set(url,blob);return url},revokeObjectURL(url){revoked.push(url)}},
   setTimeout(fn){const id=++nextTimer;timers.set(id,fn);return id},clearTimeout(id){timers.delete(id)}
  }
  return {doc,win,created,revoked,clicks,timers,removed:()=>removed,flush(){for(const [id,fn] of timers){timers.delete(id);fn()}}}
 }
 const design=defaultKite(),code=encodeKiteDesign(design)
 for(const [options,status] of [[{},'png'],[{png:false},'svg'],[{load:false},'svg'],[{throwClick:true},'unavailable']]){
  const env=fake(options)
  assert.equal(env.clicks.length,0)
  const result=await downloadKiteCard(design,env)
  assert.equal(result.status,status)
  assert.equal(env.clicks.length,status==='unavailable'?0:1)
  if(status!=='unavailable'){
   assert.equal(env.clicks[0].filename,'thiep-dieu-'+code+'.'+status)
   const file=env.created.get(env.clicks[0].url)
   if(status==='svg')assert.ok((await file.text()).includes(code))
   else assert.equal(file.type,'image/png')
   assert.ok(!env.revoked.includes(env.clicks[0].url),'Download object URL must survive click until cleanup')
  }
  env.flush()
  assert.deepEqual([...env.revoked].sort(),[...env.created.keys()].sort())
  assert.equal(env.removed(),1)
  assert.equal(env.timers.size,0)
 }
 const direct=fake()
 assert.equal(downloadKiteCardSvg(design,direct).status,'svg')
 assert.equal(direct.created.size,1)
 direct.flush();assert.deepEqual(direct.revoked,[...direct.created.keys()])
})
