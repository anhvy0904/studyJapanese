# Nghiệm thu website JLPT N3 trên Vercel

Kiểm tra ngày 29–30/12/2026, giờ Việt Nam · [Website](https://websitereviewjlpt.vercel.app/) · [Danh sách công việc](../../TODO_KIEM_TRA_WEBSITE.md) · [Ngữ pháp Try N3](../../TODO_NGU_PHAP_N3.md)

Bản [485f956](https://github.com/anhvy0904/studyJapanese/commit/485f9564b1d84bc7704f013eeff5174e0a5a3f6a) đưa các thay đổi giao diện, chấm điểm và học liệu lên Vercel. Bản [0098c8b](https://vercel.com/anhvy0904s-projects/websitereviewjlpt/DCBRc1ZLpYCWcoAwTNqykAZKFc6d) áp dụng kết nối Turso. [GitHub Actions](https://github.com/anhvy0904/studyJapanese/actions/runs/52539314979) đã chạy thành công. Bản sạch có 198 kiểm thử đạt, 0 bỏ qua, tạo 189 trang và đường dẫn tĩnh.

## Tài khoản và vận hành

Đã tạo database riêng trên Turso Free tại AWS US East (Virginia), cùng vùng xử lý yêu cầu tài khoản của Vercel. Hai biến máy chủ được lưu dưới dạng Secret, chỉ ở Production. Cần [thay token trước 29/03/2027](../../HUONG_DAN_TURSO.md#gia-hạn-kết-nối-production) để duy trì dịch vụ.

Trên website công khai, một hồ sơ kiểm thử dùng địa chỉ giả thuộc example.com và mật khẩu ngẫu nhiên. Sau khi kiểm tra đã đăng xuất cả hai phiên. Hồ sơ thử và bản sao tiến độ mẫu vẫn ở cơ sở dữ liệu. Không có thông tin đăng nhập trong kho mã nguồn.

## Kết quả theo từng mục

| Mục | Kết quả | Phạm vi và bằng chứng |
| --- | --- | --- |
| 01 | Đạt | Vercel trả `available=true`. Đăng ký, sửa hồ sơ, đăng xuất, đăng nhập lại và học khách đều đạt. Đã kiểm tra cookie phiên có Secure và HttpOnly. |
| 02 | Đạt | Nộp cả ba đề nháp trên web. Chưa đủ dữ liệu chấm, không kết luận đỗ hoặc trượt. |
| 03 | Đạt | Hai câu chưa có đáp án q072 và q059 không bị ghi vào thống kê sai sau khi nộp. |
| 04 | Đạt | Đã xem đoạn đề 07/2025 câu 72 và Best Moshi 02 câu 19 trong Ôn tập. Kiểm tra 144 liên kết đoạn đọc và 92 ảnh trên máy chủ. |
| 05 | Đạt | Bộ kiểm thử tại máy đọc, lưu và đọc lại đủ 9 đề trong thư mục tạm, giữ trạng thái duyệt. |
| 06 | Đạt | Đủ 35 cách đọc cũ. Trên Vercel, kiểm tra chuỗi kana chuyển cho nút nghe và thẻ đã lưu của 秒 và 通知. |
| 07 | Mở | 219 câu của ba đề nháp chưa đủ bằng chứng duyệt. Còn thiếu đáp án 07/2025 q072 và 12/2025 q059. |
| 08 | Đạt | Đã bổ sung ngữ cảnh. 2.961 khóa tra cứu, tệp tạo lại khớp Vercel. |
| 09 | Đạt | Kiểm thử dùng cùng phép hiệu chỉnh cho bản biên tập và bản học viên, bao gồm bốn ID trong TODO. |
| 10 | Đạt | Khôi phục bản sạch, kiểm 37 tệp nguồn và hai tệp sinh ra. 39/39 JSON khớp, bỏ qua ngày dựng danh mục. |
| 11 | Đạt | Mô phỏng lỗi ghi danh mục trên bản sao. Lệnh lưu thất bại và không làm lệch phiên bản đề. |
| 12 | Đạt | Trên web, làm đúng câu đầu đề 12/2010 rồi nộp. Tiến độ hiện đúng 1/1 câu đã trả lời và 1/74 câu đã làm. |
| 13 | Đạt | Bỏ ghim rồi tải lại Ôn tập, không tự ghim lại. |
| 14 | Đạt | Kiểm thử xóa lượt cuối hoặc duy nhất, giữ đúng lịch và khảo sát của các lượt khác. |
| 15 | Đạt | Mô phỏng trình duyệt hết dung lượng và mất mạng. Thông báo phân biệt lưu cục bộ với gửi lên máy chủ. |
| 16 | Đạt | Từ chối bản sao sai phiên bản, nhập được vào hồ sơ khách mới. Thử tách chủ sở hữu ở bản dựng riêng. |
| 17 | Đạt | Khi ghi lượt thi lỗi, vẫn ở trang làm bài, tải được câu trả lời và có thể nộp lại. |
| 18 | Đạt | Kiểm 8 bài biến âm ở 320, 360, 1366 px và quét bố cục đủ 12 thể. |
| 19 | Đạt | Khảo sát xoay ngang ở 800 × 360, thu chiều cao xuống 260, phóng chữ 125%, đóng bằng Esc và trả tiêu điểm. |
| 20 | Mở | Đã thử Tab, phím mũi tên, trạng thái chọn và trình đọc ảo trên 18 nút chọn, 58 nút nghe, một ô tìm. Chưa xác nhận bằng trình đọc màn hình thật. |
| 21 | Đạt | Kiểm tra trang Hướng dẫn, liên kết chân trang và nội dung giải thích cách học, tính điểm và lưu tiến độ. |
| 22 | Đạt | Tài khoản thật dùng dữ liệu thử đã lưu bài 01 Try N3 và khôi phục ở phiên độc lập. Máy chủ từ chối bản ghi cũ với HTTP 409. |
| 23 | Mở | Kiểm kê 3.225 ID không trùng, gồm các câu đã điều chỉnh. Còn 32 trường hợp cách đọc và 23 chữ Hán Việt cần đối chiếu. Chưa xác nhận học thuật toàn bộ. |
| 24 | Đạt | 24 câu luyện cho 12 thể, 10 câu cho 5 chủ đề kính ngữ. Hiển thị phạm vi cấp độ. |
| 25 | Đạt | 60 bài Tango, 15 bài Mimikara, 41 bài Tượng hình khớp theo nội dung. Kiểm tra mạng 1 Mbps, lỗi tải, thử lại, tìm từ và giữ mặt thẻ khi tải lại. |
| 26 | Mở | Chromium, WebKit giả lập, bàn phím và giọng Nhật Microsoft Ayumi trên Windows đã qua kiểm tra. Còn điện thoại, máy tính bảng và trình đọc thật, xác nhận âm thanh qua loa và AI tính phí. |
| 27 | Đạt | Chạy bộ kiểm tra trên nhánh feat và main. Quét 75 đường dẫn × 3 chiều rộng, kiểm tra riêng trang kết quả và các luồng tương tác. Sau khi bật Turso, kiểm tra từ xa trả 0 lỗi. |

## Ngữ pháp Try N3

Trên [trang Học bài](https://websitereviewjlpt.vercel.app/learn), Try N3 nằm dưới Ngữ pháp N3. Thêm bài điều chỉnh phạm vi Tổng ôn. Luyện bài, Ôn nghĩa và Luyện cách nối mở hộp thoại. Đã kiểm tra đóng bằng nút hoặc Esc, vị trí cuộn, tiêu điểm, mở lại câu đang làm, gõ tiếng Nhật, dùng gợi ý và liên kết cũ.

Đối chiếu đủ 21 bộ câu hỏi với nội dung đã dựng. Trên Chromium đã kiểm tra 157 cách dùng, 314 ví dụ và trả lời đủ 330 câu. WebKit mô phỏng iPhone đã thử cảm ứng với câu đầu của từng bài. Năm màn hình mẫu qua axe và trình đọc ảo. NP19 vẫn mở cho VoiceOver và TalkBack trên thiết bị thật.

## Cách kiểm tra lại

- `npm run verify` chạy bộ kiểm thử, dựng trang, kiểm kê nội dung và kiểm tra giao diện cục bộ. [Quy trình tự động](../../.github/workflows/check-learning.yml) dùng SQLite riêng.
- `npm run verify:release` dùng Chromium, đọc dữ liệu công khai và chạy các luồng khách trên tên miền đang hoạt động. Lệnh này cần Playwright và dữ liệu của cùng bản dựng. Không tạo hồ sơ trên Turso.
- `node scripts/check-grammar-release.cjs --webkit` thử WebKit. `node scripts/check-release-labels.cjs` cần Guidepup. `node scripts/check-grammar-accessibility.cjs` cần thêm axe-core.
- [Hướng dẫn vận hành](../../HUONG_DAN_TURSO.md) có quy trình kiểm tra ghi dữ liệu tài khoản. Phản hồi sẵn sàng của API chỉ xác nhận có cấu hình.
