# IELTS Practice — ĐẶC TẢ YÊU CẦU PHẦN MỀM (SRS - MOBILE APP) · Theo Template Mobile (Standard)

> **Phạm vi:** Chỉ app mobile `apps/mobile` (Expo / React Native, iOS và Android). Web và API ở [srs.md](srs.md). **Tài liệu này không lặp lại** các `FR`, `BR`, `AC`, thực thể và API đã ghi ở `srs.md`: chỉ ghi phần **khác hoặc riêng của mobile**, và nêu rõ chỗ mobile đang thiếu so với web. Mã dùng chung hai tài liệu.
>
> **Quy mô (mục 0 của mẫu):** App tiêu chuẩn. Add-on M1 (thiết bị ngoại vi) và M3 (white-label, thanh toán) `[N/A]`. M2 (offline-first) `[N/A]`: mức offline là Level 2 rút gọn (xem 5.1).
>
> **Thẻ trạng thái:** `[CONFIRMED]` · `[ASSUMPTION]` · `[TBD]` · `[OUT OF SCOPE]` · `[N/A]`. Mobile **chưa từng chạy trên máy thật** (chỉ Jest và `expo export`): mọi mục "Có" dưới đây nghĩa là **có code và test tự động**, chưa được kiểm tay trên thiết bị.

---

# TẦNG 1: ĐỊNH KHUNG TỔNG THỂ

## 1. Document Information & Design Anchor

