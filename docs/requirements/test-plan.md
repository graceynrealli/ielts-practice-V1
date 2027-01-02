# Kế hoạch kiểm thử

Phiên bản 1.1, 02/01/2027. Dựa trên bộ test hiện có trong repo (Vitest cho api, web, shared; Jest cho mobile) và quy trình `pre-pr-check`.

## 1. Mục tiêu và nguyên tắc
- Bảo đảm yêu cầu trong [srs.md](srs.md) chạy đúng, nhất là **chấm bài, XP, phân quyền và an toàn dữ liệu**.
- Test đi cùng code: thay đổi hành vi thì thêm hoặc sửa test cùng PR.
- Khi test lỗi, chỉ chạy lại phần lỗi trong lúc sửa; chạy cả bộ trước khi mở PR.
- Không bỏ qua, tắt hoặc cách ly test để PR xanh.
- Báo kết quả trung thực, kể cả phần chưa kiểm.

## 2. Phạm vi và hiện trạng
Số file đếm ngày 02/01/2027 bằng cách liệt kê `*.test.*`; không chạy bộ test khi lập tài liệu.

| Khu vực | Công cụ | Số file test | Ghi chú |
|---|---|---|---|
| `packages/shared` | Vitest | 64 | chấm bài, XP, tiến độ, luật nội dung, từ vựng, khoá thẻ, IPA, luật các game và đấu |
| `apps/api` | Vitest | 44 | 18 file `e2e` (store trong bộ nhớ), 11 file `integration`, còn lại là đơn vị |
| `apps/web` | Vitest | 108 | thành phần (học, game, admin, khoá thẻ), logic client, BFF, cổng đăng nhập |
| `apps/mobile` | Jest (`apps/mobile/tests`) | 50 | logic và thành phần; chưa chạy trên thiết bị |
| `scripts/course-cards` | `node --test` | 1 | công cụ dựng thẻ từ vựng |
| **Tổng** | | **267** | |
| Tích hợp Postgres | Vitest | trong `apps/api` | các `*.integration.test.ts` và một khối trong `me/xp.e2e.test.ts` **chỉ chạy khi có `DATABASE_URL`**; `programs-migration` còn cần quyền tạo database |
| Trình duyệt thật | chạy tay | không có trong repo | không có e2e trình duyệt tự động |

## 3. Cấp kiểm thử
1. **Đơn vị (shared):** chấm, XP, gộp, lộ trình, nội dung, và luật thuần của từng game (`packages/shared/src/games`), IPA, khoá thẻ.
2. **API e2e trong bộ nhớ:** dựng ứng dụng Nest với store trong bộ nhớ, gọi HTTP và Socket.IO (đăng nhập, quyền, XP, CMS, khoá học, từ vựng, khoá thẻ, game, đấu).
3. **Tích hợp DB:** store Prisma và migration, chạy máy dev với Postgres đã migrate.
4. **UI (web, mobile):** test logic và thành phần; kiểm tay bằng trình duyệt.
5. **Nội dung:** `lesson.test.ts` kiểm mọi file `content/lessons/*.json`; `course-content.test.ts` kiểm bộ thẻ; `games-seed.test.ts`, `vocab-content.test.ts` kiểm kho từ.
6. **Chấp nhận (UAT):** grace hoặc người được giao chạy mục 5 và [uat-checklist.md](uat-checklist.md).

## 4. Cổng chất lượng (CI)
| Workflow | Khi nào | Làm gì |
|---|---|---|
| `.github/workflows/ci.yml` | mọi PR, push `main` | Node 22: `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm typecheck`, `pnpm test` (mọi package rồi `node --test scripts/course-cards/*.test.mjs`) |
| `.github/workflows/deploy-api.yml` | PR/push đụng `apps/api`, `packages/shared`, nội dung, cấu hình | typecheck và test `@ielts/api`; push `main` thì deploy Fly.io (bỏ qua nếu thiếu `FLY_API_TOKEN`) |
| `.github/workflows/deploy-web.yml` | PR/push đụng `apps/web`, `packages/shared` | build và deploy Vercel (preview/production); không chạy test riêng |
| `.github/workflows/keepalive.yml` | theo lịch | gọi `/health`, không phải kiểm thử |

