import {test} from 'node:test'
import assert from 'node:assert/strict'
import {defaultSheet,sheetFromTemplate,paletteOf,choosePigment,brushSheet,placePaper,startRub,peelPaper,undoPeel,redoPlate,finishedPrint,readShelf,savePrint,writeShelf,KEY} from '../assets/js/dong-ho-core.js'
import {MOTIF_IDS} from '../assets/js/dong-ho-motifs.js'
import {INK_IDS} from '../assets/js/dong-ho-ink.js'
import {printTemplateCode,readPrintTemplate,paletteMap} from '../assets/js/dong-ho-template.js'
import {DRAFT_KEY,validateDraftSheet,readDraft,writeDraft} from '../assets/js/dong-ho-draft.js'
const layer=s=>peelPaper(brushSheet(startRub(placePaper(brushSheet(s,360,270,.7,100))),360,270,.8,90))
const storage=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)}}
test('DH1 canonical 4,374 combinations: only known motif and three ordered ink choices',()=>{
 const codes=new Set(),inks=[null,...INK_IDS]
 for(const motif of MOTIF_IDS)for(const a of inks)for(const b of inks)for(const c of inks){const palette=[a,b,c],code=printTemplateCode(motif,palette);assert.ok(code);assert.equal(codes.has(code),false);codes.add(code);assert.deepEqual(readPrintTemplate(code),{motif,palette})}
 assert.equal(codes.size,4374)
 const valid='DH1.chim-sen.401';for(const bad of [valid+'\n',valid+' ',valid.toLowerCase(),'DH1.chim-sen.999','DH1.ghost.000','DH1.__proto__.000','DH1.chim-sen.0000','DH1.chim-sen.00','x'.repeat(65),null,{},'https://example.com/'+valid,valid+'#name'])assert.equal(readPrintTemplate(bad),null)
 for(const bad of [[null,null],['cham',null,'#ffffff'],Array(3),['cham',null,null,null]])assert.equal(printTemplateCode('chim-sen',bad),null)
 assert.deepEqual(paletteMap(['cham',null,'tim-man']),{vang:'cham',luc:'tim-man'})
})
test('Template opens independent blank sheet; exact future inks, intentional override, undo and wash',()=>{
 const choice=['cham',null,'tim-man'];let s=sheetFromTemplate('ca-rong',choice);choice[0]=null;assert.equal(s.pigment,'cham');assert.equal(s.impressions.length,0);assert.equal(s.name,'');assert.ok(s.ink.every(n=>n===0))
 s=layer(s);assert.equal(s.impressions[0].pigment,'cham');assert.equal(s.pigment,null);s=choosePigment(s,'son-gach');assert.deepEqual(paletteOf(s),['cham','son-gach','tim-man']);s=redoPlate(s);s=layer(s);assert.equal(s.pigment,'tim-man');s=undoPeel(s);assert.equal(s.pigment,'son-gach');s=layer(s);s=layer(s);assert.equal(s.pigment,null);s=layer(s);assert.equal(s.stage,'done');assert.deepEqual(s.impressions.map(l=>l.pigment??null),['cham','son-gach','tim-man',null])
 const print=finishedPrint(s);assert.equal(Object.hasOwn(print,'planned'),false);assert.deepEqual(paletteOf({...defaultSheet(),...print,stage:'done'}),['cham','son-gach','tim-man']);const store=storage();const added=savePrint(readShelf(store),print);assert.equal(writeShelf(store,null,added.works).status,'ok');assert.deepEqual(readShelf(store).works[0].print,print)
 assert.equal(Object.hasOwn(defaultSheet(),'planned'),false)
})
test('Draft envelope v2 protects the future palette; exact restore, invalid mismatch and stale tab refusal',()=>{
 const store=storage();const old=writeDraft(store,null,defaultSheet());assert.equal(JSON.parse(old.raw).v,1)
 let s=sheetFromTemplate('ca-rong',['cham',null,'tim-man']);let save=writeDraft(store,old.raw,s);assert.equal(JSON.parse(save.raw).v,2);assert.deepEqual(readDraft(store).sheet,s);assert.equal(writeDraft(store,old.raw,old.sheet).status,'conflict');assert.equal(writeDraft(store,save.raw,defaultSheet()).status,'invalid')
 for(let i=0;i<4;i++){s=layer(s);save=writeDraft(store,save.raw,s);assert.equal(save.status,'ok');assert.deepEqual(readDraft(store).sheet,s)}
 assert.equal(validateDraftSheet({...s,planned:['son-gach',null,'tim-man']}),null);assert.equal(validateDraftSheet({...s,planned:Array(3)}),null)
 store.setItem(DRAFT_KEY,JSON.stringify({v:1,sheet:s}));assert.equal(readDraft(store).status,'invalid');assert.equal(store.getItem(KEY),null)
})
