# Kiểm tra Ngữ pháp N3 trên Vercel

Ngày 29/12/2026, giờ Việt Nam. [Danh mục học](https://websitereviewjlpt.vercel.app/learn/grammar) · [Bài 01](https://websitereviewjlpt.vercel.app/learn/grammar/01) · [Bảng nguồn](doi-chieu.csv)

## NP08 · Đã xác minh bản phát hành

[Commit main 0a6e41f](https://github.com/anhvy0904/studyJapanese/commit/0a6e41fe95f15ba59d28cc4ac2c4815f9b8f5a36) đã được [Vercel triển khai](https://vercel.com/anhvy0904s-projects/websitereviewjlpt/77cdk2cYC9tnN2FFbXV3SXE8CFxt). Kết quả dưới đây lấy trên tên miền công khai với hồ sơ khách tách biệt.

- [x] Khôi phục 37 tệp học liệu bằng checksum trên worktree sạch, đồng bộ 9 bộ đề, chạy 196 kiểm thử và dựng thành công 52 trang. Phạm vi này chỉ gồm bản phát hành ngữ pháp và phần phụ thuộc. Số lượng khác với bản cục bộ đang có nhiều tính năng chưa phát hành.
- [x] Kiểm tra 395 dòng nguồn và đủ 330 ID câu. Website chỉ dùng nội dung biên soạn, không kèm PDF, PowerPoint, bản quét hoặc bản OCR. Bài 17 được ghi là ôn theo đề chung. Việc kiểm tra đáp án dưới đây đối chiếu với bộ đã soạn, chưa có lượt duyệt độc lập của giáo viên.
- [x] Đọc lại các chuỗi hiển thị trong trình duyệt từ 21 mục, đối chiếu 157 cách dùng, cách nối, giải thích, nguồn và 314 cặp Nhật–Việt với học liệu. So sánh câu tiếng Nhật sau khi bỏ chú âm.
- [x] Chạy đủ 330 câu trong Chromium, đối chiếu các lựa chọn và từng lời giải, sắp đủ 4 mảnh ở câu ★. Xác nhận 21/21 bài đạt và điểm được lưu sau chuyển trang. Hồ sơ thử dựng riêng, không thay đổi dữ liệu học viên.
- [x] Thử 320, 360, 768 và 1366 px, bật tắt furigana, bàn phím, Enter trong IME mô phỏng, bỏ qua, trả lời sai rồi sửa, gợi ý, tải lại, trường hợp câu bị gỡ, tổng ôn, báo cáo, viết nháp và hai chuyên đề cũ.
- [x] Tải bản sao từ một hồ sơ khách, khôi phục ở hồ sơ mới. Kiểm tra lại kết quả bài 07, mẫu đã lưu và bản nháp ở bài 14. Chưa kiểm thử đồng bộ tài khoản giữa hai thiết bị.
- [x] Mở câu dịch Kyoto rồi quay về mẫu mục đích. Kiểm tra từ kết quả đề Best Moshi 01 sang うちに rồi về đúng câu số 10 của phần ngữ pháp. Không có liên kết gợi đáp án trong lúc thi.

## NP19 · Kết quả đo và phần chờ thiết bị

Mốc mở bài tính từ khi chuyển tới bài 01 đến khi hiện nút kiểm tra. Các số dưới đây là mẫu đo đơn lẻ trên mạng tại thời điểm thử. Cấu hình giả lập chỉ phản ánh công cụ trình duyệt và kích thước màn hình tương ứng.

| Môi trường | Mở bài 01 | Phát âm hoặc cảnh báo | Phạm vi |
|---|---:|---|---|
| Chrome trên Windows, 1366 × 768 | 2.521 ms | 327 ms tới sự kiện bắt đầu đọc, đã nhận sự kiện kết thúc | Giọng Microsoft Ayumi, ja-JP, kích hoạt bằng Enter |
| Chromium giả lập Pixel 5 | 1.211 ms | Không dùng để đo giọng Android | 21 bài, 330 câu |
| WebKit giả lập iPhone 13 | 1.177 ms | Không dùng để đo giọng iOS | 21 bài, đọc toàn bộ ví dụ và chạm trả lời câu đầu mỗi bài |
| Chromium 390 × 844, trễ 120 ms, tải xuống 450 kB/s | 2.564 ms | 78 ms tới thông báo khi vô hiệu hỗ trợ giọng | Vẫn đọc và luyện được |

- [x] Chạy axe-core trong vùng nội dung chính ở danh mục, bài 01, câu ★, câu điền đoạn văn và tổng ôn. Không phát hiện vi phạm trong bộ quy tắc tự động đã chạy. Guidepup đọc được nhãn, hướng dẫn và thao tác ở năm màn hình này.
- [x] Đối chiếu phiên bản học liệu sau build. Trang danh mục chỉ nhận thông tin tra cứu, bài chi tiết nhận dữ liệu và câu hỏi của chính bài đó. Trang tổng ôn chỉ gửi các câu được chọn tới trình duyệt.
- [ ] iOS Safari trên máy thật với VoiceOver. Thử mở bài 01, nghe, di chuyển giữa ví dụ, chọn và xác nhận, rồi tải lại. Ghi kiểu máy, phiên bản hệ điều hành, thời gian mở và thời gian đến âm đầu tiên.
- [ ] Android trên máy thật với TalkBack. Thử các bước trên, thêm nhập tiếng Nhật ở câu cách nối và sắp thứ tự ★. Ghi lại kết quả tương tự.

## Chạy lại

Chạy từ thư mục gốc với Playwright và các trình duyệt tương ứng đã cài. Biến `CHROMIUM_PATH` cho phép chọn Chromium có sẵn. Lệnh kiểm giọng dùng Chrome cài trên máy. Lệnh kiểm trợ năng cần `axe-core` và `@guidepup/virtual-screen-reader` trong đường dẫn module kiểm thử.

```sh
node scripts/check-grammar.mjs
node tests/grammar-course.test.mjs
node scripts/check-grammar-ui.cjs --production
node scripts/check-grammar-release.cjs
node scripts/check-grammar-release.cjs --webkit
node scripts/check-grammar-accessibility.cjs
node scripts/check-grammar-voice.cjs
```