CI không có Postgres (nên test tích hợp bị bỏ qua), không có e2e trình duyệt, không quét phụ thuộc hay bí mật. Trước khi mở PR theo skill `pre-pr-check`; thay đổi store hoặc migration phải chạy test tích hợp ở máy. Merge khi CI xanh và reviewer không còn mục Chặn.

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
| TC-56 | Khởi động với DB trống | Nhập mọi file trong `content/lessons` (hiện 40 bài) | FR-77 | Auto/Tay |
| TC-57 | `content:update` với bài mới hơn | Chỉ cập nhật bài cũ hơn | FR-77 | Auto (`content-update.test.ts`) |
| TC-58 | Ghi `audit_logs` sau xuất bản | Có dòng | FR-65 | Auto |

### 5.6 Cài đặt, giao diện, truy cập
| Mã | Kịch bản | Kết quả | FR/NFR | Loại |
|---|---|---|---|---|
| TC-60 | Tắt âm thanh trong Cài đặt | Không còn tiếng; giữ sau khi tải lại | FR-81 | Auto (`sound.test.ts`) + Tay |
| TC-61 | `prefers-reduced-motion` bật, chế độ "hệ thống" | Giảm chuyển động | FR-82 | Tay |
| TC-62 | Điều hướng bằng bàn phím; đúng/sai không chỉ bằng màu | Đạt | NFR-11 | Tay |
| TC-63 | Màn hình hẹp 360 px | Không vỡ bố cục | BO-05 | Tay |
| TC-64 | Nghe thử 9 âm thanh | Dễ nghe, đúng ngữ cảnh | FR-80 | Tay (chưa ai nghe, theo ghi chú dự án) |

### 5.7 Game một người
| Mã | Kịch bản | Kết quả | FR | Loại |
|---|---|---|---|---|
| TC-70 | Mở tab Game trên web và app | Đủ 4 game: Lật thẻ, Ghép chữ, Tìm từ, Bắn chữ; danh sách chủ đề | FR-100, 107 | Auto + Tay |
| TC-71 | Lật thẻ: chơi hết các chặng, đúng và sai cặp | Đúng luật, sao và XP đúng cấu hình | FR-101 | Auto (`memory/engine.test.ts`) + Tay |
| TC-72 | Ghép chữ: đúng, sai, gợi ý, xem đáp án, hết gợi ý, nhận quà | Hoa nở theo từ đúng; số gợi ý trừ đúng, gửi lại không trừ thêm | FR-102 | Auto (`ghepchu.e2e.test.ts`) |
| TC-73 | Tìm từ: tìm hết từ; chủ đề thiếu từ | Hoàn tất ván; thiếu từ thì báo, không bắt đầu | FR-103 | Auto + Tay |
| TC-74 | Bắn chữ: bắn đúng, trượt, chạm vạch 3 lần, tạm dừng, thoát | Mất tim đúng, hết tim thì kết thúc, không có đồng hồ ván | FR-104 | Auto + Tay (theo `FEAT-021/acceptance.md`) |
| TC-75 | Học viên trình độ A1 tạo ván | Chỉ nhận từ cấp <= A1 đã xuất bản | FR-105 | Auto (`games.e2e.test.ts`) |
| TC-76 | Hoàn tất ván đầu tiên trong ngày, rồi ván thứ hai | Ván đầu có thưởng thêm (mặc định 5), ván sau không; tổng XP tăng | FR-106 | Auto (`game-xp.e2e.test.ts`) + Tay |
| TC-77 | Đạt trần XP ngày | Không cộng quá trần; thưởng đầu ngày theo công tắc | FR-106 | Auto |
| TC-78 | Admin đổi cấu hình XP game, kiểu bàn Lật thẻ | Ván kế dùng giá trị mới (chậm tối đa khoảng 30 giây) | FR-132 | Auto + Tay |
| TC-79 | Từng game trên iPhone và Android | Bố cục, cảm ứng, âm thanh, app chạy nền rồi mở lại | FR-107 | Tay (**chưa làm**) |

