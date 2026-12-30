# Rà soát dữ liệu, tiến độ và giao diện JLPT

Cập nhật ngày 30/12/2026 · [Website](https://websitereviewjlpt.vercel.app/) · [Kết quả theo từng mục](docs/audit-2026-12-27/kiem-tra-vercel.md) · [Try N3](TODO_NGU_PHAP_N3.md)

**Đạt 24/27 mục** · P0 đạt 4/4, P1 đạt 16/17, P2 đạt 4/6. Còn mở 20, 23 và 26. [Các điều kiện cần bổ sung](#phần-đã-xử-lý-trong-các-mục-còn-mở).

**Tài khoản đã hoạt động trên Production.** Đã kiểm tra đăng ký, đăng nhập, đăng xuất, đồng bộ Try N3 và bảo vệ bản lưu mới hơn giữa hai phiên trình duyệt. Đã đối chiếu 39 JSON, 92 ảnh, 116 bài từ vựng và 21 bộ bài tập ngữ pháp. Token Turso có thời hạn 90 ngày. [Gia hạn trước 29/03/2027](HUONG_DAN_TURSO.md#gia-hạn-kết-nối-production).

**Trước khi sửa** — Nội dung JSON trên [website đang hoạt động](https://websitereviewjlpt.vercel.app/) khớp với bản máy theo phép so bên dưới. Website vẫn có lỗi chấm điểm, lưu đề, hiển thị và truy cập tài khoản. Chưa thể xác nhận toàn bộ đáp án và bản dịch đúng về học thuật.

Các ô trống là việc còn mở. Dấu [x] xác nhận đã sửa và kiểm tra tại máy, trừ khi ghi rõ đã kiểm tra trên web công khai. Mô tả từng lỗi bên dưới ghi nhận tình trạng trước sửa. Xem nhật ký cuối tệp để biết kết quả mới. P0 cần xử lý trước khi dùng kết quả để đánh giá học viên. P1 nên hoàn tất trong đợt sửa kế tiếp. P2 là cải tiến hoặc kiểm tra bổ sung. Chỉ đánh dấu xong sau khi thử lại điều kiện ghi ở mỗi mục.

## P0 · Tài khoản và kết quả học

- [x] **01. Khôi phục đăng nhập trên web công khai.** Đã nghiệm thu trên [bản Production](https://vercel.com/anhvy0904s-projects/websitereviewjlpt/DCBRc1ZLpYCWcoAwTNqykAZKFc6d). Trước khi sửa, [API phiên](https://websitereviewjlpt.vercel.app/api/account) trả HTTP 200 nhưng `available=false`. Đã xác nhận cả [đăng nhập](https://websitereviewjlpt.vercel.app/login) và [đăng ký](https://websitereviewjlpt.vercel.app/register) bị khóa. Kiểm tra cấu hình Turso của đúng môi trường triển khai theo [hướng dẫn](HUONG_DAN_TURSO.md). Nghiệm thu khi API báo sẵn sàng, tài khoản thử đăng ký, đăng xuất, đăng nhập lại được và khách vẫn học được. [Ảnh màn hình](docs/audit-2026-12-27/dang-ky.jpg).
- [x] **02. Tách đáp án đề xuất khỏi điểm đã duyệt.** Bản nhập gốc có 217/219 đáp án. Trong kho gốc cả 219 câu vẫn giữ `needs_review`. Bản luyện riêng ở mục 07 đã mở chấm cho lượt mới. Với đề 12/2021, trả lời một câu rồi nộp vẫn thấy “CHƯA ĐẠT”. Dùng chung điều kiện kiểm duyệt cho `lib/scoring.ts`, `QuestionCard`, trang luyện, kết quả, tiến độ và ôn tập. Khi chưa có câu được duyệt, hiển thị “Chưa đủ dữ liệu để chấm”, không kết luận đỗ/trượt hoặc tính vào năng lực. Thử thêm đề có cả hai loại câu và đề đã duyệt.
- [x] **03. Ngừng ghi sai cho câu thiếu đáp án.** Đã tái hiện bằng cách khôi phục lượt có lựa chọn 2 ở `n3-2025-07-q072` rồi nộp. Dữ liệu ghi `correct=false`, `mistakes=1` và Ôn tập báo “Từng làm sai”. Kiểm tra cả `n3-2025-12-q059`. Loại hai câu khỏi mẫu số chấm điểm, thống kê sai và lịch ôn tự động. Giữ câu trả lời, ghim và lịch sử gốc khi xử lý các bản ghi cũ.
- [x] **04. Bổ sung đoạn văn và hình cho Ôn tập.** Trong `app/review/page.tsx`, giữ liên kết từ câu tới đoạn theo từng đề và hiển thị `PassageViewer` như trang kết quả. Có 144 câu gắn đoạn, trong đó 84 câu thuộc đề đã xuất bản. Thử câu điền đoạn 19 của Best Moshi 02 và câu 72 tháng 7/2025. Người học phải đọc được ngữ cảnh, bảng và ảnh liên quan trước khi chọn.

## P1 · Đề thi và học liệu

- [x] **05. Thống nhất quy tắc kiểm tra khi tạo danh mục và lưu đề.** `scripts/sync-exams.mjs` chấp nhận 9/9 đề, `examDetailSchema.safeParse` trong `lib/validation.ts` chỉ chấp nhận 4/9. Ba đề nháp dùng độ khó `medium` nên cả năm sao trống, ghi chú là mảng và `readingEvidenceJa` là null. Hai đề Kanji thiếu `source` và `settings.allowedModes`. Chuẩn hóa có bảo toàn dữ liệu và nguồn thực, thử đọc → lưu → đọc lại trên bản sao của cả 9 đề. Không tự gắn nhãn đã duyệt.
- [x] **06. Khôi phục từ trọng tâm bị bỏ qua.** 35 mục đề 12/2021 dùng `reading` thay cho `hiragana`. Hàm `getEnrichedQuestionVocabulary` bỏ sót 22 mục, ví dụ 秒 ở q002 và 通知 ở q005. Thử ánh xạ trong bộ nhớ đã đưa số mục sót về 0. Kiểm tra đủ 35 từ, cách đọc, phần nghe và lưu thẻ.
- [x] **07. Duyệt ba bộ đề cho chế độ luyện có điểm.** [Đã rà 219/219 câu](docs/doi-chieu-07.md). Người thực hiện là Codex (AI). Bản PDF gốc vẫn cần người ký nếu muốn xuất bản qua trang quản trị.
  - [x] Codex (AI) đã đối chiếu theo từng câu với astraJLPT và Gokakuya, kiểm tra 64 trang ảnh có tham chiếu, khôi phục gạch chân và kiểm tra 28 đoạn. Đã biên soạn 219 bản dịch và 876 lý do theo lựa chọn.
  - [x] Đã xuất bảng theo dõi 219 dòng bằng `node scripts/review-drafts.mjs`. Không còn đáp án trống trong ba bản hiệu đính.
  - [x] Tháng 12/2021 đã đối chiếu 73 câu, 292 lựa chọn và 10 đoạn. Sửa q053 thành 3, ghép lịch nghỉ thư viện vào dữ kiện q073. Cả hai nguồn khớp 73/73 đáp án.
  - [x] Tháng 7/2025 đã đối chiếu 73 câu, 292 lựa chọn và 9 đoạn. Khôi phục q072, sửa q003 và q056, chỉnh 12 liên kết ảnh. Hai bảng đáp án cùng khớp 73/73.
  - [x] Tháng 12/2025 đã đối chiếu 73 câu, 292 lựa chọn và 9 đoạn. Biên soạn lại q059, chỉnh 11 liên kết ảnh. Giữ q010 = 2 theo đề hỏi ず, ghi riêng khác biệt với Gokakuya.
  - [x] Đã kiểm tra bản nháp bằng bộ kiểm thử, bản dựng cục bộ và trình duyệt. Bộ đề chưa duyệt không được ghi điểm hay tạo lỗi sai.
  - [x] [Kiểm tra trực tiếp trên Vercel](docs/doi-chieu-07.md#kiểm-tra-trực-tiếp-ngày-30122026) đạt 219/219 câu trên mỗi cấu hình máy tính, Android mô phỏng và iOS mô phỏng. Đã kiểm tra lưu, khôi phục và nộp đề bằng các phiên khách riêng.
  - [x] Rà đáp án, giải thích và đoạn văn của từng câu. Bổ sung 48 dẫn chứng cho phần đọc hiểu.
  - [x] Tạo riêng phiên bản luyện r1. Kiểm thử đủ 876 phương án, kết quả toàn đúng 120/120, bỏ trống và lượt nháp cũ. Xác nhận 9 bộ đề có 611 câu chấm được.
  - [x] [Kiểm tra bản có điểm trên Vercel](docs/doi-chieu-07.md#kiểm-tra-bản-r1-trên-vercel) đạt 219/219 câu trên mỗi cấu hình. Kiểm tra riêng ba lượt cũ và ba lượt mới trong cùng một hồ sơ thử nghiệm.
  - [x] Thử 219 câu trên mỗi cấu hình WebKit iPhone 13 và Chromium Pixel 5 mô phỏng ở máy cục bộ. So khớp từng lời giải, điểm, câu sai và lượt làm sau khi tải lại.
- [x] **08. Bổ sung ví dụ trước khi xuất bản.** Dữ liệu tra cứu thẻ hiện thiếu 9 từ được gợi ý từ đề nháp, gồm 予習, チャレンジ, このあいだ, おつかれさま, 厳しい, 引き受けて, そろそろ, 古い, 楽しい. Chạy lại sau mục 06 vì danh sách có thể tăng. Kiểm tra câu Nhật, dịch Việt, cụm từ và cách đọc theo nghĩa.
- [x] **09. Đồng nhất bản biên tập và bản học viên xem.** `lib/examCorrections.ts` điều chỉnh 42 câu của 4 đề đã xuất bản khi đọc. `lib/grammarPractice.ts` cũng sửa và thêm bài tập. Cung cấp bản xem trước dùng cùng hàm xử lý với trang học. Thử `kr_15`, `kw_05`, `n3-best-moshi-02-gr-001` và `q-keigo-001` để bảo đảm chỉnh sửa không bị ghi đè hoặc áp dụng hai lần.
- [x] **10. Xử lý nguồn khôi phục dự phòng.** [Tên miền thứ nhất](https://websitejlpt.vercel.app/) trả 404 `DEPLOYMENT_NOT_FOUND` cho trang chủ và 39/39 JSON. Lệnh `--verify-remote` hiện có vẫn báo đạt vì tự thử nguồn thứ hai. Khôi phục hoặc thay nguồn hỏng trong `scripts/restore-content.mjs`, cập nhật danh sách kiểm tra tương ứng và thử khôi phục trên thư mục trống từ từng nguồn. Giữ bản sao độc lập ngoài Git.
- [x] **11. Không báo lưu thành công khi cập nhật danh mục lỗi.** Hai API `app/api/admin/exams/{save,publish}` đang bắt lỗi đồng bộ rồi trả thành công. Thử gây lỗi trên bản sao, kiểm tra API báo thất bại và đề cùng danh mục vẫn cùng phiên bản. Tách ngày sửa nội dung khỏi `lastUpdated` đang lấy ngày chạy build.

## P1 · Tiến độ và phản hồi

- [x] **12. Làm rõ hai cách tính điểm.** Đề 12/2010, trả lời đúng câu đầu rồi nộp trắng 73 câu còn lại. Kết quả hiện 1/120, Tiến độ hiện độ chính xác 100% và ước tính 30/120. Một bên tính cả đề có trọng số, bên kia chỉ tính câu đã trả lời theo từng phần. Hiển thị “1/1 câu đã trả lời đúng · đã làm 1/74”, tách điểm lượt thi khỏi thống kê luyện tập và tránh dự báo năng lực khi thiếu dữ liệu. Cập nhật `/guide` để giải thích thang điểm mô phỏng, phạm vi không có nghe và cách tính bài Kanji.
- [x] **13. Lưu trạng thái bỏ ghim.** Ghim câu 1 đề 12/2010, nộp, vào Ôn tập và bấm bỏ ghim. Số câu đổi 1 → 0 → 1 sau tải lại. `handleRemoveBookmark` chưa xử lý `attempt.flaggedQuestionIds`. Phân biệt bỏ ghim lâu dài với ẩn tạm. Sau tải lại, câu không còn ghim nhưng vẫn có thể cần ôn nếu thực sự trả lời sai.
- [x] **14. Đồng bộ khi xóa lượt làm.** `deleteAttempt` chỉ xóa lượt, trong khi danh sách cần ôn còn đọc `study.items` và khảo sát lưu riêng. Thử xóa lượt sai duy nhất và xóa lượt mới nhất trong hai lần làm cùng đề. Không để liên kết Ôn ngay trỏ tới câu không còn hiển thị, không làm mất dữ liệu của lượt khác.
- [x] **15. Phân biệt phản hồi lưu tại máy với phản hồi đã gửi.** `SurveyModal` và `AnswerExplanation` ghi vào bộ nhớ trình duyệt qua `lib/storage.ts`. Quản trị viên ở thiết bị khác không nhận được. Sửa thông báo để nêu đúng nơi lưu hoặc bổ sung dịch vụ nhận phản hồi. Chỉ báo đã gửi khi máy chủ xác nhận. Thử cả tình huống mất mạng và hết dung lượng.
- [x] **16. Cho học viên sao lưu đầy đủ.** Xuất/nhập hiện ở trang quản trị bị tắt trên web công khai. Bản sao v1 thiếu tiến độ v2, phiên học, lịch, vườn, bài dịch và nhiều tùy chọn. Thêm xuất/nhập trong Hồ sơ, xem trước thay đổi, kiểm tra phiên bản và khôi phục an toàn nếu nhập lỗi. Thử trên trình duyệt sạch, tách khách và từng tài khoản.
- [x] **17. Báo lỗi khi không lưu được lượt thi.** `saveAttempt` có thể chỉ ghi lỗi vào console, trong khi trang luyện vẫn chuyển sang kết quả. Mô phỏng bộ nhớ bị chặn hoặc đầy, giữ câu trả lời và báo cách lưu lại trước khi rời trang.

## P1 · Giao diện và khả năng sử dụng

- [x] **18. Cho ví dụ biến âm xuống dòng.** `app/learn/verb-forms/[formId]/page.tsx` dùng `truncate` cho nội dung học. Bị cắt ở 8/12 bài tại 320 px, 5/12 tại 360 px và bài `nai` tại 1366 px. Tại 320 px kiểm tra `te`, `nai`, `ba`, `volitional`, `potential`, `passive`, `causative`, `causative-passive`. Đổi “từng hàng chữ Hán” thành “theo đuôi động từ”. [Ảnh ở 360 px](docs/audit-2026-12-27/bien-am.jpg).
- [x] **19. Giữ các nút khảo sát trong tầm thao tác.** Ở 800 × 360, sau khi nộp, nút đóng nằm ngoài mép trên và chữ “Gửi đánh giá” ở y ≈ 441 px. Giới hạn chiều cao theo khung nhìn, cuộn nội dung, hỗ trợ Escape, giữ và trả tiêu điểm. Thử xoay ngang, bàn phím ảo và phóng chữ. [Ảnh xoay ngang](docs/audit-2026-12-27/khao-sat.jpg).
- [ ] **20. Bổ sung nhãn điều khiển.** Hai nút chọn chế độ trên cả 9 trang chi tiết đề thiếu nhãn liên kết. Nút nghe ở 5 chủ đề kính ngữ chỉ có biểu tượng. Ô tìm động từ chỉ có chữ gợi ý. Kiểm tra tên từng nút bằng trình đọc màn hình, trạng thái chọn và thứ tự Tab.
- [x] **21. Đưa Hướng dẫn vào điều hướng.** Trang `/guide` mở được nhưng chưa có liên kết đến trang này trong thanh điều hướng và chân trang. Thêm đường dẫn dễ tìm trên cả hai bố cục. Đối chiếu hướng dẫn về đăng ký, lịch, vườn và chấm điểm với bản đang triển khai. Hướng dẫn công khai còn thiếu đoạn mô tả thao tác trong vườn mới tại máy.

## P2 · Cải tiến và kiểm tra bổ sung

- [x] **22. Đồng bộ tiến độ giữa thiết bị nếu cần.** Đây là tính năng mới. Hiện hồ sơ nằm trên máy chủ, tiến độ nằm ở từng trình duyệt theo tài khoản. Thử với cùng tài khoản cục bộ cho kết quả 1/12 bài ở hồ sơ trình duyệt A và 0/12 ở B. Nếu triển khai, thử hai thiết bị học ngoại tuyến, đăng nhập lại, xử lý xung đột, không ghi đè lịch ôn hoặc tự nhập tiến độ khách.
- [ ] **23. Duyệt ngôn ngữ theo từng bộ.** Đối chiếu câu gốc, đáp án, lời giải, cách đọc đa nghĩa, Hán Việt, ví dụ và dịch Việt. Lưu danh sách ID đã duyệt, nguồn và ngoại lệ. Ưu tiên 42 câu điều chỉnh lúc hiển thị. Sau đó rà 392 câu đã xuất bản, 2.530 mục học và 50 cặp câu dịch, tránh đếm trùng.
- [x] **24. Mở rộng bài luyện.** Hiện có 14 câu cho 12 thể động từ và 6 câu cho 5 chủ đề kính ngữ sau khi ghép bài tập. Ưu tiên bổ sung ngữ cảnh cho chủ đề mới có một câu. N2, N1 chưa có khóa riêng, nên ghi rõ ngay ở bộ chọn cấp độ. Tách kế hoạch làm khóa mới và phần thi nghe khỏi lỗi dữ liệu N3.
- [x] **25. Giảm dung lượng tải ban đầu.** HTML sau giải nén của bản dựng thử khoảng 1,77 MB cho Tango, 870 KB cho Mimikara và 427 KB cho Tượng hình. Đo thời gian mở bài trên mạng chậm. Thử chỉ tải danh mục và bài đang học, giữ tìm kiếm và khôi phục phiên hoạt động.
- [ ] **26. Kiểm tra trên thiết bị và dịch vụ thật.** Bổ sung Safari iOS, Android, máy tính bảng, bàn phím, trình đọc màn hình, giảm chuyển động, giọng Nhật, âm thanh và AI khi có hoặc thiếu cấu hình. Lưu kết quả theo thiết bị. Đã thử tài khoản riêng trên web công khai, chưa gọi AI trả phí.
- [x] **27. Tự động kiểm tra trước phát hành.** GitHub Actions đã chạy kiểm thử dữ liệu và các tình huống 01–06, 12–13, 18–20. Sau khi phát hành, đã kiểm tra trực tiếp trên tên miền hoạt động, bao gồm phiên tài khoản Turso. Lệnh `npm run verify:release` kiểm tra lại bằng hồ sơ khách, không tạo tài khoản thật.

## Kết quả ban đầu trước khi sửa

| Phạm vi | Kết quả tại thời điểm rà soát |
|---|---|
| Bản dựng và kiểm thử | Next.js build thành công trên bản sao, 179/179 kiểm thử hiện có đạt. Các lỗi phía trên cho thấy những trường hợp còn thiếu trong bộ kiểm thử. |
| Nội dung và ảnh | 37/37 JSON nguồn khớp mã kiểm tra. Danh mục đề tạo lại khớp trừ ngày build. Tệp ngữ cảnh tạo lại giống từng byte. Tên miền hoạt động khớp 39/39 JSON theo nội dung và 92/92 ảnh WebP trong thư mục tài sản đề. |
| Kho đề | 9 đề, 611 câu, 64 đoạn. 6 đề xuất bản gồm 392 câu có cờ verified. 3 đề nháp gồm 219 câu. Không thấy trùng ID câu, lựa chọn trùng trong cùng câu hoặc tham chiếu đoạn bị đứt. |
| Từ vựng | Tango 60 bài / 1.392 mục, Mimikara 15 bài / 880 mục, Tượng hình 41 phần / 258 mục. Tổng tính theo mục trong từng bộ, có thể trùng từ giữa các bộ. |
| Thẻ và dịch | 2.938 khóa tra cứu ngữ cảnh, 920 lượt gợi ý từ đề đã xuất bản có ngữ cảnh. 5 bài dịch tích hợp, mỗi bài 10 cặp câu. |
| Giao diện | 45 đường dẫn × 3 kích thước Chromium cục bộ (320 × 800, 360 × 800, 1366 × 850). Không phát hiện tràn ngang toàn trang hoặc ngoại lệ JS khi mở. Đã thử riêng kết quả và khảo sát ở màn hình ngang. 45 đường dẫn công khai phản hồi 200 sau chuyển hướng. Xem trực tiếp thêm 6 trang công khai gồm đăng ký, đăng nhập, trang chủ, Tango, thể て và hướng dẫn. |
| Luồng cục bộ | Tải lại giữ lựa chọn thi và giống cây. Tiến độ khách tách khỏi tài khoản. Đăng ký và đăng nhập thử bằng dữ liệu giả trên cơ sở dữ liệu cục bộ riêng. Không ghi lên hệ thống công khai. |

### Cách chạy lại và lịch sử kiểm tra

Từ thư mục gốc có đủ dữ liệu và thư viện, chạy `node scripts/audit-content.mjs` để kiểm tra tại máy. Thêm `--remote` để kiểm tra độc lập 39 JSON trên mỗi tên miền. Script chỉ đọc và trả mã 1 khi còn lỗi. Trước khi sửa có 6 nhóm lỗi cục bộ (5 đề không qua bộ kiểm tra quản trị và 1 nhóm từ bị bỏ sót), thêm 1 nhóm lỗi tên miền khi dùng `--remote`. Cảnh báo ví dụ của đề nháp được in riêng.

Để kiểm tra lại giao diện, mở trang chủ, học bài, tiến độ, ôn tập, flashcard, đăng nhập, đăng ký, hồ sơ, hướng dẫn, kho đề, 6 trang chuyên đề, 12 bài động từ, 5 chủ đề kính ngữ, 9 chi tiết đề, 2 lượt luyện/thi và liên kết cũ `/learn/mimikara/1`. Thử lại các bước tương tác trên bản sao. Khi chạy trong môi trường riêng, `scripts/check-learning-ui.cjs` kiểm thử giao diện trên localhost bằng Playwright. Kiểm tra dữ liệu độc lập không dùng tài khoản thật.

## Phần đã xử lý trong các mục còn mở

| Mục | Đã kiểm tra | Điều kiện còn thiếu |
|---|---|---|
| 20 | Đã sửa nhãn ô tìm, 18 nút chọn chế độ và nút nghe ở 5 chủ đề. Kiểm tra lại trên Vercel bằng cây trợ năng Chromium, mũi tên, Tab và 77 tên điều khiển qua trình đọc ảo. | Cần nghe xác nhận bằng trình đọc màn hình thật. |
| 23 | Đã rà 42 câu điều chỉnh và 50 cặp dịch. Sửa diễn đạt ở kyoto-bus 2, it-release 4 và 6, summer-festival 5. [Bảng Best N3](https://docs.google.com/spreadsheets/d/1gWcZOA_9y7yObFh8J-nNy9W2voHIHMpc/edit) khớp 221/222 đáp án, câu n3-best-moshi-02-voc-035 ghi 5 ngoài bốn lựa chọn. Giữ 3 theo nghĩa ấn để cầm máu. | Chưa duyệt học thuật đầy đủ từng nghĩa, lựa chọn và ví dụ trong tất cả các bộ. |
| 26 | Chromium trên Windows, thu nhỏ màn hình, bàn phím, giảm chuyển động và mô phỏng máy tính bảng cảm ứng xoay 768 × 1.024 sang 1.024 × 768. Kiểm thử mô phỏng giọng Nhật có và thiếu, AI có và thiếu khóa, lỗi dịch vụ và điểm không hợp lệ. | Cần máy iOS Safari, Android, máy tính bảng thật, trình đọc màn hình, nghe bằng loa và tài khoản dịch vụ thật. Chưa gọi AI tính phí. |

### Hồ sơ rà soát cục bộ

- `node scripts/review-register.mjs` tạo lại danh sách ID `.jlpt-data/review-inventory.csv` gồm 3.225 dòng duy nhất theo bộ, trong đó có 611 câu đề, 2.530 mục từ, 50 cặp dịch và 34 câu luyện. 42 câu điều chỉnh là tập con của 392 câu đã xuất bản.
- Đối chiếu cách đọc `.jlpt-data/review-readings.csv` dùng bản JMdict 3.6.2 ngày 15/12/2026 tại máy. 1.398 khớp trực tiếp, 244 khớp với một trong nhiều cách đọc, 856 khớp khi chuẩn hóa kana, 32 trường hợp cần xét theo ngữ cảnh như chữ ghép, tiền tố hoặc biến thể.
- Ngoại lệ Hán Việt `.jlpt-data/review-hanviet.csv` ghi 23 trong 906 chữ có cách ghi khác KANJIDIC2 và Unihan sau chuẩn hóa Unicode. Có khác biệt chính tả và chữ giản thể Nhật. Không thay tự động khi chưa đủ căn cứ.
- Trên bản sao sạch có Node 24 và Playwright Chromium, chạy `npm run verify` để kiểm tra, dựng trang, kiểm kê và thử giao diện. Quy trình [.github/workflows/check-learning.yml](.github/workflows/check-learning.yml) dùng thư mục riêng `verify-fixes` và đặt `JLPT_TEST_ACCOUNTS=1` để thử tài khoản giả trên SQLite. Chạy `npm run audit:remote` sau khi phát hành để so sánh và kiểm tra trạng thái tài khoản.

## Nhật ký thử cục bộ trước ngày 29/12

- Kiểm tra cuối · Bộ kiểm thử giao diện chạy trọn vẹn trên bản dựng độc lập. Xác nhận thêm đoạn đọc Best Moshi 02 câu 19, lưu thẻ 秒 và 通知 từ đề 12/2021 với cách đọc đúng, đầu vào giọng Nhật giả lập, xung đột đồng bộ, trợ năng Chromium, tìm kiếm và khôi phục flashcard. Đã kiểm tra đủ 2.530 từ ở 116 bài có cùng bài tập trước và sau khi tách dữ liệu. Đã dọn các bản dựng tạm, giữ bản sao 37 tệp học liệu và nhật ký kiểm thử.


- 02–04, 13 · 3 kiểm thử chấm điểm đạt. Chromium đã nộp cả 3 đề nháp, thử ghim, xem đoạn q072, bỏ ghim và tải lại. Không kết luận đỗ/trượt, không ghi sai. 06, 08 · Đọc cả hai trường cách đọc. Đã khôi phục 22 mục và bổ sung 20 ví dụ. Kiểm tra nội dung và 12 kiểm thử thẻ đạt.

- 05, 11 · Đọc, lưu, đọc lại đủ 9 đề trong thư mục tạm. Thử lỗi ghi danh mục, cả đề và danh mục cũ còn nguyên. Kiểm tra lại cờ duyệt và các trường dữ liệu cũ đạt.

- 10 · Đã khôi phục riêng từ bản sao ngoại tuyến và từ tên miền đang chạy vào hai thư mục trống. Mỗi lần đủ 37 tệp và lập lại được danh mục 9 đề.

- 12, 17, 18, 21, 22 · Chromium cục bộ xác nhận 1/1 đúng trên 1/74 câu đã làm, hết dung lượng vẫn có thể tải đáp án hoặc nộp lại. 24 tổ hợp bài biến âm và chiều rộng đạt. Liên kết chân trang mở Hướng dẫn. Hai hồ sơ thử với SQLite đăng ký, đăng nhập lại, chuyển bài đã học và từ chối ghi khi phiên bản đã thay đổi. Các phép thử cục bộ này diễn ra trước đợt phát hành ngày 29/12.

- 09, 14–16 · Đã đối chiếu 4 ID trong yêu cầu và thử sửa lại nội dung. Kiểm tra xóa lượt duy nhất, xóa lượt mới nhất, lỗi lưu khảo sát và ghi chú, nhập sai phiên bản hoặc khác tài khoản, khôi phục trên hồ sơ sạch, hoàn tác khi hết dung lượng đều đạt.

- 19 · Đã thử hộp thoại 800 × 360, giảm chiều cao xuống 260 px và phóng chữ 125%. Đóng bằng Escape trả tiêu điểm, cuộn được tới nút lưu. 24 · Kiểm tra 24 câu biến hình và 10 câu kính ngữ, mỗi chủ đề có ≥ 2 câu và 4 lựa chọn khác nhau. Đã ghi chú cấp độ. Kế hoạch độc lập cho N2, N1 và nghe ở docs/learning-content.md.

- 25 · 116 bài được dựng riêng. HTML Tango / Mimikara / Tượng hình lần lượt 113.950 / 65.662 / 41.666 byte. Mở bài đầu từ danh mục ở 1 Mbps, trễ 150 ms mất 565 / 1.091 / 344 ms trong một lần đo cục bộ. Tìm từ, thử lại khi lỗi tải và giữ mặt sau thẻ sau tải lại đều đạt.
