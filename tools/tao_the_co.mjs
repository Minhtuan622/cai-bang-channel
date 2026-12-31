// Tạo các thế có đúng một nước chiếu bí. Thứ tự dùng cho liên kết đã chia sẻ.
import {legal,check,after} from '../assets/js/co-tuong.js'
let seed=3679
function pick(a){
 seed=seed*16807%2147483647
 return a[seed%a.length]
}
const puzzles=[]
while(puzzles.length<366){
 const b=Array(90).fill(0)
 b[pick([3,4,5,12,13,14])]=-1
 b[pick([84,85,86])]=1
 for(const piece of [5,pick([4,5,6]),pick([7,4,6]),7,-7,pick([-4,-6,-5])]){
   const choices=b.flatMap((v,i)=>!v&&(piece===7?i<45:piece===-7?i>=45:i<72)?[i]:[])
   b[pick(choices)]=piece
 }
 if(check(b,1)||check(b,-1))continue
 const mates=legal(b,1).filter(m=>{
   const next=after(b,m)
   return check(next,-1)&&!legal(next,-1).length
 })
 if(mates.length===1)puzzles.push(b.flatMap((v,i)=>v?[i,v]:[]))
}
console.log('export default '+JSON.stringify(puzzles))
