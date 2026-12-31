import assert from 'node:assert/strict'
import {hosts,hostLine,currentView,enhanceHost} from '../assets/js/chuyen-lang.js'

const six=['co-tuong','co-ganh','o-an-quan','bau-cua','danh-dao','nem-con']
assert.deepEqual(Object.keys(hosts).sort(),six.slice().sort())
assert.equal(new Set(six.map(id=>hosts[id].name)).size,6)
for(const id of six){
 assert.ok(hosts[id].welcome.length>20)
 assert.ok(hostLine(id).length>20)
}
const cases=[
 ['co-tuong',{status:'Xem lại · 1/5'},/xem lại thế cờ/],
 ['co-tuong',{status:'Đỏ thắng · Chiếu bí'},/Ván đã khép/],
 ['co-tuong',{status:'Máy đang tính…'},/Đợi đối thủ/],
 ['co-tuong',{status:'Lượt Đỏ · Bị chiếu'},/hợp lệ đưa tướng/],
 ['co-tuong',{status:'Đỏ đi · Chiếu bí trong một nước'},/chỉ cần một nước/],
 ['co-tuong',{hint:'Mã A1 · 2 nước đi'},/Đã chọn quân/],
 ['co-ganh',{status:'Xem lại · 1/5',hint:'Bẫy mở!'},/Xem lại/],
 ['co-ganh',{status:'Hòa · Lặp thế ba lần'},/Xong một ván/],
 ['co-ganh',{status:'Máy đang tính…'},/Đợi bên kia/],
 ['co-ganh',{hint:'Bẫy mở! Phải gánh ở A1.'},/phải đi vào điểm có vòng son/],
 ['co-ganh',{hint:'Đi từ A1 đến một chấm xanh.'},/điểm hợp lệ/],
 ['o-an-quan',{status:'Bạn thắng!'},/Hai nhà quan đã sạch/],
 ['o-an-quan',{status:'Rải quân về bên nào?'},/cả hai hướng/],
 ['o-an-quan',{status:'Máy · Đang chọn ô'},/Chờ lượt rải/],
 ['o-an-quan',{status:'Bạn · Đang rải quân'},/Chờ lượt rải/],
 ['o-an-quan',{status:'Bạn · Ăn 5 điểm'},/Chờ lượt rải/],
 ['bau-cua',{result:'Đang lắc…'},/chẳng biết trước/],
 ['bau-cua',{result:'Bầu · Cua · Cá · Mất 30 điểm · Hết điểm, chọn Chơi lại.'},/không cần gỡ lại/],
 ['bau-cua',{result:'Bầu · Cua · Cá · Mất 2 điểm'},/Lần tới vẫn là ngẫu nhiên/],
 ['bau-cua',{result:'Bầu · Cua · Cá · Thêm 1 điểm'},/Lần tới vẫn là ngẫu nhiên/],
 ['bau-cua',{result:'Bầu · Cua · Cá · Hòa điểm'},/Lần tới vẫn là ngẫu nhiên/],
 ['bau-cua',{result:'Đã đặt 2 điểm'},/rút hoặc bỏ hết/],
 ['danh-dao',{status:'Hết ván',result:'Thu được 1 xu.'},/Hết lượt/],
 ['danh-dao',{busy:true},/Đáo còn đang chạy/],
 ['danh-dao',{result:'Trượt rồi!'},/sửa hướng hoặc lực/],
 ['danh-dao',{result:'Thu được 2 xu.'},/hai xu còn lại/],
 ['nem-con',{status:'Hết ván',weather:'Gió → 1 vòng'},/Hết lượt/],
 ['nem-con',{busy:true,weather:'Gió → 1 vòng'},/đang bay/],
 ['nem-con',{weather:'Gió → ¼ vòng'},/chếch trái/],
 ['nem-con',{weather:'Gió ← ½ vòng'},/chếch phải/],
 ['nem-con',{weather:'Lặng gió'},/đúng giữa vòng/]
]
for(const [id,state,expected] of cases)assert.match(hostLine(id,state),expected)
assert.equal(hostLine('unknown'),'')
assert.equal(enhanceHost(null),false)
assert.equal(enhanceHost({dataset:{san:'unknown'}}),false)

