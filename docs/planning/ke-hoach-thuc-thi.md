# Kế hoạch thực thi (cho tech-lead / orchestrator)

Dùng sau khi grace chốt kế hoạch. Danh sách việc đầy đủ ở [board.md](board.md) (64 việc) và `tasks.md` từng feature. Tài liệu này nói **chạy theo thứ tự nào, song song ra sao, chặn ở đâu**.

## 1. Nguyên tắc
1. **Một việc = một nhánh = một PR**, tên nhánh ghi trong `tasks.md` (thêm tiền tố `claude/` ở phiên đám mây). Tách từ `origin/main` mới nhất (skill `branch-naming`). Commit theo skill `commit` (không Co-Authored-By).
2. **Điều phối ở phiên chính**; subagent (`frontend`, `backend`, `content`, `reviewer`) không gọi subagent khác. Mỗi lần giao việc, đưa đúng một mã việc (ví dụ `T004-1`), đường dẫn `spec.md` + `tasks.md` + `api-contract.yaml` của feature, và danh sách file được phép sửa.
3. **`reviewer` chạy trước mỗi PR** (skill `pre-pr-check`). Việc nội dung: reviewer kiểm từng câu.
4. **Hợp đồng đóng băng.** Không sửa `api-contract.yaml` đã chốt khi đang thực thi. Thấy hợp đồng sai hoặc thiếu: dừng việc, báo, quay lại bước lập kế hoạch (CLAUDE.md, quy trình bước 4).
5. **Web hay mobile phải ghi rõ.** Mọi việc trong `tasks.md` đã ghi nơi làm; nếu một yêu cầu mới không rõ thì hỏi, không đoán.
6. **Không làm ngoài phạm vi việc.** Cần sửa file ngoài danh sách thì báo tech-lead.
7. Không sửa PR #7 (nhánh `claude/feature/feat-003-roadmap-web-mock-auth`) khi chưa merge; việc ghi `#7` trong board chờ nó merge.

## 2. Việc của grace (chặn tiến độ nếu chậm)
| Việc | Mã | Cần trước | Ghi chú |
|---|---|---|---|
| Chốt kế hoạch này và các mặc định Q1 đến Q10 (product brief mục 9) | — | mọi việc | Không phản hồi thì làm theo mặc định |
| Merge PR #7 | — | T004-3, T008-4, T009-10 | Việc web còn lại phụ thuộc nó |
| Tạo OAuth client Google (web; sau đó Android/iOS), điền secret | T005-6, T009-13 | T005-4 test thật, T009-4 | `docs/setup-google-oauth.md`; đặt tên app và bundle id trước |
| Email liên hệ cho trang `/privacy`, duyệt nội dung | T005-4 | gửi Google duyệt | |
| Duyệt xếp trình độ 14 bài (Q4) | T006-2 | đặt tên tệp bài | Đã có mặc định |
| Tài khoản Expo | T009-13 | T009-11 | Miễn phí |
| (Sau MVP) Duyệt danh mục IELTS | T011-2 | T011-3 | |

## 3. Các làn (lane) và người làm
| Làn | Agent | Phạm vi | Ghi chú |
|---|---|---|---|
| Shared + API | `backend` | `packages/shared`, `apps/api` | Làn quan trọng nhất: web và mobile đều chờ kiểu và hàm chung |
| Web | `frontend` (phiên 1) | `apps/web` | |
| Mobile | `frontend` (phiên 2) | `apps/mobile` | Cùng agent `frontend` nhưng **phiên riêng** để chạy song song; 30 trong 64 việc là frontend |
| Nội dung | `content` | `content/lessons`, `content/placement` | Độc lập với code, chạy song song từ đầu |
| Kiểm | `reviewer` | mọi PR | Chỉ đọc và chạy lệnh |

## 4. Kế hoạch theo wave (MVP)
Wave = tầng phụ thuộc. Mọi việc cùng wave chạy song song được; một việc chỉ bắt đầu khi các việc nó phụ thuộc đã **merge**. Chi tiết phụ thuộc: [board.md](board.md).

