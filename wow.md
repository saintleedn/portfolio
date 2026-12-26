# SaintLee — Web3 tại Việt Nam

Website tĩnh. Trong thư mục có `index.html`, chạy `python -m http.server 3000` và truy cập [localhost](http://localhost:3000/). Khi triển khai lên Vercel, dùng chính thư mục này làm thư mục gốc, không cần bước build.

## Nhận diện và cách tương tác

Logo SL đi cùng tên SaintLee. Avatar giáp đỏ là hình ảnh nhận diện xuyên suốt. Phần mở đầu giới thiệu Đà Nẵng, Việt Nam và mốc tham gia thị trường crypto từ năm 2021. Ba vai trò nghiên cứu, sáng tạo nội dung và kết nối cộng đồng xuất hiện trước hai nút điều hướng.

Phía sau avatar là địa cầu tương tác. Kéo ngang để xoay theo kinh độ, kéo dọc trên máy tính để đổi góc nhìn. Thả tay để thấy quán tính. Trên màn hình cảm ứng, vuốt dọc vẫn cuộn trang. Có thể dùng phím mũi tên khi khung nhìn có tiêu điểm hoặc nhấn nút ở góc dưới bên phải để xoay một phần tư vòng.

Địa cầu dùng 2.987 điểm lấy mẫu đất liền từ Natural Earth. Bộ dựng hình tính các tọa độ trong không gian ba chiều, quay quanh trục, lọc phần bị khuất và chiếu lên Canvas 2D. Ba điểm sáng đánh dấu Đà Nẵng, Nha Trang và TP.HCM, các địa điểm có sự kiện trong hồ sơ. Quỹ đạo quanh địa cầu là đồ họa minh họa.

## Sáu cảnh

1. **Khởi đầu, 2021.** Khi cuộn, địa cầu rời tầm nhìn và một điểm sáng mở thành mạng lưới cạnh chân dung.
2. **Khám phá.** Camera di chuyển qua mạng lưới, địa cầu xuất hiện bên cạnh các chủ đề nghiên cứu, nội dung và phát triển cộng đồng.
3. **Hệ sinh thái.** Avatar nằm giữa tám dự án. Di chuột hoặc dùng Tab để xem vai trò và đường kết nối. Chạm, nhấp hoặc nhấn Enter để mở chi tiết. Ritual và Bitget có liên kết tổng kết. Các đường sáng biểu thị điều hướng, không đại diện cho quan hệ giữa các dự án.
4. **Dấu ấn.** Giá trị cuối của các bộ đếm lấy từ hồ sơ. Xem ảnh đội Trade4Fun tại Bali và sự kiện Đà Nẵng, sau đó mở lịch sử để xem các vai trò từ 2021.
5. **Cộng đồng.** Các điểm đỏ dần hiện thành ảnh chụp sự kiện. Mỗi album có thể điều khiển bằng phím mũi tên, vuốt hoặc các nút chuyển ảnh. Video 20 giây nằm trong mục riêng.
6. **Năm 2027.** Hạt hội tụ thành ký hiệu SL. CTA dẫn đến phần soạn bản nháp Telegram. Người dùng tự xem và gửi tin.

## Nội dung và bảo trì

- `index.html` chứa thông tin, ảnh, liên kết, bộ nhận diện dự án và số liệu. `main.js` quản lý menu, bản đồ dự án, hộp thoại và album.
- `land.js` chứa dữ liệu điểm đất liền. `scene.js` xử lý phép chiếu, tương tác và camera theo vị trí cuộn. `style.css` và `journey.css` định dạng nội dung và các cảnh.
- `language.js` lưu bản dịch theo chuỗi tiếng Anh. Khi sửa câu gốc, cập nhật khóa tương ứng. Ngôn ngữ mặc định là tiếng Anh. Nút EN / VI lưu lựa chọn trên trình duyệt nếu có thể.
- Hai nút LinkedIn ở phần giới thiệu và liên hệ mở [hồ sơ Saint Lee](https://www.linkedin.com/in/saintlee0x/). Liên kết tại mục Bitget mở bài tổng kết riêng.
