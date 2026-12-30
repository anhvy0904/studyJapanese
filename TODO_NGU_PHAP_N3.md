# Ngữ pháp N3 · Kế hoạch phát triển cho Học cùng VuyAnh

Ngày khảo sát 29/12/2026 · [Quy trình soạn bài từ slide](docs/soan-ngu-phap-tu-slide.md) · [Bài mẫu tương tác](docs/mau-ngu-phap-n3.html) · [Danh sách sửa lỗi chung](TODO_KIEM_TRA_WEBSITE.md)

**Chọn Bunpro làm mẫu chính cho cách tổ chức bài.** Học viên có thể đi theo thứ tự slide của lớp, mở từng mẫu để hiểu cách dùng, luyện trong tình huống mới và quay lại đúng phần còn yếu. Giữ tiếng Việt, bố cục thẻ, màu xanh và cách lưu tiến độ đang có của Học cùng VuyAnh.

## Trắc nghiệm từng mẫu · Kiểm tra trên máy

- [x] Thay hai nút luyện riêng bằng **Trắc nghiệm 20 câu**. Đóng cửa sổ để quay lại đúng mẫu đang đọc.
- [x] Nhập 157 bộ câu hỏi, mỗi bộ có 9 dạng bài. Kiểm tra từng mã bài, mẫu, câu, lựa chọn và lời giải.
- [x] Thử tải lại sau lỗi mạng, chấm đúng và sai, khôi phục lựa chọn khi tải lại trang, xem lại câu và làm lại phần sai.
- [x] Giữ riêng dấu tích tiến độ, điểm trắc nghiệm của mẫu và điểm Luyện bài. Hiển thị kết quả theo mẫu trong báo cáo.
- [x] Đối chiếu 3.140 câu và 12.560 giải thích với tệp nguồn. Kiểm tra đủ 3.140 câu trên Chromium ở chiều rộng 320 px, gồm phần đề, lựa chọn, chấm điểm và lời giải.
- [x] Kiểm tra thao tác chạm bằng WebKit và kiểm tra cửa sổ mới với axe và trình đọc màn hình giả lập.

## Lộ trình Try N3 · Kiểm tra trên máy

- [x] Dùng dấu tích ở cuối từng mẫu để mở mẫu sau. Tích đủ các mẫu mới mở bài sau và phần Luyện bài. Vẫn cho phép xem lại mẫu đã học.
- [x] Phân biệt “Lưu mẫu”, “Đã học mẫu này” và “Thêm vào tổng ôn”. Hiện hướng dẫn tổng ôn khi rê chuột hoặc dùng bàn phím, hiển thị trực tiếp trên màn hình cảm ứng.
- [x] Kiểm tra liên kết từ tìm kiếm, đường dẫn cũ, báo cáo, bài dịch và kết quả thi. Chỉ lấy mẫu đã tích cho lượt tổng ôn.
- [x] Kiểm tra tiến độ sau khi tải lại, sao lưu, khôi phục và đổi hồ sơ. Giữ các bài cũ đã xác nhận hoặc hoàn tất lượt luyện đã chấm. Nếu thiếu bài trước, tiến độ ở bài sau được giữ cho đến khi mở lại bài đó.
- [x] Khôi phục tiến độ của tài khoản thử trong lần đăng nhập thứ hai trên máy cục bộ. Kiểm tra mẫu đã tích và mẫu được mở tiếp theo.
- [x] Đi hết 21 bài, 157 mẫu và 330 câu trên Chromium giả lập Android. Kiểm tra thao tác chạm và câu đầu tiên của mỗi bài trên WebKit giả lập iPhone.
- [x] Đo chiều rộng vùng đọc và vị trí cuộn khi mở, đóng bài luyện từ danh mục và từng mẫu. Kiểm tra bằng bàn phím và trình đọc màn hình giả lập.

## Cập nhật Try N3 ngày 30/12/2026

