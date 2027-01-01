# Cái Bang Channel

Website tĩnh tiếng Việt của Cái Bang Channel. Trang dùng HTML, CSS, JavaScript và phông chữ cục bộ. Không cần biên dịch.

## Cấu trúc thư mục

| Chỗ | Chứa gì |
| --- | --- |
| `pages/chinh/`, `chuyen-giang-ho/`, `ve-kenh/`, `hoi-quan/`, `goc-vui/`, `quan-tri/` | Các trang, chia theo nhóm trên menu |
| `pages/goc/` | `sw.js`, `manifest.webmanifest`, `sitemap.xml`, tệp xác minh Google |
| `assets/` | CSS, mã, ảnh, phông, thư viện, bộ nhận diện |
| `data/` | `content.json`, `youtube.json`, `thong-ke.json` |
| `tools/` | Công cụ Python, chạy từ thư mục gốc |

Khi đăng, mọi trang trong `pages/*/` được đưa về gốc trang web nên địa chỉ không đổi,
và liên kết trong trang viết như thể các trang nằm cạnh nhau (`thoai-ban.html`,
`assets/…`). Xem thử ở máy:

    python3 tools/dung_trang.py
    python3 -m http.server -d _site

Trang chia sẻ `chuyen/`, `feed.xml` và phần video trong sitemap được tạo lúc dựng,
không còn lưu trong kho. GitHub Pages phải chọn nguồn **GitHub Actions**
(Settings → Pages → Build and deployment → Source).

## Chạy thử

