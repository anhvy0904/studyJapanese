# Kiểm thử điều hướng và hồ sơ học viên

## Chuẩn bị

- [x] Đối chiếu giao diện Ankipan, vị trí tab và thao tác thu gọn.
- [x] Kiểm tra nhánh gốc và các nơi đang đọc, ghi tiến độ.
- [x] Dùng cơ sở dữ liệu thử riêng và giữ nguyên dữ liệu khách.

## Kiểm tra trước khi tạo nhánh

- [x] Máy tính mở được các tab bên trái, đánh dấu đúng mục và thu gọn được.
- [x] Điện thoại mở menu từ trái, đóng bằng phím Escape hoặc khi chọn trang, không tràn ngang.
- [x] Đăng ký hợp lệ mở hồ sơ, từ chối dữ liệu sai và email trùng.
- [x] Đăng nhập đúng, từ chối sai mật khẩu và duy trì phiên khi tải lại.
- [x] Sửa hồ sơ, đọc lại ở phiên mới và kiểm tra tài khoản thứ hai.
- [x] Khách không thể sửa hồ sơ. Phiên hết hạn hoặc đã đăng xuất không còn truy cập được.
- [x] Tiến độ khách, A và B độc lập, kể cả khi đổi tài khoản trong cùng trình duyệt.
- [x] Kiểm tra cấu hình thiếu biến trên Vercel, không ghi tài khoản vào ổ tạm.
- [x] Chạy bộ kiểm thử, TypeScript, build production và kiểm tra diff.

## Kết quả trên máy

- 126/126 kiểm thử đạt, gồm 8 kiểm thử về tài khoản và phân tách dữ liệu trong `tests/account.test.mjs`. Các kiểm thử dùng SQL thực trong bộ nhớ, giả lập kết nối HTTP của Turso.
- `npm run build`, `tsc --noEmit` và `git diff --check` đạt.
- Đã thử giao diện ở 320, 375, 1024 và 1280 px. Mục tiêu 37 phút của tài khoản A vẫn còn khi đăng nhập lại. Khách và B giữ 15 phút.

## GitHub và triển khai

Kiểm tra commit của nhánh `codex/sidebar-learner-profiles`, kết quả của hai dự án Vercel và SHA của `main` trước khi hợp nhất. Xem [lịch sử GitHub](https://github.com/anhvy0904/website_review_JLPT/commits/main/) để đối chiếu bản đã phát hành.

- [ ] Sau khi cấp URL và token, thực hiện lại quy trình hai tài khoản với Turso thật theo [hướng dẫn triển khai](HUONG_DAN_TURSO.md).

## Đồng bộ tiến độ tự động trên nhánh `feat/account-progress-auto-sync`

Các thử nghiệm dưới đây dùng dữ liệu giả của hai tài khoản và hồ sơ khách tách biệt, với SQLite cục bộ. Không tạo hoặc ghi dữ liệu vào tài khoản thật.

- [x] P0 · Kiểm tra quyền trên phiên đăng nhập, mã hồ sơ và bản lưu. Chặn yêu cầu sai chủ sở hữu, sai nguồn, quá lớn hoặc chứa khóa ngoài danh sách.
- [x] P0 · Đăng nhập trên trình duyệt mới và máy đã có tiến độ. Giữ dữ liệu cũ của từng thiết bị, giữ riêng dữ liệu khách khi đổi tài khoản.
- [x] P0 · Cho hai máy cùng ghi một phiên bản. Xác nhận phản hồi 409, tự đọc lại và giữ đủ ghi chú cùng dấu trang của hai bên.
- [x] P0 · Mô phỏng mất mạng, mất phản hồi sau khi máy chủ đã lưu và nhập thêm trong lúc gửi. Kiểm tra lại sau khi tải lại trang.
- [x] P0 · Gây lỗi ghi giữa chừng do hết dung lượng. Đối chiếu dữ liệu sau hoàn tác, kiểm tra tải lại, bảo vệ dữ liệu hỏng và kiểm tra giao dịch SQL thất bại.
- [x] P0 · Hai máy chủ cục bộ cùng ghi SQLite. Đã kiểm tra chờ khóa, giữ phiên bản trước, chạy đồng thời hai nhóm trình duyệt và tự thử lại sau mất phản hồi.
- [x] P1 · Kiểm tra thời gian, bài đã học, mở khóa Try N3, lượt thi, thẻ, lịch ôn, ghi chú, luyện dịch và thứ tự câu hỏi đã xáo.
- [x] P0 · Sửa cùng ghi chú trên hai máy. Tải và đọc bản của thiết bị trước khi gộp, đối chiếu với bản trên máy chủ.
- [x] P1 · Kiểm tra lịch sử máy chủ, bản trước khi gộp trên thiết bị và nhận thay đổi sau khi rời bài đang học.
- [x] P1 · Kiểm tra web, Chromium mô phỏng Pixel 7 và WebKit mô phỏng iPhone 13 với ba vùng lưu trữ độc lập.
- [x] P1 · Máy ảo Android 15 với Chrome nhận mẫu ngữ pháp từ web. Máy tính và WebKit nhận lại đúng hai mẫu và mặt thẻ Tango sau khi lật trên Android. Android đang mở tự nhận bài động từ học trên WebKit mà không cần tải lại.
- [x] P2 · 231 kiểm thử đạt. Bản dựng production cục bộ, kiểm tra 194 mục nội dung, giao diện và ngữ pháp đều đạt.

Bộ kiểm thử liên quan gồm `tests/account.test.mjs`, `tests/progress-sync.test.mjs` và `scripts/check-progress-sync.cjs`. Kiểm thử giao diện có tài khoản chỉ chạy trong bản sao thử nghiệm `verify-fixes` với `JLPT_TEST_ACCOUNTS=1`, không có biến kết nối Turso hay Vercel.
