import assert from 'node:assert/strict'
import test from 'node:test'
import {createRequire} from 'node:module'
const require=createRequire(import.meta.url)
const {plain,validIndex,topics,find,href,thumb,excerpt}=require('../assets/js/tim-kiem.js')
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
