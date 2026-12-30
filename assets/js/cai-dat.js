(()=>{
  const status=document.querySelector('.save-row p')
  const keys=['cb-season','cb-sound','cb-volume','bang-weather','bang-weather-night','cb-quiet','cb-fest','bang-night']
  const blocked='Trình duyệt đang chặn lưu cài đặt.'
  document.querySelector('.preferences-list').addEventListener('change',event=>{
    const field=event.target
    try{
      const preview=field.id==='festival-setting' && sessionStorage.getItem('cb-fest-preview')===field.value
      const audioKey={'land-sound':'cb-sound',loudness:'cb-volume'}[field.id]
      const saved=audioKey?localStorage.getItem(audioKey)===field.value:field.name==='appearance' ? (localStorage.getItem('bang-night')??'auto')===(field.value==='auto'?'auto':String(field.value==='night'))
        : field.id==='season-on' ? localStorage.getItem('cb-season')===(field.checked?'auto':'off')
        : field.id==='notify-setting' ? localStorage.getItem('cb-quiet')===(field.checked?'0':'1')
        : localStorage.getItem(field.id==='festival-setting'?'cb-fest':'bang-weather'+(field.id==='weather-night'?'-night':''))===field.value
      status.textContent=preview?'Đang xem thử trong tab này.':saved?'Đã lưu trên trình duyệt này.':blocked
    }catch{status.textContent=blocked}
  })
  document.querySelector('#restore').onclick=async()=>{
    if(!await hoiBang('Khôi phục cài đặt ban đầu? Thành tựu và bản nháp vẫn được giữ lại.','Khôi phục'))return
    try{
      for(const key of keys)localStorage.removeItem(key)
      sessionStorage.removeItem('cb-fest-preview')
      const url=new URL(location.href)
      url.searchParams.delete('le')
      location.replace(url)
    }catch{status.textContent=blocked}
  }
})()
