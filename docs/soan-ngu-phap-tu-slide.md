# Soạn một bài Ngữ pháp N3 từ slide

[Dự án và TODO](../TODO_NGU_PHAP_N3.md) · [Thử giao diện học viên](mau-ngu-phap-n3.html)

**Đầu vào tối thiểu là bộ slide của một bài.** Có thể nhận PPTX, PDF hoặc ảnh theo thứ tự trang. Nếu chưa có đáp án gốc, vẫn soạn được bản nháp. Những chỗ cần xác nhận sẽ được gom thành một danh sách kèm số trang.

Lần biên soạn bộ N3 gồm 28 tệp được ghi trong [phiếu đã xử lý](ngu-phap-n3/README.md) và [bảng nguồn từng trang](ngu-phap-n3/doi-chieu.csv). Giữ mẫu trống bên dưới để dùng cho lần nhập tiếp theo.

## A. Phiếu xử lý mỗi lần nhận tài liệu

Sao chép phiếu này cho từng bài. Chỉ đánh dấu khi đã kiểm tra lại, ghi phiên bản và kết quả ngay dưới phiếu. Để tài liệu gốc ở nơi riêng tư.

| Thuộc tính | Ghi khi nhận |
|---|---|
| Bài, cấp độ, tên theo slide | … |
| Tệp, phiên bản, số trang hoặc số ảnh | … |
| Mục tiêu sau bài học | Học viên có thể … trong tình huống … |
| Số mẫu, số nghĩa, số ví dụ, số bài tập | Tách số lấy từ slide và số tự soạn |
| Điều kiện học trước | Liên kết thể động từ, kính ngữ hoặc bài trước nếu có |
| Trạng thái | Nháp / Chờ đối chiếu / Đã duyệt / Đã xuất bản |
| Kiểm tra lần cuối | Ngày, người duyệt, nội dung còn vướng, đường dẫn xem trước |

- [ ] **S01 · Đọc đủ trang.** Xem cả văn bản lẫn hình trình chiếu. Chú ý chữ đặt trên ảnh, bảng, màu nhấn, mũi tên, phần gạch chân, furigana, chú thích và đáp án hiện dần. Ghi rõ phần không đọc được.
- [ ] **S02 · Lập bản đồ nội dung.** Ghi số trang thực tế và số in trên slide nếu khác. Mỗi trang phải có dòng trong bảng đối chiếu. Một trang có ba mẫu cần ba liên kết. Trang lặp do hiệu ứng chỉ tạo một nội dung.
- [ ] **S03 · Xác định từng nghĩa.** Đối chiếu với danh mục trước. Cùng mẫu và cùng nghĩa thì liên kết lại. Cùng chữ nhưng khác cách dùng thì thêm nghĩa riêng. Giữ thứ tự giảng và tên tác giả đặt cho bài.
- [ ] **S04 · Viết lại bài bằng tiếng Việt.** Bắt đầu từ tình huống, diễn giải ý định người nói, cách nối, giới hạn và lỗi người Việt dễ mắc. Bảo toàn phủ định, thời, chủ thể, mức lịch sự và điều kiện trong bản dịch.
- [ ] **S05 · Soạn ví dụ.** Mỗi nghĩa nên có hai ví dụ khác ngữ cảnh, một câu để nhận biết và một câu để vận dụng. Gắn nguồn từng ví dụ. Khi slide thiếu, tự viết thêm và đánh dấu rõ. Đọc thử câu sau khi bỏ ký hiệu furigana.
- [ ] **S06 · Soạn bài tập.** Trộn vị trí đáp án. Mỗi phương án sai kiểm tra một lỗi cụ thể. Thay từng phương án vào câu hoàn chỉnh. Nếu hai lựa chọn đều dùng được, sửa câu dẫn hoặc chuyển sang phần so sánh.
- [ ] **S07 · Rà lại theo nguồn.** Đọc từng dòng bảng đối chiếu, kiểm tra mẫu, ví dụ, bản dịch và đáp án. Nếu slide mâu thuẫn với tài liệu tham khảo, giữ nguyên nội dung nguồn trong phiếu riêng, nêu phương án đề xuất và lý do.
- [ ] **S08 · Xem trước và thử.** Bật/tắt cách đọc, mở bản dịch, nghe, chọn sai, dùng gợi ý, làm đúng, tải lại, mở mục ôn. Khi có bài chưa duyệt, kiểm tra không ghi điểm hoặc tạo lịch ôn từ câu đó.
- [ ] **S09 · Bàn giao.** Gửi bản học viên, bảng đối chiếu, đáp án và lý do, danh sách chỗ chưa rõ, kết quả kiểm tra. Khi chưa đủ nguồn thì vẫn bàn giao phần đọc được ở trạng thái nháp.

