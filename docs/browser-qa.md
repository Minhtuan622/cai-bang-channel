# Kiểm tra PR Hội làng (trước khi xuất bản)
Workflow `kiem-tra-pr.yml` chỉ chạy trên pull request hướng main, kể cả Draft. Không sửa workflow đăng trang hoặc đồng bộ; không cần bí mật, quyền ghi kho mã, Pages, tài khoản hoặc dữ liệu thật. Mọi lần chơi trong trình duyệt riêng của runner, phục vụ trang tĩnh _site từ 127.0.0.1. Yêu cầu ngoài nguồn gốc này bị chặn; công cụ trình duyệt được cài bằng đường chính thức trên runner CI, không tải trình duyệt ở môi trường QA hiện tại.

Ba kết quả tách biệt:
- Kiểm tra mã/trang tĩnh: Python, các tập kiểm thử Node (sáu nhóm cũ và Xưởng diều), dựng trang, liên kết ngoại tuyến và phiên bản tài nguyên.
- Hành trình trình duyệt: 18 lần chơi chính (6 trò × 1280×900/768×1024/390×844) và 6 lần kiểm tra điện thoại 320×740, chế độ ngày→đêm, bảng chơi thật, bàn tay/con trỏ mô phỏng trên màn hình nhỏ, bàn phím mở/đóng hộp thoại, lưu rồi tiếp tục từ bản đồ, tải lại trang, hoàn thành ván bằng nước đi thật, xác nhận dấu triện từ 0/6 thành 1/6 đúng một lần. Cố định giờ Việt Nam 15:05 (giữ bộ hẹn giờ hoạt động), kiểm tra cảnh chiều và chế độ đêm do người dùng chọn. Báo cáo chiều rộng/cao hình chiếu, khoảng cách tâm, số tâm đang thấy và nhận trúng đích (đặc biệt 320/390px); đây là số đo chẩn đoán, không phải chứng nhận WCAG hay thiết bị vật lý. Các ván cờ dùng luật lặp thế ba lần từ khai cuộc; ô ăn quan có chuỗi bốn nước hợp lệ; bầu cua dùng một điểm ảo trong môi trường kiểm thử, không tiền thật hoặc phần thưởng. Không đưa trạng thái ván vào kho lưu bằng trình kiểm thử.
- Điều kiện tài nguyên POV: cả 12 ảnh WebP ngày/đêm phải có mặt, khung và SHA-256 đúng manifest đã duyệt tài nguyên; thiếu hoặc sai ảnh làm bước này và hành trình sáu trò thất bại rõ ràng. Trình duyệt phải kiểm tra ảnh thực được áp dụng và giải mã, tỉ lệ khung và vị trí bảng trong ảnh theo hợp đồng, cùng kích thước khi đổi ngày/đêm. Đủ tài nguyên hoặc kiểm thử xanh **không đồng nghĩa** đã duyệt chất lượng minh họa, hình bàn tay, vị trí bảng, biên ảnh, độ tương phản hay khả năng sử dụng trên thiết bị vật lý. Kiểm tra ảnh chụp thực tế và xác nhận với chủ kênh trước khi đưa lên main.

Chạy trên máy có trình duyệt Playwright 1.66.0 đã được cài hợp lệ:
```sh
python3 -B tools/dung_trang.py
python3 -B -m http.server 8787 --bind 127.0.0.1 -d _site
# Terminal khác
BASE_URL=http://127.0.0.1:8787 PLAYWRIGHT_MODULE=/path/to/playwright node tools/browser-qa/journeys.mjs
BASE_URL=http://127.0.0.1:8787 PLAYWRIGHT_MODULE=/path/to/playwright node tools/browser-qa/kite-journeys.mjs
BASE_URL=http://127.0.0.1:8787 PLAYWRIGHT_MODULE=/path/to/playwright node tools/browser-qa/editorial-journeys.mjs
node tools/browser-qa/art-assets.mjs --require-art
```
Khi chạy CI thật, báo cáo JSON và ảnh ngày/đêm/dấu triện hoặc ảnh lỗi, kèm ảnh bố cục thật cả sân và điều khiển (1280/768/390) và lối đọc bốn khổ màn hình, chỉ được lưu trong artifact `hoi-lang-browser-qa`, tối đa 3 ngày. Không tự động đưa ảnh lên trang web. Đọc số liệu thành công/thất bại và giá trị `artAssetPrerequisite` trong báo cáo thật trước khi báo tiến độ. Workflow không thay đổi việc đăng trang main.

