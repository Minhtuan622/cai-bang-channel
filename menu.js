const menu = document.querySelector('#menu'), toggle = document.querySelector('.toggle')
const setMenu = open => {
  menu.classList.toggle('open', open)
  toggle.setAttribute('aria-expanded',String(open))
}
toggle.onclick=()=>setMenu(!menu.classList.contains('open'))
document.addEventListener('click',e=>{
  if (!toggle.contains(e.target)) setMenu(false)
})
document.addEventListener('keydown',e=>{
  if (e.key==='Escape' && menu.classList.contains('open')) {
    setMenu(false)
    toggle.focus()
  }
})
document.addEventListener('focusin', e=>{
  if (!e.target.closest('header')) setMenu(false)
})
function markSection(){
  menu.querySelectorAll('a').forEach(a=>{
    if (a.pathname.replace(/\.html$/,'')===location.pathname.replace(/\.html$/,'') && (a.hash === (location.hash||'#top') || !a.hash)) a.setAttribute('aria-current','location')
    else a.removeAttribute('aria-current')
  })
}
window.addEventListener('hashchange',markSection)
markSection()
