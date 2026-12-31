(() => {
  const permission=purpose=>purpose==='ask'
    ? 'Nếu muốn đăng công khai, xin hỏi lại tôi về phiên bản cuối và chỉ đăng sau khi tôi xác nhận riêng.'
    : 'Xin giữ lời kể này riêng cho Cái Bang, không đăng công khai.'
  const guestDraft=(by,words)=>{
    if(typeof by!=='string'||typeof words!=='string')return null
    const draft={by:by.trim(),words:words.trim()}
    return draft.words&&draft.words.length<=600&&draft.by.length<=44 ? draft:null
  }
  const guestMessage=(draft,purpose)=>['Lưu bút giang hồ',draft.words,draft.by?'— '+draft.by:'',permission(purpose)].filter(Boolean).join('\n\n')
  const cardMessage=purpose=>'Mình gửi tấm bưu thiếp đính kèm cho Cái Bang.\n\n'+permission(purpose)
  window.bangContribution={guestDraft,guestMessage,cardMessage}
})()