### Bảng đối chiếu bắt buộc trong hồ sơ biên soạn

| Trang | Nội dung nhận diện | Đích trong bài | Cách xử lý | Nguồn và trạng thái |
|---|---|---|---|---|
| … | Tiêu đề / cấu trúc / ví dụ / câu hỏi / ảnh | ID mẫu, nghĩa, ví dụ hoặc câu | Giữ / diễn giải / gộp / không đưa vào bài | Slide … · Đã đối chiếu / Chờ đọc lại |
| — | Phần bổ sung | ID nội dung mới | Tự soạn hoặc tra cứu | Nguồn tham khảo nếu có · Chờ duyệt |

## B. Khung mỗi mẫu ngữ pháp

| Thứ tự đọc | Nội dung phải viết | Hành động của người học |
|---|---|---|
| 1. Tình huống | Một nhu cầu giao tiếp cụ thể và câu tiếng Nhật ngắn | Đoán ý trước khi hiện dịch |
| 2. Ý nghĩa | Nghĩa chính, sắc thái, đối tượng nói, cách dùng ở văn nói hoặc viết khi có căn cứ | Mở từng nghĩa |
| 3. Cách nối | Bảng loại từ, hình thức ngay trước mẫu, kết quả sau khi ghép. Chỉ đưa các loại từ thực sự dùng được | Xem lại bài nền tảng |
| 4. Ví dụ | Nhật, cách đọc, dịch Việt, cụm trọng tâm và lý do dùng | Nghe, bật/tắt furigana, mở dịch từng câu |
| 5. Dễ nhầm | Một lỗi thường gặp, câu sửa và giải thích. Mẫu gần nghĩa chỉ đưa vào khi có so sánh hữu ích | Đổi mẫu để thấy sắc thái thay đổi |
| 6. Luyện | Nhận dạng → vận dụng → ôn ở ngữ cảnh khác. Ghi đáp án, lý do từng phương án và gợi ý | Chọn, kiểm tra, xem vì sao, làm lại |
| 7. Tổng kết | Một câu nhắc nhớ, mẫu còn yếu, nút quay lại bài | Ôn phần yếu hoặc học mẫu kế |

### Cách lưu để sửa slide mà không mất tiến độ

| Đối tượng | Trường tối thiểu đề xuất |
|---|---|
| Bài | `lessonId`, phiên bản, cấp độ, tên, mục tiêu, thứ tự các nghĩa, điều kiện học trước, trạng thái |
| Mẫu | `patternId`, dạng hiển thị, từ khóa Nhật/Việt, cách viết khác, các nghĩa |
| Nghĩa | `senseId`, phạm vi dùng, cách nối theo loại từ, sắc thái, lưu ý, mẫu liên quan |
| Ví dụ | `exampleId`, `senseId`, câu Nhật, cách đọc, bản dịch, phần cần làm nổi, ghi chú |
| Câu hỏi | `questionId`, `senseId`, dạng câu, đề, đoạn văn nếu có, lựa chọn hoặc đáp án chấp nhận, lý do, gợi ý, phiên bản, trạng thái |
| Hồ sơ nguồn riêng | ID nội dung, loại nguồn, phiên bản slide và số trang hoặc URL, vấn đề cần xác nhận, người duyệt và ngày duyệt |

Giữ ID độc lập với vị trí trang và thứ tự câu. Một nghĩa xuất hiện lại có thể liên kết từ nhiều bài. Đếm tiến độ bài theo bài, thống kê vốn ngữ pháp theo nghĩa duy nhất. Tránh cộng hai lần một mẫu đã biết.

