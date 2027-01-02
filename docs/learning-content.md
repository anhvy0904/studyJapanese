# Dữ liệu học và lộ trình

## Giữ dữ liệu ngoài Git

Git chỉ theo dõi bốn tệp JSON cấu hình ở thư mục gốc là `package.json`, `package-lock.json`, `tsconfig.json` và `vercel.json`. Không dùng `git add -f` với dữ liệu. Trên bản sao mới, bật kiểm tra lịch sử trước khi đẩy bằng `git config core.hooksPath .githooks`. Nếu dự án đã có hook riêng, ghép bước kiểm tra vào hook hiện có.

`npm run data:restore` bổ sung tệp còn thiếu trong `public/data` từ bản sao cục bộ hoặc máy chủ đã cấu hình. Lệnh này chạy trước `npm run dev`, `npm run build` và `npm test`. Bản tại máy được giữ nguyên. Dữ liệu tải về phải khớp SHA-256 trong `scripts/content.sha256` sau khi chuẩn hóa JSON. Danh mục đề được tạo lại bởi `scripts/sync-exams.mjs`.

Dữ liệu học phục vụ trang công khai vẫn có thể đọc từ website. Không đặt mật khẩu, dữ liệu tài khoản, đề riêng tư hoặc tài liệu cần hạn chế truy cập vào thư mục này. Không đưa tệp nguồn Excel hoặc bản sao lưu lên Git.

## Cấu hình nguồn học liệu

Chỉ cần địa chỉ khi thiếu tệp và bản sao hoặc khi kiểm tra máy chủ. Dùng cùng cấu hình cho `npm run audit:remote`, `npm run verify:release` và các kiểm thử có cờ `--production`. Địa chỉ phải trỏ đến máy chủ có thư mục `/data/`. Không ghi tên miền triển khai vào Git, nhật ký hay tài liệu.

- Trên máy cá nhân, đặt `JLPT_CONTENT_ORIGIN` trong môi trường chạy Node hoặc lưu một dòng địa chỉ HTTPS gốc trong `.jlpt-data/content-origin`. Chỉ dùng giao thức và tên máy chủ, không thêm đường dẫn, thông tin đăng nhập hoặc tham số. Máy chủ thử cục bộ có thể dùng HTTP.
- Trên GitHub Actions, lưu tên máy chủ không có giao thức vào Actions Secret `JLPT_CONTENT_HOST`. Quy trình chỉ cấp biến cho bước khôi phục và kiểm tra bản phát hành. Các bản sao không được cấp cấu hình cần tự thiết lập nguồn trước khi kiểm tra từ đầu.
- Trên Vercel, dùng biến hệ thống `VERCEL_PROJECT_PRODUCTION_URL` của dự án cho cả bản xem trước và bản chính thức. Đảm bảo các biến hệ thống được bật. Để đổi nguồn, đặt `JLPT_CONTENT_ORIGIN` trong môi trường dựng.

Thứ tự ưu tiên là `JLPT_CONTENT_ORIGIN`, `JLPT_CONTENT_HOST`, `VERCEL_PROJECT_PRODUCTION_URL` rồi đến tệp riêng trên máy. Khi đã có đủ dữ liệu tại máy, các lệnh kiểm tra cục bộ vẫn chạy mà không cần cấu hình mạng.

## Khôi phục và cập nhật

Giữ bản sao riêng của thư mục dữ liệu. Chạy `node scripts/restore-content.mjs --backup` để tạo bản sao các tệp nguồn đã kiểm tra trong `.jlpt-data/content-backup`. Giữ thêm bản sao thư mục này trên ổ riêng. Khi tải lại, ưu tiên bản sao theo mã kiểm tra, sau đó mới dùng máy chủ học liệu đã cấu hình. Đặt `JLPT_CONTENT_BACKUP` để dùng thư mục khác. Chạy `node scripts/restore-content.mjs --offline` để chỉ đọc bản sao. Cờ `--verify-remote` luôn kiểm tra trực tiếp máy chủ. Có thể dùng biến `JLPT_CONTENT_ORIGIN` cho máy chủ thay thế có cấu trúc `/data/...`. Khi cập nhật học liệu, chuẩn bị nguồn ngoài Git, cập nhật giá trị kiểm tra tương ứng và chạy `node scripts/restore-content.mjs --verify-remote` trước khi triển khai. Không thay đổi số định danh cũ khi chỉnh nghĩa từ.

## Trắc nghiệm theo mẫu Try N3

Mỗi mẫu có một bộ 20 câu trong `public/data/grammar-practice/<mã-mẫu>.json`. Trang chỉ tải tệp tương ứng khi người học mở cửa sổ trắc nghiệm. Dữ liệu học viên và bản xuất gốc nằm ngoài thư mục công khai.

Để cập nhật từ tệp UTF-8 gồm một đối tượng JSON trên mỗi dòng, chạy `node scripts/import-grammar-drills.mjs "<đường dẫn tệp câu hỏi>"`. Tên mẫu và số thứ tự phải khớp với `lib/grammarContent.ts`. Mã nguồn BT18 tương ứng với bài `extra`, N2 tương ứng với `n2`. Trình nhập kiểm tra toàn bộ câu hỏi trước khi xuất, tạo bản sao theo mã kiểm tra và cập nhật `scripts/content.sha256`. Chỉ đưa các trường cần hiển thị và chấm bài vào học liệu.

Khi dựng bản đầu tiên có bộ câu mới, cần có các JSON này trong thư mục học liệu, trong bản sao theo mã kiểm tra, hoặc tại nguồn `JLPT_CONTENT_ORIGIN`. Nếu nguồn đang chạy vẫn là bản cũ, lệnh khôi phục trên máy mới chưa thể lấy các tệp này từ đó. Không đưa dữ liệu vào Git để xử lý trường hợp này.

Sau khi dựng, chạy `node scripts/check-grammar-drills.cjs --all` để kiểm tra hiển thị và chấm từng câu trên Chromium. Dùng `--webkit` để thử thao tác chạm, tiếp tục phiên và làm lại câu sai. Các kiểm thử này dùng hồ sơ khách và máy chủ cục bộ.

## Mở khóa

Ba lộ trình dùng chung giao diện và lưu tiến độ theo tài khoản trên trình duyệt. Mỗi bộ bắt đầu từ bài 1. Mở khóa khi hoàn thành toàn bộ trắc nghiệm và đúng ít nhất 80% số từ. Một từ có nhiều câu cần đúng tất cả các câu. Kiểm tra lại các từ sai sẽ cập nhật kết quả sau khi đã làm đủ bài. Một bài đã mở sẽ vẫn mở sau khi kiểm tra lại. Phần trăm khóa học tính theo bài đã đạt, phần trăm bài tính theo số từ đã luyện, phần trăm lượt luyện tính theo số câu hoặc thẻ đã xử lý.

Khóa bài là tính năng hướng dẫn học trên trình duyệt. Nó không giới hạn quyền đọc tệp nội dung trên máy chủ.

## Kế hoạch mở rộng ngoài phạm vi sửa dữ liệu N3

- [ ] N2 · Chọn giáo trình có quyền sử dụng, xây mục lục và bài mẫu, duyệt độc lập trước khi cho chọn lộ trình.
- [ ] N1 · Xây bộ từ, ngữ pháp, đọc hiểu và kiểm thử lịch ôn theo cấp độ riêng.
- [ ] Nghe · Chuẩn bị bản thu được phép sử dụng, lời thoại và đáp án đã duyệt. Kiểm tra phát trên thiết bị thật trước khi thay đổi thang điểm.
