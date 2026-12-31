// Tùy chọn khôi phục một tờ đang in. Dữ liệu riêng trên trình duyệt,
// tách khỏi giá tranh và Hiên Lữ Khách; không có tài khoản, thời gian hay ID.
import {PLATES,LIMIT,validCoverage,hasCoverage,validateImpression,validPalette} from './dong-ho-core.js'
import {motifOf} from './dong-ho-motifs.js'
import {validPigment} from './dong-ho-ink.js'
export const DRAFT_KEY='cb-dong-ho-draft-v1',MAX_DRAFT_RAW=20000
const plain=v=>!!v&&typeof v==='object'&&!Array.isArray(v)
const stageNames=['ink','align','rub','done']
export function validateDraftSheet(v){
 if(!plain(v)||typeof v.name!=='string'||v.name.length>40||!motifOf(v.motif)||!stageNames.includes(v.stage)||!Array.isArray(v.impressions)||v.impressions.length>PLATES.length)return null
 const complete=v.stage==='done'
 if(complete!==(v.impressions.length===PLATES.length))return null
 if(!validCoverage(v.ink)||!validCoverage(v.rub)||![v.dx,v.dy].every(n=>Number.isInteger(n)&&Math.abs(n)<=LIMIT))return null
 const current=PLATES[v.impressions.length]
 if(v.pigment!==null&&(!current||!validPigment(current.id,v.pigment)))return null
 const impressions=[]
 for(let i=0;i<v.impressions.length;i++){const layer=validateImpression(v.impressions[i],i);if(!layer)return null;impressions.push(layer)}
 const hasPlan=Object.hasOwn(v,'planned'),planned=v.planned
 if(hasPlan){
   if(!validPalette(planned)||impressions.slice(0,3).some((layer,i)=>(layer.pigment??null)!==planned[i])||(impressions.length<3&&v.pigment!==planned[impressions.length]))return null
 }
 const hasInk=hasCoverage(v.ink),hasRub=hasCoverage(v.rub)
 if(v.stage==='ink'&&(hasRub||v.dx!==0||v.dy!==0))return null
 if(v.stage==='align'&&(!hasInk||hasRub))return null
 if(v.stage==='rub'&&!hasInk)return null
 if(complete&&(hasInk||hasRub||v.dx!==0||v.dy!==0||v.pigment!==null))return null
 return {name:v.name,motif:v.motif,impressions,pigment:v.pigment,...(hasPlan?{planned:[...planned]}:{}),ink:[...v.ink],rub:[...v.rub],dx:v.dx||0,dy:v.dy||0,stage:v.stage}
}
export function readDraft(storage){
 if(!storage)return {status:'unavailable',raw:null,sheet:null}
 try{
   const raw=storage.getItem(DRAFT_KEY)
   if(raw===null)return {status:'ok',raw,sheet:null}
   const invalid={status:'invalid',raw,sheet:null}
   if(typeof raw!=='string'||raw.length>MAX_DRAFT_RAW)return invalid
   let data;try{data=JSON.parse(raw)}catch{return invalid}
   if(!plain(data)||![1,2].includes(data.v)||Object.hasOwn(data.sheet??{},'planned')!==(data.v===2))return invalid
   const sheet=validateDraftSheet(data.sheet)
   return sheet?{status:'ok',raw,sheet}:invalid
 }catch{return {status:'unavailable',raw:null,sheet:null}}
}
export function writeDraft(storage,expectedRaw,sheet){
 if(!storage)return {status:'unavailable'}
 const value=validateDraftSheet(sheet)
 if(!value)return {status:'invalid'}
 try{
   const current=readDraft(storage)
   if(current.status==='unavailable')return {status:'unavailable'}
   if(current.raw!==expectedRaw)return {status:'conflict'}
   // A malformed record is never overwritten by opting in or by a write.
   if(current.status!=='ok')return {status:'invalid'}
   const version=Object.hasOwn(value,'planned')?2:1
   if(expectedRaw!==null&&JSON.parse(expectedRaw).v===2&&version===1)return {status:'invalid'}
   const raw=JSON.stringify({v:version,sheet:value})
   if(raw.length>MAX_DRAFT_RAW)return {status:'invalid'}
   if(storage.getItem(DRAFT_KEY)!==expectedRaw)return {status:'conflict'}
   if(raw!==expectedRaw)storage.setItem(DRAFT_KEY,raw)
   const actual=storage.getItem(DRAFT_KEY)
   return actual===raw?{status:'ok',raw,sheet:value}:{status:'unavailable'}
 }catch{return {status:'unavailable'}}
}
export function removeDraft(storage,expectedRaw){
 if(!storage)return {status:'unavailable'}
 try{
   const raw=storage.getItem(DRAFT_KEY)
   if(raw!==expectedRaw)return {status:'conflict'}
   // Malformed records may only be removed via the explicit forget action.
   if(raw!==null)storage.removeItem(DRAFT_KEY)
   return storage.getItem(DRAFT_KEY)===null?{status:'ok',raw:null,sheet:null}:{status:'unavailable'}
 }catch{return {status:'unavailable'}}
}
