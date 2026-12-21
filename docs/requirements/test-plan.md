# Kế hoạch kiểm thử

Phiên bản 1.0, 2026-12-21. Dựa trên bộ test hiện có trong repo (Vitest cho api, web, shared; Jest cho mobile) và quy trình `pre-pr-check`.

## 1. Mục tiêu và nguyên tắc
- Bảo đảm yêu cầu trong [srs.md](srs.md) chạy đúng, nhất là **chấm bài, XP, phân quyền và an toàn dữ liệu**.
- Test đi cùng code: thay đổi hành vi thì thêm hoặc sửa test cùng PR.
- Khi test lỗi, chỉ chạy lại phần lỗi trong lúc sửa; chạy cả bộ trước khi mở PR.
- Không bỏ qua, tắt hoặc cách ly test để PR xanh.
- Báo kết quả trung thực, kể cả phần chưa kiểm.

## 2. Phạm vi và hiện trạng
| Khu vực | Công cụ | Số file test (2026-12-21) | Ghi chú |
|---|---|---|---|
| `packages/shared` | Vitest | 16 | chấm bài, XP, độ khó, gộp tiến độ, luật nội dung, lộ trình, âm thanh, schema bài |
| `apps/api` | Vitest | 14 | e2e Nest với store trong bộ nhớ (xp, admin, đăng nhập mật khẩu, app), kiểm tra bài, cấu hình, tích hợp Prisma |
| `apps/web` | Vitest | 26 | logic client, BFF, cổng đăng nhập, token thiết kế |
| `apps/mobile` | Jest | 32 | logic và thành phần; chưa chạy trên thiết bị |
| Tích hợp Prisma | Vitest | trong api | `prisma-store.integration.test.ts`, `prisma-cms-store.integration.test.ts` **chỉ chạy khi `DATABASE_URL` trỏ tới Postgres đã migrate** |
| Trình duyệt thật | Playwright (chạy tay) | không có trong CI | Đã kiểm tay: khách, 4 bài, mock login, gộp, đăng xuất, XP, admin (ảnh trong `ielts-e2e/`) |