| Wave | Shared + API (backend) | Web (frontend) | Mobile (frontend) | Nội dung | Khác |
|---|---|---|---|---|---|
| 1 (chạy ngay) | T008-1 (tracks), T004-1 (chấm bài), T005-2 (gộp tiến độ) | T009-10 (nút loa, cần #7) | T009-1 (dựng Expo, kiểm Metro và đăng nhập Google) | T006-2 (bài 04, 06, 09) | grace: T005-6, T009-13, merge #7 |
| 2 | T004-2 (quy tắc tiến độ, điểm), T006-1 (`tap`), T008-2 (lộ trình theo track), T008-3 (kiểm nội dung) | T004-3 (vỏ luyện tập) | (T009-1 tiếp) | — | |
| 3 | T009-2 (kiểu chung và client API) | T004-4, T004-5, T006-3 (tap), T008-4 | — | T006-4, T006-5, T006-6, T006-7 (4 đợt bài, song song) | reviewer kiểm từng PR nội dung |
| 4 | T005-1 (`/me`, đăng xuất), T007-1 (logic tiến độ), T006-9 | T004-6 | T009-3 (lộ trình, đọc bài) | — | |
| 5 | T007-2 (`/me/attempts`, `/me/stats`) | T004-7, T005-3 (phiên BFF), T007-4 | T009-4 (đăng nhập), T009-5 (luyện tập 1) | — | |
| 6 | — | T005-4 (nút Google), T007-3 (`/me`) | T009-6 (luyện tập 2), T009-7 (tap), T009-11 (tài liệu) | — | |
| 7 | — | T005-5 (gộp khách), T007-5 (chuỗi ngày) | T009-8 (Của tôi), T009-9 (loa, ngoại tuyến) | — | reviewer: T006-10 (kiểm tay 14 bài) |
| 8 | — | T005-7 (e2e đăng nhập) | — | — | reviewer: T009-12 (kiểm tay mobile) |

**Đường găng (dài nhất):**
- Web đăng nhập: T008-1 -> T004-2 -> T009-2 -> T005-1 -> T005-3 -> T005-4 -> T005-5 -> T005-7.
- Mobile: T008-1 -> T004-2 -> T009-2 -> T009-3 -> T009-5 -> T009-6 -> T009-8 -> T009-12.
Cả hai đi qua T004-2 và T009-2, nên **ưu tiên merge hai PR này nhanh nhất có thể**.

Giai đoạn 2 và 3 (FEAT-010, 011, 012) chỉ bắt đầu sau khi MVP xong và grace chốt lại hợp đồng bản nháp; thứ tự trong [board.md](board.md).

## 5. File dễ xung đột (đã sắp thứ tự để tránh)
| File | Ai sửa | Thứ tự merge |
|---|---|---|
| `packages/shared/src/lesson.ts` | T008-1, T006-1, T011-1 | T008-1 -> T006-1 -> T011-1 |
| `packages/shared/src/api.ts` | T008-1, T004-2, T009-2 | T008-1 -> T004-2 -> T009-2; sau T009-2 các việc khác **không** thêm kiểu vào file này |
| `packages/shared/src/index.ts` | mọi việc thêm file mới vào shared | Rebase là đủ; mỗi PR chỉ thêm một dòng export |
| `apps/api/src/store/*`, `prisma/schema.prisma`, migration | T004-2, T005-1, T007-2, (T010-2, T012-3) | Theo số thứ tự migration `0002`, `0003`...; mỗi PR xin số kế tiếp **sau khi** PR trước merge |
| `apps/web/lib/session.ts`, `components/progress-provider.tsx` | T004-5, T005-3, T005-5 | T004-5 -> T005-3 -> T005-5 |
| `docs/content-schema.md` | T008-1, T006-1 | T008-1 -> T006-1 |
| `pnpm-lock.yaml` | T009-1 và việc thêm thư viện | Merge T009-1 sớm; PR sau rebase và chạy lại `pnpm install` |

## 6. Điểm kiểm tra với grace
| Mốc | Nội dung | Khi nào |
|---|---|---|
| M0 | Chốt kế hoạch, merge #7, cấu hình OAuth | Trước wave 1 |
| M1 | Xem thử luyện tập trên web với bài 05 (T004-3 đến T004-5) | Sau wave 3 |
| M2 | Duyệt 13 bài đã chuyển (đọc thử trên web) | Sau wave 3, khi 4 đợt nội dung merge |
| M3 | Thử đăng nhập Google thật trên web và Expo | Sau wave 6 |
| M4 | MVP: người học mới làm trọn luồng trên web và mobile (T006-10, T009-12) | Sau wave 8 |
| M5 | Chốt hợp đồng giai đoạn 2 (FEAT-010, 011) | Sau M4 |

## 7. Định nghĩa "xong" của một việc
- Theo `tasks.md`: các AC liên quan có test hoặc có bước kiểm ghi trong PR.
- `typecheck`, `lint`, `test` qua (skill `pre-pr-check`); không `any`, TypeScript strict.
- Không bí mật trong commit; biến môi trường mới có trong `.env.example`.
- Tài liệu bị ảnh hưởng đã cập nhật (`docs/content-schema.md`, `docs/setup-*.md`).
- `reviewer` đã chạy, không còn mục chặn.
- Mô tả PR có: việc nào (mã), AC nào đã đáp ứng, cách kiểm, điều chưa làm.
- Cập nhật cột trạng thái trong [board.md](board.md) khi bắt đầu, chờ review và merge.

## 8. Mẫu giao việc cho agent
```
Việc: T004-2 (FEAT-004). Nhánh: feature/feat-004-t2-progress-rules.
Đọc: docs/planning/features/FEAT-004-luyen-tap-cham-bai/{spec.md,api-contract.yaml,tasks.md}.
Phạm vi file: <cột "File dự kiến"> . Không sửa api-contract.yaml.
Đã merge và phụ thuộc: T008-1.
Làm theo TDD. Xong: chạy pre-pr-check, báo theo mẫu .agents/_common/handoff.md.
```

## 9. Khi có sự cố
| Tình huống | Làm gì |
|---|---|
| Hợp đồng thiếu/sai | Dừng việc, ghi vào `tasks.md` mục rủi ro, quay lại bước lập kế hoạch với `tech-lead`; grace chốt lại |
| Hai PR sửa cùng file | Merge theo thứ tự mục 5; PR sau rebase, không force-push nhánh của người khác |
| Metro không dùng được `@ielts/shared` (T009-1) | Báo ngay: ảnh hưởng toàn bộ mobile; phương án đổi cách đóng gói shared |
| Google không cho thử đăng nhập trong Expo Go | Dùng development build; ghi vào ADR 0002; báo grace nếu cần tài khoản trả phí |
| Bài đã chuyển có đáp án sai | Sửa ở PR riêng `fix/...`, báo trong board; không sửa thẳng vào PR đã merge |
