import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {installDongHo} from '../assets/js/phuong-in-dong-ho.js'
import {focusCornerPrintAnchor} from '../assets/js/goc-hoi-rieng.js'
import {KEY,defaultSheet,brushSheet,placePaper,startRub,peelPaper,readShelf} from '../assets/js/dong-ho-core.js'
import {DRAFT_KEY} from '../assets/js/dong-ho-draft.js'

const source=readFileSync(new URL('../pages/goc-vui/phuong-in-dong-ho.html',import.meta.url),'utf8')
const porch=readFileSync(new URL('../pages/goc-vui/goc-hoi-rieng.html',import.meta.url),'utf8')

test('The new link is initially hidden, goes to the private chooser and contains no artwork data',()=>{
 assert.match(source,/<p id="dh-porch-offer"[^>]* hidden><a id="dh-porch-link" href="goc-hoi-rieng\.html#corner-print-box">Đến hiên treo bản in/)
 assert.match(porch,/<section id="corner-print-box"[^>]* hidden>/)
 assert.match(porch,/<h3 id="corner-print-title" tabindex="-1">/)
})
test('Only the explicit private anchor focuses after hydration, with guarded scheduled focus',()=>{
 const calls=[],frames=[],box={hidden:false}
 const title={focus:options=>calls.push(['focus',options]),scrollIntoView:options=>calls.push(['scroll',options])}
 const doc={getElementById:id=>id==='corner-print-box'?box:id==='corner-print-title'?title:null}
 const win={location:{hash:'#corner-print-box'},requestAnimationFrame:fn=>frames.push(fn)}
 let visiting=false
 const go=()=>focusCornerPrintAnchor(doc,win,()=>visiting)
 assert.equal(go(),true);assert.deepEqual(calls,[]);frames.shift()()
 assert.deepEqual(calls,[['focus',{preventScroll:true}],['scroll',{block:'start',inline:'nearest',behavior:'auto'}]])
 calls.length=0
 box.hidden=true;assert.equal(go(),false);box.hidden=false
 visiting=true;assert.equal(go(),false);visiting=false
 win.location.hash='#goc=GH1-demo';assert.equal(go(),false)
 win.location.hash='';assert.equal(go(),false)
 win.location.hash='#corner-print-box';assert.equal(go(),true)
 visiting=true;frames.shift()();visiting=false
 assert.deepEqual(calls,[])
 assert.equal(go(),true);win.location.hash='#elsewhere';frames.shift()()
 assert.deepEqual(calls,[])
})
// Exercise actual workshop UI callbacks with a tiny event/DOM stand-in.
// Raster, layout, touch and full-page anchor navigation are checked separately in Playwright.
class El{
 constructor(tag,doc,id=''){this.tag=tag;this.ownerDocument=doc;this.id=id;this.children=[];this.dataset={};this.attrs={};this.listeners={};this.textContent='';this.style={setProperty(){}};this.isConnected=true;this.value='';this.disabled=false;this.hidden=false}
 append(...children){this.children.push(...children)}
 replaceChildren(...children){this.children=children}
 setAttribute(k,v){this.attrs[k]=String(v)}
 removeAttribute(k){delete this.attrs[k]}
 getAttribute(k){return this.attrs[k]??null}
 addEventListener(k,fn){(this.listeners[k]??=[]).push(fn)}
 querySelectorAll(tag){return this.children.flatMap(x=>[...(x.tag===tag?[x]:[]),...x.querySelectorAll(tag)])}
 querySelector(tag){return this.querySelectorAll(tag)[0]??null}
 closest(selector){return selector.startsWith('main')?this.ownerDocument.root:null}
 getContext(){return ['dh-canvas','dh-preview'].includes(this.id)?{}:null}
 click(){for(const fn of this.listeners.click??[])fn({target:this,isTrusted:false,detail:0,preventDefault(){},stopImmediatePropagation(){}})}
}
function fixture(){
 let sheet=defaultSheet('ca-rong')
 for(let i=0;i<4;i++){
  sheet=brushSheet(sheet,310,270,.8,95);sheet=placePaper(sheet);sheet=startRub(sheet)
  sheet=brushSheet(sheet,310,270,.8,95);sheet=peelPaper(sheet)
 }
 sheet.name='Bản in riêng kiểm thử'
 const raw=JSON.stringify({v:1,sheet})
 const store=new Map([[DRAFT_KEY,raw],['cb-goc-hoi-dong-ho-v2','unrelated private snapshot']]),writes=[]
 let blocked=false
 const storage={getItem:k=>store.get(k)??null,setItem(k,v){if(blocked&&k===KEY)throw Error('blocked');writes.push(k);store.set(k,v)},removeItem(k){writes.push(k);store.delete(k)}}
 const doc={els:{},createElement(tag){return new El(tag,this)},getElementById(id){return this.els[id]??(this.els[id]=new El('div',this,id))},querySelectorAll(){return []},activeElement:null}
 doc.root=new El('main',doc)
 for(const m of source.matchAll(/<([\w-]+)[^<>]*\sid="([^"]+)"/g))doc.els[m[2]]=new El(m[1],doc,m[2])
 const $=id=>doc.getElementById(id)
 $('dh-pressure').value='70';$('dh-radius').value='86';$('dh-porch-offer').hidden=true
 const listeners={}
 const win={localStorage:storage,scrollX:0,scrollY:0,performance:{now:()=>123},requestAnimationFrame:()=>1,confirm:()=>true,
  addEventListener(type,fn){(listeners[type]??=[]).push(fn)},dispatchStorage(key){for(const fn of listeners.storage??[])fn({key})}}
 installDongHo(doc,win)
 return {$,store,writes,storage,win,block:value=>{blocked=value}}
}
test('Actual save callbacks reveal the shortcut only for explicit successful shelf saves, never auto-hang',()=>{
 const {$,store,writes,storage,win,block}=fixture(),offer=$('dh-porch-offer')
 assert.equal(offer.hidden,true)
 assert.deepEqual(writes,[])
 $('dh-draft-resume').click();assert.equal($('dh-canvas').dataset.stage,'done')
 assert.equal(offer.hidden,true)
 block(true);$('dh-save').click()
 assert.equal(offer.hidden,true);assert.equal(storage.getItem(KEY),null)
 assert.ok(storage.getItem(DRAFT_KEY),'failed shelf save keeps draft')
 block(false);$('dh-save').click()
 assert.equal(offer.hidden,false)
 assert.equal(readShelf(storage).works.length,1)
 assert.equal(storage.getItem(DRAFT_KEY),null)
 assert.equal(store.get('cb-goc-hoi-dong-ho-v2'),'unrelated private snapshot')
 assert.equal(store.has('cb-goc-hoi-dong-ho-v1'),false)
 block(true);$('dh-save').click();assert.equal(offer.hidden,true)
 block(false);$('dh-save').click();assert.equal(offer.hidden,false)
 $('dh-copy').click();assert.equal(offer.hidden,false)
 assert.equal(readShelf(storage).works.length,2)
 $('dh-name').value='Bản in chưa lưu'
 $('dh-name').oninput({target:$('dh-name')})
 assert.equal(offer.hidden,true)
 $('dh-save').click();assert.equal(offer.hidden,false)
 $('dh-gallery').children[0].querySelector('button').click()
 assert.equal(offer.hidden,true,'opening an existing work does not count as save')
 $('dh-save').click();assert.equal(offer.hidden,false)
 win.dispatchStorage(KEY);assert.equal(offer.hidden,true)
 $('dh-save').click();assert.equal(offer.hidden,false)
 $('dh-motif-list').querySelectorAll('button').find(b=>b.dataset.motif==='sen-no').click()
 assert.equal(offer.hidden,true)
 assert.ok(writes.every(k=>k===DRAFT_KEY||k===KEY),JSON.stringify(writes))
})