- [x] Mở [Học bài](https://websitereviewjlpt.vercel.app/learn) và xác nhận thẻ Try N3 xuất hiện một lần trong mục Ngữ pháp N3.
- [x] Trong [Try N3](https://websitereviewjlpt.vercel.app/learn/grammar), chọn hoặc bỏ bài khỏi phạm vi tổng ôn ngay trên thẻ. Luyện bài từ danh mục chỉ tải bộ câu hỏi của bài vừa chọn.
- [x] Trong [bài 01](https://websitereviewjlpt.vercel.app/learn/grammar/01), kiểm tra Luyện bài, Ôn nghĩa và Luyện cách nối. Đóng bằng Esc hoặc nút Đóng, giữ vị trí đọc và trả tiêu điểm về nút mở.
- [x] Kiểm tra liên kết cũ, tải lại câu đang làm, gõ tiếng Nhật và ôn riêng không ghi đè điểm cả bài. Đã thử trên 21 bài, 157 cách dùng và 330 câu luyện.
- [x] Tài khoản thử lưu tiến độ Try N3 trên máy chủ và khôi phục ở phiên thứ hai. [Xem kết quả](docs/audit-2026-12-27/kiem-tra-vercel.md).

## 1. Đánh giá và lý do chọn

**Đánh giá của người dùng.** Trên App Store Việt Nam, [Bunpro](https://apps.apple.com/vn/app/bunpro-japanese-srs/id1615337616) và [Renshuu](https://apps.apple.com/vn/app/renshuu-japanese-learning/id1542730063) cùng đạt 4,9/5 với lần lượt 21 và 30 lượt đánh giá. [Migii JLPT](https://apps.apple.com/vn/app/migii-jlpt-jlpt-test-n5-n1/id1463267540) đạt 4,7/5 với khoảng 5.900 lượt. Các số này có thể thay đổi, thuộc về toàn bộ ứng dụng iOS và có cỡ mẫu rất khác nhau. Chưa có bộ điểm người dùng chung cho phần ngữ pháp trên cả năm website.

**Điểm phù hợp với dự án do mình chấm.** Mỗi cột nhận 0 nếu chưa xác minh trên phần công khai, 1 nếu đáp ứng một phần và 2 nếu có luồng sử dụng rõ. Chỉ so các tính năng phục vụ việc biến slide thành bài N3. Chưa thử phần trả phí. Điểm thấp có thể do thiếu bằng chứng công khai.

| Website | Giải thích và cách nối | So sánh sắc thái | Ví dụ theo ngữ cảnh | Tự nhớ và luyện | Ôn theo tiến độ | Tổng |
|---|---:|---:|---:|---:|---:|---:|
| [Bunpro](https://bunpro.jp/grammar_points/うちに) | 2 | 2 | 2 | 2 | 2 | **10/10** |
| [Renshuu](https://www.renshuu.org/grammar/202/) | 2 | 1 | 2 | 2 | 1 | **8/10** |
| [Kanshudo](https://www.kanshudo.com/grammar/) | 2 | 1 | 2 | 1 | 1 | **7/10** |
| [JLPT Sensei](https://jlptsensei.com/learn-japanese-grammar/うちに-uchi-ni-meaning/) | 2 | 1 | 2 | 0 | 0 | **5/10** |
| [Migii JLPT](https://jlpt.migii.net/vi/practice/n3) | 0 | 0 | 0 | 1 | 2 | **3/10** |

| Nguồn tham khảo | Cách áp dụng cho người học Việt |
|---|---|
| [Bunpro – trang mẫu](https://bunpro.jp/grammar_points/うちに), [cách ôn](https://community.bunpro.jp/t/bunpro-faq-frequently-asked-questions/876), [gợi ý](https://community.bunpro.jp/t/major-update-hints-31st-july-2022/50394) | Cho xem cấu trúc, ý nghĩa, mẫu dễ nhầm. Khi ôn, thay ngữ cảnh và cho tự điền. Gợi ý tăng dần trước khi xem đáp án. |
| [Bài đánh giá của Tofugu](https://www.tofugu.com/reviews/bunpro/) | Điểm mạnh là giải thích khác biệt giữa những mẫu gần nghĩa. Nhiều lộ trình chồng nhau dễ gây rối. Chọn một đường chính theo bài giảng, thêm ô tra nhanh. |
| [Renshuu – từ điển và ví dụ](https://www.renshuu.org/grammar/202/), [mô tả bộ bài tập](https://apps.apple.com/vn/app/renshuu-japanese-learning/id1542730063) | Tra bằng mẫu tiếng Nhật hoặc nghĩa tiếng Việt. Dùng sơ đồ nối và liên kết mẫu có quan hệ với nhau. |
| [JLPT Sensei – bài うちに](https://jlptsensei.com/learn-japanese-grammar/うちに-uchi-ni-meaning/) | Đặt bảng cách nối gọn ở đầu bài. Tách nút hiện cách đọc và bản dịch để người học tự đọc trước. |
| [Kanshudo – bài うちに](https://www.kanshudo.com/grammar/うちに) và [Grammar Match](https://www.kanshudo.com/play/grammarmatch_first) | Điền vào câu bằng cách chọn cụm phù hợp. Khi xếp câu, hỗ trợ bấm từng cụm và bàn phím để không phụ thuộc kéo thả. |
| [Migii – luyện theo kỹ năng](https://jlpt.migii.net/vi/practice/n3) | Tách câu từng sai khỏi câu chủ động lưu. Đưa cả hai trở lại đúng ngữ cảnh khi ôn. Nhiều nội dung yêu cầu đăng nhập nên chưa đủ căn cứ để chấm phần lý thuyết. |

## 2. Học viên sẽ thao tác thế nào?

Trong bản mã tại máy, **Các thể động từ** có 12 bài, 24 câu luyện. **Kính ngữ** có 5 chủ đề, 10 câu luyện. Giữ nguyên hai mục và lịch sử học. Trong **Học bài**, mục **Ngữ pháp N3** có thẻ **Try N3** bên dưới, cùng cách trình bày với Từ vựng N3 và Tango N3. Khi mẫu yêu cầu thể ない hoặc cách nói kính ngữ, mở liên kết ôn nền tảng rồi quay lại đúng vị trí.

| Màn hình | Thao tác | Kết quả |
|---|---|---|
| Học bài → Ngữ pháp N3 | Mở **Try N3**, tìm mẫu hoặc chọn **Học tiếp** | Thấy số bài đã học, bài đang học, mẫu tiếp theo và điều kiện mở các bài còn lại. |
| Bài 01 | Mở mẫu 1 và tích **Đã học mẫu này** | Mẫu 2 hiện ngay bên dưới. Sau khi tích đủ 9 mẫu, có thể mở Bài 02 hoặc luyện cả Bài 01. |
| Một mẫu | Đọc tình huống, dự đoán nghĩa, mở cách nối, ví dụ và so sánh | Có thể tắt furigana, ẩn dịch Việt, nghe từng câu, đánh dấu mẫu và chuyển đến phần luyện. |
| Tổng ôn theo bài | Chọn **Thêm vào tổng ôn** ở một hoặc nhiều bài đã bắt đầu học | Luyện chung các mẫu đã tích, theo bộ lọc đang dùng. Bỏ bài khỏi lượt ôn vẫn giữ nguyên tiến độ. |
| Trắc nghiệm 20 câu | Chọn A, B, C hoặc D rồi nhấn **Kiểm tra** | Xem câu tiếng Nhật, ghi chú và giải thích từng đáp án. Sau khi làm đủ, xem lại kết quả, làm lại câu sai hoặc làm lại cả bộ. |
| Tổng kết | Xem số đúng lần đầu, câu dùng gợi ý, câu bỏ qua và mẫu cần ôn | Nút **Luyện lại phần yếu** hoặc **Bài tiếp theo**. Không suy ra đỗ JLPT từ điểm bài học. |
| Tiến độ → Ôn hôm nay | Mở mục đến hạn | Vào đúng mẫu và câu cần ôn. Quay lại bài đang học không mất câu trả lời dở. |

## 3. TODO triển khai

**[Kết quả tích hợp và kiểm tra theo bài](docs/ngu-phap-n3/README.md)** · 21 mục học, 157 cách dùng, 314 ví dụ và 330 câu luyện. Đã kiểm tra 395 dòng trong [bảng nguồn](docs/ngu-phap-n3/doi-chieu.csv). Bài 17 là phần ôn theo đề chung. [NP08 đã kiểm tra trên Vercel](docs/ngu-phap-n3/kiem-tra-vercel.md). [NP19 đã hoàn tất trong phạm vi giả lập](docs/ngu-phap-n3/kiem-tra-vercel.md#np19).

**Lần kiểm tra bài 01** · NP01–07 chạy trên bản dựng riêng với 8 cách dùng và 16 câu ban đầu. Sau vòng rà lại, bài 01 có 9 cách dùng và 19 câu, đã chạy lại kiểm tra. Đã thử đọc, lưu, bỏ lưu, trả lời, bỏ qua, tải lại, ôn một câu, khôi phục dữ liệu và mở hai chuyên đề cũ. NP08 đã thử bản dựng cục bộ ở 320, 360, 768 và 1366 px. Bản phát hành đã qua cùng các kích thước, kiểm tra IME mô phỏng, phím Enter và khôi phục tiến độ khách sang trình duyệt độc lập. Tài liệu gốc và dữ liệu OCR nằm ngoài thư mục public.


Các mã NP tách riêng khỏi 27 mục sửa lỗi cũ. Ô hoàn thành cần có kết quả thử và nơi lưu minh chứng. Các con số, đường dẫn và ngưỡng bên dưới là đề xuất cho bài thí điểm, có thể điều chỉnh sau khi đọc slide.

**Đã thử riêng bản minh họa** trên Chromium ở 320, 360, 768 và 1366 px. Đã kiểm tra bật tắt furigana, mở dịch riêng từng câu, đổi lựa chọn, quay lại lý thuyết, luyện lại câu sai và làm lượt mới. Kịch bản đúng 1/2 rồi ôn đúng vẫn giữ điểm 1/2. Bản minh họa chưa kết nối lịch ôn, tài khoản hay kho học liệu. Phát âm phụ thuộc giọng Nhật trên máy và chưa kiểm tra bằng loa.

### P0 · Hoàn thành một bài thật từ đầu đến cuối

- [x] **NP01 · Kiểm kê slide bài đầu.** Tạo bảng số trang → mẫu → nghĩa → ví dụ → bài tập theo [mẫu biên soạn](docs/soan-ngu-phap-tu-slide.md). Nghiệm thu khi từng trang có trạng thái, kể cả trang ảnh, trang trùng, trang bìa và trang mờ.
- [x] **NP02 · Chốt cấu trúc dữ liệu.** Phân biệt bài, mẫu, nghĩa, ví dụ và câu hỏi. Dùng ID ổn định qua các lần cập nhật. Kiểm tra tự động phải phát hiện ID trùng, nguồn thiếu, liên kết hỏng và đáp án ngoài danh sách.
- [x] **NP03 · Soạn bản nháp bài 01.** Viết giải thích tiếng Việt, cách nối, sắc thái và tình huống cho từng nghĩa. Gắn nguồn theo trang và phân biệt phần tự biên soạn. Đối chiếu lại với NP01, ghi mọi điểm chưa giải quyết.
- [x] **NP04 · Thêm mục học N3.** Mở danh mục tại `/learn/grammar` và bài tại `/learn/grammar/[lessonId]`. Thử khách, người đã học, danh mục trống, N2/N1 và liên kết cũ. Hai chuyên đề hiện tại vẫn mở được, số đã học không đổi.
- [x] **NP05 · Trang mẫu ngữ pháp.** Từ mục lục mở đúng nghĩa bằng liên kết sâu. Hiện cấu trúc, ví dụ có furigana và bản dịch riêng, chú thích lỗi và liên kết kiến thức nền. Nút quay lại giữ vị trí đọc. Khi thiếu giọng Nhật vẫn đọc được câu và thấy thông báo rõ.
- [x] **NP06 · Luyện và giải thích.** Mỗi mẫu thí điểm có ít nhất 2 câu khác ngữ cảnh, mỗi nghĩa được luyện ít nhất một lần. Mỗi câu trắc nghiệm có một đáp án phù hợp, lý do cho từng lựa chọn. Thử đúng, sai, bỏ qua, bấm hai lần và tải lại. Câu chưa duyệt không được chấm.
- [x] **NP07 · Tiến độ và ôn lại.** Lưu theo hồ sơ, nối Học tiếp, Tiến độ và lịch ôn hiện có. Thử thoát ở giữa bài, mở lại, làm sai rồi sửa, ôn riêng một câu, xóa ghim và khôi phục bản sao. Không tự hoàn thành cả bài khi ôn một câu.
- [x] **NP08 · Duyệt và phát hành bài đầu.** Xem trước bằng cùng giao diện học viên. Kiểm tra lại nội dung, nguồn, quyền sử dụng, đáp án, bàn phím và các chiều rộng 320, 360, 768, 1366 px. Thử khôi phục học liệu từ bản sao sạch. Chỉ đánh dấu sau khi kiểm tra bản đã phát hành.

### P1 · Mở rộng khi bài đầu đã chạy ổn

- [x] **NP09 · Tra cứu.** Tìm theo mẫu, cách đọc, nghĩa Việt có hoặc không dấu, số bài và nhóm nghĩa. Tìm “うちに” hoặc “trong luc” đều đến được mẫu phù hợp nếu đã có. Tách các nghĩa cùng mặt chữ.
- [x] **NP10 · So sánh mẫu dễ nhầm.** Đặt hai mẫu trong cùng tình huống, giải thích điều thay đổi khi thay mẫu. Nếu cả hai cách đều tự nhiên, ghi rõ và loại tình huống đó khỏi câu hỏi có một đáp án.
- [x] **NP11 · Tự điền tiếng Nhật.** Gợi ý lần lượt theo ý nghĩa, cách nối rồi đáp án. Chỉ chấp nhận các biến thể đã duyệt. Thử bàn phím Nhật IME, không nộp khi Enter đang xác nhận chuyển chữ. Tách điểm tự làm khỏi lượt có trợ giúp.
- [x] **NP12 · Dạng bài JLPT.** Ngoài chọn mẫu, thêm sắp xếp câu có dấu ★ và điền đoạn văn. Kiểm tra thứ tự đầy đủ, vị trí ★, đoạn văn và lý do. Không mất ngữ cảnh ở trang ôn hoặc kết quả.
- [x] **NP13 · Sổ tay và ôn cách quãng.** Lọc riêng Đã lưu, Từng sai và Đến hạn. Luân phiên câu cùng nghĩa. Bỏ lưu không xóa lỗi sai. Khi không còn câu mới, báo đang luyện lại.
- [x] **NP14 · Kết nối đề và bài dịch.** Từ lời giải đã duyệt mở đúng mẫu. Từ bài học quay về đúng câu đề hoặc câu dịch. Ẩn liên kết khi đích chưa xuất bản, không lộ lời giải trong lượt thi.
- [x] **NP15 · Nhập các bài tiếp theo.** So sánh phiên bản trước khi nhập, phát hiện mẫu trùng và bổ sung ví dụ vào đúng nghĩa. Thử nhập lại cùng slide hai lần, đổi số bài, tách một nghĩa và rút câu lỗi. Giữ lịch sử cũ và kiểm tra sao lưu, khôi phục.

### P2 · Cá nhân hóa sau khi có đủ bài

- [x] **NP16 · Tổng ôn nhiều bài.** Chọn phạm vi, ưu tiên mẫu yếu và loại câu trùng. Hiện số câu thực có nếu ngân hàng câu hỏi ít hơn yêu cầu.
- [x] **NP17 · Báo cáo theo mẫu.** Hiện số lần tự làm đúng, số lần cần gợi ý, lỗi nối từ và nhầm nghĩa. Bấm một lỗi phải mở được câu tương ứng. Không xếp hạng khi dữ liệu quá ít.
- [x] **NP18 · Tự đặt câu và luyện dịch.** Cho viết trước, xem câu tham khảo sau. AI là tùy chọn khi có cấu hình. Nếu dịch vụ lỗi, giữ bản nháp và không tự cho điểm.
- [x] **NP19 · Rà soát thiết bị và tốc độ trong phạm vi giả lập.** Thử WebKit giả lập iPhone, Android ảo, trình đọc màn hình và mạng chậm. Kiểm tra việc tải bài theo nhu cầu, thời gian mở, phát âm và cảnh báo khi thiếu giọng.
  - [x] Kiểm tra đủ 21 mục bằng Chromium và WebKit giả lập cảm ứng, bốn chiều rộng và mạng chậm.
  - [x] Đo thời gian mở bài, giọng Nhật trên Chrome Windows và cảnh báo khi không có giọng. Xem [bảng số đo](docs/ngu-phap-n3/kiem-tra-vercel.md).
  - [x] Kiểm tra trợ năng tự động và trình đọc màn hình ảo trên sáu màn hình, gồm cả trắc nghiệm 20 câu.
  - [x] Kiểm tra đủ 330 câu luyện theo bài trên WebKit, Chromium và Chrome Android ảo.
  - [x] Sửa tải trước ngoài ý muốn và đo lại trên 5 màn hình. Kiểm tra WebKit và Chrome Android ảo đạt 12 bài chia động từ và 5 bài kính ngữ.
  - [x] Chấm đủ 3.140 câu và lưu 157 lượt hoàn thành trên cả WebKit và Chromium, kể cả chiều rộng 320 px.
  - [x] Thử đóng cửa sổ bằng cảm ứng, mở bài tập từ liên kết và tải lại. Kiểm tra tiêu điểm, vị trí đọc và vùng chạm ở 5 kích thước dọc, ngang.
  - [x] Chạy Chrome và TalkBack trên Android 16 ảo. Kiểm tra chấm đáp án, tiếp tục sau tải lại, phát âm, nhập tiếng Nhật bằng IME mô phỏng và ghép bốn mảnh ★.
  - [x] Kiểm tra vùng chạm của nút Đóng và khôi phục tiêu điểm khi tăng cỡ chữ từ 100% đến 200%. Đã thử 32 tổ hợp trên WebKit và Chromium.
  - [x] WebKit giả lập iPhone 13 và trình đọc ảo. Mở Bài 01, thử cả hai ví dụ, cảnh báo thiếu giọng, bản dịch, chấm câu, tải lại và đóng về đúng mẫu.
  - [x] Thử giọng đọc bị treo. Sau 12 giây chưa có sự kiện bắt đầu, hiện hướng dẫn dưới đúng ví dụ. Nhấn Nghe lại để phát lại. Đã kiểm tra trên Android ảo và WebKit.
  - [x] Xác minh lại trên Android 16 ảo với Chrome và TalkBack. Kiểm tra giọng Nhật, lưu câu 2, đóng về đúng mẫu, IME và ghép bốn mảnh ★.

  Phạm vi này không bao gồm VoiceOver trên iOS, âm thanh qua loa hay bàn phím tiếng Nhật trên điện thoại thật.

## 4. Quy tắc để dữ liệu và giao diện không lệch nhau

- **Mức độ học.** “Đã học” dựa trên các mẫu đã tích theo thứ tự. Chỉ mở trang, lưu mẫu yêu thích hoặc luyện riêng đều không thay thế dấu tích. Điểm luyện tính riêng, cần trả lời đủ câu và tự làm đúng ít nhất 80% để đạt. Điểm này không ảnh hưởng đến việc mở bài kế tiếp.
- **Chấm điểm.** Ở P0, cho đổi lựa chọn trước khi nhấn Kiểm tra. Lưu kết quả đầu tiên theo lượt và ID câu. Sau khi lộ đáp án, làm lại chỉ để củng cố. Ở P1, câu dùng gợi ý ghi riêng và không cộng vào số tự làm đúng. Câu trả lời mở chưa duyệt không vào mẫu số.
- **Lịch ôn.** P0 dùng lịch hiện có của `recordStudyItem` cho câu đã chấm. Sai thì cần ôn, đúng liên tiếp thì hẹn sau 2, 4, 8 rồi 16 ngày. Không tạo lịch thứ hai khi thêm ôn theo nghĩa. Nhấn xem lý thuyết, làm lại ngay sau khi thấy đáp án hoặc tải lại không tăng chuỗi đúng.
- **Phiên bản.** Đổi văn phong giữ ID. Khi thay ý nghĩa hoặc đổi đáp án, ghi phiên bản mới, lưu lịch sử cũ và yêu cầu làm lại phần bị ảnh hưởng. Nếu câu bị gỡ, mở mục lục bài kèm thông báo thay vì dẫn tới trang trống.
- **Riêng tư.** Chỉ đưa nội dung đã duyệt lên trang học. Slide gốc, ghi chú nội bộ, tên người học và đáp án chưa xác nhận không để trong thư mục công khai. Dùng cơ chế sao lưu theo hồ sơ hiện có. Không hứa đồng bộ tự động.

## 5. Điểm cần sửa trong mã khi thực hiện

| Khu vực | Việc cụ thể |
|---|---|
| [Danh mục](lib/learningCatalog.ts) và [thẻ khóa học](components/LearningCards.tsx) | Thêm khóa theo bài giảng, đếm từ mục đã xuất bản. Giữ riêng dữ liệu động từ và kính ngữ. |
| [Lọc cấp độ và lịch ôn](lib/study.ts) | Tách cấp độ khỏi nhóm nội dung. Hiện tại thêm ID vào `n3Courses` có thể xếp nhầm khóa mới vào Từ vựng. Kiểm tra cả ID khóa và tiền tố phiên ngữ pháp. |
| [Bộ phát câu hỏi](components/LearningQuizPlayer.tsx) và [lịch sử cũ](lib/learningStorage.ts) | Hiện chỉ nhận hai chuyên đề và chấm ngay lúc chọn. Bổ sung chế độ xác nhận riêng cho bài mới. Không thay hành vi cũ ngoài ý muốn. |
| [Khôi phục phiên](components/useStudy.ts) và [Tổng quan](components/StudyOverview.tsx) | Dùng khóa bài dạng `grammar:patterns:<lessonId>`, khóa câu `grammar:<questionId>` với ID câu có tiền tố riêng. Trả về đúng `?target=<questionId>#practice`, giữ các tham số khác. |
| [Sao lưu](lib/progressBackup.ts) | Kiểm tra phiên, đánh dấu, kết quả và ghi chú có trong bản sao. Nếu thêm khóa mới, cập nhật danh sách cho phép và kiểm tra phiên bản trước khi nhập. |
| [Khôi phục học liệu](docs/learning-content.md) và [kiểm kê](scripts/audit-content.mjs) | Dự án bỏ qua JSON học liệu trong Git. Chuẩn bị nguồn khôi phục và cập nhật danh sách tệp, mã kiểm tra, chỉ mục cùng lúc. Không trông chờ website cũ cung cấp tệp bài mới chưa từng phát hành. |

**Thứ tự thực hiện khi nhận slide** — làm NP01–NP03 cho bài đầu, dùng bản nháp đã đối chiếu làm dữ liệu thử cho NP04–NP07, qua NP08 rồi mới nhân rộng sang các bài tiếp theo.
