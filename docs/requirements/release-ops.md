# Phát hành, cấu hình và vận hành

Phiên bản 1.0, 2026-12-21. Tóm tắt và bổ sung cho `docs/deploy.md` (hướng dẫn từng bước, đọc file đó để làm thật), `docs/setup-google-oauth.md`, `docs/setup-local.md`, `docs/setup-mobile.md`.

## 1. Môi trường
| Môi trường | Web | API | DB | Ghi chú |
|---|---|---|---|---|
| Local | `pnpm --filter @ielts/web dev` (3000) | `pnpm --filter @ielts/api start` (3001) | Postgres 16 local/Docker | `AUTH_MOCK=true`, `NODE_ENV=development` cho đăng nhập thử |
| Preview (PR) | Vercel preview | **[Giả định]** API chung | | Link do bot Vercel gửi vào PR |
| Production | Vercel (nhánh `main`) | Render (gói free, Singapore) hoặc Fly.io | Neon Postgres (điểm cuối trực tiếp, không qua pooler) | `render.yaml` và `apps/api/fly.toml` |

Mobile: Expo (`apps/mobile`), chạy qua Expo Go hoặc bản thử nội bộ (`eas.json`); **chưa lên App Store/Google Play**.

## 2. Quy trình phát hành
1. Làm việc trên nhánh theo skill `branch-naming` (`<loại>/<mã-task>-<nội-dung>`, phiên đám mây thêm `claude/`). Không push thẳng `main` (hook chặn).
2. Commit theo Conventional Commits (skill `commit`).
3. Chạy `pre-pr-check`; mở PR vào `main`; CI (`ci.yml`) chạy lint, typecheck, test.
4. Vercel tạo bản xem thử cho web. Reviewer kiểm; xử lý mục Chặn.
5. Squash merge khi CI xanh và không còn mục Chặn. Với **ADR, secret, deploy production hoặc thay đổi xóa dữ liệu** phải hỏi grace trước.
6. Merge vào `main`: Vercel deploy web production; Render deploy API theo Git (hoặc workflow `deploy-api.yml` cho Fly.io). Migration chạy trong `docker-start.sh` khi API khởi động.
7. Kiểm khói sau deploy (mục 6).
8. Hook chặn deploy production bằng tay.

