import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {games,artPath,artReadiness,webpDimensions} from './browser-qa/art-assets.mjs'

const css=readFileSync('assets/css/san-dinh.css','utf8')
const boards={
 'co-tuong':[1.25,.13,.87,.30,.03,.97,.90,9,10],
 'co-ganh':[1,.18,.82,.39,.06,.94,.89,5,5],
 'o-an-quan':[7/9,.16,.84,.50,.06,.94,.82,7,2],
 'bau-cua':[7/9,.20,.80,.44,.06,.94,.83,3,2]
}
test('actual day/night art is hash-verified, whole frame, paired dimensions and CSS routes',()=>{
 const result=artReadiness(resolve('.'))
 assert.equal(result.ready,true,result.missing.join('\n'))
 assert.equal(result.verified.length,12)
 assert.equal(new Set(result.verified.map(x=>x.sha256)).size,12)
 assert.match(css,/--pov-fit:100% 100%/)
 for(const game of games){
  const day=artPath(game,false).replace('assets/','../')
  const night=artPath(game,true).replace('assets/','../')
  assert.ok(css.includes('main[data-san="'+game+'"]{--pov-scene:url('+day+')}'))
  assert.ok(css.includes('.night main[data-san="'+game+'"]{--pov-scene:url('+night+')}'))
 }
})
for(const [game,[aspect,fl,fr,fy,nl,nr,ny,cols,rows]] of Object.entries(boards)){
 test(game+' exact CSS projection lies inside accepted artwork and produces distinct cell centres',()=>{
  const props=css.match(new RegExp('main\\[data-san="'+game+'"\\]\\{[^}]*--board-top:[^}]*\\}'))[0]
  const v=key=>Number(props.match(new RegExp('--board-'+key+':([\\d.]+)'))[1])/100
  const width=v('width'),height=v('height'),depth=v('depth'),top=v('top')*aspect
  const c=Math.SQRT1_2
  const point=(u,t)=>{const q=1-t*height*c/depth;assert.ok(q>0);return [.5+(u-.5)*width/q,(top+t*height*c/q)/aspect]}
  for(const [actual,want] of [[point(0,0),[fl,fy]],[point(1,0),[fr,fy]],[point(0,1),[nl,ny]],[point(1,1),[nr,ny]]])
   actual.forEach((a,i)=>assert.ok(Math.abs(a-want[i])<.00005,game+' corner '+a+' vs '+want[i]))
  let minX=Infinity,minY=Infinity
  const centers=new Set()
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
   const a=point(i/cols,j/rows),b=point((i+1)/cols,j/rows),d=point(i/cols,(j+1)/rows)
   minX=Math.min(minX,b[0]-a[0]);minY=Math.min(minY,(d[1]-a[1])*aspect)
   const center=point((i+.5)/cols,(j+.5)/rows)
   assert.ok(center[0]>0&&center[0]<1&&center[1]>0&&center[1]<1)
   centers.add(center.join(','))
  }
  assert.equal(centers.size,cols*rows)
  assert.ok(minX>0&&minY>0)
  console.log(game,'minimum theoretical cell @390',[minX*390,minY*390].map(x=>x.toFixed(1)),'@320',[minX*320,minY*320].map(x=>x.toFixed(1)),'not a browser hit or WCAG proof')
 })
}
test('standing game SVG remains first child and exact frame, no pointer-overlay from art',()=>{
 for(const game of ['nem-con','danh-dao']){
  const html=readFileSync('pages/goc-vui/'+game+'.html','utf8')
  assert.match(html,/<div id="bai">\s*<svg viewBox="0 0 900 580"/)
 }
 assert.match(css,/main\[data-san\] :is\(\.nen-san,#bai\)::before\{[^}]*pointer-events:none/)
 assert.match(css,/main\[data-san\]\.san :is\(#ky-ban,#ban-co,#mat\)/)
 assert.match(css,/@media\(max-width:980px\)\{[^}]*\}[^}]*grid-template-columns:minmax\(0,1fr\)/)
})

test('release frames match the aiming canvas in both light modes',()=>{
 for(const id of ['nem-con','danh-dao']){
  for(const night of [false,true]){
   const pose=artPath(id,night)
   const release=pose.replace(id,id+'-tha')
   const a=readFileSync(pose),b=readFileSync(release)
   assert.ok(css.includes(release.replace('assets/','../')))
   assert.deepEqual(webpDimensions(a),webpDimensions(b))
   assert.ok(!a.equals(b))
  }
 }
})