## 3. Cấp kiểm thử
1. **Đơn vị (shared):** `grading`, `practice`, `practice-flow`, `difficulty`, `xp`, `merge`, `progress`, `lesson`, `content-rules`, `content-difficulty`, `fix-targets`, `lesson-segments`, `sound`, `me-data`, `api`.
2. **API e2e trong bộ nhớ:** dựng ứng dụng Nest với `MemoryStore`/`MemoryCmsStore`, gọi HTTP thật (đăng nhập, quyền, XP, đăng nhập mật khẩu, CMS).
3. **Tích hợp DB:** các test Prisma, chạy với Postgres trong CI nội bộ hoặc máy dev (Postgres 16).
4. **UI (web, mobile):** test logic và thành phần; kiểm tay bằng trình duyệt.
5. **Nội dung:** `lesson.test.ts` kiểm **mọi** file `content/lessons/*.json` theo schema và quy tắc nội dung; `content-tools.test.ts`, `content-update.test.ts` cho công cụ nhập/cập nhật. Test không cứng số bài (PR #83).
6. **Chấp nhận (UAT):** grace hoặc người được giao chạy kịch bản mục 5.

## 4. Cổng chất lượng (CI)
Mỗi PR chạy `.github/workflows/ci.yml`: `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm typecheck`, `pnpm test`. Trước khi mở PR theo skill `pre-pr-check`: typecheck, lint, test, quét bí mật qua `git diff --stat`, chạy agent `reviewer`, xử lý mọi mục "Chặn". Merge khi CI xanh và reviewer không còn mục Chặn (grace đã cho phép tự merge).

## 5. Kịch bản kiểm thử chấp nhận
Mỗi dòng gắn với yêu cầu. Cột "Loại" cho biết đã có test tự động (Auto), cần kiểm tay (Tay) hay cả hai.

### 5.1 Đăng nhập, phiên
| Mã | Kịch bản | Kết quả mong đợi | FR | Loại |
|---|---|---|---|---|
| TC-01 | Mở `/roadmap` khi chưa đăng nhập | Chuyển về `/welcome` | FR-50 | Auto (gate) + Tay |
| TC-02 | Đăng nhập Google hợp lệ | Có phiên, vào Lộ trình | FR-51 | Tay (cần Client ID thật) |
| TC-03 | Đăng nhập mock khi `AUTH_MOCK=true` ở dev | Thành công | FR-57 | Auto |
| TC-04 | Bật `AUTH_MOCK` với `NODE_ENV=production` | API từ chối khởi động | FR-57 | Auto (`config.test.ts`) |
| TC-05 | Refresh token hợp lệ, đã thu hồi, hết hạn | Cấp mới / 401 / 401 | FR-53 | Auto |
| TC-06 | Logout với token lạ | Vẫn 204 | FR-53 | Auto |
| TC-07 | Đăng nhập admin đúng, sai, sai 5 lần liên tiếp | OK / 401 / khóa 15 phút, thông báo giống nhau | FR-63 | Auto (`password-login.e2e.test.ts`) |
| TC-08 | 11 yêu cầu `/auth/*` trong 1 phút từ một IP | Lần 11 trả 429 | NFR-04 | Tay **[Giả định]** chưa có test tự động |
| TC-09 | Cookie phiên là httpOnly, `JS` không đọc được token | Đúng | FR-54 | Tay |

### 5.2 Lộ trình và bài học
| Mã | Kịch bản | Kết quả | FR | Loại |
|---|---|---|---|---|
| TC-10 | `GET /roadmap?track=grammar` | 6 trình độ, bài sắp theo `order` | FR-01 | Auto |
| TC-11 | Tab IELTS | Trạng thái rỗng, có thông báo | FR-02, 05 | Tay |
| TC-12 | Bài chưa xuất bản | `GET /lessons/:slug` 404 | FR-24 | Auto |
| TC-13 | Mở bài từ lộ trình | Vào trang lý thuyết, không vào bài tập | FR-21 | Tay |
| TC-14 | "Học tiếp" | Bài đang học gần nhất; không có thì bài đầu chưa xong | FR-04 | Auto (`progress.test.ts`) |

### 5.3 Luyện tập, chấm, XP
| Mã | Kịch bản | Kết quả | FR | Loại |
|---|---|---|---|---|
| TC-20 | Mỗi loại bài (7 loại): trả lời đúng, sai, bỏ trống | Chấm đúng theo quy tắc loại | FR-30, 31 | Auto (`grading.test.ts`, `practice.test.ts`) |
| TC-21 | Gõ hoa/thường, dấu câu, khoảng trắng thừa | Vẫn đúng nếu khớp | FR-31 | Auto |
| TC-22 | Hết giờ ở từng loại | Tính sai; open không giới hạn | FR-32 | Auto + Tay |
| TC-23 | `fix` chạm từ `alsoWrong` | Đúng theo đáp án riêng | FR-35 | Auto |
| TC-24 | `order` với `alsoAccept` | Đúng | FR-36 | Auto |
| TC-25 | Mức chỉ có `open` | Đạt khi làm xong, score 0 | FR-37 | Auto |
| TC-26 | Đạt Dễ lần đầu | +XP Dễ, `firstPass = true` | FR-41 | Auto (`xp.e2e.test.ts`) |
| TC-27 | Đạt lại cùng mức | +0 XP | FR-41 | Auto |
| TC-28 | `retry` | Không đổi trạng thái, +0 XP | FR-38, 41 | Auto |
| TC-29 | Gửi `passed: true` nhưng đáp án sai | Server tự kiểm, không trao XP | FR-43 | Auto (`verify-pass.test.ts`) |
| TC-30 | Gửi trùng `clientAttemptId` | Không tạo bản ghi thứ hai | FR-56 | Auto |
| TC-31 | Mất mạng khi gửi | Xếp hàng rồi gửi lại | NFR-09 | Auto (logic) + Tay |
| TC-32 | Admin đổi XP rồi người dùng đạt | XP theo giá trị mới; lịch sử cũ không đổi | FR-42, 45 | Auto |
| TC-33 | XP cấu hình = 0 | Đạt, không hiện "+0 XP" | BRL-02 | Auto + Tay |
| TC-34 | Mức bị gỡ sau khi xuất bản bản mới, client gửi kết quả cũ | 201, XP 0 | UC-03 | Auto |
| TC-35 | `answers` > 64 KB | 413 | NFR-06 | Auto |

### 5.4 Chuỗi ngày, "Của tôi", gộp khách
| Mã | Kịch bản | Kết quả | FR | Loại |
|---|---|---|---|---|
| TC-40 | Chuỗi qua nửa đêm theo `tzOffsetMinutes` | Tính đúng ngày địa phương | FR-47 | Auto (`progress.test.ts`) |
| TC-41 | Gộp tiến độ khách khi đăng nhập | Giữ mức cao hơn, không hạ | FR-55 | Auto (`merge.test.ts`) |
| TC-42 | `/me/stats` trả `totalXp`, `xpByDifficulty` | Đúng tổng | FR-48 | Auto |

### 5.5 Quản trị và CMS
| Mã | Kịch bản | Kết quả | FR | Loại |
|---|---|---|---|---|
| TC-50 | Mỗi điểm cuối `/admin/*` với người thiếu quyền | 403 | FR-66 | Auto (`admin.e2e.test.ts`) |
| TC-51 | Biên tập sửa, gửi duyệt, Duyệt bài xuất bản | Học viên thấy ngay | FR-71, 72 | Auto + Tay |
| TC-52 | Hai người sửa cùng nháp | Người sau nhận xung đột | FR-73 | Auto |
| TC-53 | Lưu bài vi phạm quy tắc nội dung (2 lựa chọn giống nhau, `order` sai từ, mã trùng...) | Báo lỗi dưới ô tương ứng | FR-74 | Auto |
| TC-54 | Xuất bản bài không có mức nào có câu | Bị chặn | FR-75 | Auto |
| TC-55 | Gỡ quản trị cuối cùng | Bị từ chối | FR-64 | Auto |
| TC-56 | Khởi động với DB trống | Nhập 40 bài | FR-77 | Auto/Tay |
| TC-57 | `content:update` với bài mới hơn | Chỉ cập nhật bài cũ hơn | FR-77 | Auto (`content-update.test.ts`) |
| TC-58 | Ghi `audit_logs` sau xuất bản | Có dòng | FR-65 | Auto |

### 5.6 Cài đặt, giao diện, truy cập
| Mã | Kịch bản | Kết quả | FR/NFR | Loại |
|---|---|---|---|---|
| TC-60 | Tắt âm thanh trong Cài đặt | Không còn tiếng; giữ sau khi tải lại | FR-81 | Auto (`sound.test.ts`) + Tay |
| TC-61 | `prefers-reduced-motion` bật, chế độ "hệ thống" | Giảm chuyển động | FR-82 | Tay |
| TC-62 | Điều hướng bằng bàn phím; đúng/sai không chỉ bằng màu | Đạt | NFR-11 | Tay |
| TC-63 | Màn hình hẹp 360 px | Không vỡ bố cục | BR-05 | Tay |
| TC-64 | Nghe thử 9 âm thanh | Dễ nghe, đúng ngữ cảnh | FR-80 | Tay (chưa ai nghe, theo ghi chú dự án) |

## 6. Kiểm thử còn thiếu (rủi ro đã biết)
1. **Mobile chưa chạy trên máy thật hoặc giả lập** (chỉ Jest và `expo export`). Cần kiểm tay các màn: đăng nhập Google (Android/iOS), lộ trình, bài tập, đồng bộ, "Của tôi" (việc T009-12).
2. **Chưa có e2e trình duyệt trong CI** (CI không có Playwright). Đề xuất: thêm bộ smoke (đăng nhập mock, làm một bài, đăng xuất).
3. **Chưa đo hiệu năng** (NFR-01) và **chưa kiểm tải**. Đề xuất công cụ như k6, mục tiêu theo BRD **[Giả định]**.
4. **Chưa audit khả năng tiếp cận** (NFR-11). Đề xuất axe + kiểm tay với trình đọc màn hình.
5. **Chưa có test tự động cho giới hạn tần suất** của `/auth/*` (TC-08).
6. **Kiểm tra bảo mật:** rà soát phân quyền từng điểm cuối (đã có e2e), thử tấn công đoán mật khẩu admin, kiểm cookie, kiểm CORS/`WEB_ORIGIN`; quét phụ thuộc (`pnpm audit`) **[Giả định]** chưa có trong CI.
7. **Nội dung:** đáp án sai vẫn có thể lọt nếu reviewer sót; nên có đợt rà soát chéo bài A1/A2 bởi người bản ngữ hoặc giáo viên.

## 7. Truy vết yêu cầu -> kiểm thử
| Nhóm FR | Test chính |
|---|---|
| FR-01..05 | TC-10, 11, 14 |
| FR-20..24 | TC-12, 13 |
| FR-30..39 | TC-20..25, 28 |
| FR-40..49 | TC-26..29, 32, 33, 40, 42 |
| FR-50..59 | TC-01..09, 41 |
| FR-60..67 | TC-50, 55, 58 |
| FR-70..78 | TC-51..54, 56, 57 |
| FR-80..82 | TC-60, 61, 64 |
| NFR | TC-08, 31, 35, 62, 63 và mục 6 |

## 8. Môi trường kiểm thử
- Local: Node 22, pnpm 10, PostgreSQL 16 (`docs/setup-local.md`). Mock auth cho dev.
- Preview: mỗi PR có bản xem thử web (Vercel). API preview: **[Giả định]** dùng API production hoặc staging chung; chưa có API riêng cho PR.
- Production: chỉ kiểm khói sau deploy (mục 6 của `docs/deploy.md`).
- Dữ liệu thử: tài khoản mock `demo@example.com`; không dùng dữ liệu thật trong test.

## 9. Tiêu chí hoàn thành một thay đổi
CI xanh; reviewer không còn mục Chặn; test mới cho hành vi mới; không có bí mật trong diff; tài liệu liên quan cập nhật (SRS nếu đổi yêu cầu, hợp đồng nếu đổi API trước khi code); với giao diện, đã mở trong trình duyệt thật và xem ảnh chụp.

## 10. Quản lý lỗi
Lỗi ghi thành issue GitHub: các bước tái hiện, mong đợi/thực tế, mức độ (Chặn: sai điểm/XP, mất dữ liệu, lỗ hổng quyền; Cao: không học được; Thường; Thấp). Lỗi chặn sửa trước các tính năng mới.
