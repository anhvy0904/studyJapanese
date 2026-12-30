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

<a id="np19"></a>

## NP19 · Đã hoàn tất theo phạm vi giả lập

Mốc mở bài tính từ khi chuyển tới bài 01 đến khi hiện nút kiểm tra. Các số dưới đây là mẫu đo đơn lẻ trên mạng tại thời điểm thử. Cấu hình giả lập chỉ phản ánh công cụ trình duyệt và kích thước màn hình tương ứng.

| Môi trường | Mở bài 01 | Phát âm hoặc cảnh báo | Phạm vi |
|---|---:|---|---|
| Chrome trên Windows, 1366 × 768 | 2.521 ms | 327 ms tới sự kiện bắt đầu đọc, đã nhận sự kiện kết thúc | Giọng Microsoft Ayumi, ja-JP, kích hoạt bằng Enter |
| Chromium giả lập Pixel 5 | 1.211 ms | Không dùng để đo giọng Android | 21 bài, 330 câu |
| WebKit giả lập iPhone 13 | 1.177 ms | Không dùng để đo giọng iOS | 21 bài, đọc toàn bộ ví dụ và chạm trả lời câu đầu mỗi bài |
| Chromium 390 × 844, trễ 120 ms, tải xuống 450 kB/s | 2.564 ms | 78 ms tới thông báo khi vô hiệu hỗ trợ giọng | Vẫn đọc và luyện được |

- [x] Chạy axe-core trong vùng nội dung chính ở danh mục, bài 01, câu ★, câu điền đoạn văn và tổng ôn. Không phát hiện vi phạm trong bộ quy tắc tự động đã chạy. Guidepup đọc được nhãn, hướng dẫn và thao tác ở năm màn hình này.
- [x] Đối chiếu phiên bản học liệu sau build. Trang danh mục chỉ nhận thông tin tra cứu, bài chi tiết nhận dữ liệu và câu hỏi của chính bài đó. Trang tổng ôn chỉ gửi các câu được chọn tới trình duyệt.
### NP19 · Bổ sung ngày 30/12/2026

Đã chạy bằng hồ sơ khách tách biệt trên bản dựng cục bộ. Mỗi câu được so với dữ liệu đã nhập. Các lượt kiểm tra hàng loạt sử dụng kịch bản trình duyệt. Các phép đo dưới đây là một lượt quan sát, không phải cam kết tốc độ.

| Kiểm tra | Kết quả |
| --- | --- |
| Chrome 133 trên Android 16 ảo, bật TalkBack, vùng hiển thị 412 × 811 | Từ danh mục đến khi thấy mẫu đầu của Bài 01 mất 1.173 ms. Sau lệnh phát, trình duyệt báo bắt đầu tiếng Nhật sau 803 ms và báo kết thúc ở 4.139 ms. |
| Trắc nghiệm theo mẫu | Cả Chrome trên Android ảo, Chromium và WebKit đều chấm đúng 3.140 đáp án và ghi đủ 157 lượt hoàn thành. Hai trình duyệt trên máy tính còn thử ở chiều rộng 320 px. |
| Luyện theo bài | Kiểm tra 21 mục, 157 mẫu, 314 ví dụ và 330 câu. Đã chấm đủ 330 câu trên WebKit giả lập iPhone, Chromium giả lập Pixel và Chrome trên Android ảo. |
| Chia động từ và kính ngữ | Trên WebKit và Chrome Android ảo, đã làm 24 câu thuộc 12 bài chia động từ và 10 câu thuộc 5 bài kính ngữ. Kiểm tra lại điểm sau khi tải lại. |
| Tiêu điểm và vùng chạm | Thử 320 × 568, 375 × 667, 390 × 844, 667 × 320 và 844 × 390 trên WebKit và Chromium. Các mục mở rộng có chiều cao tối thiểu 44 px. |
| Tải trước trên WebKit | 5 màn hình gồm Bài 01, hai danh mục chia động từ và kính ngữ cùng bài đầu mỗi danh mục. Số lần tự tải trang học khác giảm từ 9 xuống 0 sau sửa. |
| Trợ năng | axe không phát hiện vi phạm trong phạm vi đã quét. Trình đọc ảo kiểm tra 6 màn hình, gồm cả bộ 20 câu mới. |

- [x] Trở về đúng nút sau khi đóng hộp thoại bằng cảm ứng. Nếu mở từ đường dẫn trực tiếp hoặc tải lại, tiêu điểm trở về tiêu đề mẫu tương ứng.
- [x] Sửa tình trạng chữ lớn làm rộng thanh điều hướng và đẩy nút Đóng ra ngoài màn hình. Kiểm tra 4 khung nhìn ở các mức 100%, 125%, 150% và 200% trên WebKit và Chromium. Trên Android ảo, đã thử 6 trang với chữ 200%.
- [x] Thêm ngôn ngữ cho phần tiếng Nhật trong đề, lựa chọn và lời giải. Kiểm tra tiêu điểm chuyển đến phản hồi khi chấm.
- [x] Trên Android ảo bật TalkBack, mở câu hỏi, chấm đáp án rồi tải lại tại câu 2. Vẫn giữ đúng 1 câu đã làm và trở về mẫu 1 sau khi đóng. Đã thử nhập tiếng Nhật bằng sự kiện IME mô phỏng và ghép đúng bốn mảnh ★.

Các sự kiện phát âm đo bằng trình duyệt. Chưa xác minh âm thanh nghe được qua loa máy thật, chất lượng đọc, cử chỉ VoiceOver hoặc bàn phím tiếng Nhật trên thiết bị thật.

### Kiểm tra lại trên tên miền chính

