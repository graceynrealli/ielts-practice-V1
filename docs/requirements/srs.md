# IELTS Practice — ĐẶC TẢ YÊU CẦU PHẦN MỀM (SRS - WEB + API) · Theo Template v2.2 (Standard)

> **Phạm vi:** Web (`apps/web`), API (`apps/api`) và gói dùng chung (`packages/shared`). Mobile có tài liệu riêng theo template mobile: [srs-mobile.md](srs-mobile.md). Mã `FR`, `BR`, `MOD` dùng chung hai tài liệu.
>
> **Thẻ trạng thái:** `[CONFIRMED]` Đã chốt · `[ASSUMPTION]` Giả định · `[TBD]` Chưa xác định · `[OUT OF SCOPE]` Ngoài phạm vi · `[N/A]` Không áp dụng. Cột "TT" của yêu cầu: **Có** = đã có trên `main`; **Một phần**; **Chưa**.
>
> **Mức chi tiết (trung thực):** Tầng 1 và Tầng 3 đủ cho toàn hệ thống. Tầng 2 có user flow, vòng đời, `FR`, quy tắc cho **mọi module**; đặc tả 6 phần A–F từng màn chỉ viết cho các màn học viên chính (mục 6.x.5). Các màn còn lại dừng ở bảng Screen Registry (3.2) và ghi ở `Q-S01`. Khi tài liệu và code khác nhau, code đúng.

---

# TẦNG 1: ĐỊNH KHUNG TỔNG THỂ

## 1. Document Information & Design Anchor

