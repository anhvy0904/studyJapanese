# Kiểm tra website trên điện thoại

Phạm vi gồm các trang học viên ngoài Try N3. Kiểm tra phần quản trị ở máy phát triển và giữ giới hạn truy cập trên website công khai. Dùng hồ sơ khách riêng, tài khoản thử chỉ tồn tại ở máy kiểm thử. Android chạy Chrome trong máy ảo Android 16. Phía iPhone dùng WebKit cấu hình iPhone, chưa đo trên iOS thật.

## P0 · Luồng học bị chặn

- [x] M01 · Hộp xác nhận nộp bài và danh sách câu đang phủ cố định, nút có thể nằm ngoài màn hình ngang. Bảo đảm cuộn được, đóng được, trả tiêu điểm và nộp được trên màn hình thấp với chữ lớn. **Đạt.** WebKit 667 × 320, chữ 200%. Nút xác nhận từ y = 365–453 xuống y = 166–256. Đã chọn câu, đóng, làm tiếp, nộp và mở kết quả.
- [x] M02 · Bài chia động từ có thể quay vô hạn khi mất mạng. Danh mục, bài kính ngữ và câu hỏi có thể biến mất. Hiển thị lỗi, thử lại và kiểm tra không mất phần đã tải. **Đạt.** WebKit đã ngắt mạng riêng cho 6 tệp gồm hai danh mục, hai bài, câu luyện và bảng động từ. Cả 6 đều có nút Thử lại và tải lại thành công.
- [x] M03 · Kiểm tra thi, chấm, kết quả, đánh dấu, sao lưu, phục hồi, tài khoản, xung đột và quyền quản trị bằng dữ liệu thử. **Đạt.** Đã thử nộp bài, cờ ôn tập, hết dung lượng lưu trữ, khôi phục sang hồ sơ khác, đăng ký và xung đột hai phiên cục bộ. 17 kiểm thử tài khoản, cấu hình và quyền quản trị đều đạt.

## P1 · Học tập, đọc và thao tác

- [x] M04 · Xử lý tràn ngang khi tăng chữ trên Trang chủ, Học bài, Dịch câu, Hướng dẫn, Luyện đề và các trang chi tiết. Kiểm tra cả menu, lịch học và biểu mẫu. **Đạt.** WebKit 320 px ở 100%, 150%, 200% đã đo lại các màn hình lỗi. Thu gọn lưới chọn bài, cho phép xuống dòng và giữ cuộn trong bảng rộng.
- [x] M05 · Kiểm tra nút nghe khi thiếu giọng hoặc bộ đọc treo trong từ vựng, chia thể, kính ngữ, đọc ví dụ và phát thẻ tự động. **Đạt.** Đã giả lập giọng không phản hồi trên WebKit trong trình phát Tango, kính ngữ và chia thể. Hết 12 giây hiện phản hồi, nhấn lại phát được. Kiểm tra giọng không có sẵn trên Android và WebKit.
- [x] M06 · Sửa tên nút gây nhầm cho trình đọc màn hình, độ tương phản và điều hướng hộp thoại. Đo lại bằng axe và thao tác cảm ứng. **Đạt.** Đã kiểm tra lại tên đọc, độ tương phản, vị trí nút, điều hướng menu và hộp thoại. axe không còn báo lỗi trên nhóm sáu màn hình vừa sửa.
- [x] M07 · Bổ sung nút cài ứng dụng web cho Android và iOS, biểu tượng, chế độ mở riêng, hướng dẫn thay thế, ẩn khi đã mở độc lập. Không cản làm bài hoặc nhập liệu. **Đạt.** Trên tên miền chính, Chrome của máy Android 16 ảo hiện hộp cài, tạo biểu tượng VuyAnh và mở cửa sổ riêng. WebKit giả lập iPhone hiện các bước Safari và ẩn nút khi mô phỏng chế độ độc lập.
- [x] M08 · Kiểm tra Tango, Mimikara, từ tượng thanh, dịch, flashcard, ôn tập, tiến độ, lịch, vườn, tùy chỉnh, liên kết và bảo toàn dữ liệu sau tải lại. **Đạt.** Hai môi trường qua bài đầu trong cả 3 giáo trình, xem từ, lật thẻ, tiếp tục sau tải lại, trắc nghiệm, chính tả, bản nháp dịch, lịch, mục tiêu, vườn cây và bạn đồng hành.
- [x] M11 · Trên Android ảo cao 786 px, bấm Vườn cây mở nhầm hộp cài ứng dụng. Rà soát vị trí nút khi thay đổi chiều cao, tỷ lệ chữ và nội dung. **Đạt.** Kiểm tra vùng bấm ở 320 × 730, 390 × 844, 412 × 786 và 412 × 811. Vườn cây mở đúng trên Android ảo. Đã bỏ hiệu ứng chuyển vị trí gây đo nhầm khi xoay màn hình.
- [x] M12 · Khi mất mạng, danh sách đề hiển thị như không có kết quả. Tách lỗi mạng khỏi danh sách rỗng và thử lại với bộ lọc đang dùng. **Đạt.** Ngắt một lần tải danh sách đề, nhập 2010 rồi Thử lại. Có kết quả phù hợp và giữ nguyên truy vấn trên cả hai trình duyệt.

