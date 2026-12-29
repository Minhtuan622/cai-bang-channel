// Keep bookmarks from the original one-page site working.
function followBookmark() {
  const pages = {
    '#chuyen': 'chuyen-giang-ho.html',
    '#ve-kenh': 've-cai-bang.html',
    '#nhat-ky': 'nhat-ky-anh.html',
    '#lien-he': 'hoi-quan.html'
  }
  const page = pages[location.hash]
  if (page) location.replace(page + location.search)
}
followBookmark()
window.addEventListener('hashchange', followBookmark)
