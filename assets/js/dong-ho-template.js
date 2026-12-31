// Chỉ mẫu minh họa cùng ba lựa chọn màu theo thứ tự ván; không có dữ liệu tác phẩm.
import {motifOf} from './dong-ho-motifs.js'
import {PLATES,validPalette} from './dong-ho-core.js'
// Bảng DH1 cố định, không thay thứ tự nếu bảng màu giao diện được sắp xếp lại.
const codes=Object.freeze([null,'vang-dat','son-gach','xanh-reu','cham','hong-dat','nau-hat','xanh-lam','tim-man'])
export function printTemplateCode(motif,palette){
 if(!motifOf(motif)||!validPalette(palette)||palette.some(p=>!codes.includes(p)))return null
 return 'DH1.'+motif+'.'+palette.map(p=>codes.indexOf(p)).join('')
}
export function readPrintTemplate(code){
 if(typeof code!=='string'||code.length>64)return null
 const match=/^DH1\.([a-z0-9-]+)\.([0-8]{3})$/.exec(code)
 if(!match)return null
 const motif=match[1],palette=[...match[2]].map(c=>codes[Number(c)])
 return printTemplateCode(motif,palette)===code?{motif,palette}:null
}
export function paletteMap(palette){
 return Object.fromEntries(palette.flatMap((p,i)=>p?[[PLATES[i].id,p]]:[]))
}
