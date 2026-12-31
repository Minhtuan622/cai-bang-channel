# Hợp đồng phối cảnh góc nhìn thứ nhất (đã tích hợp bản thử, chưa xuất bản)

Tất cả vị trí chuẩn hóa theo chiều ngang/dọc của **ảnh nguyên khung**. Hai ảnh ngày/đêm của từng trò phải trùng vị trí vật thể, cùng tỉ lệ, không bị cắt ngẫu nhiên khi đổi kích cỡ màn hình. Đã tích hợp 12 cảnh POV thật riêng từng trò (và `.night`), `--pov-fit:100% 100%`. Dùng `assets/img/san/pov/<tro>-ngay.webp` và `<tro>-dem.webp`; SHA-256, kích thước và dung lượng được ghi trong `docs/pov-art-manifest.tsv`. Giữ nguyên ảnh sân cũ.

| Trò | Tỉ lệ | Mép xa (trái → phải) | Mép gần (trái → phải) |
|---|---|---|---|
| Cờ tướng | 4:5 (1120×1400) | (.13,.30) → (.87,.30) | (.03,.90) → (.97,.90) |
| Cờ gánh | 9:7 (1422×1106) | (.18,.39) → (.82,.39) | (.06,.89) → (.94,.89) |
| Ô ăn quan | 9:7 (1422×1106) | (.16,.50) → (.84,.50) | (.06,.82) → (.94,.82) |
| Bầu cua | 9:7 (1422×1106) | (.20,.44) → (.80,.44) | (.06,.83) → (.94,.83) |
| Ném còn | 900:580 (1530×986) | SVG hiện hành giữ nguyên | SVG hiện hành giữ nguyên |
| Đánh đáo | 900:580 (1530×986) | SVG hiện hành giữ nguyên | SVG hiện hành giữ nguyên |

Ảnh ngồi: góc thấp ở tầm mắt người đang ngồi, có cảnh xa và mặt gỗ/đá/đất/chiếu liền mạch ở phía gần. Hai cổ tay/bàn tay thật ở mép dưới hai bên, **không lấn vùng hình thang** (với cờ tướng ưu tiên y≥.90). Không vẽ đường bàn cờ, nút, quân cờ, hột, mặt hình hay xúc xắc: phần tương tác HTML được chiếu lên mặt phẳng thực, dùng đúng vị trí trên. Các nét hiện hành chỉ do DOM/SVG vẽ.

Ảnh đứng: tầm mắt người đứng, mặt đất liên tục về chân người chơi, chân trời khoảng y=150–210 trong khung 900×580; giữ vùng thoáng x=50–850, y=0–542. Ném còn: tâm vòng thay đổi x=255–645, y=124–264, bán kính 68; cột/vòng/quả còn là SVG, quả bắt đầu x=450,y=490. Đánh đáo: đường giới hạn y=448, xu thật là SVG, vật bắt đầu x=450,y=510. Không vẽ vòng/cột/xu/đường/vật giả vào ảnh. Hai bàn tay ở các góc dưới y≥548, x≤180 hoặc x≥720; tránh đường bay và vị trí ngắm. Giữ SVG là phần tử con đầu tiên của vùng chơi để giữ nguyên ánh xạ con trỏ.

Lớp điều khiển không phủ vùng chơi. Nền ngoại vi giảm chi tiết bằng chuyển sắc trung tính theo ngày/đêm; không lặp hoặc phóng ảnh sân thành tranh thứ hai. Ảnh chính có mặt nạ hòa mép chỉ 1.5–2%, không che bất kỳ nút hoặc quân nào. Kiểm tra ảnh thực tế trước khi duyệt mỹ thuật; không giả định chuyển sắc đã đủ liền mạch. Hợp đồng ảnh giữ nguyên giữa máy tính và điện thoại; các mục bàn cờ vẫn là nút gốc và vẫn điều khiển được bằng bàn phím theo cơ chế cũ. Cờ tướng 4:5 để tránh bóp dọc 10 hàng: bàn cao hơn đúng khoảng gỗ trống, tại 390px hàng xa xấp xỉ 23.5px; tại 320px xấp xỉ 19.3px. Cờ gánh kéo mép gần tới y=.89 trước cổ tay (y≈.92). Bầu cua lùi mép xa vào 4% mỗi bên để tránh viền chiếu. Tối đa 980px điều khiển nằm dưới sân thay vì ép bảng chơi hẹp. Cần kiểm tra khả năng chạm thực tế trước khi phát hành; số lý thuyết không phải chứng nhận tiếp cận.

Phép chiếu CSS dùng góc 45°, tâm tại chính giữa mép xa. Nếu W là chiều rộng khung, H chiều cao, F/N là độ rộng xa/gần chuẩn hóa, và dy là chênh tọa độ dọc, thì r=F/N, chiều cao bàn phẳng trước chiếu = dy×H×r/cos(45°), khoảng phối cảnh = dy×H×r×tan(45°)/(1−r). Các hằng số cqw ghi trong CSS từ công thức trên. Browser test cần xác nhận thực tế mọi đích bấm không bị che, hai đầu ảnh đúng, chuột/chạm ánh xạ đúng SVG, chơi/đổi lượt và tải ván đã lưu được, cả ngày và đêm, trên các kích cỡ 1366/768/390/320.
