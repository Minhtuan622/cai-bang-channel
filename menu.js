(() => {
  const menu = document.querySelector('#menu')
  const toggle = document.querySelector('.toggle')
  const buttons = menu.querySelectorAll('.expand')
  const mobile = matchMedia('(max-width: 760px)')

  function expand(selected) {
    buttons.forEach(button => {
      const open = selected === button
      button.nextElementSibling.hidden = !open
      button.setAttribute('aria-expanded', String(open))
    })
  }

  function setMenu(open) {
    menu.classList.toggle('open', open)
    toggle.setAttribute('aria-expanded', String(open))
    expand(null)
  }

  toggle.onclick = event => {
    const open = !menu.classList.contains('open')
    setMenu(open)
    if (open && event.detail === 0) menu.querySelector('a').focus({preventScroll: true})
  }
  buttons.forEach(button => {
    button.onclick = () => expand(button.nextElementSibling.hidden ? button : null)
    button.onkeydown = event => {
      if (event.key === 'ArrowDown') {
        event.preventDefault()
        expand(button)
        button.nextElementSibling.querySelector('a').focus()
      }
    }
  })
  document.addEventListener('click', event => {
    if (!event.target.closest('.toggle,.expand')) setMenu(false)
  })
  document.addEventListener('focusin', event => {
    if (event.target === toggle) return
    if (!menu.contains(event.target)) setMenu(false)
    else if (!event.target.closest('.nav-group')?.querySelector('.expand[aria-expanded=true]')) expand(null)
  })
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return
    const open = menu.querySelector('.expand[aria-expanded=true]')
    if (open) {
      expand(null)
      open.focus()
    } else if (menu.classList.contains('open')) {
      setMenu(false)
      toggle.focus()
    }
  })
  mobile.addEventListener('change', () => setMenu(false))
})()