### 5.8 Đấu online 2 người
Chạy cho cả Ghép chữ, Lật thẻ, Tìm từ; ghép web với app.

| Mã | Kịch bản | Kết quả | FR | Loại |
|---|---|---|---|---|
| TC-80 | Khách tạo phòng hoặc mở link mời | Yêu cầu đăng nhập; đăng nhập xong quay lại đúng lời mời | FR-110 | Auto (`gate.test.ts`, `duel.e2e.test.ts`) + Tay |
| TC-81 | Tạo phòng, bạn vào bằng mã, sẵn sàng, chơi hết trận | Hai bên cùng bộ từ và cùng kết quả; không lộ đáp án; có XP | FR-111, 113, 115 | Auto (`match.e2e.test.ts`) + Tay |
| TC-82 | Người thứ ba vào phòng; mã sai nhiều lần; vé dùng lại | Bị từ chối, có giới hạn | FR-110 | Auto |
| TC-83 | Rớt mạng rồi quay lại; rời trận; đấu lại | Đồng bộ lại; quá hạn chờ thì người ở lại thắng | FR-111 | Auto + Tay |
| TC-84 | Khởi động lại hoặc deploy API giữa trận | Trận chơi tiếp; tắt quá lâu thì huỷ, không ai thua | FR-111 | Auto; Tay trên production **chưa làm** |
| TC-85 | Tắt `DUEL_ENABLED`, tắt riêng từng game | Lối vào ẩn hoặc tạo phòng bị từ chối, game khác không ảnh hưởng | FR-112 | Auto (`framework.e2e.test.ts`) |
| TC-86 | Client cũ vào phòng game mới | Không lỗi, không lẫn game | FR-112 | Auto |
| TC-87 | Chặn và báo cáo đối thủ | Lưu báo cáo; không đấu lại với người đã chặn | FR-114 | Auto |
| TC-88 | Nhiều trận trong ngày | XP đấu chung trần với game khác | FR-115 | Auto (`duel-rewards.integration.test.ts` cần Postgres) |

### 5.9 Khoá thẻ từ vựng
| Mã | Kịch bản | Kết quả | FR | Loại |
|---|---|---|---|---|
| TC-90 | Tab CEFR | Bộ đã xuất bản và có cấp CEFR hiện; cấp chưa có ghi "Sắp có" | FR-90, 92 | Auto |
| TC-91 | Mở thẳng bài chưa mở khoá | Không học được, có đường về | FR-90 | Auto (`course.e2e.test.ts`) |
| TC-92 | Học hết thẻ (chạm để lật), làm bài tập, xem lại | Bài tập chỉ mở sau khi xem thẻ; tiến độ lưu | FR-91 | Auto + Tay |
| TC-93 | Bài bị sửa khi đang học | Báo tải lại, không ghi sai | FR-91 | Auto + Tay |
| TC-94 | Cùng tài khoản trên web và app | Tiến độ khớp; app giao diện cũ vẫn học được | FR-91, 95 | Tay |
| TC-95 | Nhập một hoặc nhiều file bộ thẻ sai schema, đúng, dừng giữa chừng | Sai không ghi; báo file nào đã vào | FR-93 | Auto + Tay |
| TC-96 | Thêm, sửa, xoá, đổi thứ tự thẻ bằng tay; bấm Back, lưu lại | Không mất nội dung, không nhân đôi; 1-3 ví dụ | FR-93 | Auto + Tay |
| TC-97 | Soát mẫu thẻ sinh tự động (nghĩa, IPA, ví dụ) và trang Nguồn dữ liệu | Đúng, có ghi công nguồn | FR-94 | Tay |

