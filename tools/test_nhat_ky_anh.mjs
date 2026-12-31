import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import test from 'node:test'
const root=new URL('../',import.meta.url)
const source=readFileSync(new URL('assets/js/journal.js',root),'utf8')
const data=JSON.parse(readFileSync(new URL('data/content.json',root),'utf8'))
class Element {
  constructor(tag='div'){this.tag=tag;this.children=[];this.dataset={};this.hidden=false;this.open=false;this._text='';this.attributes={};this.classList={contains:()=>false,remove(){},add(){}}}
  get textContent(){return this._text+this.children.map(x=>x.textContent).join('')}
  set textContent(s){this._text=String(s);this.children=[]}
  append(...items){this.children.push(...items)}
  replaceChildren(...items){this._text='';this.children=items}
  setAttribute(k,v){this.attributes[k]=v}
  showModal(){this.open=true}
  close(){this.open=false}
  decode(){return Promise.resolve()}
  focus(){}
  scrollIntoView(){}
}
function harness({records=Promise.resolve(data),gallery=true}={}){
  const selectors=['#more','#photo-viewer','#redraw','#prev','#next','output','#camera','#photo-viewer h3','#chapter-name','#photo-viewer figcaption p','#photo-viewer figure img','.close','#full']
  if(gallery)selectors.push('.grid','#nhat-ky','#photo-context-meta','#photo-context-related')
  const elements=Object.fromEntries(selectors.map(x=>[x,new Element()]))
  const tab=new Element();tab.dataset.filter='sky'
  const doc={querySelector:s=>elements[s]||null,querySelectorAll:s=>s==='[data-filter]'&&gallery?[tab]:[],getElementById:id=>elements['#'+id]||null,createElement:tag=>new Element(tag),addEventListener(){}}
  const context=vm.createContext({document:doc,window:{},catalog:records,Image:class extends Element{},photoURL:id=>`original/${id}.jpg`,thumbnail:id=>`thumb/${id}.webp`,node:(tag,parent,text,cls)=>{const el=new Element(tag);if(text)el.textContent=text;if(cls)el.className=cls;parent.append(el);return el},videoLink(){},encodeURIComponent,console})
  vm.runInContext(source,context)
  return {context,elements,tab,run:s=>vm.runInContext(s,context)}
}
test('Actual 28 source photos retain caption/category, 27 known dates and equipment, no fabricated missing values',()=>{
  const {run}=harness()
  const result=JSON.parse(run('JSON.stringify(entries.map(entry=>journalPhotoContext(entry)))'))
  assert.equal(result.length,28)
  assert.equal(result.filter(x=>x.date&&x.camera).length,27)
  assert.equal(result.filter(x=>x.caption&&x.category).length,28)
  const stream=JSON.parse(run("JSON.stringify(journalPhotoContext(entries.find(x=>x[0]==='stream')))"))
  assert.equal(stream.date,'');assert.equal(stream.camera,'');assert.equal(stream.category,'Cây cỏ & nước')
})
test('Initial gallery renders six previews only, each with actual category/date and caption; filters still work',()=>{
  const {elements,tab}=harness()
  const cards=elements['.grid'].children
  assert.equal(cards.length,6)
  assert.deepEqual(cards.map(x=>x.children[0].src),['fog','window','branch','flower','lamp','roof'].map(x=>`thumb/${x}.webp`))
  assert.equal(cards[0].children[2].textContent,'Đời thường · 19/10/2026')
  assert.match(cards[0].children[3].textContent,/Đường thẳng tắp/)
  tab.onclick()
  assert.ok(elements['.grid'].children.every(x=>x.children[2].textContent.startsWith('Bầu trời')))
})
test('Three genuine same-photo ký sự links use exact IDs and titles, not inferred dates or places',async()=>{
  const {run,elements}=harness()
  await Promise.resolve()
  const ids=[['fog','qua-man-suong'],['window','hai-cua-so'],['moon','dem-nguyet-thuc']]
  for(const [photo,id] of ids){
    run(`viewing=entries;show(entries.findIndex(x=>x[0]==='${photo}'))`)
    const a=elements['#photo-context-related'].children[0].children[0]
    assert.equal(a.href,`bai-viet.html?id=${id}`)
    assert.match(a.textContent,/^Đọc ký sự:/)
    assert.equal(elements['#photo-context-related'].hidden,false)
  }
  run("show(entries.findIndex(x=>x[0]==='road'))")
  assert.equal(elements['#photo-context-related'].hidden,true)
  assert.equal(elements['#photo-context-related'].children.length,0)
})
test('Missing dates/cameras never invent values or keep context from previously viewed photo',()=>{
  const {elements,run}=harness()
  run("viewing=entries;show(entries.findIndex(x=>x[0]==='moon'))")
  assert.match(elements['#camera'].textContent,/DSC-HX90V/)
  assert.match(elements['#photo-context-meta'].textContent,/03\/03\/2026/)
  run("show(entries.findIndex(x=>x[0]==='stream'))")
  assert.equal(elements['#camera'].textContent,'');assert.equal(elements['#camera'].hidden,true)
  assert.equal(elements['#photo-context-meta'].textContent,'Cây cỏ & nước')
})
test('Late catalog response updates only the photo actually open and no unrelated record type',async()=>{
  let settle
  const {elements,run}=harness({records:new Promise(resolve=>{settle=resolve})})
  run("show(entries.findIndex(x=>x[0]==='fog'))")
  run("show(entries.findIndex(x=>x[0]==='window'))")
  assert.equal(elements['#photo-context-related'].hidden,true)
  run("entries.unshift(['new','day','Ảnh mới','Ảnh mới','','',''])")
  settle(data);await Promise.resolve()
  const links=elements['#photo-context-related'].children
  assert.equal(links.length,1);assert.equal(links[0].children[0].href,'bai-viet.html?id=hai-cua-so')
})
test('Rejected catalog leaves original captions, known dates and gallery usable',async()=>{
  const {elements,run}=harness({records:Promise.reject(new Error('offline'))})
  await Promise.resolve();await Promise.resolve()
  run("show(entries.findIndex(x=>x[0]==='fog'))")
  assert.equal(elements['#photo-context-related'].hidden,true)
  assert.match(elements['#photo-context-meta'].textContent,/19\/10\/2026/)
  assert.match(elements['#photo-viewer figcaption p'].textContent,/Đường thẳng tắp/)
})
test('No-page-scope change to original story and homepage dialog',()=>{
  const {run,elements}=harness({gallery:false})
  run("viewing=[entries[0]];show(0)")
  assert.match(elements['#camera'].textContent,/2026-10-19/)
  assert.equal(elements['#chapter-name'].textContent,'Rút từ tay nải')
})
test('Gallery single-item viewer does not present unrelated random redraw action',()=>{
  const {run,elements}=harness()
  run('viewing=[entries[0]];show(0)')
  assert.equal(elements['#redraw'].hidden,true)
  assert.equal(elements['#chapter-name'].textContent,'')
})
