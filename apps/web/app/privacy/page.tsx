import { Mascot } from "../../components/practice/mascot";

export const metadata = { title: "Chính sách quyền riêng tư | IELTS Practice" };

const PrivacyPage = () => (
  <article className="card prose2">
    <header className="les-head">
      <Mascot mood="happy" size={56} />
      <h1>Chính sách quyền riêng tư</h1>
    </header>
    <p className="tip tip-warning">Bản nháp chờ duyệt. Nội dung có thể thay đổi trước khi công bố.</p>

    <h2>Chúng tôi lưu gì</h2>
    <p>Khi bạn đăng nhập bằng Google, chúng tôi chỉ lưu:</p>
    <ul>
      <li>Mã tài khoản Google của bạn (để nhận ra bạn ở lần sau).</li>
      <li>Email và tên hiển thị.</li>
      <li>Tiến độ học của bạn.</li>
      <li>Lịch sử làm bài của bạn.</li>
    </ul>
    <p>Nếu bạn không đăng nhập, tiến độ chỉ nằm trên máy của bạn và không gửi đi đâu.</p>

    <h2>Khi bạn đấu Ghép chữ với bạn bè</h2>
    <p>Bạn phải đăng nhập mới đấu được. Chúng tôi lưu thêm:</p>
    <ul>
      <li>Biệt danh do ứng dụng tạo cho bạn (ví dụ “Mầm 4821”).</li>
      <li>Phòng và kết quả trận: ai chơi với ai, chữ bạn đã ghép, đúng hay sai, thời gian và người thắng.</li>
      <li>Danh sách người bạn chặn, và báo cáo bạn gửi hoặc người khác gửi về bạn.</li>
    </ul>
    <p>Người cùng đấu với bạn thấy:</p>
    <ul>
      <li>Biệt danh và điểm của bạn.</li>
      <li>Bạn có đang kết nối, đã sẵn sàng, đã nộp bài hay chưa, và còn mấy lượt gợi ý.</li>
      <li>Sau khi mỗi từ kết thúc: chữ bạn đã ghép, đúng hay sai và bạn mất bao lâu.</li>
    </ul>
    <p>Họ không thấy tên hay email Google của bạn.</p>

    <h2>Chúng tôi dùng để làm gì</h2>
    <p>Để lưu và đồng bộ tiến độ học của bạn giữa các thiết bị, để tổ chức trận đấu, và để xử lý báo cáo vi phạm.</p>

    <h2>Chúng tôi không làm gì</h2>
    <p>Chúng tôi không bán dữ liệu của bạn và không chia sẻ cho bên quảng cáo.</p>

    <h2>Xoá dữ liệu</h2>
    <p>Bạn có thể yêu cầu xoá toàn bộ dữ liệu bằng cách gửi email tới [EMAIL LIÊN HỆ - grace điền]. Chúng tôi sẽ xoá tài khoản và dữ liệu liên quan của bạn.</p>
  </article>
);

export default PrivacyPage;
