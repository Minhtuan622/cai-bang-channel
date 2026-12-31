// Mực gợi sắc đất, lá và chàm; chỉ mô phỏng màu minh họa từ bảng cố định,
// không nhận CSS/mã màu tùy ý và không thay công thức màu của nghệ nhân.
import {motifOf} from './dong-ho-motifs.js'
export const INKS=Object.freeze({
 'vang-dat':Object.freeze({label:'Vàng đất',color:'#c7a05a'}),
 'son-gach':Object.freeze({label:'Son gạch',color:'#ad523c'}),
 'xanh-reu':Object.freeze({label:'Xanh rêu',color:'#657b55'}),
 'cham':Object.freeze({label:'Chàm',color:'#626e83'}),
 'hong-dat':Object.freeze({label:'Hồng đất',color:'#b7796d'}),
 'nau-hat':Object.freeze({label:'Nâu hạt',color:'#8b6847'}),
 'xanh-lam':Object.freeze({label:'Xanh lam',color:'#6c8790'}),
 'tim-man':Object.freeze({label:'Tím mận',color:'#887085'})
})
export const INK_IDS=Object.freeze(Object.keys(INKS))
const COLOR_PLATES=Object.freeze(['vang','do','luc'])
const DEFAULT_LABELS={vang:'Vàng nguyên bản',do:'Đỏ nguyên bản',luc:'Xanh nguyên bản',muc:'Nét đen nguyên bản'}
export function validPigment(plate,id){return COLOR_PLATES.includes(plate)&&typeof id==='string'&&Object.hasOwn(INKS,id)}
export function inkFor(motif,plate,pigment=null){
 const design=motifOf(motif)
 if(!design||!Object.hasOwn(design.colors,plate))return null
 return validPigment(plate,pigment)?INKS[pigment]:{label:DEFAULT_LABELS[plate],color:design.colors[plate]}
}
