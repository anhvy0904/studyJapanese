// Public copy only. Prepend a new entry when a feature ships. A deployment
// without new copy still receives a generic notice, never a raw commit message.
export const releases = [
  {
    id: 'account-progress-sync',
    date: '31/12/2026',
    title: 'Học tiếp trên điện thoại và máy tính',
    body: 'Đăng nhập cùng tài khoản để tự đồng bộ bài học, ghi chú, thẻ và lượt thi. Tiến độ khách vẫn ở riêng trên từng máy.',
    href: '/dashboard#progress-sync',
    action: 'Xem tiến độ',
  },
  {
    id: 'lesson-tools',
    date: '31/12/2026',
    title: 'Xáo thẻ, xáo câu và tìm từ trong bài',
    body: 'Bạn có thể xáo phần còn lại của lượt học mà vẫn giữ câu đang viết và điểm đã chấm. Mục lục Try N3 luôn chỉ rõ mẫu bạn đang đọc.',
    href: '/learn',
    action: 'Mở bài học',
  },
  {
    id: 'exams-219',
    date: '30/12/2026',
    title: 'Thêm 3 đề N3 có chấm điểm',
    body: 'Luyện 219 câu của các kỳ 12/2021, 07/2025 và 12/2025. Xem lý do cho từng lựa chọn và dẫn chứng trong bài đọc sau khi chấm.',
    href: '/exams',
    action: 'Mở kho đề',
  },
  {
    id: 'app-updates',
    date: '30/12/2026',
    title: 'Ứng dụng tự cập nhật',
    body: 'Khi có mạng, ứng dụng kiểm tra phiên bản mới. Nếu bạn đang làm bài, hãy hoàn tất rồi về trang chủ để nhận bản mới.',
  },
];
