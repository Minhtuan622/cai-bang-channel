import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {shotMoment,chooseMoment,boardMoment,quanMoment,frameCount,frameLabel,momentOutcome,momentDetail,momentCardSvg,downloadMoment} from '../assets/js/khoanh-khac.js'
import {throwBall,strike} from '../assets/js/san-hoi.js'
import {start as startGanh,move as moveGanh} from '../assets/js/co-ganh.js'
import {start as startChess,after as afterChess} from '../assets/js/co-tuong.js'

const shot=(score,round=1)=>shotMoment('nem-con',{round,limit:5,frames:Array.from({length:61},(_,n)=>[...throwBall(345,178,0,n/60),n===60?score:0]),target:[345,178],gain:score})
test('highest actual completed shot wins; ties choose latest, and miss-only ván stays truthful',()=>{
 const a=shot(1),b=shot(0,2),c=shot(1,3),d=shot(0,4)
 assert.equal(chooseMoment(a,b),a)
 assert.equal(chooseMoment(a,c),c)
 assert.equal(chooseMoment(b,d),d)
 assert.equal(momentOutcome(d),'Không lọt vòng')
 assert.equal(momentOutcome(a),'Lọt vòng · 1 điểm')
 assert.equal(frameLabel(a,0),'Bắt đầu')
 assert.equal(frameLabel(a,60),'Vị trí kết thúc')
 assert.match(momentCardSvg(a,60,'Kết ván · 3/5 lần lọt vòng'),/3\/5 lần lọt vòng|3\/5 lần/)
 assert.match(momentCardSvg(d),/Không lọt vòng/)
})
test('actual strike trace uses physics output and hit order; copy is independent',()=>{
 const coins=[{x:450,y:340},{x:450,y:230}]
 const response=strike(450,70,coins)
 const hits=response.hits.map(c=>[c.x,c.y]),frames=[[450,510,0],...response.frames]
 const m=shotMoment('danh-dao',{round:2,limit:6,coins:coins.map(c=>[c.x,c.y]),hits,frames,gain:hits.length})
 assert.ok(m)
 assert.deepEqual(m.frames,frames)
 const svg=momentCardSvg(m)
 assert.match(svg,new RegExp('Xu thu ở lượt: '+hits.length))
 frames[0][0]=0
 assert.equal(m.frames[0][0],450)
 assert.equal((svg.match(/✓/g)||[]).length,hits.length)
 assert.equal((momentCardSvg(m,0).match(/✓/g)||[]).length,0)
})
test('invalid and non-game records cannot manufacture trace',()=>{
 const d={round:1,limit:5,frames:[[740,340,0],[345,178,1]],target:[345,178],gain:1}
 for(const bad of [{gain:2},{round:6},{gain:0},{frames:[[0,0,1],[1,1,0],[2,3,1]]},{frames:[[0,0,0],[Infinity,1,1]]},{target:null}])assert.equal(shotMoment('nem-con',{...d,...bad}),null)
 assert.equal(shotMoment('bau-cua',d),null)
 assert.equal(shotMoment('danh-dao',{round:1,limit:6,frames:[[450,510,0],[450,100,1]],coins:[],hits:[[450,100]],gain:1}),null)
})
test('board recap is exact before/after state of last move, not all replay history',()=>{
 const g=startGanh(),g2=moveGanh(g,[14,13]),gm=boardMoment('co-ganh',g,g2,8,'Hòa · Lặp thế ba lần',true)
 assert.ok(gm)
 assert.equal(momentDetail(gm),'Đỏ · E3 → D3')
 assert.deepEqual(gm.before,g.b)
 assert.deepEqual(gm.after,g2.b)
 const before=momentCardSvg(gm,0),after=momentCardSvg(gm,1)
 assert.notEqual(before,after)
 assert.match(before,/Trước nước cuối/)
 assert.match(after,/Sau nước cuối/)
 assert.match(after,/Hòa · Lặp thế/)
 const b=startChess(),next=afterChess(b,[64,65]),m=boardMoment('co-tuong',{b},{b:next,move:[64,65]},8,'Hòa · Lặp thế ba lần',true)
 assert.ok(m)
 assert.match(momentDetail(m),/Đỏ · Pháo B3 → C3/)
 assert.equal(frameCount(m),2)
 assert.match(momentCardSvg(m),/Nước 8/)
 assert.equal(boardMoment('co-tuong',{b},{b:next,move:[65,64]},8,'Hòa',true),null)
})
test('Ô ăn quan final frame includes exact final settlement; no fabricated scores or HTML',()=>{
 const before={pits:Array(12).fill(0),score:[28,32],kings:[true,false]}
 before.pits[11]=2
 const intermediate={pits:Array(12).fill(0),score:[33,32],kings:[false,false]}
 const end={...intermediate,pits:[...intermediate.pits],score:[33,37],over:true}
 const m=quanMoment(before,[[intermediate,0,'Ăn 5 điểm']],end,0,11,1,false)
 assert.ok(m);assert.equal(frameCount(m),3)
 assert.equal(m.frames[2].score[1],37)
 assert.equal(momentOutcome(m),'Máy thắng · 33 – 37')
 assert.match(momentCardSvg(m),/Máy · 37/)
 assert.match(momentCardSvg(m,1),/Ăn 5 điểm/)
 assert.match(momentCardSvg(m,2,'<script>alert(1)</script>'),/&lt;script&gt;/)
 assert.ok(!momentCardSvg(m,2,'<script>alert(1)</script>').includes('<script>'))
 assert.equal(quanMoment(before,[],end,0,11,1,false),null)
})
test('SVG download is explicit, contains final physical outcome; PNG fallback is honest',async()=>{
 const m=shot(1),blobs=[],clicks=[],anchor=()=>({download:'',remove(){},click(){clicks.push(this.download)}})
 const win={Blob,URL:{createObjectURL(blob){blobs.push(blob);return 'blob:fixture'},revokeObjectURL(){}},setTimeout(fn){fn()},Image:class{set src(v){this.onerror()} }}
 const doc={createElement(tag){return tag==='a'?anchor():null},body:{append(){}}}
 assert.deepEqual(clicks,[])
 assert.equal(await downloadMoment(m,'Kết ván · 1/5 lần lọt vòng','svg',{doc,win}),'svg')
 assert.equal(clicks[0],'ky-niem-nem-con.svg')
 assert.match(await blobs[0].text(),/Vị trí kết thúc/)
 assert.equal(await downloadMoment(m,'','png',{doc,win}),'svg')
 assert.equal(clicks[1],'ky-niem-nem-con.svg')
 assert.equal(blobs.at(-1).type,'image/svg+xml;charset=utf-8')
})
test('Bầu cua cannot expose a reward postcard; five game pages opt in without changing art',()=>{
 for(const game of ['nem-con','danh-dao','co-ganh','co-tuong','o-an-quan','bau-cua']){
  const html=readFileSync(new URL('../pages/goc-vui/'+game+'.html',import.meta.url),'utf8')
  assert.equal(html.includes('assets/css/khoanh-khac.css'),game!=='bau-cua')
 }
})
