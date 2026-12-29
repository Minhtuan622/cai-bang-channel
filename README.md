# Cái Bang Channel

Website tĩnh tiếng Việt của Cái Bang Channel. Trang dùng HTML, CSS, JavaScript và phông chữ cục bộ. Không cần biên dịch.

## Chạy thử

Trong thư mục này, chạy `python3 -m http.server 8080` rồi mở [trang chủ](http://localhost:8080/).

## Chỉnh sửa

- `index.html` chứa trang chủ và các hồi chuyện ảnh.
- `journal.js` chứa danh sách ảnh, chú thích và các bộ ảnh. Tệp ảnh nằm trong `photos/`.
- `so-tay.html` là sổ tay thương hiệu.
- `gop-chuyen.html` và `gop-chuyen.js` cho khách ghép ảnh và lời kể thành bưu thiếp ngay trên thiết bị. Khách tự gửi ảnh qua ứng dụng chia sẻ hoặc Messenger. Trang không tự lưu bài gửi.
- Khách có thể chọn ảnh từ máy hoặc từ Google Drive nếu ứng dụng Drive đã tích hợp với trình chọn tệp của thiết bị. Trang không kết nối trực tiếp với tài khoản Drive và không cần khóa API.

## Xuất bản

[Trang công khai](https://minhtuan622.github.io/cai-bang-channel/) trên GitHub Pages dùng nhánh `main` và thư mục `/ (root)`. Tệp `.nojekyll` cho phép phục vụ các tệp tĩnh trực tiếp. Bản GitHub Pages và bản ChatGPT Sites được triển khai riêng.

Giấy phép phông chữ nằm trong hai tệp OFL. Ảnh và hình minh họa thuộc nội dung của kênh.
