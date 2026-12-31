import {existsSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
export const games=['co-tuong','co-ganh','o-an-quan','bau-cua','nem-con','danh-dao']
export const artPath=(game,night)=>'assets/img/san/pov/'+game+'-'+(night?'dem':'ngay')+'.webp'
const expected=new Map(games.flatMap(game=>[false,true].map(night=>[artPath(game,night).split('/').at(-1),game])))
const manifestPath=fileURLToPath(new URL('../../docs/pov-art-manifest.tsv',import.meta.url))

// Read dimensions from the actual RIFF image payload, not just its extension.
export function webpDimensions(buffer){
 if(buffer.length<20||buffer.toString('ascii',0,4)!=='RIFF'||buffer.toString('ascii',8,12)!=='WEBP'||buffer.readUInt32LE(4)+8!==buffer.length)return null
 for(let p=12;p+8<=buffer.length;){
  const tag=buffer.toString('ascii',p,p+4),size=buffer.readUInt32LE(p+4),q=p+8
  if(q+size>buffer.length)return null
  if(tag==='VP8X'&&size>=10)return [buffer.readUIntLE(q+4,3)+1,buffer.readUIntLE(q+7,3)+1]
  if(tag==='VP8 '&&size>=10&&buffer[q+3]===0x9d&&buffer[q+4]===1&&buffer[q+5]===0x2a)
   return [buffer.readUInt16LE(q+6)&0x3fff,buffer.readUInt16LE(q+8)&0x3fff]
  if(tag==='VP8L'&&size>=5&&buffer[q]===0x2f){
   const bits=buffer.readUInt32LE(q+1)
   return [(bits&0x3fff)+1,((bits>>>14)&0x3fff)+1]
  }
  p=q+size+(size%2)
 }
 return null
}
export function artReadiness(site=resolve('_site')){
 const missing=[],verified=[]
 if(!existsSync(manifestPath))return {ready:false,missing:['docs/pov-art-manifest.tsv'],verified}
 const lines=readFileSync(manifestPath,'utf8').trimEnd().split(/\r?\n/),records=new Map()
 if(lines.shift()!=='filename\tdimensions\tbytes\tsha256')missing.push('Invalid art manifest header')
 for(const line of lines){
  const [file,dimensions,bytes,hash,...extra]=line.split('\t')
  if(!expected.has(file)||records.has(file)||!/^\d+x\d+$/.test(dimensions||'')||!/^\d+$/.test(bytes||'')||!/^([a-f0-9]{64})$/.test(hash||'')||extra.length){
   missing.push('Invalid or duplicate art manifest record: '+file);continue
  }
  records.set(file,{dimensions,bytes:Number(bytes),hash})
 }
 for(const [file,game] of expected){
  const path='assets/img/san/pov/'+file, record=records.get(file)
  if(!record){missing.push(path+' (no manifest record)');continue}
  if(!existsSync(resolve(site,path))){missing.push(path);continue}
  const bytes=readFileSync(resolve(site,path)),dimensions=webpDimensions(bytes)
  const ratio=game==='co-ganh'?1:game==='co-tuong'?4/5:game==='nem-con'||game==='danh-dao'?900/580:9/7
  if(!dimensions||dimensions.some(n=>n<=0)||Math.abs(dimensions[0]/dimensions[1]-ratio)>.005){
   missing.push(path+' (invalid WebP dimensions or frame ratio)');continue
  }
  if(dimensions.join('x')!==record.dimensions||bytes.length!==record.bytes||createHash('sha256').update(bytes).digest('hex')!==record.hash){
   missing.push(path+' (does not match accepted manifest)');continue
  }
  verified.push({path,dimensions,bytes:bytes.length,sha256:record.hash})
 }
 for(const game of games){
  const day=records.get(game+'-ngay.webp'),night=records.get(game+'-dem.webp')
  if(day&&night&&day.dimensions!==night.dimensions)missing.push(game+' (day/night frame differs)')
 }
 return {ready:missing.length===0,missing,verified}
}
if(process.argv.includes('--require-art')){
 const status=artReadiness()
 console.log(JSON.stringify({artAssetPrerequisite:status.ready?'PRESENT_NOT_VISUALLY_APPROVED':'NOT_READY',...status},null,2))
 if(!status.ready)process.exitCode=1
}
