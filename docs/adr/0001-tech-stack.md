# ADR 0001: Tech stack cho app + web học IELTS

- Trạng thái: **Accepted** (grace duyệt 2026-12-11, chọn NestJS)
- Ngày: 2026-12-11

## Bối cảnh
App học tiếng Anh/IELTS cho người Việt: màn Lộ trình (tab IELTS / CEFR / Ngữ pháp), ngữ pháp chia 6 trình độ, mỗi trình độ nhiều bài (bài khóa + luyện tập), đăng nhập Google, lưu tiến độ. Chạy trên web và mobile. **Một người làm** (có Claude hỗ trợ). grace muốn backend riêng, không dùng Supabase.

Ràng buộc chính: ít ngôn ngữ để duy trì, chi phí thấp lúc đầu, có đường lên khi có người dùng thật.

## Lựa chọn Client (web + mobile)
| Lựa chọn | Ưu | Nhược |
|---|---|---|
| **Next.js + Expo (React Native)**, monorepo TypeScript | Một ngôn ngữ cho cả web, mobile, API. Chia sẻ kiểu, schema zod, logic chấm bài, client API. Web có SEO (bài học public). | UI web và mobile viết riêng (DOM vs RN), chia sẻ phần logic chứ không phải toàn bộ giao diện. |
| Flutter (web + mobile) | Một codebase UI cho cả hai. | Thêm ngôn ngữ Dart. Web Flutter yếu về SEO và kích thước tải. Không chia sẻ kiểu với BE TypeScript. |
| PWA thuần (chỉ Next.js) | Rẻ nhất, nhanh nhất. | Không có mặt trên App Store/Play, push và offline hạn chế. Có thể là bước 1. |

**Chọn: Next.js + Expo.**

## Lựa chọn Backend
| Lựa chọn | Ưu | Nhược với 1 người làm |
|---|---|---|
| **NestJS (TypeScript)** | Cùng ngôn ngữ với client, dùng chung kiểu/zod, hệ sinh thái auth/ORM/OpenAPI đầy đủ, tuyển người dễ. | Hiệu năng thấp hơn Go/Rust, nhưng dư sức cho app học tập hàng chục nghìn người dùng. |
| Go | Nhanh, binary nhỏ, deploy rẻ, đơn giản. | Thêm ngôn ngữ thứ hai, không chia sẻ kiểu với client (phải sinh từ OpenAPI), nhiều thứ phải tự lắp. |
| Rust (Axum) | Hiệu năng và an toàn cao nhất. | Đường học dốc, tốc độ làm chậm nhất, quá mức cần thiết cho bài toán này. |
| Supabase | Nhanh nhất để có auth + DB. | grace đã chọn không dùng (khóa vào nhà cung cấp, logic nằm rải ở RLS). |

**Khuyến nghị: NestJS.** Lý do cốt lõi: một ngôn ngữ cho toàn hệ thống nên một người giữ được toàn bộ. Go là phương án thay thế hợp lý nếu grace muốn học Go hoặc ưu tiên chi phí vận hành cực thấp; ADR sẽ đổi sang Go chỉ ở phần `apps/api`, client không đổi vì giao tiếp qua OpenAPI. **Rust không khuyến nghị cho giai đoạn này.**

## Các lớp còn lại
- **Database:** PostgreSQL. ORM: Prisma (hoặc Drizzle). Dữ liệu: users, progress, attempts (lịch sử làm bài), lesson (nội dung nhập từ content/ vào DB hoặc đọc từ file).
- **Auth Google:** OIDC. Mobile dùng Google Sign-In (expo-auth-session), web dùng Authorization Code flow; cả hai gửi ID token cho API, API xác minh với Google rồi phát JWT ngắn hạn + refresh token của riêng mình. Không lưu mật khẩu.
- **Nội dung:** bài học là JSON có cấu trúc trong repo (content/lessons), kiểm tra bằng schema. 14 bài HTML hiện có (content/legacy-html) chuyển dần sang JSON. Chấm bài ở client cho khách; lưu kết quả lên server khi đã đăng nhập.
- **Phát âm:** Web Speech API (web), expo-speech (mobile) cho nút loa. Chưa cần dịch vụ TTS trả phí.
- **Monorepo:** pnpm workspaces + Turborepo. `apps/web`, `apps/mobile`, `apps/api`, `packages/shared` (kiểu, zod, client API), `content/`.
- **CI:** GitHub Actions (typecheck, lint, test). Mobile build bằng EAS.

## Hosting và chi phí (ước tính, kiểm tra lại giá khi triển khai)
| Thành phần | Dịch vụ gợi ý | Chi phí ban đầu |
|---|---|---|
| Web | Vercel (Hobby/Pro) | 0 đến ~20 USD/tháng |
| API | Fly.io, Railway hoặc Render (container) | ~5 đến 10 USD/tháng |
| Postgres | Neon hoặc Postgres của nhà cung cấp API | 0 đến ~19 USD/tháng |
| Mobile | EAS Build (gói free), Apple Developer 99 USD/năm, Google Play 25 USD một lần | cố định theo năm |
| Domain | bất kỳ | ~10 đến 15 USD/năm |

Tổng khoảng 5 đến 40 USD/tháng giai đoạn đầu, cộng phí tài khoản cửa hàng app khi lên store.

## Quyết định
Next.js + Expo (TypeScript monorepo), NestJS + PostgreSQL, Google OIDC tự quản, web trên Vercel, API container trên Fly.io/Railway.

## Hệ quả
- Một ngôn ngữ, ít chuyển ngữ cảnh, agent frontend/backend dùng chung kiểu.
- Phải tự vận hành API và DB (backup, giám sát) thay vì dùng dịch vụ trọn gói. Chấp nhận vì grace muốn kiểm soát.
- UI web và mobile viết riêng; chia sẻ logic chứ không chia sẻ component.

## Cách đảo ngược
Client chỉ biết OpenAPI nên thay NestJS bằng Go chỉ cần viết lại `apps/api`. Postgres chuẩn nên chuyển nhà cung cấp bằng dump/restore.
