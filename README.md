# Cái Bang Channel

Website tĩnh tiếng Việt của Cái Bang Channel. Trang dùng HTML, CSS, JavaScript và phông chữ cục bộ. Không cần biên dịch.

## Chạy thử

Trong thư mục này, chạy `python3 -m http.server 8080` rồi mở [trang chủ](http://localhost:8080/).

## Chỉnh sửa

- `index.html` chứa trang chủ và các hồi chuyện ảnh.
- `journal.js` chứa danh sách ảnh, chú thích và các bộ ảnh. Tệp ảnh nằm trong `photos/`.
- `so-tay.html` là sổ tay thương hiệu.
- `gop-chuyen.html` và `gop-chuyen.js` cho khách ghép ảnh và lời kể thành bưu thiếp ngay trên thiết bị. Khách tự gửi ảnh qua ứng dụng chia sẻ hoặc Messenger. Trang không tự lưu bài gửi.
- `drive.js` chỉ gọi Google Drive ở đúng địa chỉ ChatGPT Sites đã khai báo. Trên GitHub Pages, khách chọn ảnh từ máy hoặc mở [trang Sites](https://cai-bang-channel.c-i-bang-h-i-4784.chatgpt.site/gop-chuyen.html#drive) để kết nối Drive của mình. Nếu đổi tên miền Sites, cập nhật địa chỉ trong cả `drive.js` và `gop-chuyen.html`. Không đưa khóa hay thông tin đăng nhập vào mã nguồn.

## Xuất bản

GitHub Pages dùng nhánh `main` và thư mục `/ (root)`. Tệp `.nojekyll` cho phép phục vụ các tệp tĩnh trực tiếp. Bản GitHub Pages và bản ChatGPT Sites được triển khai riêng.

Giấy phép phông chữ nằm trong hai tệp OFL. Ảnh và hình minh họa thuộc nội dung của kênh.
