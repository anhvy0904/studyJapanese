# Kiểm tra website trên điện thoại

Phạm vi gồm các trang học viên ngoài Try N3. Kiểm tra phần quản trị ở máy phát triển và giữ giới hạn truy cập trên website công khai. Dùng hồ sơ khách riêng, tài khoản thử chỉ tồn tại ở máy kiểm thử. Android chạy Chrome trong máy ảo Android 16. Phía iPhone dùng WebKit cấu hình iPhone, chưa đo trên iOS thật.

## P0 · Luồng học bị chặn

- [x] M01 · Hộp xác nhận nộp bài và danh sách câu đang phủ cố định, nút có thể nằm ngoài màn hình ngang. Bảo đảm cuộn được, đóng được, trả tiêu điểm và nộp được trên màn hình thấp với chữ lớn. **Đạt.** WebKit 667 × 320, chữ 200%. Nút xác nhận từ y = 365–453 xuống y = 166–256. Đã chọn câu, đóng, làm tiếp, nộp và mở kết quả.
- [x] M02 · Bài chia động từ có thể quay vô hạn khi mất mạng. Danh mục, bài kính ngữ và câu hỏi có thể biến mất. Hiển thị lỗi, thử lại và kiểm tra không mất phần đã tải. **Đạt.** WebKit đã ngắt mạng riêng cho 6 tệp gồm hai danh mục, hai bài, câu luyện và bảng động từ. Cả 6 đều có nút Thử lại và tải lại thành công.
- [x] M03 · Kiểm tra thi, chấm, kết quả, đánh dấu, sao lưu, phục hồi, tài khoản, xung đột và quyền quản trị bằng dữ liệu thử. **Đạt.** Đã thử nộp bài, cờ ôn tập, hết dung lượng lưu trữ, khôi phục sang hồ sơ khác, đăng ký và xung đột hai phiên cục bộ. 17 kiểm thử tài khoản, cấu hình và quyền quản trị đều đạt.

## P1 · Học tập, đọc và thao tác

- [ ] M04 · Xử lý tràn ngang khi tăng chữ trên Trang chủ, Học bài, Dịch câu, Hướng dẫn, Luyện đề và các trang chi tiết. Kiểm tra cả menu, lịch học và biểu mẫu.
- [ ] M05 · Kiểm tra nút nghe khi thiếu giọng hoặc bộ đọc treo trong từ vựng, chia thể, kính ngữ, đọc ví dụ và phát thẻ tự động.
- [ ] M06 · Sửa tên nút gây nhầm cho trình đọc màn hình, độ tương phản và điều hướng hộp thoại. Đo lại bằng axe và thao tác cảm ứng.
- [ ] M07 · Bổ sung nút cài ứng dụng web cho Android và iOS, biểu tượng, chế độ mở riêng, hướng dẫn thay thế, ẩn khi đã mở độc lập. Không cản làm bài hoặc nhập liệu.
- [ ] M08 · Kiểm tra Tango, Mimikara, từ tượng thanh, dịch, flashcard, ôn tập, tiến độ, lịch, vườn, tùy chỉnh, liên kết và bảo toàn dữ liệu sau tải lại.

## P2 · Hoàn thiện và nghiệm thu

- [ ] M09 · Hướng dẫn cài và khôi phục khi mất mạng. Không lưu phản hồi tài khoản, API hoặc trang có dữ liệu cá nhân trong bộ nhớ đệm ứng dụng.
- [ ] M10 · Chạy kiểm thử dự án, bản dựng, toàn bộ đường dẫn học viên, xoay màn hình, cỡ chữ lớn, đóng mở lại ứng dụng và đối chiếu dữ liệu phát hành. Ghi rõ các giới hạn còn lại.
