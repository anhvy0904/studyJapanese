# Mục 07 · Ba đề N3 đã đối chiếu

Ngày 30/12/2026, Codex (AI) rà soát lại 219 câu, bản dịch, lý do chọn và loại 876 phương án cùng 28 đoạn văn. Bản luyện r1 mở chấm cho lượt làm mới ở cả hai chế độ. Điểm mô phỏng tối đa 120 cho từ vựng, ngữ pháp và đọc hiểu. Chưa có xác nhận độc lập của giáo viên hoặc đơn vị tổ chức JLPT.

| Kỳ | Bản đề đối chiếu | Lời giải tham khảo | Câu đã rà | Đoạn | Lý do cho lựa chọn | Trang ảnh có tham chiếu |
|---|---|---|---:|---:|---:|---:|
| 12/2021 | [astraJLPT](https://astrajlpt.github.io/astraJLPT-Editorial/papers/N3_12_2021.html) | [Gokakuya](https://gokakuya.com/en/exams/n3-2021-12/answers) | 73/73 | 10 | 292 | 15 |
| 07/2025 | [astraJLPT](https://astrajlpt.github.io/astraJLPT-Editorial/papers/N3_07_2025.html) | [Gokakuya](https://gokakuya.com/ja/exams/n3-2025-07/answers) | 73/73 | 9 | 292 | 25 |
| 12/2025 | [astraJLPT](https://astrajlpt.github.io/astraJLPT-Editorial/papers/N3_12_2025.html) | [Gokakuya](https://gokakuya.com/ja/exams/n3-2025-12/answers) | 73/73 | 9 | 292 | 24 |

Hai trang là nguồn ôn thi do cộng đồng biên soạn. Chưa có bảng đáp án chính thức của đơn vị tổ chức. Số câu trong báo cáo tính liên tục từ 1 đến 73. Khi gặp câu đánh số lại trong phần ngữ pháp và đọc hiểu của bản nhập, cộng 35 để tìm số toàn đề. Liên kết trong bảng chi tiết dùng mã thật của từng trang đối chiếu.

## Bản luyện có điểm r1

- [x] Kiểm tra từng đáp án và 4 lựa chọn. Giữ phương án 2 ở câu 10 tháng 12/2025 theo từ gạch chân trên đề của dự án. Các câu yêu cầu sắp xếp kiểm tra đủ thứ tự và vị trí dấu sao.
- [x] Bổ sung dẫn chứng từ chính đoạn hiển thị cho 48 câu đọc hiểu, kể cả các dòng liên quan trong bảng thông tin. Sửa giải thích âm びょう ở câu 2 và mốc thông báo phân công ở câu 58 tháng 12/2021.
- [x] Khi dựng dự án, [tập lệnh phát hành](../scripts/graded-editions.mjs) so khớp đáp án, đoạn trích, lược đồ và mã băm của toàn bộ bản luyện. Nếu nội dung đổi thì phải rà lại trước khi cập nhật mã băm. Bản luyện được sinh cục bộ trong `public/data/editions`. Không đưa tệp xuất, bài làm hay dữ liệu tài khoản lên Git.
- [x] [Kiểm thử chấm điểm](../tests/graded-editions.test.mjs) thử riêng từng phương án, lượt đúng hết và bỏ trống. Mỗi lượt mới ghi `gradingRevision`. Lượt cũ thiếu trường này tiếp tục dùng bản nháp không chấm khi mở lại ở trang luyện, kết quả, tiến độ và ôn tập.
- [x] Bản nhập lưu trữ và trình quản trị tiếp tục áp dụng điều kiện duyệt PDF. Trường `reviewedByHuman` giữ giá trị `false` trên cả hai bản.

## Kiểm tra bản r1 trên Vercel

Kết quả trên [kho đề đang chạy](https://websitereviewjlpt.vercel.app/exams) ngày 30/12/2026, phiên bản `e37a39c482df`. Kiểm thử dùng các phiên khách tách biệt.

| Bộ đề | Thi thử trên máy tính | Luyện trên WebKit mô phỏng iPhone 13 | Luyện trên Chromium mô phỏng Pixel 5 |
|---|---|---|---|
| 12/2021 | 73 đúng | 16 đúng, 57 sai | 16 đúng, 57 sai |
| 07/2025 | 73 đúng | 10 đúng, 63 sai | 10 đúng, 63 sai |
| 12/2025 | 73 đúng | 13 đúng, 60 sai | 13 đúng, 60 sai |

- [x] Chọn toàn bộ đáp án đúng trên máy tính. Trên hai cấu hình di động chọn luân phiên các phương án 3, 4, 1, 2 để thử phản hồi đúng và sai. Cả 9 lượt đều khớp kết quả dự tính và số câu cần ôn.
- [x] Kiểm tra 219 câu và 876 lựa chọn trên từng cấu hình. Đối chiếu bản dịch, lý do của cả bốn phương án, các đoạn trích khi chấm từng câu trên hai cấu hình di động. Tải lại rồi nộp, giữ đủ 73 lựa chọn của từng đề.
- [x] Thử đồng thời ba lượt cũ và ba lượt mới. Trang tiến độ chỉ hiển thị điểm cho ba lượt mới. Xem lại cùng đề mở đúng kết quả của từng lượt.
- [x] So khớp 199/199 tệp JSON công khai, bỏ qua ngày tạo danh mục đề. Không đưa tệp tải về hoặc lịch sử người học vào kho mã.

## Năm đáp án thay đổi

| Đã rà | Kỳ và câu | Trước → sau | Căn cứ |
|---|---|---|---|
| [x] | [12/2021 · 53](https://astrajlpt.github.io/astraJLPT-Editorial/papers/N3_12_2021.html#reading-q018) | 4 → **3** | Thứ tự 4 → 1 → 3 → 2. Mốc ngày mai đứng trước điều kiện đã hạ sốt. Dấu ★ ở ô thứ ba. |
| [x] | [07/2025 · 03](https://astrajlpt.github.io/astraJLPT-Editorial/papers/N3_07_2025.html#vocab-q003) | 3 → **4** | Bản quét in trùng cách đọc. Hai nguồn đều đặt じめい ở 3, じめん ở 4. Giữ nguyên nghĩa của 地面. |
| [x] | [07/2025 · 56](https://astrajlpt.github.io/astraJLPT-Editorial/papers/N3_07_2025.html#reading-q021) | 1 → **4** | Quảng cáo gợi tác giả nhớ chuyến đi đã kể nên dùng あの. |
| [x] | [07/2025 · 72](https://astrajlpt.github.io/astraJLPT-Editorial/papers/N3_07_2025.html#reading-q037) | thiếu → **2** | Trang 24 trong dự án chỉ có số lựa chọn. Đối chiếu bản có đủ mức giá và bảng ở trang 25. Thứ Năm, phòng bóng bàn thu 150 yên của học sinh THPT, miễn phí cho em tiểu học. Tổng 150 yên. |
| [x] | [12/2025 · 59](https://astrajlpt.github.io/astraJLPT-Editorial/papers/N3_12_2025.html#reading-q002) | thiếu → **4** | Trang 16 của bản nhập mất chữ. Biên soạn lại thông báo, câu hỏi và bốn lựa chọn theo thứ tự hai nguồn. Gia nhập ngay hôm dã ngoại cần 2.000 yên hội phí năm cùng đồ uống, được miễn phí tham dự 300 yên. Không cần báo trước hay mang bánh. |

**Khác biệt đã giữ lại.** Ở [câu 10 tháng 12/2025](https://astrajlpt.github.io/astraJLPT-Editorial/papers/N3_12_2025.html#vocab-q010), ảnh trang 3 hỏi ず nên chọn 2, 図. [Gokakuya](https://gokakuya.com/ja/exams/n3-2025-12/answers) hỏi ひょう nên chọn 3, 表. Sau khi xử lý dị bản, đáp án của 219 câu khớp bản astraJLPT và 218 câu trùng số với Gokakuya.

## Kiểm tra nội dung và liên kết

- [x] Đã so sánh thân câu, cụm gạch chân và từng phương án theo số câu. Đã kiểm tra 15 câu xếp từ ở cả bốn vị trí, soát lý do của 876 lựa chọn, thay 219 dòng giữ chỗ bằng bản dịch tiếng Việt.
- [x] Đã kiểm tra khả năng đọc tệp của 64 trang ảnh được tham chiếu, phóng xem các trang có chênh lệch, sửa 23 liên kết nhầm trang. Tháng 7 gồm 47–48, 54–57, 66–71. Tháng 12/2025 gồm 52–57, 64, 67 và 69–71.
- [x] Đã khôi phục dấu gạch chân ở 75 câu hỏi, 60 lựa chọn của bài cách dùng từ và 18 vị trí trong đoạn đọc. Đã kiểm tra riêng các dạng chia khác với từ trong tiêu đề.
- [x] Đã kiểm tra 28 đoạn. Câu 73 tháng 12/2021 cần ngày nghỉ ở tài liệu A lẫn hạn đăng ký ở B. Hai dữ kiện đã được đặt cùng chỗ. Đã sửa lỗi nhận dạng chữ trong các đoạn về cơn đau, bài tập hè và đàn quạ.
- [x] Đã cập nhật phương án nhiễu và cách diễn đạt ở các câu 64 tháng 12/2021, 10, 34, 39, 46 tháng 7/2025, 9, 24, 58 tháng 12/2025. Bản hiệu đính có cảnh báo khi ảnh chứa nội dung khác. Giữ nguyên ảnh gốc trong kho nhập.
- [x] Đã kiểm tra thẻ từ mới phát sinh khi khôi phục gạch chân. Bổ sung chín ví dụ có cách đọc và nghĩa tiếng Việt.
- [x] Đã kiểm tra rằng bộ đề vẫn là nháp, không kết luận đỗ trượt, không ghi sai vào tiến độ khi chưa duyệt. Không thay đổi lượt làm cũ. Riêng câu 3 tháng 7/2025 đã đổi vị trí đáp án, cần lưu ý khi đọc lại số lựa chọn của lượt cũ.
Nếu xuất bản riêng bản nhập PDF trong trình biên tập, người duyệt cần đọc lại các nguồn và ghi tên xác nhận.

## Tái kiểm tra bản nháp lưu trữ

Dữ liệu nhập gốc được giữ nguyên để khôi phục và kiểm tra mã băm. Bản nháp trên trang luyện, kết quả, ôn tập và trang quản trị dùng phần hiệu đính trong [lib/draftReview](../lib/draftReview). Mã câu và mã đoạn không đổi. Không tải nội dung từ trang tham khảo khi người học mở đề.

Chạy `node scripts/review-drafts.mjs` để xuất ba bản JSON đã hiệu đính và bảng `.jlpt-data/doi-chieu-07/doi-chieu-219.csv`. Mỗi dòng bảng ghi đáp án cũ, hai đáp án tham khảo, đáp án đề xuất, bản dịch, bốn lời giải, ghi chú, đường dẫn và trạng thái duyệt. Dữ liệu đối chiếu dùng [hai dãy đáp án đã trích theo kỳ](../scripts/draft-keys.mjs). Lệnh chạy ngoại tuyến, dừng nếu gặp sai khác chưa giải thích. Thư mục xuất được Git bỏ qua.

Kết quả ngày 30/12/2026

- [x] `npm test` đạt 213/213 kiểm thử, gồm 5 kiểm thử riêng cho ba bản nháp.
- [x] `npm run build` dựng thành công. `npm run audit` kiểm tra 194 mục, không báo lỗi. Nhật ký tách riêng hai đáp án thiếu trong bản nhập lưu trữ với trạng thái đủ đáp án ở bản đã hiệu đính.
- [x] `npm run test:ui` đạt trên Chromium cục bộ. Kiểm tra gạch chân, lựa chọn ở hai câu đã phục hồi, nộp đề, xem lại, tải lại và bỏ ghim. Không ghi đáp án của đề chờ duyệt thành lỗi sai.

Kết quả cục bộ không xác nhận phiên bản đang chạy trên Vercel.

## Kiểm tra trực tiếp ngày 30/12/2026

Các kết quả dưới đây ghi nhận bản nháp trước khi mở chấm điểm r1.

[Commit 8a3638b](https://github.com/anhvy0904/studyJapanese/commit/8a3638bac98b23f576dcaa8871e8f3318a3a7b42) đã qua [GitHub Actions](https://github.com/anhvy0904/studyJapanese/actions/runs/52762366591) và [triển khai Vercel](https://vercel.com/anhvy0904s-projects/websitereviewjlpt/GH2TXaPpFJvtvfECJoogEtJDDtJu). Đã kiểm tra tại [tên miền chính](https://websitereviewjlpt.vercel.app/exams) bằng các phiên khách tách biệt.

- [x] So khớp 3 bản nhập, 219 đáp án đề xuất, 219 bản dịch, 876 lời giải và 64 tệp ảnh với bản ở máy kiểm thử. Đáp án được kiểm tra trong dữ liệu mà trang luyện tải về. Giao diện đề nháp vẫn ẩn đáp án và không chấm.
- [x] Kiểm tra từng câu, lựa chọn, gạch chân và liên kết đoạn trên Chromium máy tính ở chế độ thi, Chromium mô phỏng Pixel 5 và WebKit mô phỏng iPhone 13 ở chế độ luyện. Mỗi cấu hình đạt 219/219 câu. Hai cấu hình di động là mô phỏng trình duyệt.
- [x] Tải lại, khôi phục đủ câu đã chọn và nộp 3 đề trên mỗi cấu hình. Không phát sinh lỗi sai hoặc kết quả đỗ trượt.
- [x] Khi thử chuyển 12 câu liên tục, đồng hồ bỏ qua khoảng 5 giây do khởi động lại sau mỗi lần thao tác. Đã tách đồng hồ khỏi thao tác chọn và chuyển câu. Kiểm thử hồi quy trong `scripts/check-learning-ui.cjs` kiểm tra thời lượng, mốc tự nộp và đáp án cuối.
