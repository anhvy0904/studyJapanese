# Thông báo và cập nhật ứng dụng

Ứng dụng đã cài từ trình duyệt dùng cùng phiên bản với website. Sau lần phát hành đầu tiên có chuông, người đang mở bản cũ cần mở lại ứng dụng khi có mạng. Không cần cài lại.

## Khi phát hành tính năng

- [x] Thêm tin mới ở đầu [lib/releases.ts](../lib/releases.ts) với mã riêng, ngày, tiêu đề và mô tả ngắn. Có thể thêm đường dẫn trong website và tên nút. Chỉ ghi nội dung công khai dành cho người học.
- [x] Mỗi lần Vercel triển khai commit mới, chuông hiện chấm đỏ. Nếu chưa viết tin riêng, ứng dụng thông báo chung về bản mới. Không lấy nội dung từ thông điệp commit.
- [x] Nút **Đánh dấu đã đọc** lưu riêng theo hồ sơ trên thiết bị. Tin vẫn xem được sau khi đã đọc. Thông báo chỉ hiện trong ứng dụng.

## Cách kiểm tra

Chạy `npm run build` rồi `npm run test:ui`. [Bài thử](../scripts/check-release-bell.cjs) dùng phiên khách riêng và giả lập thay đổi phiên bản sau khi kiểm tra phản hồi thật của `/api/release`.

1. Mở kho đề ở màn hình rộng 320 px, xem chuông, đánh dấu đã đọc, đóng bằng Escape rồi tải lại. Kiểm tra cả khi thu gọn thanh bên.
2. Khi có bản mới giữa lượt luyện, câu trả lời phải giữ nguyên. Nộp bài và đối chiếu số câu đúng.
3. Về trang chủ, thử nhập mục tiêu. Chỉ tự cập nhật sau khi đóng biểu mẫu và ngừng thao tác. Kiểm tra không tải lại liên tục khi máy chủ vẫn trả phiên bản khác.

Ứng dụng kiểm tra khi mở, khi quay lại, khi có mạng và mỗi 90 giây lúc đang hiển thị. Chỉ tự tải lại ở trang chủ, danh sách bài học hoặc kho đề. Khi đang làm bài, hãy kết thúc lượt rồi về trang chủ. Ứng dụng không xóa dữ liệu học để cập nhật.