## C. Ví dụ biên soạn thử · 〜うちに

**Đây là ví dụ tự viết để minh họa quy trình, chưa phải Bài 01 của lớp.** Chỉ khai thác nghĩa “tranh thủ khi điều kiện còn thuận lợi”. Cách nối và sắc thái tham khảo [Bunpro](https://bunpro.jp/grammar_points/うちに) và [JLPT Sensei](https://jlptsensei.com/learn-japanese-grammar/うちに-uchi-ni-meaning/).

**Mục tiêu** — Khi sắp hết một khoảng thời gian thuận lợi, học viên nói được việc mình muốn làm trước khi điều kiện thay đổi.

**Tình huống** — Bạn sắp vào đường hầm, sóng điện thoại có thể yếu đi. Bạn muốn gửi vị trí cho bạn mình ngay bây giờ.

> 電波が強いうちに、友達に今の位置を送っておこう。<br>
> Tranh thủ lúc sóng còn mạnh, mình gửi trước vị trí hiện tại cho bạn nhé.

| Loại từ | Cách nối minh họa | Cụm đã ghép |
|---|---|---|
| Tính từ い | Giữ い + うちに | 強いうちに · lúc còn mạnh |
| Tính từ な | Gốc + な + うちに | 静かなうちに · lúc còn yên tĩnh |
| Danh từ | Danh từ + の + うちに | 学生のうちに · khi còn là sinh viên |
| Động từ diễn tả trạng thái tiếp diễn | Vている + うちに | 晴れているうちに · khi trời còn nắng |

**Ví dụ thứ hai** — 図書館が静かなうちに、レポートを仕上げたい。<br>
Tôi muốn tranh thủ lúc thư viện còn yên tĩnh để hoàn thành bài báo cáo. Người nói dự đoán lát nữa có thể ồn hơn.

**Phân biệt** — Với ý nghĩa đang học, うちに gợi cơ hội có thể qua mất. 間に thường đặt sự việc trong một khoảng thời gian. Có ngữ cảnh dùng được cả hai. Không dùng cặp này làm hai đáp án loại trừ nhau nếu câu dẫn chưa nói rõ sắc thái.

**Câu 1 · Nối từ** — 部屋が静か（　）うちに、録音しておこう。

| Chọn | Giải thích sau khi trả lời |
|---|---|
| A. に | 静かに là dạng trạng từ, không nối trực tiếp với うち trong cấu trúc này. |
| B. な | Đúng. 静か là tính từ な, cần な trước うち. |
| C. の | の dùng với danh từ như 学生 trong bảng trên. |
| D. で | 静かで nối với một vị ngữ khác, không tạo cụm 静かなうちに. |

**Câu 2 · Vận dụng** — 学生（　）うちに、いろいろな町を旅したい。<br>
“Tôi muốn đi thăm nhiều thị trấn khi còn là sinh viên.” Chọn A. な · B. に · C. の · D. を. Đúng là C vì 学生 là danh từ. A dùng với tính từ な. B đánh dấu các quan hệ như đích đến, D đánh dấu các quan hệ như đối tượng hành động. Cả hai đều không nối 学生 với うち theo nghĩa cần diễn đạt.

**Gợi ý khi sai** — Xác định loại từ ngay trước chỗ trống. Nếu vẫn chưa nhớ, mở đúng dòng trong bảng cách nối. Sau khi xem đáp án, thử một câu với từ khác thay vì chấm lại câu vừa xem.

## D. Kết quả trả lại cho mỗi bộ slide

1. **Bản học viên** gồm mục tiêu, từng mẫu và bài tập theo đúng thứ tự giảng.
2. **Bản đáp án** có giải thích từng lựa chọn và quy tắc cho đáp án tương đương.
3. **Bảng đối chiếu** ghi đủ trang, nội dung tự soạn thêm và phần cần làm rõ.
4. **Phiếu kiểm tra** ghi số mẫu, số câu đủ điều kiện chấm, phần còn thiếu và các thao tác đã thử. Chỉ ghi đã phát hành khi kiểm tra được trên website thực tế.
