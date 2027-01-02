# Sổ rủi ro

Phiên bản 1.1, 02/01/2027. Khả năng (K) và tác động (T): Thấp 1, Vừa 2, Cao 3; Điểm = K x T. Người phụ trách mặc định grace. Đánh giá là **[Giả định]** của người soạn, grace điều chỉnh. Cột RSK trỏ tới [brd.md](brd.md) mục 8.4.

| Mã | RSK | Rủi ro | K | T | Điểm | Giảm thiểu hiện có | Việc tiếp theo |
|---|---|---|---|---|---|---|---|
| R01 | RSK-01 | Đáp án, giải thích, phiên âm sai trong bài hoặc thẻ (đã phải sửa phiên âm thẻ A1) | 2 | 3 | 6 | test schema, quy tắc nội dung, reviewer, trạng thái duyệt | rà soát chéo bởi giáo viên; kênh báo lỗi (`Q-06`) |
| R02 | RSK-03 | Mobile hỏng khi chạy thật (chưa kiểm thiết bị), nay gồm cả game, đấu, khoá thẻ | 3 | 3 | 9 | Jest, `expo export` | kiểm tay Android/iOS (BAC-09) |
| R03 | RSK-02 | Hạ tầng gói rẻ: API nhỏ một máy, DB Neon miễn phí ngủ và giới hạn dung lượng/giờ tính toán | 2 | 2 | 4 | cấu hình Fly một máy luôn bật (`apps/api/fly.toml`), health check không đụng DB, web chờ API dậy | theo dõi dung lượng và chi phí; lên gói trả phí khi có người dùng (`Q-07`) |
| R04 | RSK-04 | Lộ bí mật (token, `DATABASE_URL`, mật khẩu admin) | 2 | 3 | 6 | hook, `.gitignore`, biến môi trường | quét bí mật trong CI; đổi mật khẩu admin đã lộ |
| R05 | | Nội dung trong repo không lên DB | 1 | 2 | 2 | script khởi động tự `seed`/`update` bài và `seed` từ vựng (`apps/api/docker-start.sh`); lỗi chỉ ghi log, API vẫn chạy | xem log sau deploy; bộ thẻ `content/courses` phải nhập tay ở admin |
| R06 | | Mất dữ liệu (DB, nội dung soạn trên admin) | 1 | 3 | 3 | sao lưu nhà cung cấp, `content:export`, xuất JSON ở admin | lịch export; thử khôi phục, nhất là trước migration |
| R07 | | Gian lận XP (bài học, game, đấu) | 2 | 1 | 2 | server kiểm lại đáp án, XP bài một lần, XP game có trần ngày cấu hình được | theo dõi phân bố XP |
| R08 | RSK-05 | Nội dung IELTS, B2-C2, từ vựng A2/B1, thẻ A2-B2 còn mỏng hoặc trống | 3 | 2 | 6 | trạng thái "Đang soạn"/"Sắp có", `grammar-roadmap.md` | FEAT-011, FEAT-022 C02-C03, FEAT-034 |
| R09 | RSK-09 | Phụ thuộc một người duyệt | 3 | 1 | 3 | tự merge khi CI xanh | vẫn hỏi với ADR, secret, deploy production |
| R10 | RSK-08 | Dữ liệu cá nhân: `/privacy` còn chỗ trống email, chưa tự xoá tài khoản; đấu online thêm biệt danh, lịch sử trận, báo cáo | 2 | 2 | 4 | lưu tối thiểu, biệt danh thay tên Google, chặn và báo cáo | điền email, tư vấn pháp lý, FR-83, quy định thời hạn lưu (`Q-10`) |
| R11 | | Học viên không có cách đăng ký bằng email | 2 | 2 | 4 | Google phổ biến; có hướng dẫn cho trình duyệt trong app | grace quyết định (`Q-01`) |
| R12 | | Âm thanh, giọng IPA chưa được nghe thử đầy đủ | 2 | 1 | 2 | tắt được, chỉnh âm lượng | grace nghe thử (BAC-08) |
| R13 | | Cache nội dung, cấu hình, vị trí lệch giữa các instance | 1 | 1 | 1 | TTL ngắn; chỉ chạy một máy | xem lại nếu mở rộng |
| R14 | | Xuất bản sai do sửa chen hoặc **tự duyệt bài mình** | 2 | 2 | 4 | `rowVersion` khi gửi duyệt và xuất bản, bắt buộc gửi duyệt (FEAT-023 T1, T2) | làm T3; tới khi đó chỉ cấp `lesson.publish` cho người không soạn |
| R15 | | Nhà cung cấp đổi điều khoản | 2 | 2 | 4 | Dockerfile chạy được trên Fly và Render | theo dõi thông báo |
| R16 | RSK-10 | Không giám sát lỗi, uptime, analytics | 3 | 2 | 6 | health check của Fly | thêm giám sát |
| R17 | | Không có e2e trình duyệt và test Postgres trong CI, hồi quy lọt | 3 | 2 | 6 | test đơn vị, e2e API trong bộ nhớ, kiểm tay | thêm Postgres service và smoke e2e |
| R18 | RSK-07 | Bản quyền nội dung và nguồn mở (từ điển, câu ví dụ, giọng TTS) | 1 | 3 | 3 | trang "Nguồn dữ liệu", chỉ dùng nguồn không buộc chia sẻ lại | rà soát khi thêm nguồn |
| R19 | RSK-02 | Đấu online trên một instance: deploy, khởi động lại hoặc quá tải làm đứt trận; không scale ngang được (vé, giới hạn tần suất, kết nối nằm trong bộ nhớ) | 2 | 2 | 4 | trạng thái trận ở PostgreSQL, dựng lại đồng hồ, deploy blue-green, giới hạn 250 kết nối, công tắc `DUEL_ENABLED` | thử deploy giữa trận trên production (`Q-13`); đo tải |
| R20 | RSK-06 | Khoá học động (FEAT-038): migration và nới `lessonSchema` làm sai vị trí bài, mất tiến độ hoặc mobile bản cũ lỗi | 2 | 3 | 6 | ADR 0007 giữ `id` và hình dạng API, test migration (chỉ chạy khi có Postgres), giữ cột cũ | sao lưu trước deploy, nghiệm thu với bản sao dữ liệu, thử app bản cũ |
| R21 | RSK-07 | Thẻ và từ sinh hàng loạt (92 bài A1): sai nghĩa, sai phiên âm, ví dụ không tự nhiên, khó soát hết | 3 | 2 | 6 | kiểm tự động trong `scripts/course-cards`, sửa tay (`overrides.A1.json`), test nội dung, trạng thái rà | soát mẫu theo tỉ lệ trước khi làm A2-B2; kênh báo lỗi |
| R22 | RSK-03 | Lệch tính năng web và mobile (cổng đăng nhập, âm thanh, Cài đặt, giao diện thẻ mới chỉ có web; app bản cũ trên máy người dùng) | 3 | 2 | 6 | logic dùng chung ở `packages/shared`, quy tắc game có cả hai (BR-11), trường API mới là tuỳ chọn | bảng đối chiếu tính năng mỗi lần phát hành |
| R23 | | Tài liệu và `tasks.md` không theo kịp code, dẫn tới quyết định sai | 2 | 2 | 4 | bộ tài liệu yêu cầu bản mới | cập nhật trạng thái trong cùng PR |
| R24 | | Vượt ngân sách miễn phí của Fly (ước 4-5 USD/tháng, sát mức 5 USD); tài liệu và workflow còn nhắc Render, dễ cấu hình nhầm | 2 | 2 | 4 | một máy 512 MB | xem trang Billing; xác nhận nơi đang chạy, dọn `render.yaml` và `keepalive.yml` |

Rà soát sổ này mỗi lần phát hành lớn hoặc khi có sự cố. Thay đổi so với 1.0: R02, R03, R05, R07, R08, R10, R14, R17, R18 cập nhật; thêm R19 đến R24.