### 5.10 Phát âm và IPA
| Mã | Kịch bản | Kết quả | FR | Loại |
|---|---|---|---|---|
| TC-100 | Mở `/phat-am` từ Trang chủ và Lộ trình (web, app) | Bảng IPA, hình khẩu hình | FR-120 | Auto một phần + Tay |
| TC-101 | Bấm từng âm và từ ví dụ | Đúng tiếng giọng Mỹ, không có file thiếu | FR-120 | Auto (`ipa/audio.test.ts`) + Tay (nghe) |
| TC-102 | Xem phiên âm trên thẻ A1 | Khớp từ điển | FR-121 | Tay |
| TC-103 | Tắt âm hoặc giảm âm lượng ở Cài đặt rồi phát | Theo cài đặt | FR-122 | Tay |

### 5.11 Quản trị từ vựng
| Mã | Kịch bản | Kết quả | FR | Loại |
|---|---|---|---|---|
| TC-110 | Thiếu `vocab.read`/`edit`/`publish` gọi `/admin/vocab` | 403 | FR-130 | Auto (`vocab.e2e.test.ts`, `vocab-write.e2e.test.ts`) |
| TC-111 | Thêm từ, cụm từ; trùng từ; trường sai | Nháp; lỗi theo trường | FR-130 | Auto |
| TC-112 | Người sửa không có quyền rà sửa từ đã xuất bản; hai người cùng sửa | Bị chặn; 409 giữ nội dung đang nhập | FR-130 | Auto |
| TC-113 | Rà, xuất bản, ẩn hàng loạt | Đúng quy tắc trạng thái, có nhật ký; game chỉ lấy từ đã xuất bản | FR-130, 105 | Auto |
| TC-114 | Nhập CSV có dấu phẩy, ngoặc kép, BOM, từ trùng | Xem trước từng dòng, tạo nháp, bỏ từ trùng | FR-130 | Auto (`vocab-csv.test.ts`) + Tay |
| TC-115 | Sửa chủ đề, xoá chủ đề đang có từ | Bị từ chối | FR-130 | Auto |

### 5.12 Nhập/xuất bài
| Mã | Kịch bản | Kết quả | FR | Loại |
|---|---|---|---|---|
| TC-120 | Chọn nhiều bài, xuất JSON | File đúng bản đã chọn, có nhật ký | FR-79 | Auto + Tay |
| TC-121 | Nhập file sai schema | Liệt kê lỗi, không ghi | FR-79 | Auto |
| TC-122 | Xem trước rồi nhập đè bài đã có | Tạo nháp, không đổi bản đang chạy | FR-79 | Auto |
| TC-123 | Nhập vào một khoá và nhóm đã chọn | Bài chỉ nằm ở nhóm đó; vị trí không tồn tại thì không tạo gì | FR-79, 131 | Auto (`admin.e2e.test.ts`) |

### 5.13 Khoá học, nhóm, thang cấp độ
| Mã | Kịch bản | Kết quả | FR | Loại |
|---|---|---|---|---|
| TC-130 | Tạo khoá mới; xoá khoá hệ thống hoặc khoá còn nội dung | Tạo được; xoá bị từ chối; cần `program.manage` | FR-08, 131 | Auto (`programs.e2e.test.ts`) |
| TC-131 | Thêm, sắp, xoá nhóm; sửa thang cấp độ đang dùng | Nhóm/cấp đang dùng không xoá được | FR-131 | Auto |
| TC-132 | Đặt một bài ở khoá thứ hai, đổi thứ tự | Lộ trình cũ không đổi ngoài ý; tiến độ giữ nguyên | FR-08, 131 | Auto + Tay |
| TC-133 | Chạy migration `0015_programs` trên bản sao dữ liệu thật rồi mở web và app bản cũ | Bài, thứ tự, tiến độ như trước | FR-131 | Auto (cần Postgres) + Tay |

