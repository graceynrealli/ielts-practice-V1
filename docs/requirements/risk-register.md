# Sổ rủi ro

Phiên bản 1.0, 2026-12-21. Khả năng (K) và tác động (T): Thấp 1, Vừa 2, Cao 3; Điểm = K x T. Người phụ trách mặc định grace, trừ khi ghi khác. Đánh giá là **[Giả định]** của người soạn, grace điều chỉnh.

| Mã | Rủi ro | K | T | Điểm | Giảm thiểu hiện có | Việc tiếp theo |
|---|---|---|---|---|---|---|
| R01 | Đáp án hoặc giải thích sai trong bài | 2 | 3 | 6 | test schema, quy tắc nội dung, reviewer, tách quyền xuất bản | rà soát chéo bởi giáo viên; kênh báo lỗi cho học viên |
| R02 | Mobile hỏng khi chạy thật (chưa kiểm thiết bị) | 3 | 2 | 6 | Jest, `expo export` | kiểm tay trên Android/iOS (T009-12) |
| R03 | API gói free ngủ, lần đầu chậm; DB free giới hạn | 3 | 2 | 6 | keepalive mỗi 10 phút | lên gói trả phí khi có người dùng thật |
| R04 | Lộ bí mật (token, `DATABASE_URL`, mật khẩu admin) | 2 | 3 | 6 | hook, `.gitignore`, biến môi trường | quét bí mật CI; đổi mật khẩu admin đã lộ trong chat |
| R05 | Chuyển nội dung từ file lên DB quên chạy `content:seed/update` nên bài mới không hiện | 2 | 2 | 4 | tài liệu `deploy.md` | thêm bước vào quy trình phát hành, hoặc tự động hóa sau deploy |
| R06 | Mất dữ liệu (DB, nội dung soạn trên admin) | 1 | 3 | 3 | sao lưu nhà cung cấp, `content:export` | lịch export định kỳ; thử khôi phục |
| R07 | Gian lận XP | 2 | 1 | 2 | server kiểm lại, XP một lần | theo dõi phân bố XP |
| R08 | Nội dung IELTS, B2 đến C2 còn mỏng, tab trống | 3 | 2 | 6 | trạng thái "Đang soạn", kế hoạch `grammar-roadmap.md` | FEAT-011, soạn tiếp theo cụm 3 đến 4 bài |
| R09 | Phụ thuộc một người duyệt (grace) nghẽn PR | 3 | 1 | 3 | grace cho phép tự merge khi CI xanh | giữ quy tắc, vẫn hỏi với ADR, secret, deploy production |
| R10 | Vi phạm quy định dữ liệu cá nhân, `/privacy` còn bản nháp | 2 | 2 | 4 | chỉ lưu tối thiểu | điền email liên hệ, tư vấn pháp lý, chức năng tự xóa tài khoản |
| R11 | Học viên không có cách đăng ký bằng email | 2 | 2 | 4 | Google rộng rãi | grace quyết định có làm không (BRD mục 9) |
| R12 | Trải nghiệm âm thanh chưa được nghe thử | 2 | 1 | 2 | có thể tắt, âm lượng chỉnh được | grace nghe thử 9 âm |
| R13 | Cache nội dung lệch giữa các instance | 1 | 1 | 1 | TTL ngắn | xóa cache phân tán nếu mở rộng |
| R14 | Xuất bản không có khóa lạc quan, hai người xuất bản cùng lúc | 1 | 2 | 2 | quyền xuất bản hẹp | thêm guard `rowVersion` |
| R15 | Gói miễn phí nhà cung cấp đổi điều khoản | 2 | 2 | 4 | Fly.io là phương án dự phòng | theo dõi thông báo, giữ `fly.toml` chạy được |
| R16 | Không có giám sát lỗi và uptime | 3 | 2 | 6 | keepalive gián tiếp | thêm giám sát khi có người dùng thật |
| R17 | Thiếu e2e trình duyệt trong CI, hồi quy giao diện lọt | 2 | 2 | 4 | kiểm tay bằng Playwright | thêm smoke e2e |
| R18 | Bản quyền nội dung (bài tham khảo từ tài liệu ngoài) | 1 | 3 | 3 | bài soạn mới bằng tiếng Việt | rà soát nguồn khi mở rộng |

Rà soát sổ này mỗi lần phát hành lớn hoặc khi có sự cố.