## P2 · Hoàn thiện và nghiệm thu

- [x] M09 · Hướng dẫn cài và khôi phục khi mất mạng. Không lưu phản hồi tài khoản, API hoặc trang có dữ liệu cá nhân trong bộ nhớ đệm ứng dụng. **Đạt.** Đã bổ sung hướng dẫn cài, thông tin về hồ sơ khách và kết nối mạng. Kiểm tra bộ đệm ứng dụng chỉ có offline.html. Khi có mạng trở lại, Thử lại mở đúng trang.
- [x] M10 · Chạy kiểm thử dự án, bản dựng, toàn bộ đường dẫn học viên, xoay màn hình, cỡ chữ lớn, đóng mở lại ứng dụng và đối chiếu dữ liệu phát hành. Ghi rõ các giới hạn còn lại. **Đạt.** 208 kiểm thử đạt, 189 trang được dựng. Trên Vercel, cả hai môi trường qua 52 đường dẫn ngoài Try N3. Đã cài, đóng và mở lại ứng dụng trên Android ảo. Từ đã nhớ vẫn giữ dấu sau khi dừng hẳn Chrome.

## Đối chiếu sau phát hành

- [Bản đã thử trên tên miền chính](https://github.com/anhvy0904/studyJapanese/commit/41dac84403efcefb8039a2ce9856854e65555298) · [Kiểm thử nhánh](https://github.com/anhvy0904/studyJapanese/actions/runs/52721593946) · [Kiểm thử main](https://github.com/anhvy0904/studyJapanese/actions/runs/52722156420).
- 52 đường dẫn ngoài Try N3 ở 100% và 200% trên Chrome Android ảo, thêm 150% trên WebKit. Kiểm tra riêng 75 trang công khai ở 320, 360 và 1366 px. Các luồng có trạng thái như nộp bài, kết quả, khôi phục và xung đột được thử bằng hồ sơ tách biệt.
- 196/196 tệp JSON đối chiếu khớp sau khi bỏ qua ngày dựng danh mục đề. 92/92 ảnh WebP khớp. API khớp 60 bài Tango, 15 bài Mimikara, 41 bài từ tượng thanh và 21 mục Try N3.
- Không dùng điểm của ba đề nháp để kết luận đỗ hay trượt. Việc duyệt 219 câu theo nguồn vẫn thuộc [mục 07 của danh sách kiểm tra nội dung](TODO_KIEM_TRA_WEBSITE.md), gồm hai câu còn thiếu đáp án đề xuất.
- Ứng dụng web vẫn cần mạng để tải bài. Chỉ trang thông báo mất mạng được lưu trong bộ đệm của ứng dụng. Phía iPhone chưa có phép thử cài thật hay VoiceOver trên iOS.

Để chạy lại các tình huống hồi quy trên website công khai với Playwright, dùng `node scripts/check-mobile-website.cjs --production`, rồi chạy thêm một lượt với `--webkit`. Hai lượt đều dùng hồ sơ khách riêng.