Xưởng diều có hành trình riêng (1280/768/390), nhập và lưu mẫu, tải lại chính xác, điều khiển bằng phím/chạm, hạ và thả lại đúng mẫu, xác nhận dữ liệu sáu trò/dấu triện vẫn nguyên. Dữ liệu hỏng phải được giữ nguyên thay vì bị ghi đè; khách vẫn thả được diều chưa lưu. Một hành trình chuyển động thường lấy mẫu các tư thế SVG qua nhiều khung hình sau lệnh nhả/kéo và kiểm tra tạm dừng/tiếp tục và xác nhận dừng sau khi về xưởng; đây là chẩn đoán chuyển động trình duyệt, không phải bằng chứng vật lý. Bốn tình huống kho lưu sai dạng, giá trị sai, bị khóa đọc và bị khóa ghi cũng được kiểm tra trên hồ sơ trình duyệt giả lập riêng. Workflow lưu báo cáo/ảnh Xưởng diều cùng artifact kiểm thử, không đưa lên trang web.

Kiểm thử chia sẻ/phối diều: ba cặp hồ sơ trình duyệt độc lập truyền đúng mã CD1 chỉ chứa năm thuộc tính thiết kế, chép mã chỉ khi bấm nút; người nhận xem, thả thử, từ chối/quay lại bản phối, rồi lưu mẫu riêng. Dữ liệu người gửi, bản đang sửa của người nhận và sáu trò cũ được kiểm tra không đổi. Không gửi mã ra ngoài máy kiểm thử.

Kiểm thử bưu thiếp diều: một trường hợp tải xuống ở điện thoại giả lập, mở bảng chia sẻ không tự tải, người dùng bấm tải PNG rồi đọc chữ ký tệp/kích thước 1200×800; ép chuyển đổi PNG thất bại để kiểm tra tệp SVG dự phòng có đúng mã CD1, không chứa tên/mã lưu riêng, dữ liệu diều và sáu trò không đổi. Dùng mẫu giả lập, không gửi/chia sẻ tệp ra ngoài trình kiểm thử.

Trong luồng gửi mẫu desktop, tải PNG có tên đúng mã vừa chép rồi chuyển cùng mã vào hồ sơ nhận; thử một lỗi chữ số hợp lệ định dạng trước khi nhập đúng. Kiểm tra phản hồi dây trong hành trình chuyển động thường: thanh mục tiêu có aria-valuetext, trạng thái/lực tương đối có chữ và meter, tạm dừng rồi đổi hướng/độ dài mục tiêu không đổi dây/gió thực cho tới khi tiếp tục; hạ diều xóa lực và ẩn dây. Đây là đề xuất kiểm thử chưa chạy trình duyệt.

Lối đọc chính: bốn khổ màn hình 1280/768/390/320, kiểm tra Tổng đàn hiển thị ngày thật và lịch dự kiến, đọc tiếp từ bản lưu giả lập và cập nhật qua hai tab, đi từ Chuyện giang hồ đến Tủ du ký rồi ký sự/video thật, album ảnh giữ 6 thumbnail ban đầu, đối chiếu chú thích/ngày/thiết bị và liên kết đúng ảnh, trường thiếu không tự đoán. Hội quán đi thẳng tới Góp chuyện, soạn lời nhắn thử ẩn danh, lưu/bỏ bản thảo cục bộ, mặc định riêng tư, chép lời xin hỏi lại trước công bố rồi tải lại để xác minh không lưu lựa chọn công bố. Chọn PNG giả lập nhỏ và kiểm tra chép lời bưu thiếp riêng tư. Mọi truy cập mạng ngoài loopback bị chặn, clipboard chỉ lưu bản thử trong cửa sổ; không gửi gì đến người thật. Có ảnh/artifact cục bộ của giao diện và kết quả JSON riêng; không phải duyệt mỹ thuật và chưa thực thi trình duyệt.