Đã đối chiếu với [bản Vercel 68091e1](https://github.com/anhvy0904/studyJapanese/commit/68091e11320b53eff87d0a00b52a8a2611067efe). Nghiệm thu bằng máy ảo theo phạm vi đã chọn. Số đo dưới đây phụ thuộc vào hiệu năng máy chủ giả lập và mạng tại từng thời điểm.

- [x] WebKit với cấu hình iPhone 13 và trình đọc ảo Guidepup. Khi chạm từ danh mục, mẫu đầu tiên xuất hiện sau 1.549 ms. Cả hai nút Nghe hiện đúng cảnh báo vì WebKit thử nghiệm không hỗ trợ phát âm. Đã thử hai bản dịch, chấm đáp án, chuyển sang câu 2, tải lại và kiểm tra tiêu điểm sau khi đóng.
- [x] Chrome 133 và TalkBack trên Android 16 ảo mới. Bài 01 hiện sau 6.918 ms trong lượt chấm câu. Giữ đúng 1 câu đã làm sau khi tải lại và trở về tiêu đề mẫu. Xác nhận nhập tiếng Nhật qua IME mô phỏng, không chấm khi còn ghép chữ, chấm đúng sau xác nhận và ghép đủ bốn mảnh ★.
- [x] Trình đọc ảo tìm được các nhãn mong đợi trên cả WebKit và Chromium. Không phát hiện vi phạm tự động trong sáu màn hình được quét bằng axe trên mỗi trình duyệt.
- [x] Kiểm tra cỡ chữ 200% trên 21 trang bằng cả WebKit và Chromium, gồm danh mục Try N3, Bài 01, hai danh mục chuyên đề và 17 bài chia động từ, kính ngữ.
- [x] Kiểm tra lại đủ 3.140 câu trên WebKit của website và ghi nhận đủ 157 lượt hoàn thành. Dữ liệu công khai khớp 157 bộ, 3.140 câu và 12.560 giải thích.

### Khắc phục giọng đọc không phản hồi

Trên Android ảo mới, một lần phát trả về lỗi tổng hợp giọng. Một lần khác Chrome báo đang phát dù không có sự kiện bắt đầu, kết thúc hay lỗi trong hơn một phút. Phần đọc ví dụ Try N3 giờ hủy yêu cầu chưa bắt đầu sau 12 giây và báo ngay dưới ví dụ. Có thể nhấn Nghe để thử lại. Khi nhận sự kiện bắt đầu, trang gỡ giới hạn chờ để câu dài được phát hết.

- [x] Trên bản dựng sau sửa, mô phỏng bộ đọc không phản hồi ở ví dụ thứ hai. Android ảo bật TalkBack hiện hướng dẫn, sau đó lần nhấn Nghe kế tiếp đã dùng bộ đọc Nhật của Android và nhận sự kiện bắt đầu sau 1.658 ms, kết thúc sau 4.356 ms.
- [x] Trên WebKit, mô phỏng lượt đầu im lặng và lượt sau phản hồi bình thường. Kiểm tra lời nhắc gắn với đúng ví dụ và biến mất khi thử lại.
- [x] Kiểm thử tự động kiểm tra hủy yêu cầu khi rời bài, phát lại và không ngắt câu đã bắt đầu. Giới hạn chờ chỉ được bật cho ví dụ Try N3.

#### Hướng dẫn đối chiếu tùy chọn trên điện thoại thật

Dùng hồ sơ khách riêng. Ghi loại máy, phiên bản hệ điều hành, trình duyệt, loại mạng và thời gian quan sát. Không ghi tài khoản, số sê-ri hay nội dung riêng.

1. Bật VoiceOver trên Safari hoặc TalkBack trên Chrome. Từ [danh mục](https://websitereviewjlpt.vercel.app/learn/grammar), mở Bài 01 và ghi thời gian đến khi đọc được mẫu đầu.
2. Vuốt qua hai ví dụ, nghe từng câu và mở bản dịch. Đo từ khi kích hoạt **Nghe** đến âm tiếng Nhật đầu tiên. Thử lại sau khi xoay ngang.
3. Mở [20 câu của mẫu đầu](https://websitereviewjlpt.vercel.app/learn/grammar/01?target=start-drill#practice), chọn đáp án, chấm, xem giải thích rồi chuyển câu. Tải lại, kiểm tra tiến độ và đóng. Tiêu điểm cần trở về tiêu đề 始める.
4. Học xong các mẫu của bài, vào **Luyện bài**. Trên Android, dùng bàn phím tiếng Nhật trong câu tự điền, xác nhận chuyển đổi chữ trước khi nộp và ghép bốn mảnh ở câu ★.

Phần đối chiếu này nằm ngoài phạm vi nghiệm thu bằng máy ảo. Không dùng số đo giả lập làm số đo của điện thoại thật.

## Chạy lại

Chạy từ thư mục gốc với Playwright và các trình duyệt tương ứng đã cài. Biến `CHROMIUM_PATH` cho phép chọn Chromium có sẵn. Lệnh kiểm giọng dùng Chrome cài trên máy. Lệnh kiểm trợ năng cần `axe-core` và `@guidepup/virtual-screen-reader` trong đường dẫn module kiểm thử.

```sh
node scripts/check-grammar.mjs
node tests/grammar-course.test.mjs
node scripts/check-grammar-ui.cjs --production
node scripts/check-grammar-release.cjs
node scripts/check-grammar-release.cjs --webkit --all
node scripts/check-grammar-drills.cjs --production --webkit --all
node scripts/check-grammar-accessibility.cjs
node scripts/check-grammar-accessibility.cjs --webkit
node scripts/check-grammar-voice.cjs
```
