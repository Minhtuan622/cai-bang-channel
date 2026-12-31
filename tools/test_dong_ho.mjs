import {test} from 'node:test'
import assert from 'node:assert/strict'
import {WIDTH,HEIGHT,COLS,ROWS,CELLS,KEY,MAX_WORKS,PLATES,defaultSheet,plateOf,validCoverage,applyBrush,brushLine,brushSheet,placePaper,setRegistration,startRub,combineCoverage,mirrorCoverage,peelPaper,redoPlate,undoPeel,finishedPrint,validatePrint,readShelf,savePrint,writeShelf} from '../assets/js/dong-ho-core.js'
const field=()=>Array(CELLS).fill(0)
const sample=(i,x,y)=>i[y*COLS+x]
const storage=()=>{const m=new Map;return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)}}
function makeImpression(sheet,dx=0,dy=0){
 sheet=brushSheet(sheet,200,220,.7,80)
 sheet=placePaper(sheet);sheet=setRegistration(sheet,dx,dy);sheet=startRub(sheet)
 sheet=brushSheet(sheet,200,220,.6,70)
 return peelPaper(sheet)
}
function complete(){
 let s=defaultSheet()
 for(let i=0;i<PLATES.length;i++)s=makeImpression(s,i,-i)
 return finishedPrint(s)
}
test('Chấm mực chỉ tác động gần điểm chấm, lực và số lượt có ảnh hưởng',()=>{
 const f=field(),low=applyBrush(f,15,15,.2,70),high=applyBrush(f,15,15,1,70)
 assert.equal(f[0],0);assert.ok(high[0]>low[0]);assert.ok(high[0]>high[1]);assert.equal(high.at(-1),0)
 const next=applyBrush(high,15,15,1,70);assert.equal(next[0],100)
 assert.deepEqual(applyBrush(f,-20,15,1,70),f)
 assert.equal(applyBrush(f,NaN,15,1,70),f)
 assert.ok(validCoverage(next))
})
test('Nối các điểm rê tay làm vệt liên tục, không cần sự kiện con trỏ dày',()=>{
 const s=defaultSheet(),path=brushLine(s,{x:15,y:15},{x:650,y:15},.8,65)
 for(let i=1;i<21;i++)assert.ok(path.ink[i]>0)
 assert.equal(path.ink[CELLS-1],0)
 assert.equal(s.ink[1],0)
})
test('Mực và lực chà độc lập; tờ giấy bóc lên in đối xứng trái-phải',()=>{
 const ink=field(),rub=field()
 ink[2+4*COLS]=80;rub[2+4*COLS]=50;ink[5+4*COLS]=100;rub[7+4*COLS]=100
 const mix=combineCoverage(ink,rub)
 assert.equal(sample(mix,COLS-1-2,4),40);assert.equal(sample(mix,2,4),0)
 assert.equal(sample(mix,COLS-1-5,4),0);assert.equal(sample(mix,COLS-1-7,4),0)
 assert.deepEqual(mirrorCoverage(mirrorCoverage(ink)),ink)
})
test('Bốn ván theo đúng thứ tự màu rồi nét; không có tờ hoàn thành giả',()=>{
 let s=defaultSheet()
 assert.equal(plateOf(s).id,'vang');assert.equal(placePaper(s),s);assert.equal(startRub(s),s);assert.equal(peelPaper(s),s);assert.equal(finishedPrint(s),null)
 s=brushSheet(s,200,220,.7,80);s=placePaper(s)
 assert.equal(s.stage,'align');assert.equal(s.impressions.length,0)
 s=setRegistration(s,30,-40);assert.equal(s.dx,24);assert.equal(s.dy,-24)
 s=startRub(s);assert.equal(s.stage,'rub');assert.equal(peelPaper(s),s)
 s=brushSheet(s,200,220,.7,80);s=peelPaper(s)
 assert.equal(s.stage,'ink');assert.equal(s.impressions[0].plate,'vang');assert.equal(s.impressions[0].dx,24);assert.equal(s.impressions[0].dy,-24)
 assert.ok(s.impressions[0].coverage.some(v=>v>0))
 assert.equal(s.ink.every(v=>v===0),true);assert.equal(s.rub.every(v=>v===0),true);assert.equal(finishedPrint(s),null)
 for(let i=1;i<4;i++)s=makeImpression(s,i,-i)
 assert.equal(s.stage,'done');assert.deepEqual(s.impressions.map(i=>i.plate),['vang','do','luc','muc'])
 assert.equal(plateOf(s),null);assert.ok(finishedPrint(s));assert.equal(peelPaper(s),s)
})
test('Lau ván hiện tại và in lại ván trước không làm mất các lớp khác',()=>{
 const first=makeImpression(defaultSheet(),8,-4),second=makeImpression(first,-4,3)
 const draft=brushSheet(second,150,200,.9,95),reset=redoPlate(draft)
 assert.deepEqual(reset.impressions,second.impressions);assert.ok(reset.ink.every(v=>v===0))
 const prev=undoPeel(reset);assert.equal(prev.impressions.length,1);assert.deepEqual(prev.impressions[0],first.impressions[0]);assert.equal(plateOf(prev).id,'do')
})
test('Giới hạn lưới và lực: 3000 thao tác ở biên luôn hữu hạn',()=>{
 let s=defaultSheet()
 for(let i=0;i<3000;i++)s=brushSheet(s,(i*107)%WIDTH,(i*71)%HEIGHT,i%2?.2:1,42+i%73)
 assert.ok(validCoverage(s.ink));assert.equal(s.ink.length,ROWS*COLS)
 assert.ok(s.ink.every(x=>x>=0&&x<=100&&Number.isInteger(x)))
})
test('Dữ liệu bản in yêu cầu bốn lớp đúng thứ tự, độ lệch và vùng phủ hợp lệ',()=>{
 const p=complete();assert.ok(p)
 for(const bad of [{...p,motif:'fake'},{...p,name:'x'.repeat(41)},{...p,impressions:p.impressions.slice(0,3)},{...p,impressions:[p.impressions[1],p.impressions[0],...p.impressions.slice(2)]},{...p,impressions:[{...p.impressions[0],dx:25},...p.impressions.slice(1)]},{...p,impressions:[{...p.impressions[0],coverage:Array(CELLS).fill(Infinity)},...p.impressions.slice(1)]}])assert.equal(validatePrint(bad),null)
 assert.equal(validatePrint({...p,private:'never'}).private,undefined)
})
test('Chỉ lưu bản in hoàn tất, lưu bản sao và chống ghi đè giá tranh khác tab',()=>{
 const s=storage(),p={...complete(),name:'Chim bên sen'}
 assert.equal(readShelf(s).status,'ok');assert.equal(savePrint(readShelf(s),defaultSheet()),null)
 let draft=savePrint(readShelf(s),p);assert.equal(s.getItem(KEY),null)
 let shelf=writeShelf(s,null,draft.works);assert.equal(shelf.status,'ok');assert.deepEqual(readShelf(s).works[0].print,p)
 const copy=savePrint(shelf,p),update=savePrint(shelf,{...p,name:'Bản mới'},draft.id)
 assert.equal(copy.works.length,2);assert.equal(update.works.length,1)
 assert.equal(writeShelf(s,shelf.raw,update.works).status,'ok')
 assert.equal(writeShelf(s,shelf.raw,copy.works).status,'conflict')
 assert.equal(readShelf(s).works[0].print.name,'Bản mới')
})
test('Giá giới hạn tám tranh, dữ liệu lỗi không tự ghi đè; trình duyệt từ chối lưu được báo',()=>{
 const s=storage(),p=complete();let shelf=readShelf(s)
 for(let i=0;i<MAX_WORKS;i++){const next=savePrint(shelf,p);shelf=writeShelf(s,shelf.raw,next.works)}
 assert.equal(savePrint(shelf,p),null)
 s.setItem(KEY,'{bad');const invalid=readShelf(s);assert.equal(invalid.status,'invalid');assert.equal(savePrint(invalid,p),null);assert.equal(s.getItem(KEY),'{bad')
 assert.equal(readShelf({getItem(){throw Error('blocked')}}).status,'unavailable')
 assert.equal(writeShelf({getItem:()=>null,setItem(){throw Error('quota')}},null,[{id:1,print:p}]).status,'unavailable')
})