Trong thư mục này, chạy `python3 -m http.server 8080` rồi mở [trang chủ](http://localhost:8080/).

## Chỉnh sửa

- `index.html` là Tổng đàn, có nút Mở tay nải và lối vào các trang chính.
- `chuyen-giang-ho.html` chứa ba hồi chuyện ảnh và lối vào Thoại bản, Giang hồ ký sự, Về quê ăn Tết.
- Video khai báo trong `data/content.json` với `type` là `video`. Video có ngày mới nhất tự hiện ở Tổng đàn. Ảnh bìa đặt tại `assets/img/small/video/<mã video>.webp`; nếu chưa có, trang lấy ảnh từ YouTube.
- `assets/img/small/chia-se.jpg` là ảnh xem trước khi chia sẻ liên kết lên Facebook hay Messenger.
- `ve-cai-bang.html` giới thiệu kênh và chuyện sau ống kính.
- `nhat-ky-anh.html` hiển thị bộ lọc và thư viện ảnh.
- `hoi-quan.html` chứa các liên kết cộng đồng và lối vào trang góp chuyện.
- `journal.js` chứa danh sách ảnh, chú thích và các bộ ảnh. Tệp ảnh nằm trong `assets/img/photos/`.
- Ảnh tải lên ở Tổng quản đường tự thu nhỏ (cạnh dài tối đa 1600, khoảng 250 KB) và được đăng thành tệp riêng trong `assets/img/tai-len/`; `content.json` chỉ giữ đường dẫn. Gỡ mục thì ảnh không còn dùng cũng được xóa. Nếu ảnh có GPS, trang soạn điền sẵn tọa độ (làm tròn khoảng 1 km) hoặc chọn địa điểm trong vòng 10 km; ảnh đăng lên không kèm GPS.
- `so-tay.html` là sổ tay thương hiệu.
- `gop-chuyen.html` và `gop-chuyen.js` cho khách ghép ảnh và lời kể thành bưu thiếp ngay trên thiết bị. Khách tự gửi ảnh qua ứng dụng chia sẻ hoặc Messenger. Trang không tự lưu bài gửi.
- Khách có thể chọn ảnh từ máy hoặc từ Google Drive nếu ứng dụng Drive đã tích hợp với trình chọn tệp của thiết bị. Trang không kết nối trực tiếp với tài khoản Drive và không cần khóa API.

## Trang chia sẻ và Về quê ăn Tết

`python3 tools/dung_trang.py` tạo trang riêng trong `chuyen/` cho từng ký sự và video, có ảnh và tiêu đề đúng khi gửi lên Facebook, đồng thời cập nhật `sitemap.xml`. Đừng sửa tay trong `chuyen/`. Khi `data/content.json` trên `main` đổi, GitHub Actions tự chạy lệnh này rồi yêu cầu GitHub Pages dựng lại. Ảnh bìa video nên có thêm bản `assets/img/small/video/<mã video>.jpg` để chia sẻ.

`ve-que.html` hiện các video và ký sự có đánh dấu "Về quê ăn Tết" trong Tổng quản đường.

## Trò đua kỷ lục ở Hội làng

`nhay-sap.html`, `danh-du.html` và `rong-ran.html` dùng chung khung `assets/js/tro-nhanh.js` (màn bắt đầu, huy chương, thử thách hôm nay, tạm nghỉ) và `assets/css/tro-nhanh.css`. Luật của mỗi trò nằm trong tệp cùng tên trong `assets/js/`, có kiểm tra ở `tools/test_tro_nhanh.mjs`. Kỷ lục chỉ lưu trên thiết bị người chơi.

## Mỗi tính năng một trang

`hoi-quan.html` và `chuyen-giang-ho.html` là trang dẫn lối. Từng tính năng nằm ở trang riêng: `xin-que`, `danh-thiep`, `thanh-tuu`, `cao-thi`, `thoai-ban`, `ky-su`. Khi thêm tính năng, tạo trang mới, thêm vào `sync_menu.py`, thẻ lối vào ở trang dẫn, `lu-khach.js` và `sitemap.xml`. `redirects.js` chuyển các liên kết dạng `#` cũ sang trang mới.

`tim-kiem.html` tìm trong video và ký sự của `data/content.json`, không phân biệt dấu. Nút kính lúp trên thanh đầu trang dẫn tới đó.

`goc-vui.html` gom các phần bên lề: xin quẻ, danh thiếp, bí cảnh (mở bằng `?bi-canh`), tửu quán, dịch trạm, thành tựu, dấu chân, khách điếm, góp chuyện, bằng hữu. Menu và trang chính chỉ dẫn tới nội dung của kênh.

Tổng đàn hiện cáo thị mới nhất và lịch hẹn gần nhất chưa qua. Mục đặt "Hiện ở Tổng đàn?" là Không thì chỉ nằm ở Bảng cáo thị. Không có gì để hiện thì khối này ẩn.

## Quản lý menu

Sửa các nhóm liên kết và tên tranh trong `groups` ở `tools/sync_menu.py`. Hàm `navigation` tạo hai nút Giang hồ và Hành trang khi chạy `python3 -B tools/dung_trang.py`, kể cả ở trang 404 và bài trong `chuyen/`. Mỗi trang nguồn cần đúng một `<header class="wrap"></header>`. Chỉnh giao diện ở `assets/css/dieu-huong.css`, thao tác mở và đóng ở `assets/js/menu.js`.

Chỉ chạy `python3 tools/sync_menu.py` khi cần đồng bộ mẫu chân trang. Tệp `redirects.js` chuyển các liên kết có dấu # của trang cũ sang địa chỉ mới.

## Tìm kiếm và trang lạc đường

Khi thêm trang mới, thêm địa chỉ vào `sitemap.xml` và thẻ `canonical` vào trang đó. `404.html` hiện khi khách vào địa chỉ không có; mọi đường dẫn trong tệp này bắt đầu bằng `/cai-bang-channel/`.

## Xuất bản

[Trang công khai](https://minhtuan622.github.io/cai-bang-channel/) trên GitHub Pages dùng nhánh `main` và thư mục `/ (root)`. Tệp `.nojekyll` cho phép phục vụ các tệp tĩnh trực tiếp. Chỉ cập nhật GitHub Pages.

Giấy phép phông chữ nằm trong hai tệp OFL. Ảnh và hình minh họa thuộc nội dung của kênh.

## Tổng quản đường

Mở [Tổng quản đường](https://minhtuan622.github.io/cai-bang-channel/quan-tri.html) để soạn bài, chọn ảnh, nhập thông số máy, thêm liên kết YouTube, thêm địa điểm hoặc quản lý nội dung Hội quán. Không cần chỉnh HTML.

1. Chọn **Soạn nháp trên máy** để viết trước hoặc kết nối GitHub bằng fine-grained token ngắn hạn cho riêng kho `Minhtuan622/cai-bang-channel` với quyền **Contents → Read and write**. Mã này có thể sửa cả kho. Chỉ nhập trên trang quản trị chính chủ, không gửi qua chat hay lưu trong mã nguồn. Trang dùng mã trong bộ nhớ tab và gửi trực tiếp tới API GitHub. Đăng xuất hoặc tải lại trang để ngắt kết nối.
2. Chọn **+ Đăng cáo thị** hoặc **+ Thêm mục**, nhập nội dung rồi **Lưu vào bản nháp**. Với video YouTube, chọn Thoại bản, nhập ngày đăng và đánh dấu Đại hội Rubik hoặc Về quê ăn Tết khi phù hợp.
3. Kiểm tra **tất cả** thay đổi trong phần Xuất bản. Chỉ đưa lên nội dung đã được phép chia sẻ. Bấm Xuất bản và xác nhận để cập nhật `data/content.json` trên `main`. GitHub kiểm tra quyền ghi, GitHub Pages và quy trình tạo trang chia sẻ chạy sau khi tệp thay đổi.
4. Nháp được lưu trên trình duyệt. Nếu GitHub vừa có bản khác, dùng **Sao lưu và đăng thủ công** để tải nháp dự phòng, sau đó bỏ nháp, kết nối lại và nhập những thay đổi cần giữ. Tránh thay thế toàn bộ dữ liệu mới bằng bản cũ.

Giao diện quản trị là trang tĩnh công khai. Người có quyền đọc chỉ có thể soạn nháp trên thiết bị của họ. Ảnh mới được thu nhỏ và nhúng trong data/content.json, nên giữ tệp gọn. Tệp này được tải trên các trang của kênh. 28 ảnh ban đầu và lời kể nằm trong journal.js, các mục thêm bằng trình biên tập nằm trong data/content.json.

Bản đồ sử dụng đường bờ biển Natural Earth 1:50m (public domain). Ghim hiển thị cụm ảnh, được dịch nhẹ để dễ chọn. Ảnh không có đủ tọa độ không được tự gán địa điểm. Ngày trong album là ngày chụp.

## Thư viện giao diện

- `channel.css` dùng một phần biến CSS của Open Props 1.7.16 và các biểu tượng SVG từ Lucide Static 0.468.0. Các biểu tượng dùng màu chữ hiện tại cho cả hai giao diện.
- Chỉ Tổng quản đường tải `assets/vendor/fuse.basic.min.js` (Fuse.js 7.1.0). Tìm kiếm ưu tiên tiêu đề có chứa từ khóa, sau đó mới liệt kê kết quả gần đúng. Nếu thiếu thư viện, tìm theo chuỗi không dấu vẫn hoạt động.
- Các giấy phép nằm trong `assets/vendor/`. Không cần cài npm hay kết nối CDN để chạy trang.

## Tranh Tổng đàn

- Trong Bài trí, chọn thời tiết riêng cho ngày và đêm. Tự động dùng Open-Meteo tại Bình Long, lưu 30 phút. Chế độ tiết kiệm và khi mất kết nối dùng mùa và giờ Việt Nam. Tháng 2–4 là xuân, 5–7 là hạ, 8–10 là thu, 11–1 là đông. Có thể tắt cây cỏ riêng.
- `le-hoi.js` dùng giờ Việt Nam. Bảng ngày dương tương ứng bảy dịp âm lịch từ 2025 đến 2099 được tính ngoại tuyến bằng `getSolarDate` của `@dqcai/vn-lunar` 1.0.1 (mùng 1 tháng Giêng, 10/3, 5/5, 15/8, 15/1, 15/4 và 15/7). Mỗi dòng gồm bảy cặp tháng và ngày dạng MMDD.
- Trang trí Tết từ 5 ngày trước mùng 1 đến hết mùng 7, Trung thu từ 13 đến 15 tháng 8 âm lịch, Tết Dương lịch từ 31/12 đến hết 1/1. Giáng sinh hiện ngày 24 và 25/12. Khi trùng dịp, ưu tiên mùng 1 Tết và Giỗ Tổ, sau đó là ngày lễ dương lịch, ngày âm lịch và các ngày trang trí lân cận.
- Vào Hội quán → [Bài trí](cai-dat.html) → **Trang trí lễ hội** để xem thử một trong 27 dịp, tắt hoặc trở về lịch Việt Nam. Tổng đàn có thêm nút đèn lồng. Chế độ xem thử giữ trong tab hiện tại. Để chia sẻ, thêm `?le=teachers`, `?le=sep`, `?le=children`, `?le=christmas` hoặc mã trong `holidays` vào liên kết. Tùy chọn tắt được lưu trên thiết bị.
- Nét vẽ nằm trong `assets/img/muc/`. Trong `assets/js/le-hoi.js`, chỉnh `spots` và `framing` cho từng cảnh, `motif` và `second` cho từng dịp. Ảnh nhật ký giữ nguyên. Các SVG cũ trong `holiday/` được giữ làm tư liệu.
- Khi tạo trang mới, thêm `le-hoi.js` với thuộc tính defer sau `menu.js` (sau `weather.js` ở Tổng đàn). Trang trong `chuyen/` nhận script từ `tao_trang.py`.

### Giờ Việt Nam, dấu chân và âm cảnh

- `lu-khach.js` tính giờ theo UTC+7, giờ Tý từ 23 giờ đến trước 1 giờ. Bảng tháng âm Việt Nam từ 11/01/2024 đến hết năm 2100 dùng dữ liệu @dqcai/vn-lunar 1.0.1. Tranh ở Tổng đàn và Bài trí mô phỏng tuần trăng theo ngày âm, quy ước mùng 1 trăng mới và ngày 15 trăng tròn.
- `cb-footsteps` ghi các ngày và mục đã ghé trong localStorage, gộp các bài viết vào Chuyện giang hồ. Có thể xem tại Hội quán → Dấu chân lữ khách.
- Bài trí → Âm cảnh dùng Web Audio để tạo tiếng thiên nhiên. Mặc định tắt. Nếu trình duyệt chặn tự phát khi chuyển trang, bấm Phát âm cảnh. Khôi phục mặc định không xóa dấu chân.
- `truc-lam.js` dựng rừng trúc sáng và tối cho 404.html. Các đường dẫn trang lỗi luôn bắt đầu bằng /cai-bang-channel/.

### Tửu quán và Dịch trạm

- Sửa truyện trong `stories`, lời nhắn ngẫu nhiên trong `sips` ở `tuu-quan.js`. Nút Nghe kể dùng giọng tiếng Việt có sẵn qua Web Speech API. Tiếng mưa chỉ áp dụng trong quán và không đổi âm cảnh đã lưu.
- `dich-tram.js` lưu từng thư trong localStorage với tiền tố `cb-envelope-`. Hẹn giờ theo ngày tại Việt Nam (UTC+7). Niêm phong là hiệu ứng và giới hạn mở trong giao diện. Thư không được mã hóa, không gửi lên máy chủ, không đồng bộ hay sao lưu.
- `menu.js` kiểm tra ngày hẹn khi tải trang, quay lại tab hoặc qua nửa đêm. Chuông Phi thư hiển thị số thư đã đến hạn chưa mở. Nếu tắt thông báo nổi, vẫn có thể mở chuông hoặc vào Dịch trạm → Hòm thư.

### Tự động hóa nội dung

- GitHub Actions → **Đồng bộ YouTube** chạy ở phút 23 mỗi 6 giờ theo UTC, có thể chạy sớm bằng Run workflow. GitHub có thể xếp hàng trễ hoặc tạm ngưng lịch sau 60 ngày kho công khai không hoạt động.
- RSS của @caibangvlog thường chỉ có 15 video gần nhất. Mỗi lần chạy, chương trình còn đối chiếu danh sách tải lên công khai của kênh qua yt-dlp (chỉ đọc thông tin, không tải video). Danh sách này được đọc qua nhiều trang khi cần.
- Video cũ chưa xác nhận được ngày phát hành sẽ được thử lại lần sau. Nếu không truy cập được danh sách, chương trình vẫn nhập RSS và ghi cảnh báo trong GitHub Actions. Những mã từng thấy được lưu trong data/youtube.json để tránh nhập lại video đã gỡ. Dùng Tổng quản đường để chỉnh sửa hoặc gỡ bài trên web.
- Tên và mô tả ngắn, ngày đăng theo giờ Việt Nam, nhóm nội dung theo từ khóa, ảnh bìa và trang chia sẻ được lấy hoặc tạo khi nhập. Không ghi đè bản đã sửa. Bộ lọc Shorts nhận diện thẻ #shorts trong tiêu đề.
- **Cùng câu chuyện** trong trang quản trị ghép video, ký sự và ảnh có cùng tên nhóm. Ký sự dùng đúng đường dẫn của video cũng được liên kết. Các ảnh có sẵn trong Nhật ký có thể chọn làm ảnh ký sự. Một số giải có tên rõ trong tiêu đề sẽ được nhóm tự động.
- **Bang sử** gom video và ký sự có ngày theo năm. Lời dẫn cột mốc là tùy chọn. **Quần hùng** dùng loại nội dung thành viên, cho phép sửa tên, danh xưng, lời chào và ảnh.
- **Tàng thư các** dùng logo chính thức và gói assets/brand/cai-bang.zip. Khi thay tài nguyên gốc, cập nhật cả tệp ZIP.
- feed.xml gồm tối đa 50 bài và video mới nhất. tao_trang.py tạo lại feed, trang chia sẻ và sitemap. Kiểm tra bằng python3 -B -m unittest discover -s tools.

### Video và Bang sử

- GitHub Actions cập nhật số liệu công khai trong `data/thong-ke.json` mỗi 6 giờ. Khi thiếu thời lượng, trang bỏ trống thông tin đó. Có thể chạy thủ công quy trình trong `.github/workflows/youtube.yml`.
- Trong [Quản trị](quan-tri.html), xem tổng quan và các mục cần kiểm tra sau khi mở bản thảo. Chọn loại mốc Bang sử để thêm sự kiện độc lập. Nút **Xem trước** không lưu hoặc xuất bản.
- Trình phát chỉ kết nối YouTube khi khách bấm xem. Tiến độ lưu trong trình duyệt theo từng video với tiền tố `cb-watch-`. Liên kết chia sẻ mở YouTube ở giây đã chọn.
- Sau khi đổi menu hoặc mẫu bài, chạy `python3 tools/sync_menu.py` và `python3 tools/dung_trang.py`. Ảnh chia sẻ của các trang chính nằm trong `assets/img/small/share/`.

## Cái hồn của trang

`hon.js` và `hon.css` lo tranh Tổng đàn đổi theo bốn buổi, mây, nước, đèn lồng, lời đề từ và dấu mộc. Lời đề từ là loại nội dung "Lời đề từ" trong Tổng quản đường, chỉ nhập câu anh em đã nói thật; chưa có câu nào thì khối này ẩn. Bài trí cho tắt chuyển động và bật tiết kiệm dữ liệu.

`xem-lai.js` thêm "Xem tiếp hành trình" (tiến độ lưu trên máy khách) và "Giang hồ năm ấy" (video, ảnh, ký sự cách hôm nay không quá ba ngày ở các năm trước) lên Tổng đàn. Chọn "Địa điểm trên bản đồ" cho video, ký sự, ảnh để chúng hiện ở ghim tương ứng. Loại "Chuyện sau ống kính" hiện ở trang Hậu trường.

## Tự động và quản trị thêm

- Đồng bộ YouTube tự thêm cáo thị "Video mới" cho video đăng trong ba ngày gần nhất, và ghi số liệu mỗi ngày vào `history` của `data/thong-ke.json`. Tổng quản đường so với một tuần và một tháng trước.
- `python3 tools/kiem_tra.py` tìm liên kết hỏng, ảnh thiếu hoặc lỗi. GitHub Actions chạy mỗi thứ Hai và sau mỗi lần đẩy (lần đẩy chỉ kiểm tra trong kho). Khi lỗi, GitHub gửi thư cho chủ kho.
- `anh-quang-ba.html` vẽ ảnh đăng Facebook theo bộ nhận diện, mở từ Tổng quản đường.

## Cài lên điện thoại

`manifest.webmanifest`, `sw.js` và các ảnh `assets/img/small/app-*.png` cho phép thêm trang vào màn hình chính (Chrome: menu → Bài trí ứng dụng; Safari: Chia sẻ → Thêm vào MH chính). `sw.js` luôn ưu tiên bản trên mạng, chỉ dùng bản đã lưu khi mất mạng. `theme.js` gắn các thẻ này cho mọi trang.

## Tên miền riêng (chưa bật)

Chỉ làm sau khi đã mua tên miền, ví dụ `caibangchannel.vn`.

1. Trong GitHub → Settings (tài khoản) → Pages, bấm Add a domain và thêm bản ghi TXT theo hướng dẫn để xác minh.
2. Tại nơi bán tên miền, tạo bốn bản ghi A cho `@`: `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`. Tạo CNAME `www` trỏ tới `minhtuan622.github.io`.
3. Trong kho → Settings → Pages, nhập tên miền ở Custom domain rồi bật Enforce HTTPS khi ô này sáng.
4. Đổi mọi địa chỉ `https://minhtuan622.github.io/cai-bang-channel/` và đường dẫn `/cai-bang-channel/` (trang 404, `sitemap.xml`, `tao_trang.py`, `kiem_tra.py`) sang tên miền mới, chạy lại `tao_trang.py`, rồi khai báo lại trong Google Search Console.

### Bang sử và Tủ du ký

Mỗi lần dựng trang, `tools/du_ky.py` đọc nội dung, album địa danh và ngày chụp trong nhật ký. Trang `bang-su.html?nam=2023` mở một năm cụ thể. Chỉ tư liệu có ngày mới vào sổ.
Trong quản trị, điền cùng tên ở ô **Tủ du ký** để gom bài, ảnh và video. Nội dung chung mã YouTube cũng đi cùng nhau. Các địa danh có ít nhất hai tư liệu được gom riêng, có thể trải qua nhiều năm. Mở `chuyen/du-ky.html` để xem các cuốn sau khi dựng.

### Nét vẽ giao diện

`assets/css/net-ve.css` nạp sau các kiểu dùng chung. Hình nền giấy, nhân vật, vật dụng và phong cảnh nhỏ dùng WebP trong `assets/img/muc/`. Chân dung minh họa gắn theo mã thành viên, ảnh do ban biên tập cung cấp được ưu tiên. Dùng lại biến `--canh`, `--air` và `--fest-mark` của lịch và thời tiết để tránh tạo lịch riêng cho từng trang.

`tools/dung_trang.py` tự chèn `net-chung.css` trước thẻ `</head>` trên mọi trang, kể cả trong `chuyen/`. Chỉnh tệp nguồn trong `assets/css/` rồi chạy `python3 -B tools/dung_trang.py`. Không cần thêm link thủ công.

- `thanh-cuon.css` dùng cho cả trang, ô viết và mọi vùng cuộn ngang hoặc dọc.
- `bang.css` dùng chung cho bảng. Đặt bảng rộng trong `<div class="khung-bang" tabindex="0" role="region" aria-label="Tên bảng">` để cuộn ngang bằng cả bàn phím.
- `bieu-mau.css` quản lý ô nhập, danh sách chọn, công tắc, thanh kéo và nút chọn tệp. Gọi `fileField(input)` sau khi thêm ô chọn tệp vào biểu mẫu để hiện nhãn tiếng Việt và tên tệp dài. Hàm trả về hàm làm mới nhãn khi xóa tệp bằng mã.
- `hop-thoai.css` quản lý hộp thoại, lớp nền và nút đóng.
- `thanh-phan.css` chứa bộ lọc, mục mở rộng, trạng thái tải và nội dung trống.

 Kiểm tra cả hai giao diện, cỡ nhỏ 320 px, thao tác bàn phím và chế độ giảm chuyển động. Để thử dịp lễ có thể mở `?le=tet` trong tab riêng.