### 5.14 Duyệt và xuất bản an toàn
| Mã | Kịch bản | Kết quả | FR | Loại |
|---|---|---|---|---|
| TC-140 | Xuất bản thẳng từ nháp; xuất bản hoặc gửi duyệt với `rowVersion` cũ | 409, không đổi bản đang chạy | FR-71, 73 | Auto |
| TC-141 | Người có `lesson.publish` xuất bản bài do chính mình sửa | Mong đợi: bị từ chối. **Hiện sẽ không đạt**: FEAT-023 T3 chưa làm | FR-73 | Tay (chưa có test) |
| TC-142 | Khôi phục một bản cũ đã thay thế | Tạo bản mới, xuất bản không cần duyệt lại, có nhật ký | FR-72 | Auto |

## 6. Kiểm thử còn thiếu (rủi ro đã biết)
1. **Mobile, game, đấu online chưa chạy trên máy thật** (TC-79).
2. **Không có e2e trình duyệt** trong repo và CI.
3. **Test Postgres không chạy trong CI**, gồm migration `0015_programs`.
4. **Chưa đo hiệu năng và tải**, nhất là đấu online một instance.
5. **Chưa audit khả năng tiếp cận.**
6. **Chưa có test tự động cho giới hạn 10 yêu cầu/phút của `/auth/*`** (TC-08).
7. **Chặn tự duyệt** chưa cài đặt nên chưa có test (TC-141).
8. **Nội dung:** thẻ sinh hàng loạt và phiên âm cần soát tay.
9. Chưa quét phụ thuộc và bí mật trong CI.

## 7. Truy vết yêu cầu -> kiểm thử
Chi tiết file test và FR chưa có test ở [traceability-matrix.md](traceability-matrix.md).

| Nhóm FR | Test chính |
|---|---|
| FR-01..08 | TC-10, 11, 14, 130 |
| FR-20..24 | TC-12, 13 |
| FR-30..39a | TC-20..25, 28 |
| FR-40..49 | TC-26..29, 32, 33, 40, 42 |
| FR-50..59, 63 | TC-01..09, 41 |
| FR-60..67 | TC-50, 55, 58 |
| FR-70..79 | TC-51..54, 56, 57, 120..123, 140..142 |
| FR-80..82 | TC-60, 61, 64 |
| FR-90..95 | TC-90..97 |
| FR-100..107, 132 | TC-70..79 |
| FR-110..115 | TC-80..88 |
| FR-120..122 | TC-100..103 |
| FR-130..131 | TC-110..115, 130..133 |
| NFR | TC-08, 31, 35, 62, 63 và mục 6 |

## 8. Môi trường kiểm thử
- Local: Node 22, pnpm, PostgreSQL 16 (`docs/setup-local.md`). Mock auth cho dev.
- Preview: mỗi PR có bản xem thử web (Vercel). API preview: **[Giả định]** dùng API production hoặc staging chung; chưa có API riêng cho PR.
- Production: chỉ kiểm khói sau deploy (`docs/deploy.md`).
- Dữ liệu thử: tài khoản mock `demo@example.com`; không dùng dữ liệu thật trong test.

## 9. Tiêu chí hoàn thành một thay đổi
CI xanh; reviewer không còn mục Chặn; test mới cho hành vi mới; không có bí mật trong diff; tài liệu liên quan cập nhật (SRS nếu đổi yêu cầu, hợp đồng nếu đổi API trước khi code); với giao diện, đã mở trong trình duyệt thật và xem ảnh chụp.

## 10. Quản lý lỗi
Lỗi ghi thành issue GitHub: các bước tái hiện, mong đợi/thực tế, mức độ (Chặn: sai điểm/XP, mất dữ liệu, lỗ hổng quyền; Cao: không học được; Thường; Thấp). Lỗi chặn sửa trước các tính năng mới.