### 1.1. Thông tin tài liệu & Lịch sử phiên bản
| Thuộc tính | Nội dung |
|---|---|
| **Tên ứng dụng** | IELTS Practice (`expo.name`, slug `ielts-practice`, scheme `ielts`) |
| **Nền tảng mục tiêu** | Cross-platform (React Native, Expo Router, New Architecture). Phiên bản iOS/Android tối thiểu `[TBD]` (`Q-M01`). iOS bundle `com.graceynrealli.ieltspractice`, `supportsTablet: false` |
| **Phạm vi tài liệu** | Toàn app mobile, theo `main` (PR #224) |
| **Phiên bản / Trạng thái** | `v1.1` · Draft / In Review · app `1.0.0` |
| **Ngày cập nhật** | 02/01/2027 |
| **Người tạo / Người duyệt** | AI theo yêu cầu grace / grace |
| **Tài liệu gốc** | [brd.md](brd.md), [srs.md](srs.md), FEAT-009, 018, 019, 021, 022, 024, 029, 030, 036, `docs/setup-mobile.md`, ADR 0002, 0005 |

| Phiên bản | Ngày | Người sửa | Nội dung | Mục |
|---|---|---|---|---|
| `v1.0` | 21/12/2026 | AI | Mobile chỉ nằm trong `srs.md` (FR-58, 59) | — |
| `v1.1` | 02/01/2027 | AI | Tách thành tài liệu riêng theo template mobile | Toàn bộ |

### 1.2. Design System & Visual Direction
| Thuộc tính | Quy chuẩn |
|---|---|
| **Design System** | Cùng tokens với web (`design-tokens.ts`, `tokens.test.ts`); components ở `apps/mobile/components/theme.ts` |
| **Phong cách & Mật độ** | Thân thiện kiểu Duolingo, thưa; nút 3D; linh vật "Mầm" |
| **Theme & Màu** | Chỉ Light (`userInterfaceStyle: light`); Dark Mode `[OUT OF SCOPE]` · Primary mint `#22b573` · Danger `#ff5a4e` · Warning sun `#ffc21a` · Info sky `#3aa0ff` |
| **Typography & Icon** | Nunito (`@expo-google-fonts/nunito`); tab icon riêng (`TabIcon`) |
| **Spacing & Touch Target** | Vùng chạm tối thiểu 48 (pt/dp); menu nổi cao 68, cách mép 14, cách đáy 8 |
| **Ngôn ngữ** | Tiếng Việt (giải thích), tiếng Anh (nội dung học) |
| **Viewport & Adaptive** | Chuẩn 390×844 pt, tối thiểu 360; chỉ Portrait (`orientation: portrait`); Tablet `[Khóa khung Phone]` (`supportsTablet: false`) |
| **Design Mode** | `STRICT` |
| **Tài nguyên** | `assets/icon.png`; Splash `[TBD]`; không Figma; mock artifact theo FEAT |

### 1.3. App Shell & Global UI Conventions
**Khung bố cục & Điều hướng**
- **Top App Bar:** logo "IELTS Practice" bên trái (`HeaderBrand`), chip thống kê (XP, chuỗi) bên phải (`HeaderStats`); nền `game.bg`, không bóng.
- **Bottom Navigation Bar:** menu nổi 4 tab: **Trang chủ** (`index`), **Lộ trình** (`roadmap`), **Game** (`games`), **Của tôi** (`me`) (FEAT-036). Cỡ nhãn co theo cỡ chữ hệ thống tới 1.3 lần. Badge: `[N/A]`.
- **Khung Khởi động & Auth:** Splash `[TBD]`. **Không có cổng đăng nhập hay Onboarding**: app mở thẳng vào tab Trang chủ với tư cách khách; đăng nhập Google ở tab Của tôi và tab Game (`account-section.tsx`). Tab Game yêu cầu đăng nhập mới hiện danh sách game (`app/(tabs)/games.tsx`).

**Quy ước trình diễn:** Push Screen cho bài học, luyện tập, game, khoá từ; Bottom Sheet `[N/A]`; Dialog `[TBD]`; Full-screen Modal `[N/A]`.

**Shared Domain Components:** `PathNode`, `LevelSection`, `TrackTabs`, `ContinueButton`, `LevelCard`, `StateView` (loading/empty/error), `StepPills`, `InlineText`, các component game (`components/game`, `games`), `ipa`, `practice`, `course`.

**Quy ước định dạng:** Ngày `[TBD]` · Số nguyên XP · Múi giờ chuỗi ngày theo máy (`week.ts`).

| Hạng mục | Quy ước |
|---|---|
| Loading | `StateView` loading; API ngủ lần đầu có thể chậm |
| Empty | `StateView` + chữ ("Đang soạn") |
| Error / Offline | `StateView` lỗi + thử lại; kết quả làm bài xếp hàng gửi lại khi mở app lại hoặc có mạng (`sync-queue.ts`, `session.tsx`); **chưa có banner offline riêng** `[TBD]` |
| Snackbar / Toast | `[TBD]` |
| Haptic | Rung bằng `Vibration` của React Native: Lật thẻ (`use-memory-game.ts`), cảnh báo Bắn chữ; không dùng `expo-haptics`, không có công tắc tắt rung trong app |
| Form & Bàn phím | Bài `fill`, `translate`, `fix`: bàn phím hệ thống; cuộn tránh bàn phím `[TBD]` kiểm tay |
| Danh sách | Đường học dạng nốt (`path-layout`); pull-to-refresh `[TBD]` |
| Hộp thoại xác nhận | `Alert` khi đăng xuất còn kết quả chưa gửi; các trường hợp khác xem screens/mobile.md |
| Phân quyền UI | Không có admin trên mobile; chưa đăng nhập thì tab Game chỉ hiện mời đăng nhập; đấu đôi ẩn khi game bị tắt (`use-duel-enabled.ts`) |
| Xin quyền thiết bị | Không xin quyền nào lúc chạy; `expo-audio` khai báo **không** xin micro (`microphonePermission: false`, `recordAudioAndroid: false`) |
| Khác biệt iOS / Android | Bắn chữ chỉ hiện trên iOS (`BAN_CHU.mobilePlatforms`, FEAT-021 Q13); kiểu rung khác nhau; còn lại `[TBD]` chưa kiểm |
| Phiên đăng nhập | Token ở Secure Store (`token-store.ts`); hết phiên: về trạng thái khách `[ASSUMPTION]` |

### 1.4. Thuật ngữ & Quy ước mã định danh
Thuật ngữ theo [srs.md](srs.md) 1.4. Mã dùng thêm của mobile: `SCR-Mxx` màn, `Q-Mxx` điểm mở, `SYNC-xx` đồng bộ nền.

---

## 2. Project Overview & Scope
- **Tổng quan:** App học ngữ pháp, từ vựng, phát âm IPA và game từ vựng cho người Việt trình độ thấp; song song với web (DEC-01).
- **Mục tiêu:** `BO-05` dùng tốt trên điện thoại, `BO-04` giữ chân (chuỗi, XP, game), `BO-03` lộ trình rõ.
- **Đối tượng:** ROLE-01 (khách), ROLE-02 (học viên). Không có vai trò quản trị trên mobile.
- **Trong phạm vi:** `[CONFIRMED]` Trang chủ, Lộ trình, bài học và luyện tập, Của tôi, khoá từ vựng (giao diện cũ), 4 game một người (Bắn chữ chỉ iOS), 3 game đấu online, phát âm IPA, đăng nhập Google, gộp khách, đồng bộ.
- **Ngoài phạm vi:** `[OUT OF SCOPE]` lên store (MVP), admin/CMS, push, Dark Mode, Tablet, offline-first, IAP, ngôn ngữ khác.
- **Giả định & Ràng buộc:** `[ASSUMPTION]` chạy qua Expo Go / bản thử nội bộ (EAS, `eas.json`); mỗi game phải có cả web và mobile (BR-11); bản app cũ không được hỏng khi có loại nội dung mới (NFR tương thích).
- **Phụ thuộc:** API (`apps/api`), Google OAuth (client Android, iOS do grace tạo: `docs/setup-google-oauth.md`), Expo/EAS, Socket.IO (đấu), `expo-audio`, `expo-speech`.

---

## 3. App Structure & Navigation Map

### 3.1. Sitemap
```text
IELTS Practice (mobile)
├─ Khung Chính (Top App Bar + menu nổi 4 tab)
│   ├─ Tab Trang chủ [MOD-01]  [SCR-M01] index
│   ├─ Tab Lộ trình  [MOD-01]  [SCR-M02] roadmap
│   │   ├─ [SCR-M05] lessons/[slug]  →  [SCR-M06] practice  →  [SCR-M07] practice/[difficulty]
│   │   └─ [SCR-M08] course/[deckId]  →  [SCR-M09] course/lessons/[lessonId]
│   ├─ Tab Game      [MOD-06,07] [SCR-M03] games
│   │   └─ [SCR-M10..13] memory, ghep-chu, tim-tu, ban-chu
│   │   └─ [SCR-M14..16] memory-duel, ghep-chu-duel, tim-tu-duel
│   └─ Tab Của tôi   [MOD-03,04] [SCR-M04] me (XP, chuỗi, tài khoản, đăng nhập Google)
└─ Luồng phụ
    ├─ [SCR-M17] phat-am (IPA)
    └─ [SCR-M18] data-sources (nguồn dữ liệu)
```
Chưa có: Splash/Onboarding/Đăng nhập riêng, Cài đặt, trang bảo trì/bắt buộc cập nhật, mất kết nối.

### 3.2. Screen Registry
| Tab / Module | Screen | Tên | Presentation | Deep link | Quyền | Phase |
|---|---|---|---|---|---|---|
| Trang chủ | SCR-M01 | Trang chủ | Tab Root | `ielts://` | ROLE-01,02 | 2 |
| Lộ trình | SCR-M02 | Lộ trình | Tab Root | `ielts://roadmap` `[ASSUMPTION]` | ROLE-01,02 | 1 |
| Game | SCR-M03 | Danh sách game | Tab Root | `[TBD]` | ROLE-02 (khách chỉ thấy mời đăng nhập) | 2 |
| Của tôi | SCR-M04 | Của tôi | Tab Root | `[TBD]` | ROLE-01,02 | 1 |
| MOD-02 | SCR-M05..07 | Lý thuyết, chọn mức, làm bài | Push | `lessons/[slug]` | ROLE-01,02 | 1 |
| MOD-05 | SCR-M08, 09 | Bộ thẻ; bài thẻ | Push | `course/...` | ROLE-01,02 | 2 |
| MOD-06 | SCR-M10..13 | Lật thẻ, Ghép chữ, Tìm từ, Bắn chữ | Push | `games/*` | ROLE-02 | 2 |
| MOD-07 | SCR-M14..16 | Đấu Lật thẻ, Ghép chữ, Tìm từ | Push | `games/*-duel` | ROLE-02 | 2 |
| MOD-08 | SCR-M17 | Phát âm | Push | `phat-am` | ROLE-01,02 | 2 |
| Hệ thống | SCR-M18 | Nguồn dữ liệu | Push | `data-sources` | ROLE-01,02 | 2 |

### 3.3. Luồng tổng thể
Giống web (srs.md 3.3), khác ở chỗ **không có cổng đăng nhập**: khách dùng ngay, tiến độ lưu trên máy, đăng nhập Google để đồng bộ.
```mermaid
flowchart LR
  A[Mở app - khách] --> B[Trang chủ / Lộ trình] --> C[Học, chơi]
  C --> D[Tiến độ trên máy]
  D -- đăng nhập Google --> E[Gộp lên tài khoản + đồng bộ]
```

---

## 4. User Roles & Permissions (RBAC)
### 4.1. Danh mục vai trò
| Role | Tên | Mô tả | Phạm vi | Giới hạn |
|---|---|---|---|---|
| ROLE-01 | Khách | Mở app chưa đăng nhập | Dữ liệu trên máy | Không chơi game, không đấu online, không đồng bộ, không nhận XP khoá từ |
| ROLE-02 | Học viên | Đã đăng nhập Google | Tài khoản | Không admin |

### 4.2. Ma trận phân quyền
| Function / Màn | ROLE-01 | ROLE-02 | Ghi chú |
|---|---|---|---|
| Lộ trình, bài, luyện tập, khoá từ, IPA | C/R | C/R | Khách lưu trên máy |
| Game một người | – | C/R | Tab Game yêu cầu đăng nhập; API game cần token |
| Đồng bộ tiến độ lên server | – | C | Hàng đợi gửi lại |
| Đấu online (FR-110) | – | C | Phải đăng nhập |
| Sửa nội dung, cấu hình | – | – | `[N/A]` (chỉ web admin) |

---

## 5. Mobile Platform Capabilities & Device Permissions

### 5.1. Năng lực nền tảng, Xác thực & Vận hành
| Hạng mục | Quy định |
|---|---|
| **OS & thiết bị** | iOS, Android (Expo, phiên bản SDK theo `apps/mobile/package.json`); phiên bản tối thiểu `[TBD]` (`Q-M01`); iPad không hỗ trợ |
| **App Lifecycle & Phiên** | Token ở Secure Store; hành vi Background/Foreground/Kill `[TBD]`; khoá lại bằng sinh trắc `[N/A]`; thu hồi phiên khi `/auth/logout` hoặc refresh thất bại |
| **Vòng đời Xác thực** | Guest Mode có sẵn (mở là dùng, đáp ứng Apple 5.1.1); Google Login qua `expo-auth-session` + `expo-web-browser`; Sign in with Apple `[TBD]` (`Q-M02`: cần nếu có đăng nhập xã hội khi lên iOS store); OTP `[N/A]`; Invite link: mời đấu `[TBD]` |
| **Mức offline** | **Level 2 rút gọn**: tiến độ và kết quả làm bài lưu trên máy (`local-store`), kết quả đã đăng nhập xếp hàng `ielts-sync-queue-v1` và gửi lại khi có mạng; XP cấu hình được nhớ lại; **không** có cache đọc bài offline đầy đủ và **không** có mốc "cập nhật lúc" (`[TBD]`) |
| **Deep Link** | Scheme `ielts://` (Expo Router); Universal Link `[TBD]`. Mời đấu: chia sẻ tin nhắn chứa mã phòng (và link web nếu đặt `EXPO_PUBLIC_WEB_URL`), dán lại để vào (`components/games/duel/invite.ts`); chưa có deep link mở thẳng app |
| **Cập nhật & Bảo trì** | Force/Soft Update, OTA, Maintenance Mode: **chưa có**; cần vì API giữ tương thích lùi (`Q-M03`) |
| **Tuân thủ Store** | Chưa lên store. Cần trước khi lên: xoá tài khoản trong app (FR-83, chưa có), Sign in with Apple, `/privacy` hoàn chỉnh; `usesNonExemptEncryption: false` đã khai |
| **Upload Media** | `[N/A]` |
| **Privacy Label / Data Safety** | `[TBD]` dự kiến khai: email, tên (Google), tiến độ, số lần làm; không quảng cáo, không theo dõi |
| **Đa ngôn ngữ** | `[N/A]` chỉ tiếng Việt |

### 5.2. Quyền thiết bị
| Quyền | Mức | Mục đích | Màn | Khi từ chối |
|---|---|---|---|---|
| Thông báo (Push) | `[N/A]` | Không dùng | — | — |
| Camera / Ảnh | `[N/A]` | Không dùng | — | — |
| Vị trí | `[N/A]` | Không dùng | — | — |
| Sinh trắc | `[N/A]` | Không dùng | — | — |
| Micro | **Không xin** (tắt rõ trong `app.json`) | Không ghi âm (nghe/nói ngoài phạm vi) | — | — |
| Phát âm thanh | Không cần quyền | Âm IPA (`expo-audio`), đọc từ (`expo-speech`); **không có âm hiệu ứng** | Bài thẻ, game, SCR-M17 | Im lặng nếu tắt âm hệ thống |

---

# TẦNG 2: ĐẶC TẢ CHI TIẾT THEO MODULE

## 6. Modules (chỉ ghi khác biệt so với web)
Nội dung `FR` theo [srs.md](srs.md). Bảng dưới là **trạng thái trên mobile**.

| Module / FR | Web | Mobile | Khác biệt / Ghi chú |
|---|---|---|---|
| MOD-01 FR-01..04 Lộ trình, Học tiếp | Có | Có | Đường nốt (`path-node`), 3 tab khoá; trình độ rỗng hiện "Đang soạn" |
| MOD-01 FR-06 Trang chủ + menu mới | Có | Có (FEAT-036) | Menu nổi 4 tab |
| MOD-01 FR-07 (FEAT-025, 026) | Có | `[N/A]` | Chỉ web |
| MOD-02 FR-20..39a Bài và luyện tập | Có | Có | Chấm bằng `packages/shared` (`check-answer.ts`); giao diện riêng |
| MOD-03 FR-40..48 XP, chuỗi, Của tôi | Có | Có | Một màn Của tôi (web tách 4 trang) |
| MOD-03 FR-49, FR-80..82 Âm thanh, Cài đặt | FR-80..82 có; FR-49 chưa | **Chưa** (FR-59) | Mobile không có `/settings`, âm hiệu ứng, công tắc âm thanh/rung; chuyển động theo hệ thống (`use-reduce-motion.ts`) |
| MOD-04 FR-50 Cổng đăng nhập | Có | **Không áp dụng theo thiết kế** hiện tại | Mobile mở thẳng như khách (FR-59 nói chưa có cổng) `[TBD]` quyết định giữ hay thêm (`Q-M04`) |
| MOD-04 FR-51, 55, 56 Google, gộp, lưu kết quả | Có | Có (FR-58) | Chưa thử thiết bị thật |
| MOD-05 FR-90..92 Khoá từ vựng | Có (giao diện mới, FEAT-035) | Một phần | Mobile giữ giao diện cũ; khách học được, tiến độ chỉ trên máy (`ielts.course.v1`), không XP, **không gộp khi đăng nhập** |
| MOD-06 FR-100..107 Game một người | Có | Có trên iOS; Android thiếu Bắn chữ | Cần đăng nhập; chưa thử máy thật |
| MOD-07 FR-110..115 Đấu online | Có | Có | `duel-socket.ts`, `use-duel-session.ts`, `use-duel-enabled.ts`; kiểm tay 2 thiết bị `[TBD]` |
| MOD-08 FR-120..122 IPA | Có | Có | `ipa-audio.ts`, `use-ipa-playback.ts` |
| MOD-09 CMS, admin | Có | `[N/A]` | Không có admin trên mobile |
| MOD-10, 11, 12 | Chưa | Chưa | — |

### 6.1. Luồng riêng của mobile: đồng bộ nền (SYNC)
| ID | Loại | Mô tả | Trigger | Xử lý lỗi |
|---|---|---|---|---|
| SYNC-01 | Sync | Hàng đợi kết quả bài ngữ pháp: mỗi job có `clientAttemptId` (server bỏ qua trùng); job kèm `progress` nếu đạt | Sau mỗi lần làm bài, khi mở app/về foreground, khi có mạng | Lỗi mạng/5xx/401/408/429: giữ lại thử sau; 4xx khác: bỏ (`dropped`) |
| SYNC-02 | Merge | Gộp tiến độ khách khi đăng nhập (`merge-guest.ts`), tối đa 50 lượt làm gần nhất; không gồm tiến độ khoá từ | Đăng nhập Google | Giữ mức cao hơn (BR-04); lỗi thì giữ dữ liệu, thử lại |
| SYNC-03 | Cache | XP cấu hình (`xp-config.ts`, `ielts-xp-config-v1`), XP gần nhất (`ielts-xp-last-v1`) | Mở app | Lỗi thì dùng bản nhớ, không có thì mặc định 10/20/30; không có hạn cache |

### 6.2. Đặc tả màn hình (6.5.x)
Đặc tả từng màn: [screens/mobile.md](screens/mobile.md). Điểm riêng của mobile cần kiểm tay: Safe Area (menu nổi cách đáy 8 cộng inset), bàn phím che ô trả lời, cử chỉ chạm từ và sắp xếp (`order`), Bắn chữ (chạm ngắm), cỡ chữ hệ thống lớn (menu co tối đa 1.3).

---

# TẦNG 3: ĐẶC TẢ KỸ THUẬT SÂU

## 7. Data Specification & Local Storage
Thực thể và API dùng chung với web ([srs.md](srs.md) 7, 9). Lưu trên máy:
| Khoá / kho | Nội dung | Lưu ở | Vòng đời |
|---|---|---|---|
| Token (access/refresh) | Phiên Google | Secure Store (`token-store.ts`) | Xoá khi đăng xuất |
| `ielts-sync-queue-v1` | Kết quả chờ gửi | `storage.ts` (key-value) | Xoá khi server xác nhận hoặc bị từ chối vĩnh viễn |
| Tiến độ khách, XP, chuỗi | Theo cùng luật web (`local-store.ts`, `ielts-guest-v1`, tối đa 100 lượt làm) | key-value | Gộp lên tài khoản khi đăng nhập; xoá khi đăng xuất |
| Tiến độ bộ thẻ của khách | `ielts.course.v1` (`course-progress.ts`) | key-value | Không gộp, không xoá khi đăng xuất |
Đăng xuất (`logout-flow.ts`, `clearDeviceData`): gửi nốt hàng đợi (hỏi nếu còn), thu hồi phiên, xoá token và hồ sơ, `ielts-guest-v1`, `ielts-sync-queue-v1`, `ielts-sync-owner-v1`, `ielts-xp-last-v1`. Còn lại trên máy: `ielts.course.v1`, `ielts-xp-config-v1`.

## 8. Business Rules, Messages & Calculations
Dùng nguyên `BR-01..11`, `BR-101..103` và `CALC` ở [brd.md](brd.md) 5.4 và [srs.md](srs.md) 8.1. Riêng mobile: chống gửi trùng bằng `clientAttemptId` (BR-103); chuỗi ngày tính theo múi giờ máy (`week.ts`, `tzOffsetMinutes`). Catalog thông báo: xem srs.md 8.2 cho chữ web; mobile viết chữ trong component và `lib/` (ví dụ `save-result.ts`, `merge-guest.ts`), chưa gom.

## 9. Integration, API & Push
- API: dùng chung `packages/shared` client; Bearer token; không qua BFF. Các nhóm API như `API-01..07` ở srs.md; mobile không gọi `/admin/*`.
- **Tương thích phiên bản app cũ:** quy ước hiện tại là trường mới tuỳ chọn, loại nội dung mới ở điểm cuối riêng (ADR 0004); đấu online ẩn khi app không hỗ trợ (`game-switch`). Thời gian hỗ trợ bản cũ và Force Update `[TBD]` (`Q-M03`).
- Push Notification: `[N/A]` (ngoài phạm vi). Deep link: xem 5.1.

## 10. Chức năng phi giao diện
SYNC-01..03 ở mục 6.1. Không có JOB, MIG trên máy.

## 11. Non-functional Requirements (Mobile)
| Nhóm | Yêu cầu | TT |
|---|---|---|
| **Performance** | Cold start, fps, dung lượng bộ cài `[TBD]` chưa đo (chưa chạy máy thật) | `[TBD]` |
| **Offline & Network** | Mất mạng: vẫn học và làm bài, kết quả xếp hàng; chưa có banner offline, timeout, retry backoff `[TBD]` | Một phần |
| **Battery & Storage** | Không tác vụ nền; không có dọn cache tự động | `[ASSUMPTION]` |
| **Security** | TLS; token ở Secure Store; chống chụp màn hình, SSL pinning, phát hiện Root/Jailbreak `[OUT OF SCOPE]`; dọn dữ liệu khi đăng xuất (`logout-flow`) | Có / `[TBD]` |
| **Compatibility** | Phone portrait từ 360 px; iOS, Android phiên bản tối thiểu `[TBD]` | `[TBD]` |
| **UX / Accessibility** | Vùng chạm ≥ 48; cỡ chữ hệ thống (menu co tới 1.3); `use-reduce-motion`; Dark Mode không | Có `[ASSUMPTION]` chưa audit |
| **Analytics & Crashlytics** | Chưa có | Chưa |
| **Data Retention & Privacy** | Chỉ email, tên; xoá tài khoản trong app chưa có (FR-83) | Một phần |
| **Localization** | `[N/A]` | — |

## 12. Acceptance Criteria (Mobile)
AC của web (srs.md 12) áp dụng cho phần chung. AC riêng mobile:
| AC | Function | Loại | Given | When | Then |
|---|---|---|---|---|---|
| AC-M01 | Guest | Happy | Mở app lần đầu, chưa đăng nhập | Vào bài và làm đạt một mức | Lưu tiến độ, XP trên máy; không đòi đăng nhập |
| AC-M02 | FR-55, SYNC-02 | Happy | Khách có tiến độ | Đăng nhập Google | Tiến độ gộp lên tài khoản, không mất |
| AC-M03 | SYNC-01 | Offline | Đã đăng nhập, mất mạng | Hoàn tất mức | Kết quả vào hàng đợi; có mạng thì gửi, không cộng XP hai lần |
| AC-M04 | SYNC-01 | Validation | Job bị server từ chối 4xx | Gửi lại | Job bị bỏ, không lặp vô hạn |
| AC-M05 | FR-110 | Permission | Khách | Mở tab Game | Không hiện danh sách game, mời đăng nhập |
| AC-M06 | FR-112 | Edge | Game đấu bị tắt ở server | Mở màn game | Không hiện lối vào đấu đôi của game đó |
| AC-M07 | Tab | Edge | Cỡ chữ hệ thống lớn | Xem menu | Nhãn không bị cắt (co tối đa 1.3) |
| AC-M08 | FR-107 | Happy | Mỗi game | Chơi hết một ván trên thiết bị thật | Hoàn tất, nhận XP (**chưa kiểm**) |
| AC-M09 | FR-120 | Happy | Mở IPA | Bấm một âm | Nghe đúng âm mẫu |

## 13. Traceability & Open Questions
### 13.1. Truy vết
Theo [srs.md](srs.md) 13.1. Phần chỉ mobile: BO-05 → FR-58, 59, 107 → SYNC-01..03 → AC-M01..M09.
### 13.2. Điểm mở (`Q-Mxx`)
| ID | Hạng mục | Câu hỏi | Người | Hạn | TT |
|---|---|---|---|---|---|
| Q-M01 | 5.1 | iOS, Android tối thiểu; kiểm trên thiết bị nào? | grace | `[TBD]` | Open |
| Q-M02 | 5.1 | Có cần Sign in with Apple khi lên iOS store? | grace | `[TBD]` | Open |
| Q-M03 | 9 | Chính sách Force Update và thời gian hỗ trợ bản app cũ? | grace | `[TBD]` | Open |
| Q-M04 | 1.3 | Mobile giữ "mở thẳng như khách" hay thêm cổng đăng nhập như web (FEAT-015)? | grace | `[TBD]` | Open |
| Q-M05 | 6.2 | Viết đặc tả từng màn A–F cho mobile? | grace | `[TBD]` | Open |
| Q-M06 | 7 | Đăng xuất xoá token, dữ liệu khách, hàng đợi, XP nhớ; không xoá `ielts.course.v1` (`apps/mobile/lib/logout-flow.ts`, `merge-guest.ts`) | dev | — | Closed |
| Q-M07 | Tổng | Khi nào kiểm tay trên máy thật (T009-12)? Đây là điều kiện để các mục "Có" thành "đã kiểm" | grace | `[TBD]` | Open |
### 13.3. Nhật ký quyết định
| DEC | Ngày | Quyết định | Lý do | Người chốt |
|---|---|---|---|---|
| DEC-01 (BRD) | 11/12/2026 | Mobile song song web, không lên store trong MVP | — | grace |
| DEC-M01 | 02/01/2027 | Tách SRS mobile riêng, chỉ ghi khác biệt | Tránh lặp `FR` với `srs.md` | grace (yêu cầu dùng mẫu mobile) |

---

# PHỤ LỤC MỞ RỘNG
## ADD-ON M1: Hardware / BLE / IoT & Real-time Monitoring `[N/A]`
Không dùng thiết bị ngoại vi. (Socket.IO của đấu online nằm ở `srs.md` FR-111, không phải real-time monitoring theo nghĩa M1.)

## ADD-ON M2: Offline-First & Sync Engine `[N/A]`
Mục 5.1 chọn Level 2 rút gọn, không phải Level 3. Hàng đợi gửi kết quả mô tả ở SYNC-01.

## ADD-ON M3: Multi-brand & In-App Purchase `[N/A]`
Không white-label, không thanh toán (ngoài phạm vi, BRD 2.1).
