// Keep bookmarks from the original one-page site working.
function followBookmark() {
  const maps = {
    'index.html': {'#chuyen': 'chuyen-giang-ho.html', '#ve-kenh': 've-cai-bang.html', '#nhat-ky': 'nhat-ky-anh.html', '#lien-he': 'hoi-quan.html'},
    'chuyen-giang-ho.html': {'#thoai-ban': 'thoai-ban.html', '#ky-su': 'ky-su.html'},
    'hoi-quan.html': {...Object.fromEntries(['xin-que', 'danh-thiep', 'thanh-tuu', 'cao-thi'].map(id => ['#' + id, id + '.html'])), '#dau-chan': 'thanh-tuu.html#dau-chan', '#luu-but': 'gop-chuyen.html#luu-but'}
  }
  const page = maps[location.pathname.split('/').pop() || 'index.html']?.[location.hash]
  if (page) location.replace(page + location.search)
}
followBookmark()
window.addEventListener('hashchange', followBookmark)
