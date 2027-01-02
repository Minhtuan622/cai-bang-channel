import assert from 'node:assert/strict'
import test from 'node:test'
import {createRequire} from 'node:module'
const require=createRequire(import.meta.url)
const {plain,validIndex,topics,find,href,thumb,excerpt,villageRoute}=require('../assets/js/tim-kiem.js')
const rows=validIndex([
 {id:'post',type:'post',title:'Đêm nguyệt thực',category:'Tâm sự',text:'Trăng trên trời',date:'2026-03-02'},
 {id:'moon',type:'photo',title:'Nguyệt thực toàn phần',category:'Bầu trời',text:'Mặt trăng và viền sáng',date:'2026-03-03'},
 {id:'film',type:'video',videoId:'abcdefghijk',title:'Một vòng quê nhà',category:'Du lịch',text:'Có kể về nguyệt thực',date:'2026-08-01',rubik:true},
 {id:'room',type:'post',title:'Cửa sổ',series:'Những góc nhỏ để thở',category:'Đời thường',text:'Góc làm việc',date:'2026-08-27'},
 {id:'member',type:'member',title:'Không được tìm'},
 {id:'../bad',type:'post',title:'Không an toàn'},
 {id:'bad-url',type:'video',title:'Video không hợp lệ',videoId:'https://evil'},
 {id:'moon',type:'photo',title:'Không trùng'}])
test('Tìm tiếng Việt không dấu; khớp tiêu đề đứng trước khớp nội dung dù nội dung mới hơn',()=>{
 assert.equal(plain('Đêm Nguyệt THỰC!?'),'dem nguyet thuc')
 const result=find(rows,{query:'nguyet thuc'})
 assert.deepEqual(result.map(x=>x.item.id),['moon','post','film'])
 assert.equal(result[0].reason,'Khớp tiêu đề')
 assert.equal(result[2].reason,'Khớp nội dung')
 assert.equal(find(rows,{query:'nguyet thuc',type:'photo'}).length,1)
})
test('Gợi ý có cả ba định dạng, chủ đề thực, loại trừ hồ sơ và dữ liệu sai',()=>{
 assert.equal(rows.length,4)
 assert.deepEqual(new Set(find(rows).map(r=>r.item.type)),new Set(['photo','video','post']))
 assert.equal(find(rows,{topic:'Bau troi'}).length,1)
 assert.equal(find(rows,{query:'rubik'}).at(0).item.id,'film')
 assert.ok(topics(rows).some(t=>t.name==='Những góc nhỏ để thở'))
 assert.equal(find(rows,{query:'không tìm thấy gì'}).length,0)
})
test('Chi tiết đúng đường dẫn và ảnh cục bộ, trích câu thật thay vì tạo nội dung',()=>{
 assert.equal(href(rows.find(x=>x.id==='moon')),'nhat-ky-anh.html?anh=moon')
 assert.equal(href(rows.find(x=>x.id==='post')),'chuyen/post.html')
 assert.equal(thumb({thumb:'https://outside.invalid/pic.jpg'}),'assets/img/small/the-chuyen.webp')
 const text='Một hai ba bốn năm sáu bảy tám chín mười mười một mười hai và đến đoạn nguyệt thực thật sự là phần quan trọng.'
 assert.match(excerpt(text,'nguyet thuc',90),/nguyệt thực/)
})
test('Ảnh tải lên có UUID hợp lệ, tìm theo chủ đề và mở đúng Nhật ký ảnh',()=>{
 const id='8bd7e974-a97c-4ef2-8a9f-6d934d319914',src='assets/img/tai-len/0123456789abcdef.jpg'
 const fixture={id,type:'photo',title:'Vệt mây giấy',text:'Một ảnh kiểm thử',category:'Bầu trời',thumb:src,date:'2026-03-14'}
 const result=validIndex([fixture,{...fixture,id:'wrong-id'}, {...fixture,id:'8bd7e974-a97c-4ef2-8a9f-6d934d319915',thumb:'data:image/jpeg;base64,abc'}])
 assert.equal(result.length,1)
 assert.deepEqual(find(result,{query:'vet may giay',type:'photo',topic:'Bau troi'}).map(r=>r.item),[fixture])
 assert.equal(href(fixture),'nhat-ky-anh.html?anh='+id)
 assert.equal(thumb(fixture),src)
 assert.equal(thumb({...fixture,thumb:'assets/img/tai-len/../private.jpg'}),'assets/img/small/the-chuyen.webp')
 assert.equal(validIndex([{...fixture,id:id+'\n'},{...fixture,thumb:src+'\n'}]).length,0)
})

test('Lối Hội làng khớp tên đầy đủ, không đánh đồng dấu hỏi/ngã hoặc thêm bản ghi biên tập',()=>{
 for(const query of ['Đông Hồ','ĐÔNG HỒ!','dong ho','in tranh Đông Hồ','phuong in dong ho','Đông Hồ'.normalize('NFD')])
  assert.equal(villageRoute(query).href,'phuong-in-dong-ho.html',query)
 for(const query of ['tò he','GANH TO HE','nặn tò he'])assert.equal(villageRoute(query).href,'ganh-to-he.html',query)
 for(const query of ['một sắc đỏ','mot sac do hai chat lieu'])assert.equal(villageRoute(query).href,'hoi-lang.html#sac-do',query)
 for(const query of ['đồng hồ','Đồng Hồ','đông','tò','he','tò heo','đồng hồ Rubik','cửa sổ',''])assert.equal(villageRoute(query),null,query)
 for(const type of ['photo','post','video'])assert.equal(villageRoute('Đông Hồ',{type}),null)
 assert.equal(villageRoute('Đông Hồ',{topic:'rubik'}),null)
 const clock={id:'clock',type:'post',title:'Hai ngày ở Master Cube',text:'Đồng hồ vẫn chạy.'}
 assert.deepEqual(find([clock],{query:'đồng hồ'}).map(r=>r.item),[clock])
 assert.deepEqual(find([clock],{query:'dong ho'}).map(r=>r.item),[clock])
 assert.equal(validIndex([{id:'workshop',type:'destination',title:'Đông Hồ'}]).length,0)
})