const readings={'#bao':{textContent:' Lượt Đỏ · Bị chiếu '},'#goi-y':{textContent:'Mã A1 · 2 nước đi'},'#luot':{textContent:'Lượt 2/5'},'#tin':{textContent:'Lọt vòng!'},'#phong':{textContent:' Gió ← ¼ vòng '},'#choi':{disabled:true}}
const reader={querySelector:key=>readings[key]}
assert.deepEqual(currentView(reader,'co-tuong'),{status:'Lượt Đỏ · Bị chiếu',hint:'Mã A1 · 2 nước đi',result:'Lọt vòng!',weather:'Gió ← ¼ vòng',busy:true})
assert.equal(currentView(reader,'nem-con').status,'Lượt 2/5')
assert.deepEqual(currentView({querySelector:()=>null},'danh-dao'),{status:'',hint:'',result:'',weather:'',busy:false})

// Test DOM changes without pretending that a headless browser is available.
class Element{
 constructor(tag,text=''){this.tag=tag;this.textContent=text;this.children=[];this.parent=null;this.attributes={};this.listeners={};this.open=false;const names=new Set();this.classList={add:x=>names.add(x),contains:x=>names.has(x)}}
 setAttribute(k,v){this.attributes[k]=v}
 remove(child){this.children=this.children.filter(x=>x!==child);child.parent=null}
 append(...els){for(const el of els){el.parent?.remove(el);el.parent=this;this.children.push(el)}}
 before(...els){for(const el of els){el.parent?.remove(el);el.parent=this.parent;this.parent.children.splice(this.parent.children.indexOf(this),0,el)}}
 after(...els){for(const el of els.slice().reverse()){el.parent?.remove(el);el.parent=this.parent;this.parent.children.splice(this.parent.children.indexOf(this)+1,0,el)}}
 querySelector(tag){return this.querySelectorAll(tag)[0]||null}
 querySelectorAll(tag){return this.children.flatMap(el=>[...(el.tag===tag?[el]:[]),...el.querySelectorAll(tag)])}
 addEventListener(name,cb){(this.listeners[name]??=[]).push(cb)}
 click(){this.listeners.click?.forEach(cb=>cb())}
}
for(const id of six){
 const dialog=new Element('dialog'), title=new Element('h2','Chuyện xưa tích cũ'), oldStory=new Element('p','Chuyện cũ'), oldTip=new Element('p','Mẹo cũ')
 const oldHeading=new Element('h3','Mẹo chơi'), form=new Element('form'), close=new Element('button','×'), open=new Element('button','Chuyện xưa & mẹo chơi')
 form.append(close);dialog.append(form,title,oldStory,oldHeading,oldTip)
 const message={textContent:'Lượt Đỏ'},hint={textContent:''}
 let observers=[]
 class Observer{constructor(cb){this.cb=cb;observers.push(this)}observe(){}}
 const mapping={'.chuyen-hoi':dialog,'.tien-ich-hoi button[aria-haspopup="dialog"]':open,'#bao':message,'#luot':message,'#goi-y':hint}
 const root={dataset:{san:id},ownerDocument:{createElement:tag=>new Element(tag),defaultView:{MutationObserver:Observer}},querySelector:k=>mapping[k]}
 assert.equal(enhanceHost(root),true)
 assert.equal(enhanceHost(root),false)
 assert.equal(title.textContent,hosts[id].name)
 assert.equal(open.textContent,'Gặp '+hosts[id].name)
 assert.ok(open.attributes['aria-label'].includes('Chuyện xưa và mẹo chơi'))
 assert.equal(dialog.querySelectorAll('form').length,1)
 assert.equal(dialog.querySelector('form').children[0],close)
 const details=dialog.querySelector('details')
 assert.equal(details.open,false)
 assert.ok(details.children.includes(oldStory))
 assert.ok(details.children.includes(oldTip))
 assert.ok(details.children.includes(oldHeading))
 assert.equal(oldStory.textContent,'Chuyện cũ')
 if(id==='bau-cua')assert.match(oldTip.textContent,/không mua bán hay đổi thưởng/)
 else assert.equal(oldTip.textContent,'Mẹo cũ')
 assert.equal(open.listeners.click.length,1)
 assert.ok(observers.length===1)
 details.open=true
 open.click()
 assert.equal(details.open,false)
 if(id==='co-tuong'){
  const tip=dialog.querySelector('section').querySelector('p')
  const prev=tip.textContent
  message.textContent='Lượt Đỏ · Bị chiếu'
  observers[0].cb()
  assert.equal(tip.textContent,prev) // hidden dialog not updated
  dialog.open=true;details.open=true
  observers[0].cb()
  assert.match(tip.textContent,/hợp lệ đưa tướng/)
  assert.equal(details.open,true)
 }
}
console.log('31 contextual messages, 6 host integrations (DOM test doubles), and state-reading checks passed.')