### 1.1. Thông tin tài liệu & Lịch sử phiên bản
| Thuộc tính | Nội dung |
|---|---|
| **Tên dự án / Hệ thống** | IELTS Practice |
| **Phạm vi tài liệu** | Toàn hệ thống, phần Web và API (FEAT-001 đến FEAT-038) |
| **Phiên bản / Trạng thái** | `v1.1` · Draft / In Review |
| **Ngày cập nhật** | 02/01/2027 (code: `main` tại PR #224) |
| **Người tạo / Người duyệt** | AI theo yêu cầu grace (BA/PM) / grace (chủ sản phẩm) |
| **Tài liệu gốc tham chiếu** | [brd.md](brd.md) v1.1, ADR 0001 đến 0007, `docs/planning/features/*` |

| Phiên bản | Ngày | Người sửa | Nội dung thay đổi | Mục bị ảnh hưởng |
|---|---|---|---|---|
| `v1.0` | 21/12/2026 | AI (PR #96) | SRS đầu tiên, cấu trúc tự do, tới FEAT-017 | Toàn bộ |
| `v1.1` | 02/01/2027 | AI | Viết lại theo template v2.2; thêm FEAT-018 đến 038 (game, đấu online, từ vựng, IPA, khoá học, admin mới); tách mobile sang `srs-mobile.md`; đổi mã mục tiêu sang `BO-xx` | Toàn bộ |

### 1.2. Design System & Visual Direction
| Thuộc tính | Quy chuẩn |
|---|---|
| **Design System / UI Kit** | Tự xây, tokens ở `packages/shared/src/design-tokens.ts` (kiểm bằng `tokens.test.ts`); chi tiết [ui-ux-spec.md](ui-ux-spec.md) |
| **Phong cách & Mật độ** | Thân thiện kiểu Duolingo, thưa, ít chữ, nút 3D (cạnh dưới dày 5, lún 4), linh vật "Mầm" |
| **Theme & Màu chủ đạo** | Chỉ Light · Primary mint `#22b573` · Success mint · Warning sun `#ffc21a` · Danger red `#ff5a4e` · Info sky `#3aa0ff` |
| **Typography & Icon set** | Nunito · bộ icon `[TBD]` (có `tab-icon` riêng cho menu) |
| **Grid & Spacing** | Bo góc md 18, lg 22; cột và max-width `[TBD]` (chưa ghi thành quy chuẩn) |
| **Ngôn ngữ hiển thị** | Tiếng Việt (giải thích), tiếng Anh (câu hỏi, ví dụ) |
| **Viewport ưu tiên** | Mobile web từ 360 px là ưu tiên; desktop hỗ trợ từ 640 px trở lên (điểm gãy `sm` 640 px: header và menu khác nhau, FEAT-026) |
| **Design Mode mặc định** | `STRICT` cho màn học viên theo mock grace đã duyệt; `EXPLORE` cho màn admin nội bộ `[ASSUMPTION]` |
| **Tài nguyên có sẵn** | Mock tương tác (artifact Claude) của từng FEAT; ảnh chụp e2e ở project files `ielts-e2e/`; không có Figma |

### 1.3. App Shell & Global UI Conventions
**Khung bố cục & Điều hướng**
- **Header:** logo, menu chính, chip XP/chuỗi, bánh răng Cài đặt, tên và nút đăng xuất. Liên kết Quản trị nằm cuối menu chính (nếu có quyền). Trang công khai chỉ có logo. Điện thoại ẩn header trên màn `/course/*` (`components/site-header.tsx`).
- **Menu chính:** Trang chủ, Lộ trình, Game, Của tôi (`components/main-nav.tsx`); trên điện thoại là thanh nổi ở đáy, chỉ hiện ở `/`, `/roadmap`, `/games`, `/me/*`. Admin có khung và menu nhóm riêng dưới `/admin/*` (`components/admin/admin-shell.tsx`).
- **Điều hướng nội trang:** nút Quay lại và thanh tiến độ trong bài; tab Ngữ pháp/CEFR/IELTS trên Lộ trình; admin có menu nhóm dưới `/admin/*` (FEAT-038).
- **Khung công khai (không menu):** `/welcome`, `/privacy`, `/data-sources`, `/admin/login` (`PUBLIC_PATHS` trong `apps/web/lib/gate.ts`).

**Quy ước hiển thị phụ:** Modal cho xác nhận ngắn; Drawer `[N/A]`; Full Page cho mọi màn học, game và soạn.
**Quy ước định dạng:** Ngày dd/MM/yyyy · Số nguyên XP · Danh sách admin 25 dòng/trang (`ADMIN_PAGE_SIZE`) · Múi giờ: chuỗi ngày và trần XP game một người theo `tzOffsetMinutes` của máy khách (mặc định 420 = UTC+7); thưởng ván đầu ngày và trần của đấu đôi theo ngày Việt Nam.

**Hành vi toàn cục**
| Hạng mục | Quy ước |
|---|---|
| Loading | Khung chờ (skeleton) cho danh sách; API ngủ lần đầu có thể chậm vài giây |
| Empty | Hình/biểu tượng + chữ; khoá chưa có bài: "Lộ trình … đang được soạn. Bạn quay lại sau nhé." (`components/roadmap-view.tsx`) |
| Error | Thông báo ngắn có nút thử lại; lỗi lưu kết quả thì xếp hàng gửi lại |
| Toast / Thông báo | Toast ngắn, tự tắt `[TBD]` giây; lời cổ vũ và âm thanh kèm kết quả |
| Form | Validate khi gửi; lỗi hiện cạnh trường; admin cảnh báo xung đột `rowVersion` |
| Bảng dữ liệu | Admin: phân trang, lọc theo trạng thái; sắp xếp `[TBD]` (FEAT-017, 038) |
| Hộp thoại xác nhận | Bắt buộc khi xuất bản, ẩn, xoá khoá, lưu trữ |
| Phân quyền UI | Không có quyền thì ẩn mục menu; server vẫn chặn (FR-66) |
| Phiên đăng nhập | Hết phiên: cổng đưa về `/welcome` (trang `/admin` về `/admin/login`); refresh token xoay vòng |
| Phím tắt | `[N/A]` chưa quy ước phím tắt riêng; bàn phím chuẩn cho form và bài |

### 1.4. Thuật ngữ & Quy ước mã định danh
Từ điển đầy đủ ở [glossary.md](glossary.md); thuật ngữ nghiệp vụ mới ở BRD 0.3.
| Thuật ngữ | Định nghĩa |
|---|---|
| Trình độ (level) | A1 đến C2 (thang cấu hình được, ADR 0007) |
| Mức (difficulty) | `easy` Dễ, `medium` Vừa, `hard` Khó |
| Đạt | Bài ngữ pháp: đúng mọi câu chấm được (100%). Bài tập khoá từ vựng: từ 80% (`COURSE_PASS_PERCENT`) |
| Khoá (program) | Lộ trình gồm nhóm và bài; ba khoá hệ thống `grammar`, `cefr`, `ielts` |
| Bộ thẻ, bài thẻ | Bộ từ vựng (deck) và bài (lesson) gồm các thẻ từ (card) |
| Kho từ (vocab) | Bảng từ cho game (`vocab_items`) |
| BFF | Lớp route Next.js (`apps/web/app/api`) đặt cookie phiên, ẩn token khỏi JS |
| Ticket | Vé ngắn hạn đổi từ token để nối Socket.IO đấu online (ADR 0006) |

| Đối tượng | Format ID | Đối tượng | Format ID |
|---|---|---|---|
| Mục tiêu kinh doanh | `BO-xx` (BRD) | Quy tắc nghiệp vụ | `BR-xx` (BRD mục 5.2 + mục 8.1 dưới đây, mã `BR-1xx` cho quy tắc chi tiết) |
| Module | `MOD-xx` (BRD 4.2) | Thông báo UI | `MSG-xx` |
| Màn hình | `SCR-xx` | Thành phần UI | `CMP-<scr>-xx` |
| Vai trò | `ROLE-xx` | Chức năng phi giao diện | `JOB/RPT/MIG-xx` |
| Chức năng | `FR-xx` | Tiêu chí nghiệm thu | `AC-xx` |
| Điểm mở / Quyết định | `Q-Sxx` / `DEC-xx` | API / Thực thể | `API-xx` / `ENT-xx` |

---

## 2. Project Overview & Scope (Tóm tắt từ BRD)
- **Tổng quan:** App web và mobile giúp người Việt trình độ thấp học ngữ pháp, từ vựng, phát âm tiếng Anh theo lộ trình A1 đến C2 hướng tới IELTS; giải thích tiếng Việt, ví dụ tiếng Anh, chấm ngay, XP và chuỗi ngày, game từ vựng.
- **Mục tiêu kinh doanh:** `BO-01` hiểu bài bằng tiếng Việt · `BO-02` chấm và giải thích ngay · `BO-03` lộ trình rõ A1 đến C2 · `BO-04` giữ chân bằng XP, chuỗi, game · `BO-05` dùng tốt trên điện thoại · `BO-06` soạn nội dung không cần deploy · `BO-07` chi phí thấp · `BO-08` dữ liệu cá nhân tối thiểu. KPI số: `[TBD]` (BRD 1.2).
- **Đối tượng sử dụng chính:** Học viên A1–A2 18–35 tuổi; Biên tập, Duyệt bài, Quản trị.
- **Các bên liên quan:** grace — chủ sản phẩm; agent AI — lập kế hoạch, thực thi, review.
- **Trong phạm vi:** `[CONFIRMED]` MOD-01 đến MOD-09 và MOD-13 (mobile, xem srs-mobile) ở BRD 4.2. Ghi chú: MOD-10, 11, 12 chưa làm.
- **Ngoài phạm vi:** `[OUT OF SCOPE]` lên store, thanh toán, bảng xếp hạng, AI chấm tự luận, nghe/nói đầy đủ, push, offline đầy đủ, lớp học, ghép trận người lạ.
- **Giả định & Ràng buộc:** `[ASSUMPTION]` người dùng ở Việt Nam; dưới vài trăm người đồng thời; trình duyệt bản mới (mục 5). Hạ tầng miễn phí (Vercel, Render, Neon).
- **Phụ thuộc bên ngoài:** Google OAuth, Vercel, Render/Fly.io, Neon, GitHub Actions (BRD 6.4).

---

## 3. System Structure & Navigation Map

### 3.1. Sitemap
```text
IELTS Practice (web)
├─ Khung Auth (không menu)
│   ├─ [SCR-01] /welcome (cổng đăng nhập)      [SCR-02] /privacy      /data-sources
│   └─ [SCR-30] /admin/login
├─ Khung Chính (Header + menu)
│   ├─ [MOD-01] Trang chủ, Lộ trình
│   │   ├─ [SCR-03] / (Trang chủ)   [SCR-04] /roadmap
│   ├─ [MOD-02] Bài ngữ pháp
│   │   ├─ [SCR-05] /lessons/[slug]   [SCR-06] /lessons/[slug]/practice   [SCR-07] .../practice/[difficulty]
│   ├─ [MOD-03] Của tôi
│   │   ├─ [SCR-08] /me   [SCR-09] /me/xp   [SCR-10] /me/progress   [SCR-11] /me/history
│   ├─ [MOD-05] Khoá từ vựng CEFR
│   │   ├─ [SCR-12] /course/[deckId]   [SCR-13] /course/lessons/[lessonId]
│   ├─ [MOD-06] Game
│   │   ├─ [SCR-14] /games   [SCR-15] /games/memory   [SCR-16] /games/ghepchu   [SCR-17] /games/wordsearch   [SCR-18] /games/ban-chu
│   ├─ [MOD-07] Đấu online
│   │   ├─ [SCR-19] /games/ghepchu/duel   [SCR-20] /games/memory/duel   [SCR-21] /games/wordsearch/duel
│   ├─ [MOD-08] Phát âm  [SCR-22] /phat-am
│   └─ [MOD-09] Quản trị (/admin/*, xem 3.2)
└─ Hệ thống & Cá nhân
    ├─ [SCR-23] /settings (Cài đặt)   [SCR-24] /data-sources (nguồn dữ liệu, công khai)
    └─ Trang lỗi 403/404/500 `[TBD]` (chưa có đặc tả riêng)
```

### 3.2. Screen Registry
| Module | Screen ID | Tên màn hình | Kiểu | Route | Quyền | Phase |
|---|---|---|---|---|---|---|
| MOD-04 | SCR-01 | Chào mừng, đăng nhập | Full Page | `/welcome` | ROLE-01 | 1 |
| MOD-04 | SCR-02 | Chính sách riêng tư (nháp) | Full Page | `/privacy` | ROLE-01 | 1 |
| MOD-01 | SCR-03 | Trang chủ | Full Page | `/` | ROLE-02 | 2 |
| MOD-01 | SCR-04 | Lộ trình 3 tab | Full Page | `/roadmap` | ROLE-02 | 1 |
| MOD-02 | SCR-05 | Lý thuyết bài | Full Page | `/lessons/[slug]` | ROLE-02 | 1 |
| MOD-02 | SCR-06 | Chọn mức | Full Page | `/lessons/[slug]/practice` | ROLE-02 | 1 |
| MOD-02 | SCR-07 | Làm bài, kết quả, kết thúc mức | Full Page | `/lessons/[slug]/practice/[difficulty]` | ROLE-02 | 1 |
| MOD-03 | SCR-08..11 | Của tôi: tổng quan, XP, tiến độ, lịch sử | Full Page | `/me`, `/me/xp`, `/me/progress`, `/me/history` | ROLE-02 | 1–2 |
| MOD-05 | SCR-12 | Đường học bộ thẻ | Full Page | `/course/[deckId]` | ROLE-02 | 2 |
| MOD-05 | SCR-13 | Học thẻ và bài tập | Full Page | `/course/lessons/[lessonId]` | ROLE-02 | 2 |
| MOD-06 | SCR-14 | Danh sách game | Full Page | `/games` | ROLE-02 | 2 |
| MOD-06 | SCR-15..18 | Lật thẻ, Ghép chữ, Tìm từ, Bắn chữ | Full Page | `/games/memory`, `/games/ghepchu`, `/games/wordsearch`, `/games/ban-chu` | ROLE-02 | 2 |
| MOD-07 | SCR-19..21 | Đấu Ghép chữ, Lật thẻ, Tìm từ | Full Page | `/games/*/duel` | ROLE-02 | 2 |
| MOD-08 | SCR-22 | Phát âm và IPA | Full Page | `/phat-am` | ROLE-02 | 2 |
| Hệ thống | SCR-23, 24 | Cài đặt; Nguồn dữ liệu | Full Page | `/settings`, `/data-sources` | SCR-23: ROLE-02; SCR-24: công khai | 1–2 |
| MOD-09 | SCR-30 | Đăng nhập quản trị | Full Page | `/admin/login` | ROLE-01 | 1 |
| MOD-09 | SCR-31 | Trang chủ quản trị | Full Page | `/admin` | ROLE-03..05 | 1 |
| MOD-09 | SCR-32..34 | Bài học: danh sách, soạn, nhập | Full Page | `/admin/lessons`, `/admin/lessons/new`, `/admin/lessons/[id]`, `/admin/lessons/import` | `lesson.*` | 1 |
| MOD-09 | SCR-35 | Từ vựng: danh sách, thêm, sửa, nhập | Full Page | `/admin/vocab`, `/admin/vocab/new`, `/admin/vocab/[id]`, `/admin/vocab/import` | `vocab.*` | 2 |
| MOD-09 | SCR-36 | Khoá học (FEAT-038): danh sách, chi tiết, cài đặt, nhập, thẻ mới, soạn bước | Full Page | `/admin/courses`, `/admin/courses/[courseId]`, `.../settings`, `.../import`, `.../cards/new`, `.../units/[unitId]/[step]` | Xem: người đọc bài hoặc từ; đổi: `program.manage` | 2 |
| MOD-09 | SCR-37 | Khoá từ vựng (FEAT-031/037; còn tồn tại song song SCR-36) | Full Page | `/admin/course`, `/admin/course/decks`, `/admin/course/new`, `/admin/course/import`, `/admin/course/lessons/[id]` | `vocab.*` | 2 |
| MOD-09 | SCR-38 | Cấu hình: cấp độ, chủ đề | Full Page | `/admin/config/levels`, `/admin/config/topics` | `program.manage` (xem chủ đề: `vocab.read`) | 2 |
| MOD-09 | SCR-39 | XP bài và XP game; cấu hình game | Full Page | `/admin/xp`, `/admin/xp/lessons`, `/admin/xp/games`, `/admin/games` | `xp.manage`; `/admin/games`: `game.manage` | 1–2 |
| MOD-09 | SCR-40 | Người dùng; Vai trò; Nhật ký | Full Page | `/admin/people`, `/admin/roles`, `/admin/audit` | `user.manage`, `role.manage`, `audit.read` | 1 |

### 3.3. Luồng nghiệp vụ tổng thể
```mermaid
flowchart LR
  W[SCR-01 Cổng đăng nhập] --> H[MOD-01 Trang chủ / Lộ trình]
  H --> G[MOD-02 Bài ngữ pháp] --> P[MOD-03 XP, chuỗi, Của tôi]
  H --> V[MOD-05 Khoá từ vựng] --> P
  H --> GM[MOD-06 Game] --> P
  GM --> D[MOD-07 Đấu online]
  H --> I[MOD-08 Phát âm]
  A[MOD-09 Admin] -- xuất bản nội dung --> H
```

---

## 4. User Roles & Permissions (RBAC)

### 4.1. Danh mục vai trò
Khớp BRD 3.2.
| Role ID | Tên | Mô tả | Phạm vi dữ liệu | Giới hạn |
|---|---|---|---|---|
| `ROLE-01` | Khách | Chưa đăng nhập | Cá nhân (máy) | Web chỉ `/welcome`, `/privacy`, `/data-sources`, `/admin/login` (FR-50) |
| `ROLE-02` | Học viên | Đăng nhập Google | Cá nhân | Không sửa nội dung |
| `ROLE-03` | Biên tập | `lesson.read_draft`, `lesson.edit`, `lesson.submit`, `vocab.read`, `vocab.edit` | Nội dung | Không xuất bản |
| `ROLE-04` | Duyệt bài | `lesson.read_draft`, `lesson.publish`, `vocab.read`, `vocab.publish` | Nội dung | Không sửa bản nháp (được sửa từ đã xuất bản) |
| `ROLE-05` | Quản trị | Mọi quyền | Toàn hệ thống | Không xoá quản trị cuối cùng |
| `ROLE-06` | Tuỳ chỉnh | Tập con 14 quyền (`packages/shared/src/admin.ts`) | Theo quyền | |

### 4.2. Ma trận phân quyền
C = tạo, R = xem, U = sửa, A = duyệt/xuất bản, – = không.
| Function / Màn hình | ROLE-01 | ROLE-02 | ROLE-03 | ROLE-04 | ROLE-05 | Ghi chú |
|---|---|---|---|---|---|---|
| Xem lộ trình, bài, khoá, thẻ đã xuất bản | – (cổng) | R | R | R | R | FR-50 |
| Làm bài, chơi game, nhận XP | – | C | C | C | C | Khách không qua cổng web |
| Đấu online | – | C | C | C | C | Phải đăng nhập (BR-08) |
| Xem nháp bài | – | – | R | R | R | `lesson.read_draft` |
| Tạo/sửa bài | – | – | C/U | – | C/U | `lesson.edit` |
| Gửi duyệt bài | – | – | C | – | C | `lesson.submit` |
| Xuất bản bài | – | – | – | A | A | `lesson.publish`; bản `draft` phải gửi duyệt trước (BR-05) |
| Lưu trữ bài | – | – | – | – | U | `lesson.archive` |
| Xem từ, bộ thẻ ở admin | – | – | R | R | R | `vocab.read` |
| Thêm/sửa/nhập/gửi duyệt từ, thẻ | – | – | C/U | – | C/U | `vocab.edit` (từ đã xuất bản: sửa cần `vocab.publish`) |
| Xuất bản, ẩn, rà từ và thẻ | – | – | – | A | A | `vocab.publish` |
| Gán, tạo vai trò | – | – | – | – | U | `user.manage`, `role.manage` |
| Xem nhật ký | – | – | – | – | R | `audit.read` |
| Sửa XP bài và XP game | – | – | – | – | U | `xp.manage` |
| Cấu hình bàn Lật thẻ | – | – | – | – | U | `game.manage` |
| Tạo/sửa khoá, nhóm, thang cấp, chủ đề | – | – | – | – | U | `program.manage` |
| Đổi vị trí bài/bộ thẻ trong khoá | – | – | U (bài chưa xuất bản) | U | U | Quyền `edit` của loại nội dung; đang xuất bản cần `publish` (`programs.service.ts`) |

---

## 5. Web Platform Capabilities
| Hạng mục | Quy định |
|---|---|
| **Trình duyệt & phiên bản** | `[ASSUMPTION]` bản mới của Chrome, Safari, Edge, Firefox; chưa có danh sách chính thức. Có xử lý trình duyệt trong app (`in-app-browser.ts`) cho Google Login |
| **URL & Deep link** | Next.js App Router, route như 3.2; link mời đấu `/games/*/duel?code=XXXXXX`, giữ được qua bước đăng nhập (`lib/gate.ts`); nút Back theo trình duyệt |
| **Phiên & Xác thực** | Access token 15 phút, refresh 30 ngày xoay vòng; web giữ token trong cookie `httpOnly` do BFF đặt, cookie cờ `ielts_s` cho middleware; đăng xuất thu hồi; đa tab `[TBD]` |
| **Upload file** | Nhập JSON bài, bộ thẻ (FEAT-028, 031); nhập từ vựng CSV (`/admin/vocab/import`). Giới hạn thân request: admin 2 MB (`ADMIN_BODY_MAX_BYTES`), còn lại 512 KB; `answers` ≤ 64 KB. Không tải lên ảnh/âm thanh |
| **Xuất dữ liệu / In ấn** | Xuất JSON bài, bộ thẻ; không Excel/PDF/in |
| **Đa ngôn ngữ** | `[N/A]` chỉ tiếng Việt |
| **SEO / Analytics / Cookie consent** | `[N/A]` trang học sau cổng đăng nhập; chưa có analytics; cookie chỉ phục vụ phiên |

---

# TẦNG 2: ĐẶC TẢ CHI TIẾT THEO MODULE

## 6. Modules
Ký hiệu: TT = trạng thái (Có / Một phần / Chưa).

### 6.1. MOD-01 Lộ trình và khoá học
**Luồng:** Mục tiêu: biết học gì kế tiếp. Actor: ROLE-02. Tiên quyết: đã đăng nhập. Trigger → End: mở app → bấm "Học tiếp" hoặc chọn bài.
```mermaid
flowchart TD
  A[SCR-03 Trang chủ] --> B[SCR-04 Lộ trình] --> C[SCR-05 Lý thuyết bài]
  B --> D[SCR-12 Đường học bộ thẻ]
```
| Ngoại lệ | Điều kiện | Hành vi | MSG |
|---|---|---|---|
| Khoá rỗng | Khoá chưa có bài | Web: "Lộ trình … đang được soạn"; mobile: "Đang soạn" cho từng trình độ rỗng | MSG-03 |
| Hết bài | Đã xong toàn khoá | Thông báo đã hoàn thành | MSG-04 |

**Vòng đời:** `[N/A]` (hiển thị theo tiến độ).
| FR | Yêu cầu | Ưu tiên | Actor | Input→Output | BR | Screen | TT |
|---|---|---|---|---|---|---|---|
| FR-01 | Lộ trình theo trình độ A1 đến C2 và theo khoá (`GET /roadmap?track=`); ba khoá hệ thống Ngữ pháp, CEFR, IELTS (ADR 0007) | Must | ROLE-02 | khoá → danh sách bài theo nhóm | BR-09 | SCR-04 | Có |
| FR-02 | Phần chưa có bài được báo đang soạn (web: theo cả khoá; mobile: theo từng trình độ) | Must | ROLE-02 | | | SCR-04 | Có |
| FR-03 | Mỗi trình độ hiển thị tiến độ (xong/tổng) | Must | ROLE-02 | | | SCR-04 | Có |
| FR-04 | "Học tiếp" chọn bài đang học gần nhất; nếu không có thì bài đầu chưa xong; hết thì báo đã xong; xét cả ngữ pháp lẫn từ vựng (FEAT-033) | Must | ROLE-02 | | | SCR-03 | Có |
| FR-05 | Tab IELTS có bài thật | Should | | | | SCR-04 | Chưa (FEAT-011) |
| FR-06 | Trang chủ có nút học tiếp một bước và menu chính mới (web) | Must | ROLE-02 | | | SCR-03 | Có (FEAT-036) |
| FR-07 | Bài bấm được ở cả tên bài và nốt; header thu gọn dưới 640 px | Should | ROLE-02 | | | SCR-04 | Có (FEAT-025, 026) |
| FR-08 | Quản trị tạo khoá mới, nhóm, thang cấp độ, đặt vị trí bài; một bài dùng lại ở nhiều khoá (xem MOD-09) | Should | ROLE-05 | | BR-09 | SCR-36, 38 | Có code (FEAT-038 T1–T16); trang người học vẫn 3 tab cố định |

**Quy tắc ảnh hưởng UI:** BR-09 — bộ thẻ không có cấp CEFR thì không hiện cho học viên; bài chưa xuất bản không hiện.

### 6.2. MOD-02 Bài ngữ pháp và luyện tập
**Luồng:** Mục tiêu: hiểu bài và đạt một mức. Actor: ROLE-01 (mobile) / ROLE-02. Tiên quyết: bài đã xuất bản. Trigger → End: chọn bài → đạt mức, nhận XP.
```mermaid
flowchart TD
  A[SCR-05 Lý thuyết] --> B[SCR-06 Chọn mức] --> C[SCR-07 Làm bài] --> D{Đạt 100%?}
  D -- Có --> E[Kết thúc mức: XP, làm cấp khác / bài kế]
  D -- Chưa --> F[Làm lại câu sai] --> C
```
| Ngoại lệ | Điều kiện | Hành vi | MSG |
|---|---|---|---|
| Hết giờ | Quá thời gian câu | Tính sai, hiện giải thích | MSG-05 |
| Mất mạng khi lưu | POST lỗi | Lưu trên máy, đồng bộ khi có mạng | MSG-06 |
| Mức không có câu | Mức rỗng | Ẩn thẻ mức | |

**Vòng đời mức:** `Chưa làm` → `Chưa đạt` → `Đạt` (màu: xám, đỏ, mint; luôn kèm chữ).
| FR | Yêu cầu | Ưu tiên | Screen | TT |
|---|---|---|---|---|
| FR-20 | Trang bài hiển thị lý thuyết gồm 4 khối: `text`, `table`, `example` (en, vi, ghi chú), `tip` | Must | SCR-05 | Có |
| FR-21 | Vào lý thuyết trước; chỉ vào bài tập khi bấm "Luyện tập" rồi chọn mức | Must | SCR-05,06 | Có |
| FR-22 | Giải thích tiếng Việt, ví dụ tiếng Anh; từ A2 trở lên dùng ngữ cảnh IELTS/TOEIC | Must | SCR-05 | Có |
| FR-23 | Trang bài công khai phía server để chia sẻ | Could | — | `[ASSUMPTION]` Một phần: cổng đăng nhập chuyển khách về `/welcome`; cần grace xác nhận (`Q-S03`) |
| FR-24 | `GET /lessons/:slug` chỉ phục vụ bản `published` mới nhất | Must | SCR-05 | Có |
| FR-30 | 7 loại bài: `choice`, `tap`, `fill`, `fix`, `order`, `translate`, `open` | Must | SCR-07 | Có |
| FR-31 | Chấm tức thì ở máy khách bằng `packages/shared`; chữ gõ không phân biệt hoa thường, bỏ dấu câu | Must | SCR-07 | Có |
| FR-32 | Giờ tối đa: choice/tap 20 s, fill 30 s, fix/order 45 s, translate 90 s, open không giới hạn; hết giờ là sai | Must | SCR-07 | Có |
| FR-33 | Sau mỗi câu hiện đúng/sai và giải thích; không chỉ dựa vào màu | Must | SCR-07 | Có |
| FR-34 | `open` không tính điểm; tự đối chiếu mẫu | Must | SCR-07 | Có |
| FR-35 | `fix` chấp nhận `alsoWrong`, chấm theo đáp án riêng | Should | SCR-07 | Có |
| FR-36 | `order` chấp nhận `alsoAccept` | Should | SCR-07 | Có |
| FR-37 | Đạt = đúng mọi câu chấm được (`PASS_SCORE = 100`); mức chỉ có `open` thì đạt khi làm xong | Must | SCR-07 | Có |
| FR-38 | Màn kết quả: điểm % (làm tròn gần nhất, `scoreOf`), câu sai, "Làm lại câu sai" (chế độ `retry` không đổi trạng thái, không XP) | Must | SCR-07 | Có |
| FR-39 | Chọn Dễ/Vừa/Khó sau lý thuyết; thẻ mức hiện số câu và trạng thái | Must | SCR-06 | Có |
| FR-39a | Kết thúc mức: làm cấp khác hoặc sang bài tiếp | Must | SCR-07 | Có |
| FR-38a | Ôn tập lỗi sai (gom câu sai nhiều bài) | Should | — | Chưa (FEAT-010) |

**Quy tắc chấm từng loại** (Phụ lục A dưới đây) vẫn áp dụng. BR-01, BR-03 áp dụng.

### 6.3. MOD-03 Tiến độ, XP, chuỗi, "Của tôi"
**Luồng:** kết quả làm bài → máy chủ xác minh → cộng XP, cập nhật chuỗi → hiện ở SCR-08..11.
| Ngoại lệ | Điều kiện | Hành vi | MSG |
|---|---|---|---|
| Trùng lần gửi | Cùng `clientAttemptId` | Idempotent, không cộng lại | — |
| Khách | Chưa đăng nhập (mobile) | Tích XP bài ngữ pháp trên máy, gộp khi đăng nhập; tiến độ khoá từ vựng của khách không được gộp | MSG-07 |

| FR | Yêu cầu | Ưu tiên | TT |
|---|---|---|---|
| FR-40 | XP mỗi mức 0 đến 1000, mặc định 10/20/30, lưu DB. Khoá từ vựng dùng chung cấu hình: học hết thẻ = XP Dễ, mỗi mức bài tập = XP của mức, một lần | Must | Có |
| FR-41 | XP cộng một lần cho mỗi (bài, mức), lần đầu đạt ở chế độ đầy đủ | Must | Có |
| FR-42 | XP lấy theo cấu hình lúc đạt, lưu cùng lần làm | Must | Có |
| FR-43 | Server kiểm lại điều kiện đạt từ đáp án (`verify-pass`), không tin cờ `passed` | Must | Có |
| FR-44 | Khách tích XP trên máy; gộp khi đăng nhập | Must | Có |
| FR-45 | `xp.manage` sửa XP ba mức ở `/admin/xp`, khoá lạc quan `rowVersion` | Must | Có |
| FR-46 | `GET /xp-config` công khai | Must | Có |
| FR-47 | Chuỗi ngày hiện tại và dài nhất, theo `tzOffsetMinutes`; chỉ tính ngày có lượt làm bài ngữ pháp (bảng `attempts`), game và khoá từ vựng không tính (`me.controller.ts`) | Must | Có |
| FR-48 | Của tôi: XP, chuỗi, bài hoàn thành, lịch sử (nay tách `/me`, `/me/xp`, `/me/progress`, `/me/history`, FEAT-033) | Must | Có |
| FR-49 | XP lặp lại 25%, mục tiêu ngày 10/20/30/50, đóng băng chuỗi, XP tuần | Should | Chưa (FEAT-015) |

### 6.4. MOD-04 Tài khoản và đăng nhập
**Luồng:** `/welcome` → Google → phiên → gộp tiến độ khách.
| Ngoại lệ | Điều kiện | Hành vi | MSG |
|---|---|---|---|
| Từ chối quyền Google | Huỷ | Ở lại cổng | MSG-01 |
| Quản trị sai mật khẩu 5 lần | Khoá 15 phút, thông báo chung không lộ lý do | Từ chối cả khi mật khẩu đúng trong lúc khoá | MSG-02 |

| FR | Yêu cầu | Ưu tiên | TT |
|---|---|---|---|
| FR-50 | Cổng đăng nhập web: khách chỉ mở `/welcome`, `/privacy`, `/data-sources`, `/admin/login`; `/admin/*` chuyển về `/admin/login`, trang khác về `/welcome`. Cổng chỉ là UX, API vẫn kiểm token (`lib/gate.ts`, `middleware.ts`) | Must | Có |
| FR-51 | Google: `POST /auth/google` đổi ID token lấy token app | Must | Có |
| FR-52 | Email + mật khẩu cho học viên | Could | Chưa, chưa kế hoạch (`Q-01` BRD) |
| FR-53 | Access 15 phút, refresh 30 ngày xoay vòng (`/auth/refresh`), `/auth/logout` luôn 204 | Must | Có |
| FR-54 | Web: cookie `httpOnly` do BFF; cookie `ielts_s` không chứa bí mật | Must | Có |
| FR-55 | Gộp tiến độ khách (bài ngữ pháp): giữ mức cao hơn, không hạ; gửi tối đa 50 lượt làm gần nhất (`MAX_MERGE_ATTEMPTS`); XP do server tính | Must | Có |
| FR-56 | `POST /me/attempts` idempotent theo `clientAttemptId`; lỗi mạng xếp hàng gửi lại | Must | Có |
| FR-57 | Đăng nhập thử (mock) chỉ khi `AUTH_MOCK=true` và môi trường dev/test | Must | Có |
| FR-58 | Mobile: Google, gộp khách, đồng bộ | Must | Một phần (xem srs-mobile) |
| FR-59 | Cổng đăng nhập, âm thanh hiệu ứng, Cài đặt trên mobile | Should | Chưa (mobile chỉ có âm IPA, đọc từ và rung) |
| FR-63 | Quản trị đăng nhập `POST /auth/password` (`ADMIN_USERNAME`, `ADMIN_PASSWORD_HASH`); không có đăng ký mở; có nút vào admin ở thẻ đăng nhập | Must | Có |
| FR-83 | Xoá tài khoản trong app | Must (trước khi lên store) | Chưa |

### 6.5. MOD-05 Khoá từ vựng CEFR
**Luồng:** tab CEFR → đường học bộ từ → chọn chế độ → học thẻ → bài tập → kết quả → xem lại (FEAT-035).
| FR | Yêu cầu | Ưu tiên | TT |
|---|---|---|---|
| FR-90 | Người học xem danh sách bộ thẻ đã xuất bản (`GET /course/decks`, `/course/decks/:deckId`, `/course/lessons/:lessonId`; API đọc không cần đăng nhập) | Must | Có |
| FR-91 | Ghi tiến độ thẻ và bài tập (`POST /me/course/:lessonId/cards`, `/quiz`; `GET /me/course`). Bài mở khi là bài đầu hoặc bài trước đã học hết thẻ; bài tập chỉ làm sau khi học hết thẻ; server dựng lại đề từ `seed` và tự chấm, đạt từ 80% (`course.service.ts`) | Must | Có |
| FR-92 | Bộ A1 gộp một bộ (bộ viết tay và 16 bộ chủ đề); bộ không có cấp CEFR không hiện | Must | Có (web) |
| FR-93 | Admin nhập/xuất JSON bộ thẻ, xuất bản, ẩn; tạo thẻ bằng tay: thêm bộ, thêm bài, sửa tên, thêm/sửa/xoá/đổi thứ tự thẻ, 1–3 ví dụ (FEAT-031, 037) | Should | Có |
| FR-94 | Thẻ sinh hàng loạt từ nguồn mở, tiếng Anh Mỹ, soát trước khi xuất bản (FEAT-034) | Should | Có (quy trình, không phải tính năng app) |
| FR-95 | Giao diện học bộ thẻ trên mobile theo thiết kế mới | Should | Chưa (mobile giữ giao diện cũ) |

Vòng đời bài thẻ (`statusOf`, `course.service.ts`): `draft` → `in_review` → `published` → `published_with_draft` (sửa bản đã đăng) ; `hidden`. Xuất bản không bắt buộc gửi duyệt trước.

### 6.6. MOD-06 Game một người
**Luồng:** `/games` → chọn game (chủ đề) → server tạo ván (`POST /games/rounds`; Bắn chữ: `POST /games/ban-chu/rounds`) → chơi → hoàn tất (`.../complete`) → XP. Các API game cần đăng nhập.
| Ngoại lệ | Điều kiện | Hành vi |
|---|---|---|
| Kho thiếu từ | Không đủ từ (Tìm từ cần ≥ 3, Lật thẻ ≥ số cặp bàn đầu, Bắn chữ ≥ 50) | Không bắt đầu ván, server trả 409 |
| Hết tim (Bắn chữ) | 3 tim hết | Kết thúc ván |
| Ván quá nhanh / chưa xong | Dưới 1 giây mỗi từ, hoặc chưa hoàn thành | Không cho XP (`reason`: `too_fast`, `incomplete`) |

| FR | Yêu cầu | Ưu tiên | TT |
|---|---|---|---|
| FR-100 | Danh sách chủ đề và game (`GET /games/topics`); kiểm thưởng ván đầu ngày (`GET /games/first-win`) | Must | Có |
| FR-101 | Lật thẻ (memory): ghép cặp từ Anh–nghĩa Việt; cấu hình ván ở admin (`game-config/memory`) | Must | Có |
| FR-102 | Ghép chữ: bản đồ chủ đề, mỗi từ đúng nở một hoa; kiểm (`rounds/:id/check`), gợi ý (`hint`), xem đáp án (`reveal`); quà gợi ý (`ghepchu/gift`), tiến độ (`ghepchu/progress`) | Must | Có |
| FR-103 | Tìm từ: tìm từ trên bảng chữ; bảng do server chia (`word-search-deal`) | Must | Có |
| FR-104 | Bắn chữ: thấy nghĩa Việt, bắn bóng mang từ Anh đúng; trần hạ dần (9 giây một hàng, nhanh thêm 1 giây mỗi phút, tối thiểu 5 giây); 3 tim; không giới hạn thời gian (`games/ban-chu/config.ts`) | Must | Có (web; mobile chỉ iOS) |
| FR-105 | Server chọn từ của ván theo trình độ người học (ADR 0004), không gửi cả kho: khoảng 70% ở cấp hiện tại, còn lại cấp thấp hơn; thiếu thì lấy cấp kế trên, rồi từ lâu chưa gặp (`games/core/words.ts`). Bắn chữ được lấy thêm tới 1 cấp trên | Must | Có |
| FR-106 | XP game theo cấu hình (FEAT-032), trần ngày mặc định 20; thưởng ván đầu ngày mặc định 5 XP, ngoài trần; cộng vào tổng XP | Must | Có |
| FR-107 | Mỗi game có trên cả web và mobile | Must | Một phần: web đủ 4; mobile Bắn chữ chỉ bật trên iOS (`BAN_CHU.mobilePlatforms`), chưa thử thiết bị thật |

### 6.7. MOD-07 Đấu online 2 người
**Luồng:** người A tạo phòng (`POST /games/duel/rooms`) → gửi mã/link mời → B vào (`/rooms/join`) → mỗi bên lấy ticket (`/ticket`, sống 60 giây, dùng một lần) và nối Socket.IO namespace `/duel` → B bấm Sẵn sàng, chủ phòng bấm Bắt đầu → đếm ngược 3 giây → chơi → kết thúc.
```mermaid
flowchart LR
  A[Tạo phòng] --> B[Mời bạn] --> C[Hai người sẵn sàng] --> D[Chơi] --> E[Kết thúc, XP]
  D -- rớt mạng --> F[Giữ chỗ 30 giây, kết nối lại] --> D
```
**Vòng đời phòng:** `waiting` ↔ `ready` → `in_match` → `waiting`/`ready` (đấu lại) ; `closed` (không còn ai), `expired` (10 phút không hoạt động). Trận: `countdown` → `in_progress` → `completed` hoặc `cancelled`

| FR | Yêu cầu | TT |
|---|---|---|
| FR-110 | Đúng 2 người đã đăng nhập; không ghép trận người lạ, không chat (BR-08). Mỗi người một phòng; biệt danh "Mầm NNNN"; tối đa 10 lần nhập sai mã/phút | Có |
| FR-111 | Gateway Socket.IO trong API, một instance; trạng thái phòng và trận ghi PostgreSQL. Khi server khởi động lại: phòng được nạp lại, người chơi có 30 giây để nối lại; trận quá hạn pha hơn 30 giây thì huỷ; không ai bị xử thua vì server ngắt (`match.service.ts`, `duel/engine.ts`) | Có |
| FR-112 | Công tắc bật/tắt bằng biến môi trường `DUEL_ENABLED`, `DUEL_MEMORY_ENABLED`, `DUEL_WORDSEARCH_ENABLED` (mặc định bật); tắt thì không tạo phòng/trận mới, trận đang chơi vẫn chơi tiếp; app cũ không hỗ trợ game thì không vào được phòng | Có |
| FR-113 | Khung đấu dùng chung (FEAT-029 Phần A), ba game: Ghép chữ (FEAT-024), Lật thẻ (FEAT-029), Tìm từ (FEAT-030) | Có (code web, mobile, test e2e API); chưa kiểm tay hai thiết bị |
| FR-114 | Báo cáo người chơi sau trận, kèm tuỳ chọn chặn (`POST /games/duel/reports`); hai người đã chặn không vào phòng của nhau | Có |
| FR-115 | XP đấu mặc định 1 XP mỗi điểm, tính vào trần ngày chung; trận huỷ hoặc người bỏ trận nhận 0. Rời trận khi đã có nước đi: người ở lại thắng; chưa có: huỷ | Có |

### 6.8. MOD-08 Phát âm và IPA
| FR | Yêu cầu | TT |
|---|---|---|
| FR-120 | Trang `/phat-am`: bảng IPA, âm thanh mẫu giọng Mỹ tạo sẵn (TTS), menu nhỏ từ Trang chủ | Có |
| FR-121 | Thẻ từ vựng hiển thị phiên âm | Có |
| FR-122 | Âm lượng lấy từ Cài đặt; khi người học bấm nghe thì vẫn phát dù đã tắt âm thanh hiệu ứng (`components/ipa/use-playback.ts`, `lib/speak.ts`) | Có |

### 6.9. MOD-09 CMS và quản trị
**Luồng:** soạn → gửi duyệt → xuất bản (BP-06). **Phiên bản bài:** `draft` → `in_review` → `published` → `superseded`; bài còn có trạng thái lưu trữ. Sửa bản `in_review` đưa về `draft`. Xuất bản lại bản `superseded` (quay lui) không cần duyệt. **Từ vựng:** `draft` → `in_review` → `published`; "ẩn" đưa về `draft`; được xuất bản thẳng từ `draft`. **Bài thẻ:** xem 6.5.
| Trạng thái | Màu badge | Điều kiện vào | Quyền tiếp | Đích |
|---|---|---|---|---|
| draft | xám `[TBD]` | Tạo/sửa | `lesson.submit` | in_review |
| in_review | sun | Gửi duyệt | `lesson.publish` | published |
| published | mint | Xuất bản | sửa tạo nháp mới | superseded (khi bản mới xuất bản) |
| archived | xám | `lesson.archive` | — | — |

| FR | Yêu cầu | Ưu tiên | TT |
|---|---|---|---|
| FR-60 | 14 quyền: `lesson.read_draft/edit/submit/publish/archive`, `vocab.read/edit/publish`, `program.manage`, `xp.manage`, `game.manage`, `user.manage`, `role.manage`, `audit.read` | Must | Có |
| FR-61 | Vai trò mặc định Quản trị (luôn đủ mọi quyền), Biên tập, Duyệt bài; tạo/sửa vai trò tuỳ chỉnh (`/admin/roles`) | Must | Có |
| FR-62 | Email trong `ADMIN_EMAILS` tự thành Quản trị | Must | Có |
| FR-64 | Gán vai trò ở `/admin/people`; không xoá quản trị cuối cùng | Must | Có |
| FR-65 | Nhật ký thao tác `/admin/audit` (`audit.read`) | Must | Có (chưa ghi chi tiết thay đổi) |
| FR-66 | Mọi `/admin/*` kiểm quyền ở server (`PermissionGuard`) | Must | Có |
| FR-67 | Phân trang admin (25 dòng), bảng cấp độ và lộ trình | Should | Có một phần: người dùng và nhật ký phân trang ở server, bài học phân trang ở trình duyệt; cấp độ, khoá có bảng riêng (FEAT-038) |
| FR-70 | Tạo bài, tạo nháp, sửa nháp bằng form riêng từng loại | Must | Có |
| FR-71 | Vòng đời phiên bản như trên; gửi duyệt `lesson.submit`, xuất bản `lesson.publish` | Must | Có |
| FR-72 | Xuất bản có hiệu lực ngay, không deploy; học viên đang học bản cũ không lỗi | Must | Có (cache vài chục giây nếu nhiều instance) |
| FR-73 | Khoá lạc quan `rowVersion` khi sửa nháp, gửi duyệt, xuất bản; bắt buộc gửi duyệt; người viết không tự duyệt bài mình, trừ Quản trị (FEAT-023 R4) | Must | Một phần: T1, T2 đã code; T3 (chặn tự duyệt) **chưa code**, ai có `lesson.publish` đều xuất bản được bài mình |
| FR-74 | Kiểm `lessonSchema` và quy tắc nội dung (lựa chọn khác nhau, `order` đủ từ, `fix` khác từ sai, slug và `order` không trùng, `id` không đổi) | Must | Có |
| FR-75 | Cấp bài tập gắn nhãn mức; chặn xuất bản nếu bài không có mức nào có câu | Must | Có |
| FR-76 | Lưu trữ bài | Should | Có |
| FR-77 | Nhập `content/lessons/*.json` khi DB trống (`content:seed`, `update`, `export`) | Must | Có |
| FR-78 | Âm thanh và lời cổ vũ cấu hình ở admin | Could | Chưa (FEAT-015) |
| FR-79 | Nhập và xuất bài bằng JSON ngay ở admin (`lessons/import/preview`, `lessons/import`, `lessons/export`) | Should | Có (FEAT-028) |
| FR-130 | Quản trị từ vựng: xem, thêm, sửa, ẩn, rà, xuất bản, thao tác hàng loạt; nhập CSV có xem trước; chủ đề (`/admin/vocab`, `/admin/topics`) | Should | Có (FEAT-027, 038) |
| FR-131 | Khoá học: tạo/sửa/xoá khoá, nhóm, thứ tự, vị trí bài, thang cấp độ (`/admin/programs`, `/admin/level-scales`, `/admin/units/:type/:unitId/placements`); không xoá khoá hệ thống hoặc khoá/nhóm/mức còn bài | Should | Có code (FEAT-038) |
| FR-132 | Cấu hình XP game (`/admin/game-xp-config`), cấu hình Lật thẻ (`/admin/game-config/memory`) | Must | Có |

### 6.10. MOD-10, 11, 12 (chưa làm)
`[N/A]` Chưa có code: Ôn lỗi sai (FEAT-010), Nội dung IELTS (FEAT-011), Kiểm tra đầu vào (FEAT-012). Spec nằm ở `docs/planning/features/`. Khi làm sẽ bổ sung module vào tài liệu này.

### 6.11. Âm thanh và cài đặt (MOD-03 phụ)
| FR | Yêu cầu | TT |
|---|---|---|
| FR-80 | 9 âm: tap, correct, wrong, timeout, combo5, combo10, levelPass, levelFail, perfect; mặc định bật, âm lượng 80 | Có |
| FR-81 | `/settings`: bật tắt âm thanh, âm lượng, rung (nếu máy hỗ trợ), chuyển động; lưu trên máy | Có |
| FR-82 | Tôn trọng `prefers-reduced-motion` khi chế độ "hệ thống" | Có |

---

### 6.12. Đặc tả màn hình chính (6.5.x)
Ba màn học viên quan trọng nhất ở dưới. Đặc tả chi tiết từng màn: [screens/web-hoc-tap.md](screens/web-hoc-tap.md), [screens/web-game.md](screens/web-game.md), [screens/web-quan-tri.md](screens/web-quan-tri.md); mobile: [screens/mobile.md](screens/mobile.md).

#### 6.12.1. `SCR-04` — Lộ trình
**A.** Full Page · `STRICT` · ROLE-02 · FR-01..04, 07 · vào từ menu hoặc Trang chủ, ra SCR-05/12 · Primary Action: "Học tiếp" (tab CEFR có bộ thẻ thì thay bằng danh sách bộ) · Above-the-fold: 1. bài tiếp theo; 2. tab khoá (Ngữ pháp/CEFR/IELTS); 3. chip XP, chuỗi.
**B.** Header (1 hàng dưới 640 px) · Main: tab khoá → trình độ (tiến độ xong/tổng) → nốt bài nối thành đường → tên bài (bấm được) · Footer: thanh tab dưới (điện thoại).
**C.**
| ID | Thành phần | Vị trí | Label | Nguồn | Ràng buộc | Điều kiện & lỗi |
|---|---|---|---|---|---|---|
| CMP-04-01 | Nút "Học tiếp" | Đầu (điện thoại), cột bên (màn rộng) | "Học tiếp" | System | Ẩn khi khoá rỗng hoặc đang xem bộ thẻ | Hết bài: MSG-04 |
| CMP-04-02 | Tab khoá | Dưới header | Ngữ pháp / CEFR / IELTS | Display | 1 tab chọn | Rỗng: MSG-03 |
| CMP-04-03 | Nốt bài | Đường học | Tên bài | Display | Một liên kết mỗi bài (đọc màn hình một lần) | Bài chưa xong: viền mờ; xong: tích + chữ |
**D. Dữ liệu mẫu**
| Trình độ | Bài | Trạng thái |
|---|---|---|
| A1 | Động từ to be | Đã xong (3/3 mức) |
| A1 | Đại từ nhân xưng | Đang học |
| A1 | Một tên bài rất dài để kiểm cắt chữ trên màn 360 px | Chưa học |
| IELTS | (không có bài) | "Lộ trình IELTS đang được soạn" |
**E.** Default: tab Ngữ pháp. Loading: khung chờ. Empty: thông báo đang soạn và nút về khoá mặc định. Error: thông báo + thử lại. Read-only: `[N/A]`.
**F.** Bấm tên bài hoặc nốt đều mở bài; bàn phím Tab theo thứ tự trực quan. Responsive: một cột dưới 640 px.

#### 6.12.2. `SCR-07` — Làm bài, kết quả
**A.** Full Page · `STRICT` · ROLE-02 · FR-30..39a · vào từ SCR-06 (mức), ra kết thúc mức / bài kế · Primary: "Kiểm tra" → "Tiếp tục" · Above-the-fold: 1. câu hỏi; 2. đồng hồ câu; 3. thanh tiến độ "Phần n/m".
**B.** Header bài (đóng, tiến độ) · Main: câu hỏi, vùng trả lời · Footer: nút kiểm tra, khu phản hồi đúng/sai.
**C.**
| ID | Thành phần | Label | Nguồn | Ràng buộc | Lỗi |
|---|---|---|---|---|---|
| CMP-07-01 | Vùng câu hỏi theo loại (choice, tap, fill, fix, order, translate, open) | Đề | Display | Theo `exercise.type` | — |
| CMP-07-02 | Đồng hồ câu | số giây | System | Hết giờ tính sai | MSG-05 "Hết giờ rồi!" |
| CMP-07-03 | Khu phản hồi | "Đúng!" / "Chưa đúng" + giải thích | System | Có biểu tượng và chữ | — |
**D. Dữ liệu mẫu**
| Loại | Đề | Đáp án | Giải thích |
|---|---|---|---|
| choice | She ___ a teacher. (is / are) | is | Chủ ngữ số ít dùng `is`. |
| fill | I ___ (go) to school every day. | go | Hiện tại đơn, chủ ngữ I. |
| fix | He go to work by bus. | go → goes | Thêm `-es`/`-s` cho ngôi 3 số ít. |
| translate | (câu rất dài gần 90 giây) | | |
| open | (không chấm) | | |
**E.** Default: câu đầu. Error mạng khi lưu: lưu trên máy, đồng bộ sau (MSG-06). Success: kết quả điểm %. Empty: `[N/A]`.
**F.** Bàn phím: Enter để kiểm tra. Mobile: chạm từ (tap, fix), kéo/chạm sắp xếp (order). Responsive: đầy chiều ngang.

#### 6.12.3. `SCR-14`..`18` — Game (tóm tắt, chưa đủ A–F)
Theo mock grace đã duyệt (artifact trong từng `spec.md`) và FEAT-019, 021, 022; đặc tả từng màn ở [screens/web-game.md](screens/web-game.md).

---

# TẦNG 3: ĐẶC TẢ KỸ THUẬT SÂU

## 7. Data Specification
Mô hình đầy đủ: `apps/api/prisma/schema.prisma` (36 model); diễn giải ở [data-model.md](data-model.md).

### 7.1. Thực thể & Quan hệ
| Entity | Tên | Mô tả | Quan hệ | Vòng đời |
|---|---|---|---|---|
| ENT-01 | User, PasswordCredential, RefreshToken, Role, UserRole | Người dùng, đăng nhập, vai trò (quyền là mảng chuỗi trong `Role`) | User N-N Role | Không có tự xoá |
| ENT-02 | Lesson, LessonVersion | Bài và phiên bản (`rowVersion`) | 1-N | Giữ phiên bản; lưu trữ (`archivedAt`) |
| ENT-03 | Progress, Attempt, LevelProgress, CourseProgress | Tiến độ, lượt làm, mức đã đạt (XP), phần khoá từ đã đạt | N-1 User | Lưu lâu dài |
| ENT-04 | XpConfig, GameXpConfig, GameConfig | Cấu hình XP bài, XP game, kiểu bàn game | XpConfig, GameXpConfig 1 dòng; GameConfig mỗi game 1 dòng | XpConfig, GameXpConfig có `rowVersion` |
| ENT-05 | VocabItem, VocabItemProgram, Topic, TopicList | Từ của kho game, khoá của từ, chủ đề | N-N Program | `draft`/`in_review`/`published` |
| ENT-06 | CourseDeck, CourseLesson | Bộ thẻ, bài thẻ (thẻ nằm trong JSON `draft`/`published`) | 1-N | `hidden`, `version` |
| ENT-07 | Program, ProgramGroup, ProgramUnit, LevelScale, Level | Khoá, nhóm, vị trí, thang cấp (ADR 0007) | ProgramUnit trỏ bài hoặc bài thẻ | Giữ id bài, tiến độ |
| ENT-08 | GameRound, GameWordSeen, GameWordLearned, GameHintWallet, GameTopicStars, DuelRoom, DuelMatch, DuelProfile, DuelBlock, DuelReport | Ván, trạng thái người chơi, đấu đôi | Theo `userId` (không khoá ngoại) | Không có dọn dữ liệu |
| ENT-09 | AuditLog | Nhật ký thao tác | `actorId` | Không có dọn dữ liệu |

### 7.2. Từ điển trường dữ liệu (trường chính)
| CMP | UI Label | Field | Entity | Kiểu | Định dạng | Bắt buộc | Mặc định | Nguồn | Validation |
|---|---|---|---|---|---|---|---|---|---|
| — | XP Dễ/Vừa/Khó | `easyXp`, `mediumXp`, `hardXp` (API: `easy`, `medium`, `hard`) | XpConfig | int | 0..1000 | Có | 10/20/30 | Admin | CHECK 0..1000, `rowVersion` |
| — | Thưởng ván đầu ngày | `config.firstWin.xp` (+ `countsTowardCap`, `config.dailyCap`) | GameXpConfig | int (trong JSON `config`) | 0..1000 | Có | 5 (ngoài trần; trần 20) | Admin | zod `gameXpConfigSchema` |
| — | Từ | `word` | VocabItem | string | duy nhất; ADR 0004 game ghép chữ chỉ dùng `a-z` 3–12 (`isSpellable`) | Có | — | Admin/CSV/seed | `vocabNewWordSchema`; `wordLength` tính sẵn |
| — | Nghĩa Việt | `meaningVi` (cột `meaning_vi`) | VocabItem | string | | Có | — | Admin | không rỗng |
| — | Cấp | `level` | VocabItem | string | A1..C2 | Không khi còn nháp; bắt buộc khi gửi duyệt/xuất bản (cùng `pos`, `topicKey`) | null | Admin | `vocabMissing` |
| — | Slug bài | `slug` | Lesson | string | kebab-case, duy nhất | Có | — | Admin | không trùng; `id` không đổi |
| — | Câu hỏi bài | `content.exercises[]` | LessonVersion | JSON | 7 loại, theo `lessonSchema` | Có | — | Admin | zod + `lessonContentIssues` |
| — | Đáp án gửi lên | `answers` | Attempt | JSON | ≤ 64 KB | Có | — | Client | 413 nếu vượt |
| — | | `clientAttemptId` | Attempt | string | uuid | Không (app cũ) | — | Client | duy nhất theo (`userId`, `clientAttemptId`) |

### 7.3. Master Data / Seed
| Danh mục | Giá trị / Seed | Quản lý | Đổi được? |
|---|---|---|---|
| Thang trình độ | Thang CEFR A1–C2; `lessonSchema`, `VocabItem` vẫn dùng A1–C2 | Admin | Thêm/sửa thang ở `/admin/config/levels` |
| Khoá hệ thống | `grammar`, `cefr`, `ielts` | Hệ thống | Không xoá |
| Mức | Dễ, Vừa, Khó | Hệ thống | Không |
| Vai trò mặc định | Quản trị, Biên tập, Duyệt bài | Hệ thống | Sửa vai trò tuỳ chỉnh |
| Chủ đề từ vựng | Bảng `topics` (`/admin/config/topics`) | `program.manage` | Có; không bỏ chủ đề còn từ |
| XP mặc định | 10/20/30; thưởng ván đầu ngày 5; trần XP game/ngày 20 | Admin | Có |

## 8. Business Rules & Messages

### 8.1. Business Rules (Full Logic)
`BR-01..11` ở BRD 5.2 là quy tắc gốc; bảng dưới cụ thể hoá xử lý.
| Rule | Nội dung | Kích hoạt | Xử lý (FE / BE) | MSG | Ngoại lệ |
|---|---|---|---|---|---|
| BR-01 | XP một lần mỗi (bài, mức) | Đạt lần đầu, chế độ đầy đủ | BE kiểm `verify-pass`, ghi `xp_awarded`; FE hiển thị | MSG-08 "Bạn nhận được +n XP" | `retry`: không cộng |
| BR-02 | XP theo cấu hình lúc đạt | Đạt | BE lưu XP cùng lần làm | | |
| BR-03 | Bài có lý thuyết tiếng Việt và giải thích mọi câu | Xuất bản | Test schema, reviewer | | |
| BR-04 | Gộp tiến độ khách | Đăng nhập | FE gửi tiến độ; BE giữ mức cao hơn | MSG-07 | |
| BR-05 | Xuất bản an toàn | Gửi duyệt, xuất bản bài | BE so `rowVersion`; `draft` phải gửi duyệt trước. Chặn người viết tự duyệt: **chưa code** (FEAT-023 T3) | MSG-09 | Quay lui bản `superseded` không cần duyệt. Từ và bài thẻ xuất bản thẳng được |
| BR-06 | Server chọn từ theo trình độ | Tạo ván | BE lấy từ published, ~70% cấp người học + cấp thấp hơn, dự phòng xem FR-105 | MSG-10 | Trình độ = cấp cao nhất trong bài đã mở, mặc định A1 |
| BR-07 | Thưởng game | Hoàn tất ván | BE cộng theo `GameXpConfig`, cắt theo trần ngày; ván đầu ngày (giờ Việt Nam) thêm thưởng | MSG-08 | `countsTowardCap` quyết định thưởng có bị trần cắt |
| BR-08 | Đấu online | Tạo/vào phòng | BE kiểm đăng nhập, 2 người, công tắc game (`GAME_DISABLED`) | MSG-11 | Trận đang chơi không bị ngắt khi tắt |
| BR-09 | Hiển thị khoá | Lấy lộ trình, bộ thẻ | BE lọc bộ không cấp CEFR, bài thẻ ẩn/chưa đăng và bài chưa xuất bản | | |
| BR-10 | Nhập nội dung | Nhập ở admin | Kiểm schema; xem trước rồi nhập; kết quả là **bản nháp** (bài: `new`/`changed`, từ chối `identical`/`open_draft`/`archived`, 409 nếu đã đổi sau xem trước; bộ thẻ: `create`/`update`/`unchanged`; từ CSV: bỏ từ đã có hoặc trùng trong file) | MSG-12 | Quy tắc `version` chỉ áp cho lệnh CLI `content update` |
| BR-11 | Game ở cả web và mobile | Thêm game | Quy trình, không phải code | | Grace chỉ định |
| BR-101 | Khoá quản trị sau 5 lần sai | Đăng nhập mật khẩu | BE khoá 15 phút, thông báo chung; thêm throttle 10/phút/IP cho `/auth/*` | MSG-02 | |
| BR-102 | Hết giờ là sai | Hết thời gian câu | FE chấm sai | MSG-05 | `open` không giới hạn |
| BR-103 | Idempotent lưu kết quả | `POST /me/attempts` | BE theo `clientAttemptId` | — | |

### 8.2. Message Catalog
| MSG | Loại | Nội dung hiển thị (chữ trong code) | Dùng tại | Nguồn (`apps/web/…`) |
|---|---|---|---|---|
| MSG-01 | Warning | "Không đăng nhập được. Bạn thử lại nhé." | SCR-01 | `lib/auth-ui.ts` |
| MSG-02 | Error | "Tên đăng nhập hoặc mật khẩu không đúng." | SCR-30, BR-101 | `components/admin/admin-login.tsx` |
| MSG-03 | Info | "Lộ trình {khoá} đang được soạn. Bạn quay lại sau nhé." (mobile: "Đang soạn") | SCR-04 | `components/roadmap-view.tsx`; `apps/mobile/components/level-section.tsx` |
| MSG-04 | Success | "Bạn đã học hết các bài hiện có!" | SCR-03, 04 | `components/continue-button.tsx`, `components/me/continue-card.tsx` |
| MSG-05 | Warning | "Hết giờ rồi!" (màn kết quả: "Hết giờ") | SCR-07, BR-102 | `components/practice/practice-shell.tsx`, `result-view.tsx` |
| MSG-06 | Warning | "Đã lưu trên máy, sẽ đồng bộ khi có mạng"; lỗi lưu: "Chưa lưu được kết quả. Hãy giữ trang này mở rồi thử lại." | SCR-07 | `components/practice/practice-with-save.tsx` |
| MSG-07 | Info | "Đã gộp tiến độ của bạn: {n} bài." (kèm số bài bỏ qua, XP) | Header, BR-04 | `lib/merge-guest.ts` |
| MSG-08 | Success | "+{n} XP" | SCR-07, game, khoá từ | `components/games/*`, `components/course/save-line.tsx` |
| MSG-09 | Error | "Bài này vừa được người khác sửa." | SCR-32 | `components/admin/lesson-editor.tsx` |
| MSG-10 | Warning | "Chủ đề này chưa đủ từ. Bạn chọn chủ đề khác nhé." (biến thể: "Chưa đủ từ vựng cho game này. Bạn quay lại sau nhé!", "Chưa đủ từ cho game này.") | SCR-14..21 | `components/games/game-pages.tsx`, `lib/games/client.ts`, `lib/games/ban-chu-client.ts` |
| MSG-11 | Info | "Game đấu này đang tạm đóng. Bạn quay lại sau nhé." | SCR-19..21 | `lib/games/duel-client.ts` |
| MSG-12 | Error | Bài: "File này không phải JSON hợp lệ (dòng n). Sửa file rồi chọn lại." hoặc "File không có bài nào."; lỗi schema hiện theo từng trường | SCR-34, 36 | `lib/lesson-import.ts` |


## 9. Integration & API Requirements
REST JSON; hợp đồng chi tiết ở `docs/planning/features/*/api-contract.yaml`; tổng quan [api-overview.md](api-overview.md) (cần cập nhật, `Q-S01`). Auth: Bearer (mobile) hoặc cookie qua BFF (web); admin qua `PermissionGuard`.
| API | Chức năng | Method | Endpoint | Ghi chú |
|---|---|---|---|---|
| API-01 | Đăng nhập | POST | `/auth/google`, `/auth/password`, `/auth/refresh`, `/auth/logout`, `/auth/mock` | Throttle 10/phút/IP; mock chỉ dev |
| API-02 | Lộ trình, bài | GET | `/roadmap`, `/lessons/:slug` | Chỉ published |
| API-03 | Tiến độ | GET/PUT/POST | `/me`, `/me/progress`, `/me/progress/:lessonId`, `/me/attempts`, `/me/stats` | Idempotent theo `clientAttemptId` |
| API-04 | Cấu hình XP | GET | `/xp-config` | Công khai |
| API-05 | Khoá từ vựng (học viên) | GET/POST | `/course/decks`, `/course/decks/:id`, `/course/lessons/:id`, `/me/course`, `/me/course/:id/cards`, `/me/course/:id/quiz` | |
| API-06 | Game một người | GET/POST | `/games/topics`, `/games/first-win`, `/games/rounds`, `/games/rounds/:id/{check,hint,reveal,complete}`, `/games/ghepchu/{progress,gift}`, `/games/ban-chu/{config,rounds,rounds/:id/complete}` | Cần đăng nhập; server chọn từ |
| API-07 | Đấu online | GET/POST + Socket.IO | `/games/duel/{config,ticket,rooms,rooms/join,reports}` | Ticket đổi lấy kết nối |
| API-08 | Admin bài | GET/POST/PUT | `/admin/lessons`, `/admin/lessons/:id/versions[...]`, `/submit`, `/publish`, `/archive`, `/lessons/import[/preview]`, `/lessons/export`, `/admin/me` | `rowVersion`, quyền `lesson.*` |
| API-09 | Admin người, vai trò, nhật ký | GET/PUT/POST | `/admin/users`, `/users/:id/roles`, `/roles`, `/audit` | |
| API-10 | Admin XP, game | GET/PUT | `/admin/xp-config`, `/admin/game-xp-config` (`xp.manage`), `/admin/game-config/memory` (`game.manage`) | `rowVersion` cho XP |
| API-11 | Admin từ vựng | GET/POST/PUT | `/admin/vocab[...]`, `/admin/topics` | |
| API-12 | Admin khoá từ vựng | GET/POST | `/admin/course[...]` (import, export, publish, submit, hide) | |
| API-13 | Admin khoá học | GET/POST/PUT/DELETE | `/admin/programs[...]`, `/admin/level-scales[...]`, `/admin/units/:type/:unitId/placements` | FEAT-038 |
- **Tương thích:** trường mới là tuỳ chọn; loại nội dung mới làm điểm cuối riêng, không đổi `lessonSchema` (NFR-16).

## 10. Chức năng phi giao diện
| ID | Loại | Mô tả | Trigger | Đầu ra | Xử lý lỗi |
|---|---|---|---|---|---|
| JOB-01 | Job | `keepalive` gọi `/health` | GitHub Actions 10 phút, 07:00–22:50 (UTC+7) | API không ngủ | Bỏ qua khi chưa đặt `API_URL` |
| JOB-02 | Job | CI (typecheck, lint, test) | Mỗi PR | Báo xanh/đỏ | Chặn merge |
| MIG-01 | Migration | Nhập bài từ `content/lessons` (`content seed` bỏ bài đã có; `content update` chỉ đăng khi `version` file cao hơn, bỏ bài đã sửa ở admin); từ `content/vocab`, khoá từ `content/courses` | Lệnh CLI | DB có nội dung | Không ghi đè chỉnh sửa (trừ `--force`) |
| MIG-02 | Migration | Ba giá trị `tracks` → khoá học (ADR 0007) | Migration Prisma | Bảng `programs` | Test `programs-migration` |
| RPT-01 | Báo cáo | Xuất JSON bài, bộ thẻ | Admin bấm | File JSON | |
| NTF | Thông báo | `[N/A]` | | | |

## 11. Non-functional Requirements (NFR)
| Nhóm | Yêu cầu | TT |
|---|---|---|
| **Performance** | Trang bài tải nội dung chính ≤ 2 s trên 4G trung bình `[ASSUMPTION]`, chưa đo; API khởi động nguội có thể chậm, giảm bằng keepalive | Giả định |
| **Capacity** | Dưới vài trăm người đồng thời `[ASSUMPTION]`; đấu online một instance; `answers` ≤ 64 KB | Giả định |
| **Availability & Backup** | Gói miễn phí, keepalive 07:00–22:59; sao lưu DB theo nhà cung cấp và `content:export`; uptime mục tiêu `[TBD]` | `[TBD]` |
| **Security & RBAC** | Không lưu mật khẩu học viên; admin dùng hash; throttle toàn cục và 10/phút/IP cho `/auth/*`; token web trong cookie `httpOnly`; bí mật qua biến môi trường; PermissionGuard server; server tính XP và chọn từ | Có |
| **Compatibility** | Trình duyệt hiện đại; từ 360 px; API tương thích lùi cho mobile cũ | Có (danh sách bản `[TBD]`) |
| **UX / Accessibility** | Không chỉ dùng màu; bàn phím trên web; nút chạm ≥ 48 px; `prefers-reduced-motion`; tương phản chưa audit | `[ASSUMPTION]` |
| **Audit Log** | Nhật ký thao tác admin; chưa ghi chi tiết thay đổi | Một phần |
| **Logging & Monitoring** | Chưa giám sát lỗi và uptime | Chưa |
| **Data Retention & Privacy** | Lưu email, tên, mã Google, tiến độ, lượt làm kèm đáp án, ván và trận; `/privacy` nháp, email liên hệ còn để trống; chưa có tự xoá tài khoản; **không có job dọn** refresh token, phòng, trận, nhật ký | Một phần |
| **Localization** | Chỉ tiếng Việt; không đa ngôn ngữ | `[N/A]` |
| **Maintainability** | TypeScript strict, không `any`; CI cho mọi PR; test schema mọi bài | Có |
| **Deploy** | Preview mỗi PR; production chỉ khi merge `main`; hook chặn deploy tay | Có |

**Mã NFR giữ từ v1.0 (để `test-plan.md`, `traceability-matrix.md`, `ui-ux-spec.md` vẫn đúng):** Performance `NFR-01, 02` · Security `NFR-03..07` · Privacy `NFR-08` · Reliability/Audit `NFR-09, 10` · Accessibility `NFR-11` · Maintainability `NFR-12, 13` · Deploy `NFR-14` · Extensibility `NFR-15` · Compatibility `NFR-16` · Capacity/Upload `NFR-17`. **Lưu ý:** `NFR-01..06` trong [brd.md](brd.md) 7.2 là kỳ vọng nghiệp vụ, khác nghĩa với cùng mã ở đây; khi trích dẫn ghi rõ "NFR của BRD" hay "NFR của SRS" (`Q-S08`).

## 12. Acceptance Criteria (Given – When – Then)
Mỗi nhóm FR có Happy, Validation, Permission (AC theo từng FR chi tiết hơn: `Q-S01`).
| AC | Function | Loại | Given | When | Then |
|---|---|---|---|---|---|
| AC-01 | FR-01, 04 | Happy | Học viên đã đăng nhập, có bài chưa xong | Mở Trang chủ, bấm "Học tiếp" | Mở đúng bài đang học hoặc bài đầu chưa xong |
| AC-02 | FR-02 | Edge | Khoá chưa có bài | Mở Lộ trình (web) | Hiện MSG-03 |
| AC-03 | FR-50 | Permission | Khách chưa đăng nhập | Mở `/roadmap` | Chuyển về `/welcome` |
| AC-04 | FR-30, 33 | Happy | Đang làm câu `choice` | Chọn đáp án đúng | Hiện "Đúng", giải thích, biểu tượng và chữ |
| AC-05 | FR-32 | Edge | Câu `fill` 30 s | Hết giờ | Tính sai, hiện giải thích |
| AC-06 | FR-37, 41 | Happy | Đạt 100% mức Vừa lần đầu | Hoàn tất | Cộng 20 XP (mặc định) một lần |
| AC-07 | FR-41 | Validation | Đã đạt mức Vừa | Làm lại và đạt | Không cộng XP lần nữa |
| AC-08 | FR-43 | Validation | Client gửi `passed=true` nhưng đáp án sai | Gửi kết quả | Server không ghi đạt |
| AC-09 | FR-56 | Edge | Gửi cùng `clientAttemptId` hai lần | Gửi lại | Chỉ ghi một lần |
| AC-10 | FR-55 | Happy | Khách có tiến độ trên máy | Đăng nhập | Tiến độ gộp, giữ mức cao hơn |
| AC-11 | FR-45 | Permission | Người không có `xp.manage` | Mở `/admin/xp` hoặc gọi `PUT /admin/xp-config` | Bị từ chối 403 |
| AC-12 | FR-45 | Validation | Quản trị nhập XP 1001 | Lưu | Bị từ chối (0..1000) |
| AC-13 | FR-71, 73 | Permission | Người không phải Quản trị có cả `lesson.edit` và `lesson.publish`, viết bài rồi gửi duyệt | Tự xuất bản | Bị từ chối 403 (**chưa đạt**: FEAT-023 T3 chưa code) |
| AC-14 | FR-73 | Validation | Bản nháp bị sửa sau khi người duyệt mở | Duyệt bấm xuất bản | Lỗi xung đột MSG-09, không xuất bản |
| AC-15 | FR-72 | Happy | Duyệt bài xuất bản bài | Học viên tải lại | Thấy ngay, không deploy |
| AC-16 | FR-105 | Happy | Học viên trình độ A1, kho đủ từ A1 | Tạo ván | Chỉ nhận từ đã xuất bản, cấp A1 (thiếu từ mới lấy cấp kế trên) |
| AC-17 | FR-106 | Happy | Ván đầu tiên trong ngày | Hoàn tất | Cộng XP ván và thưởng ván đầu ngày |
| AC-18 | FR-110 | Permission | Khách | Tạo phòng đấu | Bị từ chối, yêu cầu đăng nhập |
| AC-19 | FR-112 | Edge | Game đấu bị tắt | Tạo phòng | Báo MSG-11 |
| AC-20 | FR-93 | Validation | Quản trị nhập JSON bộ thẻ sai schema | Nhập | Bị từ chối kèm lỗi từng trường, không ghi |
| AC-21 | FR-131 | Happy | Quản trị đổi vị trí bài | Lưu | Lộ trình đổi ngay; tiến độ cũ không mất |
| AC-22 | FR-63 | Validation | 5 lần sai mật khẩu quản trị | Lần thứ 6 | Khoá 15 phút, thông báo chung |
| AC-23 | FR-90 | Happy | Bộ thẻ đã xuất bản | Học viên mở đường học | Học thẻ rồi làm bài tập, tiến độ lưu |
| AC-24 | FR-120, 122 | Happy | Mở `/phat-am` | Bấm một âm | Nghe đúng âm mẫu, theo âm lượng Cài đặt |

## 13. Traceability Matrix & Open Questions

### 13.1. Ma trận truy vết
Bản chi tiết (kèm mã nguồn và kiểm thử) ở [traceability-matrix.md](traceability-matrix.md).
| BO | Module | FR | Rule | Screen | AC | Trạng thái |
|---|---|---|---|---|---|---|
| BO-01, 02 | MOD-02 | FR-20..39a | BR-03, 102 | SCR-05..07 | AC-04, 05 | Có |
| BO-03 | MOD-01, 05 | FR-01..08, 90..95 | BR-09 | SCR-03, 04, 12, 13 | AC-01, 02, 23 | Có; FR-05, 95 chưa |
| BO-04 | MOD-03, 06, 07 | FR-40..49, 100..115 | BR-01, 02, 06, 07, 08 | SCR-08..21 | AC-06..09, 16..19 | Có; FR-49 chưa |
| BO-05 | MOD-01..08 | FR-07, 59, 107 | — | mobile | — | Một phần (mobile) |
| BO-06 | MOD-09 | FR-60..79, 130..132 | BR-05, 10 | SCR-30..40 | AC-11..15, 20..22 | Có; FR-73 T3 chưa code |
| BO-08 | MOD-04 | FR-50..57, 63, 83 | BR-04, 101 | SCR-01, 02, 30 | AC-03, 10, 22 | Có; FR-83 chưa |
| BO-01 | MOD-08 | FR-120..122 | — | SCR-22 | AC-24 | Có |

### 13.2. Điểm mở (`Q-Sxx`)
| ID | Hạng mục | Câu hỏi / Giả định | Người | Hạn | TT |
|---|---|---|---|---|---|
| Q-S01 | Toàn SRS | Đặc tả 6 phần A–F từng màn, AC từng FR, cập nhật `data-model.md`, `api-overview.md`, `use-cases.md`, `traceability-matrix.md`, `test-plan.md` cho FEAT-018..038: có làm tiếp không? | grace | `[TBD]` | Open |
| Q-S02 | Mục 4.2 | Quyền cho từ vựng, khoá học, cấp độ, chủ đề: đã có `vocab.read/edit/publish`, `program.manage`, `game.manage` (tổng 14). Bằng chứng: `packages/shared/src/admin.ts`, `vocab.controller.ts`, `programs.controller.ts`, `course.controller.ts` | grace | — | Closed |
| Q-S03 | FR-23 | Có cần trang bài công khai cho SEO/chia sẻ, hay giữ cổng đăng nhập? | grace | `[TBD]` | Open |
| Q-S04 | Mục 8.2 | Catalog đã thay bằng chữ thật từ code kèm file nguồn (mục 8.2). Chữ vẫn nằm rải trong code, chưa gom thành một module | dev | — | Closed |
| Q-S05 | Mục 5 | Danh sách trình duyệt và phiên bản hỗ trợ chính thức | grace | `[TBD]` | Open |
| Q-S06 | FR-73 | Code hiện chưa có T3 (không có cột `editor_ids`, `cms.service.ts` không kiểm người viết). Làm T3 khi nào; chốt Q2, Q3 của FEAT-023 | grace | `[TBD]` | Open |
| Q-S08 | Mã NFR | Trùng mã `NFR-01..06` giữa BRD và SRS: đổi mã BRD sang `BNFR-xx` hay đánh lại SRS? | grace | `[TBD]` | Open |
| Q-S07 | FR-113 | FEAT-029, 030 có trên `main`: `apps/api/src/games/duel/{memory,wordsearch}.e2e.test.ts`, màn web và mobile; bật mặc định. Dòng trạng thái trong spec chưa cập nhật. Kiểm tay hai thiết bị xem BAC-06 | dev | — | Closed |
Các điểm mở khác: BRD 8.3 (`Q-01`..`Q-13`).

### 13.3. Nhật ký quyết định
Quyết định sản phẩm ở BRD 8.5 (`DEC-01`..`DEC-14`); quyết định kỹ thuật ở `docs/adr/`. Quyết định riêng của tài liệu này:
| DEC | Ngày | Quyết định | Lý do | Người chốt |
|---|---|---|---|---|
| DEC-S01 | 02/01/2027 | Tách SRS web (tài liệu này) và SRS mobile; dùng template web v2.2 và mobile | grace cung cấp ba template, dự án có hai nền tảng | grace (yêu cầu) |
| DEC-S02 | 02/01/2027 | Giữ mã `FR-xx` cũ, thêm dải mới (FR-83, 90..95, 100..115, 120..122, 130..132) | Không đánh số lại để giữ truy vết | AI, chờ grace duyệt |

---

# PHỤ LỤC

## A. Quy tắc chấm từng loại bài
| Loại | Dữ liệu câu | Trả lời | Đúng khi | Giờ |
|---|---|---|---|---|
| `choice` | `prompt`, `options`, `answer` (chỉ số), `explanation` | chọn một | chỉ số = `answer` | 20 s |
| `tap` | `sentence`, `answerIndex`, `explanation`; câu hỏi ở `instruction` | chạm một từ | chỉ số = `answerIndex` | 20 s |
| `fill` | `prompt`, `answers[]`, `explanation` | gõ | khớp một `answers` (không phân biệt hoa thường, bỏ dấu câu) | 30 s |
| `fix` | `sentence`, `wrongIndex`, `correction`, `accepted?`, `remove?`, `alsoWrong?`, `hint?` | chạm từ sai rồi gõ sửa (trừ `remove`) | đúng từ sai (hoặc `alsoWrong`) và gõ khớp sửa tương ứng | 45 s |
| `order` | `prompt`, `words`, `answer`, `alsoAccept?` | sắp xếp | khớp `answer` hoặc `alsoAccept` | 45 s |
| `translate` | `prompt`, `answers[]`, `hint?`, `modelAnswer` | gõ dịch | khớp một đáp án; không khớp xem `modelAnswer` | 90 s |
| `open` | `prompt`, `rubric`, `sample?` | viết tự do | không chấm | không giới hạn |
Điểm bài = tỷ lệ % câu đúng trên các câu chấm được; `open` ngoài mẫu số.

## B. Điểm đã biết chưa hoàn thiện
1. FEAT-023 T3 (chặn tự duyệt) chưa code; Q2, Q3 còn mở (FR-73).
2. Nhật ký kiểm toán chưa ghi chi tiết thay đổi (FR-65).
3. `user.manage` và `role.manage` gần như tương đương quyền quản trị.
4. Cache nội dung có thể lệch vài chục giây khi nhiều instance.
5. Chưa có tự xoá tài khoản (FR-83), cần trước khi lên store.
6. Mobile chưa kiểm trên thiết bị; giao diện khoá từ vựng mới chưa có; xem srs-mobile.
7. `/privacy` thiếu email liên hệ; chưa giám sát lỗi, uptime.
8. Chưa có e2e trình duyệt trong CI.
9. FEAT-038: màn cũ `/admin/course`, `/admin/vocab` còn song song `/admin/courses`.
10. FEAT-015 còn: XP lặp lại, mục tiêu ngày, đóng băng chuỗi, XP tuần, admin âm thanh.
