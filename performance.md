# Kiểm thử SaintLee

## Điều kiện đo

Chromium 156 trên Linux Cloud giới hạn CPU tương đương 2 lõi. Playwright chạy headless, viewport desktop 1920 × 1080 và viewport cảm ứng 390 × 844, hệ số điểm ảnh 1. Thiết bị di động được giả lập trong Chromium. Chưa đo trên iPhone, Android thật hay Safari.

Mỗi lượt chờ 1,6 giây để trang ổn định rồi lấy khoảng cách giữa các lần gọi requestAnimationFrame trong 3,5 giây tại hero và 12 giây cuộn đều qua toàn trang. FPS tính từ số khoảng chia cho tổng thời gian. P95 là khoảng thời gian khung hình ở phân vị 95. Phép đo phản ánh nhịp callback trình duyệt, không đo thời gian GPU hay số lần màn hình vật lý làm mới. Đo riêng với lúc ghi hình.

| Màn hình | Cảnh | FPS trung bình | P95 (ms) | Khoảng trên 33,5 ms | Dài nhất (ms) |
|---|---|---:|---:|---:|---:|
| 1920 × 1080 | Hero | 34,2 | 33,4 | 4 / 119 | 116,7 |
| 1920 × 1080 | Cuộn | 49,1 | 33,4 | 14 / 589 | 116,7 |
| 390 × 844 | Hero | 59,7 | 16,7 | 0 / 209 | 33,4 |
| 390 × 844 | Cuộn | 59,8 | 16,8 | 0 / 718 | 33,4 |

Mục tiêu 60 FPS chưa đạt liên tục. Trình duyệt Cloud có những khung dài khi cuộn nhanh. Kết quả thay đổi theo tải máy và mật độ điểm ảnh. Video được ghi từ Page.startScreencast của Chrome rồi chuyển sang H.264 ở 25 FPS bằng FFmpeg. Tốc độ video không dùng làm số đo hiệu năng.

## Các bước đã kiểm tra

- Mở trang trong Chromium, dùng chuột trên desktop và gửi thao tác kéo, chạm qua Chrome DevTools Protocol trên viewport di động. Quay toàn hành trình, gồm mở dự án và thư viện sự kiện. Xem lại các khung trích theo từng giây từ cả hai tệp MP4.
- Kiểm tra trực tiếp avatar, tên SaintLee, vị trí Đà Nẵng và mốc 2021. Xác nhận các nút dự án không chồng nhau, hình tương ứng trong hộp thoại tải thành công ở cả hai kích thước kiểm tra tương tác.
- Khi bấm nút LinkedIn ở phần giới thiệu và liên hệ, tab mới yêu cầu đúng URL https://www.linkedin.com/in/saintlee0x/ trong kiểm thử chặn tại đích. Truy cập trực tiếp từ Cloud bị LinkedIn trả mã 999. Bài tổng kết Bitget được kiểm tra riêng, tiêu đề trang có tên Saint Lee.
- Kiểm tra 19 độ rộng từ 320 đến 1920 px ở cả hai ngôn ngữ. Tiêu đề không xuống dòng và trang không tràn ngang. Ngôn ngữ được giữ sau khi tải lại.
- Thử 8 nút dự án, 8 vai trò trong lịch sử, 10 ảnh trong 4 album, 7 bài viết, menu, phím Escape, bật và thu gọn video. Đối chiếu liên kết bên ngoài với bản trước. Kiểm tra URL soạn Telegram bằng đích giả lập, không gửi tin. Chưa xác minh nội dung phía sau các dịch vụ bên ngoài.
- Tắt WebGL để thử bản Canvas. Tắt JavaScript để kiểm tra truy cập phần kinh nghiệm và liên hệ. Bật giảm chuyển động để kiểm tra địa cầu ngừng tự xoay và còn điều khiển được bằng kéo. Không ghi nhận lỗi JavaScript hoặc lỗi tải tài nguyên nội bộ trong bài kiểm thử.
- axe-core không trả về vi phạm tự động ở 1280 và 360 px trong trạng thái đã thử. Chưa đánh giá thủ công với trình đọc màn hình.

## Cách tối ưu

Tính trước tọa độ của 2.987 điểm trên địa cầu và loại bỏ điểm phía sau ở mỗi góc quay. Tách nền và địa cầu ra hai canvas, giới hạn nền ở khoảng 1,024 triệu điểm ảnh và chỉ vẽ địa cầu trong vùng vuông cục bộ. Giới hạn trường hạt ở 620 điểm cho điện thoại và 1.050–1.400 cho desktop. Chỉ xét kết nối trong tập con 85 hoặc 151 điểm.

Chỉ vẽ các cảnh đang hoạt động. Dừng vòng lặp tự động khi tab bị ẩn, khi bật giảm chuyển động hoặc đã đến phần chỉ cập nhật theo cuộn. Ảnh sự kiện dùng lazy loading, ảnh lớn tải theo album, video không tải trước. Phông chữ và tài nguyên phục vụ tại chỗ. Không có yêu cầu lấy dữ liệu blockchain hay tải engine 3D qua mạng.

Sau khi quay, thu gọn vùng vẽ và giữ lại khung địa cầu nếu góc quay thay đổi dưới nửa điểm ảnh. Các số đo phía trên được lấy sau bước tối ưu này.
