# Cái Bang Channel

Website tĩnh tiếng Việt của Cái Bang Channel. Trang dùng HTML, CSS, JavaScript và phông chữ cục bộ. Không cần biên dịch.

## Chạy thử

Trong thư mục này, chạy `python3 -m http.server 8080` rồi mở [trang chủ](http://localhost:8080/).

## Chỉnh sửa

- `index.html` là Tổng đàn, có nút Mở tay nải và lối vào các trang chính.
- `chuyen-giang-ho.html` chứa ba hồi chuyện ảnh.
- `ve-cai-bang.html` giới thiệu kênh và chuyện sau ống kính.
- `nhat-ky-anh.html` hiển thị bộ lọc và thư viện ảnh.
- `hoi-quan.html` chứa các liên kết cộng đồng và lối vào trang góp chuyện.
- `journal.js` chứa danh sách ảnh, chú thích và các bộ ảnh. Tệp ảnh nằm trong `photos/`.
- `so-tay.html` là sổ tay thương hiệu.
- `gop-chuyen.html` và `gop-chuyen.js` cho khách ghép ảnh và lời kể thành bưu thiếp ngay trên thiết bị. Khách tự gửi ảnh qua ứng dụng chia sẻ hoặc Messenger. Trang không tự lưu bài gửi.
- Khách có thể chọn ảnh từ máy hoặc từ Google Drive nếu ứng dụng Drive đã tích hợp với trình chọn tệp của thiết bị. Trang không kết nối trực tiếp với tài khoản Drive và không cần khóa API.

## Quản lý menu

Sửa danh sách `links` trong `sync_menu.py` và phần khung header trong `index.html` nếu cần. Chạy `python3 sync_menu.py` ở thư mục gốc rồi commit cả các trang HTML đã cập nhật. Mỗi trang dùng HTML tĩnh nên menu vẫn có sẵn khi trình duyệt chưa tải JavaScript.

Khi thêm trang, sao chép bố cục từ một trang tương tự và giữ phần header. Với trang con, khai báo mục cha trong biến `current` như cách làm cho trang Góp chuyện. Tệp `redirects.js` chuyển các liên kết có dấu # của trang cũ sang địa chỉ mới.

## Xuất bản

[Trang công khai](https://minhtuan622.github.io/cai-bang-channel/) trên GitHub Pages dùng nhánh `main` và thư mục `/ (root)`. Tệp `.nojekyll` cho phép phục vụ các tệp tĩnh trực tiếp. Bản GitHub Pages và bản ChatGPT Sites được triển khai riêng.

Giấy phép phông chữ nằm trong hai tệp OFL. Ảnh và hình minh họa thuộc nội dung của kênh.