### Phát hành nội dung (không cần deploy code)
- **Soạn qua `/admin`:** xuất bản có hiệu lực ngay.
- **Bài mới từ file JSON** (ví dụ chuỗi PR bài A1/A2/B1/B2): sau khi merge, đưa lên DB đang chạy bằng `pnpm --filter @ielts/api content:seed` (thêm bài mới, bài đã có thì bỏ qua) hoặc `content:update` (cập nhật bài có bản `version` mới hơn). Sửa file JSON mà không chạy lệnh này **không** đổi bài đang chạy (ADR 0003). Lệnh cần `DATABASE_URL`; không cần `JWT_SECRET` hay `GOOGLE_CLIENT_ID` (PR #89). Chạy từ máy có quyền tới DB hoặc shell của dịch vụ. Hướng dẫn: `docs/deploy.md` mục "Cập nhật bài học đã có trong database".
- `content:migrate-difficulty`: lệnh chuyển bài cũ sang gán mức (đã dùng khi triển khai FEAT-014).

## 3. Cấu hình
### Biến môi trường (API)
| Biến | Bắt buộc | Mô tả |
|---|---|---|
| `DATABASE_URL` | Có | chuỗi kết nối Postgres (bí mật) |
| `JWT_SECRET` | Có | tối thiểu 32 ký tự (bí mật); Render tự sinh |
| `GOOGLE_CLIENT_ID` | Có (trừ mock) | một hoặc nhiều id OAuth, phân tách phẩy (web, Android, iOS) |
| `WEB_ORIGIN` | Nên | địa chỉ web cho CORS |
| `ADMIN_EMAILS` | Nên | email thành Quản trị khi đăng nhập Google |
| `ADMIN_USERNAME` + `ADMIN_PASSWORD_HASH` | Tùy chọn | đặt cả hai; hash tạo bằng `admin:hash`, không phải mật khẩu thô |
| `AUTH_MOCK` | Không | chỉ dev/test; production không được bật |
| `LESSONS_DIR`, `PORT`, `NODE_ENV` | Không | mặc định hợp lý |

### Biến môi trường (web/mobile, công khai)
`NEXT_PUBLIC_API_URL` / `API_URL`, `NEXT_PUBLIC_GOOGLE_CLIENT_ID`, `EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_GOOGLE_*_CLIENT_ID`. Không chứa bí mật.

### Secret GitHub Actions
`VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID` (chỉ khi deploy web bằng Actions), `FLY_API_TOKEN` (chỉ khi dùng Fly.io). Biến kho `API_URL` cho keepalive.

### Việc grace phải tự làm (theo ghi chú dự án)
- Tạo OAuth client Google (web, Android, iOS) và điền vào API/web/mobile.
- Tạo và đặt secret trên Vercel, Render/Fly.io, GitHub; đặt `ADMIN_EMAILS` hoặc `ADMIN_USERNAME`/`ADMIN_PASSWORD_HASH` trên API.
- Điền email liên hệ ở trang `/privacy`.
- Kiểm app mobile trên thiết bị thật; chọn tên app, bundle id, tài khoản Expo nếu đi tiếp.

## 4. Vận hành hằng ngày
| Việc | Cách làm |
|---|---|
| Kiểm API sống | `GET /health`, `GET /health/db` |
| Chống API ngủ (gói free) | Workflow `keepalive.yml` gọi `/health` mỗi 10 phút (không chạm database, để Neon được nghỉ và không hết hạn mức compute), 07:00 đến 22:59 giờ Việt Nam (cron `*/10 0-15 * * *` UTC). GitHub tạm dừng lịch sau 60 ngày repo không hoạt động; có thể trễ vài phút |
| Gán quyền cho người soạn | `/admin/people` |
| Đổi XP | `/admin/xp` |
| Xem ai đã làm gì | `/admin/audit` |
| Tạo hash mật khẩu admin | build API rồi `pnpm --filter @ielts/api admin:hash` |
| Sao lưu nội dung | `content:export <thư mục>` (ra JSON các bài đã xuất bản); nên chạy định kỳ và lưu ngoài DB |
| Sao lưu DB | nhà cung cấp (Neon/Fly). **[Giả định]** gói free giới hạn lưu lịch sử; chưa thấy quy trình khôi phục thử |

## 5. Rollback và sự cố
- Web: Vercel -> Deployments -> chọn bản trước -> Promote/Redeploy.
- API: Render/Fly -> deploy lại commit trước. Migration Prisma **chỉ tiến**; muốn quay lại schema cần migration mới. Làm theo mục "Quay lại bản trước" trong `docs/deploy.md`.
- Nội dung sai đã xuất bản: tạo phiên bản mới sửa rồi xuất bản (bản cũ thành `superseded`); hoặc lưu trữ bài.
- Lộ bí mật: đổi bí mật ngay ở nhà cung cấp, đổi `JWT_SECRET` (đăng xuất mọi người), thu hồi token OAuth/Vercel/Fly; không xóa lịch sử Git thay cho việc đổi bí mật.
- Sai XP hàng loạt: sửa ở `/admin/xp` chỉ tác động lần đạt sau; muốn sửa lịch sử cần script riêng và hỏi grace (thay đổi dữ liệu).
- Quy trình sự cố gợi ý: xác định mức độ -> thông báo nội bộ -> khắc phục (rollback hoặc sửa nóng) -> ghi lại nguyên nhân và việc cần làm.

## 6. Kiểm khói sau deploy
1. `GET /health` và `/health/db` trả 200.
2. Mở web, chưa đăng nhập -> `/welcome`.
3. Đăng nhập (Google hoặc admin) -> Lộ trình hiện 6 trình độ và đủ bài.
4. Mở một bài, làm một mức, gửi kết quả; `Của tôi` cập nhật XP.
5. `/admin` mở được với tài khoản quản trị; `/admin/xp` đọc được.
6. Tab IELTS hiện trạng thái rỗng, không lỗi.

## 7. Chi phí và giới hạn (theo ADR 0001 và `deploy.md`)
- Giai đoạn thử: Render free + Neon free + Vercel Hobby (0 USD); API ngủ sau 15 phút không có truy cập, thức dậy mất khoảng 1 phút (đã giảm bằng keepalive).
- Giai đoạn có người dùng thật: ước tính 5 đến 40 USD/tháng (Fly.io + Postgres trả phí).
- **[Giả định]** Điều khoản gói free các nhà cung cấp có thể đổi; xem lại trước khi dựa vào.

## 8. Theo dõi và đo lường
Chưa dùng công cụ phân tích hay giám sát ngoài. Đo từ DB: số bài hoàn thành mỗi người mỗi tuần, tỷ lệ làm bài thứ hai, quay lại sau 7 ngày, điểm trung bình theo bài, tổng XP phát ra. Giám sát lỗi (như Sentry) và cảnh báo uptime **chưa có**; đề xuất thêm khi có người dùng thật (cần quyết định riêng vì quyền riêng tư).

## 9. Tài liệu và quyết định
Quyết định lớn ghi bằng skill `write-adr` (`docs/adr/`): ADR 0001 stack, 0002 mobile Expo/Metro, 0003 nội dung trong DB. Kế hoạch tính năng ở `docs/planning/features/FEAT-<số>-<tên>/` (spec, api-contract, tasks); không sửa `api-contract.yaml` đã chốt khi đang thực thi.

## 10. Nhật ký phát hành
Phiên bản chưa gắn thẻ (chưa dùng Git tag/semver). Lịch sử theo PR trên `main`; mốc chính: nền tảng và MVP web+mobile (PR #1 đến #39), CMS (PR #46 đến #53), mức độ và XP (FEAT-014, đến PR #64), cổng đăng nhập, âm thanh, Cài đặt (PR #66, #67, #69), đăng nhập quản trị (PR #73), nội dung ngữ pháp 40 bài (PR #78 đến #95). **[Giả định]** Số PR trên lấy từ lịch sử commit; chưa kiểm từng số. Khi lên store, bắt đầu dùng phiên bản ứng dụng và ghi `CHANGELOG`.
