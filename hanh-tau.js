(()=>{
  const tasks=window.bangLetters.tasks
  const board=document.getElementById('medals')
  const prefix='cb-medal-'
  const earned=new Set()
  let persistent=true
  function saved(k){
    try{return localStorage.getItem(k)}catch{persistent=false}
  }
  function show(){
    if(!board)return
    board.replaceChildren()
    const total=earned.size
    document.getElementById('medal-count').textContent=total+' / '+tasks.length+' danh hiệu'
    document.getElementById('medal-info').textContent=persistent?'Tiến độ lưu trong trình duyệt này. Chọn danh hiệu đã mở để ghi lên danh thiếp.':'Trình duyệt đang chặn lưu tiến độ.'
    for(const [key,name,hint,url] of tasks){
      const won=earned.has(key)
      const item=document.createElement(won?'button':'a')
      const seal=document.createElement('span')
      seal.textContent=won?'✓':String(board.children.length+1).padStart(2,'0')
      const title=document.createElement('strong')
      title.textContent=name
      const caption=document.createElement('small')
      caption.textContent=won?'Ghi lên danh thiếp →':hint+' →'
      item.append(seal,title,caption)
      if(!won)item.href=url
      else item.onclick=()=>{
        const rank=document.getElementById('rank')
        rank.value=name
        rank.dispatchEvent(new Event('input',{bubbles:true}))
        location.hash='danh-thiep'
        rank.focus({preventScroll:true})
        document.getElementById('danh-thiep').scrollIntoView()
      }
      board.append(item)
    }
  }
  window.bangAward=key=>{
    const task=tasks.find(t=>t[0]===key)
    if(!task||earned.has(key))return
    earned.add(key)
    try{localStorage.setItem(prefix+key,String(Date.now()))}catch{persistent=false}
    show()
    window.bangLetters.unlock(key)
  }
  function sync(){
    for(const [key] of tasks)if(saved(prefix+key))earned.add(key)
    if(saved('bang-lot'))earned.add('fortune')
    if(saved('bang-weather'))earned.add('weather')
    try{if([0,1,2].every(i=>JSON.parse(saved('bang-bi-canh-1'))?.includes(i)))earned.add('secret')}catch{}
    show()
  }
  sync()
  window.addEventListener('pageshow',e=>{if(e.persisted)sync()})
  window.addEventListener('storage',e=>{if(e.key?.startsWith(prefix))sync()})
})()
