# IELTS Practice — Đặc tả màn hình học viên (Web)

| Thuộc tính | Nội dung |
|---|---|
| **Phiên bản** | `v1.0` · Draft |
| **Ngày** | 02/01/2027 |
| **Đối chiếu code** | `main` tại PR #224, `apps/web` (đọc code, chưa kiểm trên trình duyệt) |
| **Khuôn** | Mục 6.5.x (A đến F) của template SRS Web v2.2 |
| **Mã tham chiếu** | `FR`, `BR`, `MSG`, `SCR` theo [srs.md](../srs.md) mục 1.4, 3, 6, 8. Khi khác nhau, code đúng |

Thẻ: `[TBD]` là chưa có trong code. Màn đơn giản (≤ 6 trường) chỉ có A, C, E. Chữ trong ngoặc kép là chữ thật trên giao diện; `{…}` là phần thay đổi.

## Bảng mục lục

| Mục | Màn | Tên | Route | Quyền | Phần |
|---|---|---|---|---|---|
| 1 | SCR-01 | Chào mừng, đăng nhập | `/welcome` | Khách | A–F |
| 2 | SCR-02 | Chính sách quyền riêng tư | `/privacy` | Công khai | A, C, E |
| 3 | SCR-03 | Trang chủ | `/` | ROLE-02 | A–F |
| 4 | SCR-04 | Lộ trình | `/roadmap` | ROLE-02 | A–F |
| 5 | SCR-05 | Lý thuyết bài | `/lessons/[slug]` | ROLE-02 | A–F |
| 6 | SCR-06 | Chọn cấp luyện tập | `/lessons/[slug]/practice` | ROLE-02 | A–F |
| 7 | SCR-07 | Làm bài và kết quả | `/lessons/[slug]/practice/[difficulty]` | ROLE-02 | A–F |
| 8 | SCR-08 | Của tôi | `/me` | ROLE-02 | A–F |
| 9 | SCR-09 | XP theo cấp | `/me/xp` | ROLE-02 | A, C, E |
| 10 | SCR-10 | Theo trình độ | `/me/progress` | ROLE-02 | A, C, E |
| 11 | SCR-11 | Lịch sử làm bài | `/me/history` | ROLE-02 | A, C, E |
| 12 | SCR-12 | Đường học bộ thẻ | `/course/[deckId]` | ROLE-02 | A–F |
| 13 | SCR-13 | Học thẻ và bài tập | `/course/lessons/[lessonId]` | ROLE-02 | A–F |
| 14 | SCR-22 | Bảng IPA | `/phat-am` | ROLE-02 | A–F |
| 15 | SCR-23 | Cài đặt | `/settings` | ROLE-02 | A–F |
| 16 | SCR-24 | Nguồn dữ liệu | `/data-sources` | Công khai | A, C, E |

## 0. Khung chung (các màn chỉ ghi phần khác)

- **Cổng đăng nhập** (`middleware.ts`, `lib/gate.ts`): khách chỉ mở được `/welcome`, `/privacy`, `/data-sources`, `/admin/login`; trang khác chuyển về `/welcome` (link mời đấu giữ lại qua `?next=`). Đã đăng nhập mà vào `/welcome` thì về `/` hoặc `next`. Phiên hết trên trang không công khai thì chuyển về `/welcome`.
- **Header:** logo "IELTS Practice" (về `/`). Trang công khai chỉ có logo. Trang khác thêm menu "Trang chủ", "Lộ trình", "Game", "Của tôi" (và "Quản trị" nếu có quyền), chip chuỗi (ẩn khi 0 hoặc chưa biết; tên đọc "{n} ngày liên tiếp"), chip "{n} XP" (ô giữ chỗ khi tải, ẩn khi không biết tổng), nút "Cài đặt", avatar và "Đăng xuất".
- **Dưới 640 px:** header một hàng, ẩn chữ logo, "Cài đặt", avatar, "Đăng xuất", "Quản trị". Menu là thanh nổi ở đáy, chỉ trên `/`, `/roadmap`, `/games`, `/me/*`; các trang khác không có menu.
- **Footer:** liên kết "Chính sách quyền riêng tư" ở mọi trang.
- **Đăng xuất:** gửi kết quả còn chờ (tối đa 5 giây). Còn sót thì hộp "Xác nhận đăng xuất": "Còn {n} kết quả chưa lưu lên máy chủ. Đăng xuất sẽ mất chúng." với "Ở lại", "Vẫn đăng xuất". Lỗi: "Không đăng xuất được. Hãy kiểm tra mạng rồi thử lại. Dữ liệu của bạn vẫn được giữ."
- **Gộp tiến độ khách:** thông báo ở header "Đã gộp tiến độ của bạn: {n} bài." (thêm số bài bỏ qua và XP nếu có); mất khi đổi trang.
- **Lỗi tải trang phía máy chủ / không tìm thấy:** không có `error.tsx`, `loading.tsx`, `not-found.tsx`; trừ chỗ ghi riêng, màn hình lỗi là mặc định của Next.js `[TBD]`.
- **Bàn phím:** Tab theo thứ tự trang; vòng focus xanh 3 px; không có phím tắt toàn cục.

---

## 1. `SCR-01` — Chào mừng, đăng nhập

### A. Screen Info
- **Kiểu:** Full Page, hai bước trong cùng URL (chào mừng, đăng nhập). **Design Mode:** `STRICT`.
- **Quyền:** ROLE-01. **Chức năng:** FR-50, 51, 54, 57.
- **Vào:** mọi trang khi chưa đăng nhập (`?next=` cho link đấu). **Ra:** `/` hoặc `next`; `/admin/login`; `/privacy`.
- **Primary Action:** "Bắt đầu" (bước 1); nút Google (bước 2).
- **Above-the-fold:** 1. lời chào; 2. linh vật Mầm; 3. nút bắt đầu.

### B. Layout
- **Header:** chỉ logo. **Main:** bước 1: hình Mầm, tiêu đề, mô tả, cảnh báo trình duyệt trong app (nếu có), hai nút. Bước 2: thẻ gồm Mầm, tiêu đề, mô tả, cảnh báo, đăng nhập, "Đăng nhập quản trị", "Quay lại", câu đồng ý. **Footer:** chung.

### C. UI Components
| ID | Thành phần | Vị trí | Label / Hint | Nguồn | Ràng buộc | Điều kiện & lỗi |
|---|---|---|---|---|---|---|
| CMP-01-01 | Tiêu đề, mô tả | Bước 1 | "Học tiếng Anh vui, mỗi ngày một chút." / "Luyện ngữ pháp và IELTS từng bước nhỏ. Có Mầm đồng hành, có streak và XP để bạn không bỏ cuộc." | Display | — | — |
| CMP-01-02 | Nút chính | Bước 1 | "Bắt đầu" | Input | — | Sang bước 2 |
| CMP-01-03 | Nút phụ | Bước 1 | "Tôi đã có tài khoản" | Input | — | Cũng sang bước 2 |
| CMP-01-04 | Tiêu đề đăng nhập | Bước 2 | "Đăng nhập để bắt đầu học" / "Tiến độ, streak và XP của bạn được lưu theo tài khoản Google." | Display | — | — |
| CMP-01-05 | Nút đăng nhập | Bước 2 | Nút Google (chữ do Google, tiếng Việt, rộng 280 px); môi trường dev không có client id: "Đăng nhập thử (dev)" | System | Một lần đăng nhập tại một thời điểm | Không cấu hình: "Đăng nhập chưa được cấu hình." |
| CMP-01-06 | Trạng thái | Dưới nút | "Đang đăng nhập…" / "Máy chủ đang thức dậy, bạn đợi khoảng 1 phút nhé." | System | `role="status"` | Khi đang gửi |
| CMP-01-07 | Lỗi | Nổi dưới header | "Không đăng nhập được. Bạn thử lại nhé." | System | `role="alert"` | Lỗi Google, mạng, thiếu token (tương ứng MSG-01, chữ khác) |
| CMP-01-08 | Cảnh báo trình duyệt trong app | Trước nút | "Bạn đang mở trang trong một ứng dụng khác (Zalo, Messenger…), nên có thể không đăng nhập Google được." / "Hãy sao chép link rồi mở bằng Chrome hoặc Safari." + "Sao chép link" → "Đã sao chép link" | System | `role="note"` | Đoán theo user agent; không sao chép được: "Chọn cả đường link này rồi sao chép: {link}" |
| CMP-01-09 | Liên kết quản trị | Bước 2 | "Đăng nhập quản trị" | Display | — | Luôn hiện |
| CMP-01-10 | Quay lại | Bước 2 | "Quay lại" | Input | — | Về bước 1 |
| CMP-01-11 | Câu đồng ý | Bước 2 | "Khi đăng nhập, bạn đồng ý với Chính sách quyền riêng tư của IELTS Practice." | Display | Liên kết `/privacy` | — |

### D. Sample Data
| Trường hợp | URL | Kết quả |
|---|---|---|
| Mở thường | `/welcome` | Đăng nhập xong về `/` |
| Link mời đấu | `/welcome?next=%2Fgames%2Fmemory%2Fduel%3Fcode%3DAB2CD3` | Về phòng đấu |
| `next` lạ | `/welcome?next=https://example.com` | Bỏ qua, về `/` |
| Mở trong Zalo | như trên | Hiện CMP-01-08 |

### E. UI States
- **Default:** bước 1. **Loading:** CMP-01-06. **Empty:** `[N/A]`. **Error:** CMP-01-07, vẫn bấm lại được. **Success:** chuyển trang. **Read-only:** `[N/A]`.

### F. Interaction & Responsive
- Nút, liên kết dùng được bằng Tab, Enter, Space. Đổi bước không chuyển focus và không đổi URL (Back của trình duyệt rời trang).
- Còn phiên cũ thì tự về trang đích.
- Responsive theo CSS `welcome-hero`, `welcome-card`; nút rộng hết khối.

---

## 2. `SCR-02` — Chính sách quyền riêng tư

### A. Screen Info
- Full Page, trang chữ · `STRICT` · công khai · BO-08.
- **Vào:** footer, câu đồng ý ở SCR-01, SCR-08, SCR-23. **Ra:** logo (về `/`). Không có nút quay lại.
- **Primary Action:** không. **Above-the-fold:** tiêu đề; nhãn bản nháp; dữ liệu được lưu.

### C. UI Components
| ID | Thành phần | Label | Điều kiện |
|---|---|---|---|
| CMP-02-01 | Tiêu đề + Mầm | "Chính sách quyền riêng tư" | Luôn |
| CMP-02-02 | Nhãn nháp | "Bản nháp chờ duyệt. Nội dung có thể thay đổi trước khi công bố." | Luôn |
| CMP-02-03 | Các mục | "Chúng tôi lưu gì"; "Khi bạn đấu với bạn bè (Ghép chữ, Lật thẻ, Tìm từ)"; "Chúng tôi dùng để làm gì"; "Chúng tôi không làm gì"; "Xoá dữ liệu" | Luôn |
| CMP-02-04 | Liên hệ xoá dữ liệu | "…gửi email tới [EMAIL LIÊN HỆ - grace điền]…" | `[TBD]` chỗ điền chưa thay, người dùng đang thấy nguyên văn |

### E. UI States
- Nội dung tĩnh; Loading, Empty, Error, Success: `[N/A]`. Header tối giản cả khi đã đăng nhập.

---

## 3. `SCR-03` — Trang chủ

### A. Screen Info
- Full Page · `STRICT` · ROLE-02 · FR-04, 06.
- **Vào:** sau đăng nhập, logo, menu "Trang chủ". **Ra:** SCR-05, SCR-13, SCR-22, `/games` (SCR-14).
- **Primary Action:** "Học tiếp" hoặc "Bắt đầu học".
- **Above-the-fold:** 1. lời chào; 2. nơi học tiếp; 3. chuỗi và XP ở header.

### B. Layout
- **Main:** lời chào → [Mầm | thẻ "Học tiếp"] → "Luyện thêm" (2 ô). **Footer:** chung; thanh menu đáy trên điện thoại.

### C. UI Components
| ID | Thành phần | Vị trí | Label | Nguồn | Ràng buộc | Điều kiện & lỗi |
|---|---|---|---|---|---|---|
| CMP-03-01 | Lời chào | Đầu | "Chào, {tên}" / "Chào bạn" | System | Tên dài tự xuống dòng | "Chào bạn" khi chưa biết tên |
| CMP-03-02 | Hình Mầm | Trên/trái | — (trang trí) | Display | `aria-hidden` | Luôn |
| CMP-03-03 | Thẻ học tiếp | Dưới/phải | Nhãn "Vừa học · {Ngữ pháp A1 \| Từ vựng A1}" hoặc "Bài đầu tiên · …"; tên bài, với từ vựng "Bài {n} · xong {x}/{y} bài" | System | Tối đa 2 mục | Đã hết bài: "Bạn đã học hết các bài hiện có!" (MSG-04, chữ khác) |
| CMP-03-04 | Nút chính | Trong thẻ | "Học tiếp" / "Bắt đầu học" | Input | — | Mở bài ở mục 1 |
| CMP-03-05 | Dòng thứ hai | Trong thẻ | "Cũng đang học · {nơi}" + tên bài | System | — | Chỉ khi có 2 mục |
| CMP-03-06 | Ô Phát âm | "Luyện thêm" | "Phát âm" / "Nghe mẫu từng âm" | Display | Cả ô là liên kết | Luôn |
| CMP-03-07 | Ô Game | "Luyện thêm" | "Game" / "Chơi để nhớ từ" | Display | Cả ô là liên kết | Luôn |

### D. Sample Data
| Người học | Thẻ học tiếp |
|---|---|
| Mới | "Bài đầu tiên · Ngữ pháp A1" · "Bài 01: Động từ to be (am, is, are)" · "Bắt đầu học" |
| Học cả hai | "Vừa học · Ngữ pháp A1" · "Bài 04: Danh từ đếm được và không đếm được"; "Cũng đang học · Từ vựng A1" · "Bài 2 · xong 1/92 bài" |
| Xong hết | "Bạn đã học hết các bài hiện có!" |

### E. UI States
- **Loading:** thẻ khung "Đang tải..." (nhãn "Đang tải tiến độ"). **Error:** "Không tải được tiến độ." + "Thử lại" (khi lỗi tiến độ hoặc không tải được lộ trình Ngữ pháp; trường hợp sau tải lại cả trang). **Empty:** dùng thông báo đã hết bài. **Read-only:** `[N/A]`.
- Lỗi tải tiến độ từ vựng chỉ làm mất mục từ vựng, không báo.

### F. Interaction & Responsive
- Tab: nút chính → dòng thứ hai → hai ô.
- Dưới 640 px một cột; từ 640 px Mầm và thẻ đứng cạnh nhau. Hai ô luôn 2 cột; rộng tối đa 920 px.

---

## 4. `SCR-04` — Lộ trình

### A. Screen Info
- Full Page · `STRICT` · ROLE-02 · FR-01, 02, 03, 07.
- **Vào:** menu "Lộ trình", `?track=grammar|cefr|ielts` (giá trị lạ thành `grammar`), SCR-05/06/07, SCR-12. **Ra:** SCR-05, SCR-12, SCR-22.
- **Primary Action:** "Học tiếp" (tab bài học); chọn bộ thẻ (tab CEFR có bộ).
- **Above-the-fold:** 1. tab khoá; 2. bài tiếp theo; 3. chuỗi, XP.

### B. Layout
- **Main:** "Lộ trình học" → tab → câu giải thích → (điện thoại) thẻ học tiếp → (CEFR có bộ) danh sách bộ thẻ → ô "Phát âm" → các khối trình độ với đường nốt bài.
- **Cột phải (≥ 860 px, chỉ tab có bài):** thẻ học tiếp, "Mục tiêu hôm nay", "Chuỗi ngày học".

### C. UI Components
| ID | Thành phần | Vị trí | Label | Nguồn | Ràng buộc | Điều kiện & lỗi |
|---|---|---|---|---|---|---|
| CMP-04-01 | Thẻ và nút học tiếp | Đầu / cột phải | "Học tiếp", tên bài, "A1 · Căn bản"; nút "Học tiếp" | System | Ô giữ chỗ khi tải | Ẩn khi khoá rỗng hoặc có bộ thẻ. Hết: "Bạn đã học hết các bài hiện có!" |
| CMP-04-02 | Tab khoá | Dưới tiêu đề | "Ngữ pháp", "CEFR", "IELTS" (nav "Chọn lộ trình") | Display | Liên kết, `aria-current` | — |
| CMP-04-03 | Câu giải thích | Dưới tab | "Học ngữ pháp từ cơ bản, từng bước một." / "CEFR là thang trình độ quốc tế, từ A1 (mới bắt đầu) đến C2 (rất giỏi)." / "Luyện các bài thường gặp trong kỳ thi IELTS." | Display | Theo tab | — |
| CMP-04-04 | Ô Phát âm | Trên danh sách | "Phát âm" / "Bảng IPA: nghe 41 âm và xem cách đặt miệng" | Display | Liên kết | Mọi tab |
| CMP-04-05 | Đầu trình độ | Mỗi trình độ | Mã, tên ("Căn bản"…), "{x}/{y} bài hoàn thành", thanh tiến độ | System | — | Đếm chỉ hiện khi đã tải và y > 0 |
| CMP-04-06 | Nốt bài | Đường học | Tên đọc "{tên}. {Đã xong \| Bài tiếp theo \| Đang học \| Chưa học}[. Cấp cao nhất: {cấp}]" | System | Liên kết tới bài | Trạng thái done/current/learning/todo khác màu và biểu tượng |
| CMP-04-07 | Nhãn dưới nốt | Dưới nốt | Tên bài; huy hiệu cấp; "Cao nhất: {n}%" | Display | `aria-hidden` trên tên và huy hiệu | Nốt hiện tại có "BẮT ĐẦU" và Mầm |
| CMP-04-08 | Mục tiêu hôm nay | Cột phải | "Mục tiêu hôm nay" / "Làm 1 bài tập trong ngày ({x}/1)" | System | — | Chỉ khi biết ngày làm bài |
| CMP-04-09 | Chuỗi ngày | Cột phải | "Chuỗi ngày học", 7 chấm | System | Đọc "{thứ}: có học/chưa học" | Như trên |
| CMP-04-10 | Khoá rỗng | Main | "Lộ trình {khoá} đang được soạn. Bạn quay lại sau nhé." + "Học lộ trình Ngữ pháp" | System | — | Khoá không có trình độ nào |
| CMP-04-11 | Khối từ vựng CEFR | Tab CEFR | "TỪ VỰNG" "CEFR", "{n} cấp đã mở · {m} thẻ"; mỗi bộ "{tên}" "{m} thẻ · {k} bài · đã học {p}%"; cấp A1, A2, B1, B2 chưa có bộ: "Từ vựng cơ bản {cấp}" "Sắp có" | System | Bộ khoá không bấm được | Có ít nhất một bộ; thay đường bài. "đã học %" chỉ khi tải được tiến độ |

### D. Sample Data
| Trình độ | Bài | Trạng thái |
|---|---|---|
| A1 | Bài 01: Động từ to be (am, is, are) | Đã xong, Khó, Cao nhất: 100% |
| A1 | Bài 02: Đại từ nhân xưng và đại từ tân ngữ | Đang học |
| A1 | Bài 03: Mạo từ a, an, the | Bài tiếp theo |
| A1 | Bài 05: Tính từ sở hữu, đại từ sở hữu và sở hữu cách (tên dài) | Chưa học |
| CEFR | Từ vựng cơ bản A1: 1.092 thẻ, 92 bài | Đã học 0% |
| Khoá rỗng | — | CMP-04-10 |

### E. UI States
- **Loading:** trang dựng phía máy chủ; khi tiến độ chưa về mọi nốt là "chưa học", thẻ học tiếp là ô trống.
- **Empty:** CMP-04-10. **Error:** không tải được lộ trình thì rơi vào trang lỗi mặc định `[TBD]`; không tải được bộ thẻ thì tab CEFR hiện đường bài. Lỗi tiến độ dùng dữ liệu trên máy, không báo.
- **Read-only:** không có bài bị khoá.

### F. Interaction & Responsive
- Lần đầu, trang cuộn tới nốt hiện tại (không cuộn nếu có `#`, đã cuộn, hoặc nốt đã thấy; giảm chuyển động thì không trượt).
- Tab/Enter qua tab và từng nốt. Vùng bấm thực tế là nốt tròn: `.wmain .lnode` đặt `position: relative` nên lớp phủ mở rộng không còn trùm tên bài (cần kiểm trên trình duyệt; FR-07 yêu cầu bấm được tên).
- Dưới 860 px: một cột, **không có** "Mục tiêu hôm nay" và "Chuỗi ngày học". Dưới 640 px tab chia đều. Dưới 480 px ẩn Mầm cạnh nốt.

---

## 5. `SCR-05` — Lý thuyết bài

### A. Screen Info
- Full Page · `STRICT` · ROLE-02 · FR-20, 21, 22, 24.
- **Vào:** SCR-03, 04, 07, 11; `#phan-{n}` mở đúng phần. **Ra:** SCR-06, SCR-04.
- **Primary Action:** "Tiếp: {phần sau} →"; phần cuối "Luyện tập".
- **Above-the-fold:** 1. tên bài, trình độ; 2. vị trí trong các phần; 3. nội dung phần đang đọc.

### B. Layout
- "← Lộ trình" → đầu bài (Mầm, trình độ, tên) → dãy nút phần → thanh tiến độ → thẻ nội dung "{i}/{n} · {tên phần}" → thanh nút.

### C. UI Components
| ID | Thành phần | Vị trí | Label | Nguồn | Ràng buộc | Điều kiện & lỗi |
|---|---|---|---|---|---|---|
| CMP-05-01 | Quay về | Đầu | "← Lộ trình" | Display | Về `/roadmap` (tab mặc định) | Luôn |
| CMP-05-02 | Đầu bài | Đầu | "A1 · Căn bản", tên bài | Display | — | Luôn |
| CMP-05-03 | Dãy phần | Dưới đầu bài | Số hoặc ✓ + tên; "(đã đọc)" cho trình đọc | System | Bấm phần nào cũng được; phần cuối "Bài tập" nếu có câu hỏi | `aria-current="step"` |
| CMP-05-04 | Thanh tiến độ | Dưới dãy | "Phần {i} / {n}" ("Tiến độ bài học") | System | progressbar | — |
| CMP-05-05 | Khối lý thuyết | Thẻ | `text`, `table`, `example` (en, vi, ghi chú), `pronunciation` (cột "Từ", "Phiên âm", "Ghi chú"), `tip` | Display | Bảng cuộn ngang; `**đậm**` trong `text`, `tip` | — |
| CMP-05-06 | Mời luyện tập | Bước cuối | "Sẵn sàng luyện tập chưa?" / "{n} câu, chia theo cấp Dễ, Vừa, Khó. Bạn chọn cấp vừa sức. Đúng hết thì đạt." | System | — | Bài có câu hỏi |
| CMP-05-07 | Thanh nút | Cuối | "← Quay lại", "Phần {i} / {n}", "Tiếp: {tên} →" / "Luyện tập" / "Về lộ trình" | Input | "Quay lại" khoá ở phần 1 | "Về lộ trình" khi bài không có câu hỏi |

### D. Sample Data
| Bài | Khối | Nội dung |
|---|---|---|
| Bài 04: Danh từ đếm được và không đếm được (A1) | text | "Khái niệm: đếm được hay không?" |
| | table | "Những nhóm danh từ thường không đếm được" |
| | tip | "Mẹo nhớ" |
| | example | Không có tiêu đề: câu tiếng Anh, nghĩa Việt |

### E. UI States
- **Loading:** trang dựng phía máy chủ, lưu tạm 60 giây. **Empty:** "Bài này chưa có nội dung." **Error:** không có bài: 404 mặc định; lỗi API: trang lỗi mặc định `[TBD]`. **Success:** `[N/A]`. **Read-only:** `[N/A]`.

### F. Interaction & Responsive
- Đổi phần: cập nhật `#phan-{n}` (thay thế, không thêm lịch sử), cuộn lên đầu, focus tiêu đề phần, đưa nút phần hiện tại vào giữa dãy.
- Không có phím mũi tên hay vuốt.
- Dưới 640 px dòng "Phần i / n" lên hàng riêng; chữ nút "Tiếp" dài bị cắt "…".

---

## 6. `SCR-06` — Chọn cấp luyện tập

### A. Screen Info
- Full Page · `STRICT` · ROLE-02 · FR-39.
- **Vào:** SCR-05 "Luyện tập", SCR-07 (✕, "Chọn cấp khác"). **Ra:** SCR-07, SCR-05.
- **Primary Action:** chọn một thẻ cấp. **Above-the-fold:** 1. các cấp; 2. số câu; 3. trạng thái, XP.

### B. Layout
- "← Về bài học" → Mầm, tiêu đề, mô tả → danh sách thẻ → ghi chú đồng bộ.

### C. UI Components
| ID | Thành phần | Vị trí | Label | Nguồn | Ràng buộc | Điều kiện & lỗi |
|---|---|---|---|---|---|---|
| CMP-06-01 | Quay về | Đầu | "← Về bài học" | Display | — | Luôn |
| CMP-06-02 | Tiêu đề | Đầu | "Chọn cấp luyện tập" / "{tên bài}. Đạt khi đúng hết các câu của cấp." | Display | — | Luôn |
| CMP-06-03 | Thẻ cấp | Giữa | 1–3 sao; "Dễ"/"Vừa"/"Khó"; "{n} câu"; "○ Chưa làm" / "✗ Chưa đạt" / "✓ Đạt" | System | Cấp không có câu thì ẩn | Tên đọc gộp đủ thông tin |
| CMP-06-04 | XP | Trong thẻ | "tối đa +{n} XP" | System | — | Ẩn khi đã đạt, XP = 0 hoặc chưa biết |
| CMP-06-05 | Nhắc đăng nhập | Cuối | "Đăng nhập để giữ tiến độ trên mọi thiết bị." | System | — | Khi không có phiên |
| CMP-06-06 | Chờ đồng bộ | Cuối | "Đã lưu trên máy, sẽ đồng bộ khi có mạng" | System | `role="status"` | Còn kết quả chờ gửi |

### D. Sample Data
Bài "Danh từ đếm được và không đếm được":
| Cấp | Số câu | Trạng thái | XP mặc định |
|---|---|---|---|
| Dễ | 28 | Đạt | (ẩn) |
| Vừa | 34 | Chưa đạt | tối đa +20 XP |
| Khó | 12 | Chưa làm | tối đa +30 XP |

### E. UI States
- **Loading:** khung chờ mỗi cấp ("Đang tải các cấp"). **Empty:** bài không có câu thì chuyển về SCR-05. **Error:** "Chưa tải được bài này. Kiểm tra mạng rồi thử lại." + "Thử lại", "Về lộ trình". Không có bài: "Không tìm thấy bài này." + "Về lộ trình".

### F. Interaction & Responsive
- Phím mũi tên chuyển giữa thẻ (vòng tròn), Home/End; Enter mở. Tab vẫn đi qua từng thẻ.
- Không khoá cấp: chọn cấp nào cũng được. Bố cục theo `practice.css`.

---

## 7. `SCR-07` — Làm bài, kết quả

### A. Screen Info
- Full Page · `STRICT` · ROLE-02 · FR-30 đến 39a, BR-01, 102, 103.
- **Vào:** SCR-06. Cấp lạ hoặc rỗng chuyển về SCR-06. **Ra:** SCR-06 (✕), cấp khác, SCR-05 của bài tiếp, SCR-04.
- **Primary Action:** "Bắt đầu" → "Kiểm tra" → "Câu tiếp".
- **Above-the-fold:** 1. câu hỏi; 2. đồng hồ; 3. tiến độ phần.

### B. Layout
Bốn trạng thái, mỗi trạng thái một khối:
1. **Giới thiệu phần:** ✕, Mầm, "Phần {i}/{n}", tên, hướng dẫn, 3 nhãn, "Bắt đầu".
2. **Câu hỏi:** ✕ + thanh tiến độ → vị trí → đồng hồ → Mầm + bong bóng đề → vùng trả lời → nút (hoặc khay phản hồi).
3. **Xong phần:** Mầm, tên phần, số câu đúng, "Sang phần tiếp" / "Xem kết quả".
4. **Kết quả:** ✕, điểm, câu sai, nút đi tiếp; dòng lưu ở dưới.

### C. UI Components
| ID | Thành phần | Vị trí | Label | Nguồn | Ràng buộc | Điều kiện & lỗi |
|---|---|---|---|---|---|---|
| CMP-07-01 | Đóng | Trên | ✕, tên "Thoát, chọn cấp khác" | Input | Thoát ngay, không hỏi | Luôn |
| CMP-07-02 | Giới thiệu phần | Giữa | Nhãn "{n} câu", "tối đa {s} giây mỗi câu" / "không giới hạn thời gian", "Đạt khi đúng hết"; nút "Bắt đầu" | System | Đồng hồ chưa chạy | Đầu mỗi phần và đầu lượt làm lại |
| CMP-07-03 | Tiến độ | Trên | "Phần {i}/{n} · Câu {k}/{m}" / "Làm lại câu sai · Câu {k}/{m}" | System | progressbar đỏ sau câu sai | — |
| CMP-07-04 | Đồng hồ | Trên câu | "{s}s"; ≤ 5 giây "⚠ Sắp hết giờ!" | System | choice, tap 20; fill 30; fix, order 45; translate 90; open không | Đọc "Còn 10 giây", "Còn 5 giây" |
| CMP-07-05 | Đề | Bong bóng | Hướng dẫn phần + đề (tap, fix không có đề riêng) | Display | — | — |
| CMP-07-06 | `choice` | Trả lời | Nhóm radio "Chọn một đáp án" | Input | Một lựa chọn | — |
| CMP-07-07 | `fill` | Trả lời | "Gõ đáp án của bạn" | Input | Không tự viết hoa, không kiểm chính tả | — |
| CMP-07-08 | `tap` | Trả lời | Nhóm "Chạm vào một từ" | Input | Một từ | — |
| CMP-07-09 | `fix` | Trả lời | "Chạm vào từ sai, rồi gõ từ đúng." (từ thừa: "Chạm vào từ sai."), ô "Gõ từ đúng", "Gợi ý" | Input | Cần chọn từ (và gõ, nếu không phải bỏ từ) | "Gợi ý: …" khi có |
| CMP-07-10 | `order` | Trả lời | "Chạm các từ bên dưới để ghép câu", "Xóa hết" | Input | Bấm từ đã chọn để bỏ; không kéo thả | — |
| CMP-07-11 | `translate`, `open` | Trả lời | "Gõ câu tiếng Anh" / "Gõ câu trả lời của bạn", "Gợi ý" (translate) | Input | textarea 3 dòng | — |
| CMP-07-12 | Loại không hỗ trợ | Trả lời | "Dạng bài này chưa được hỗ trợ. Bạn có thể bỏ qua câu này." + "Bỏ qua" | System | — | — |
| CMP-07-13 | Kiểm tra | Đáy | "Kiểm tra" | Input | Khoá khi chưa đủ câu trả lời | — |
| CMP-07-14 | Khay phản hồi | Đáy | "✓ Đúng rồi, giỏi quá!" / "⏰ Hết giờ rồi!" (MSG-05) / "✗ Chưa đúng" / "Bạn tự đánh giá: đúng ý"; "Bạn trả lời: …", "Đáp án đúng:" (translate: "Câu mẫu:"), giải thích | System | `role="status"`; ô trả lời bị khoá | `open`: "Đã nộp. Câu này không chấm điểm.", "Tiêu chí: …", "Bài mẫu: …" |
| CMP-07-15 | Tự đánh giá | Trong khay | "Câu của bạn có đúng ý với câu mẫu không?" "Đúng ý" / "Chưa đúng ý" | Input | Phải chọn mới đi tiếp | Chỉ translate chấm sai, chưa hết giờ |
| CMP-07-16 | Đi tiếp | Trong khay | "Câu tiếp" / "Xong phần này" / "Xem kết quả" / "Mình đã đối chiếu" (open) | Input | — | — |
| CMP-07-17 | Xong phần | Giữa | "Bạn đúng {r}/{t} câu" / "Đã xong phần này."; "Sang phần tiếp" / "Xem kết quả" | System | — | — |
| CMP-07-18 | Tổng kết | Kết quả | "Cấp {…} · Kết quả"; "Bài hoàn thành!" / "Gần được rồi!"; "✓ Đạt" / "✗ Chưa đạt (cần đúng hết)"; ô "XP", "ĐÚNG", "ĐIỂM"; "Điểm: {n}%" / "Bạn đã làm xong."; "Hết giờ: {n} câu" | System | Pháo giấy khi đạt lượt đầy đủ | Lượt làm lại: "Kết quả làm lại câu sai", "Điểm lần đầu vẫn giữ nguyên: …" |
| CMP-07-19 | Dòng XP | Kết quả | "Nhận thêm {n} điểm XP" / "Bạn đã nhận XP của cấp này rồi" / "Đang tính XP..." / "XP sẽ cập nhật khi đồng bộ" | System | — | Chỉ lượt đầy đủ và đạt |
| CMP-07-20 | Câu sai | Kết quả | "Câu sai ({n})" / "✓ Bạn không sai câu nào." | System | Đề, trả lời, đáp án, giải thích, "Hết giờ" | — |
| CMP-07-21 | Nút sau kết quả | Đáy | "Sang bài tiếp theo →", "Về Lộ trình", "Làm lại câu sai", "Khó hơn: cấp {…}", "Dễ hơn: cấp {…}", "Ôn lại cấp này", "Chọn cấp khác"; nhóm "Làm cấp khác", "Sang bài tiếp theo"; "Làm lại câu sai chỉ để ôn, không làm cấp này đạt." | Input | Đạt: nút chính là bài tiếp; chưa đạt: làm lại câu sai | "Khó hơn" chỉ sau khi đạt |
| CMP-07-22 | Trạng thái lưu | Dưới cùng | "Đang lưu..." / "Đã lưu kết quả." / "Đã lưu trên máy. Đăng nhập để giữ tiến độ trên mọi thiết bị." / "Đã lưu trên máy, sẽ đồng bộ khi có mạng" / "Chưa lưu được kết quả. Hãy giữ trang này mở rồi thử lại." + "Thử gửi lại" | System | Không chặn đọc kết quả | Tương ứng MSG-06, chữ khác |

### D. Sample Data (bài "Danh từ đếm được và không đếm được")
| Loại | Đề | Đáp án | Ghi chú |
|---|---|---|---|
| choice | **apple** | Đếm được | "Đếm được: one apple, two apples." |
| fill | Lan goes to the market every Saturday. She always buys two ___ of rice. (hai cân) | kilos, kilograms, kg… | đề dài |
| fix | I did all my homeworks before dinner. | homeworks → homework | "homework không đếm được, không thêm -s." |
| open | IELTS Speaking Part 1: What do you usually have for breakfast? … | Không chấm | Mẫu: "I usually have a bowl of noodles and a cup of coffee. …" |
| translate | Tôi cần một lời khuyên về việc học tiếng Anh, nhưng tôi không có nhiều thời gian. | Câu mẫu | Giá trị biên: hết giờ, để trống → "(hết giờ)" |

### E. UI States
- **Default:** giới thiệu phần 1. **Empty:** "Bài này chưa có câu hỏi nào." + "Về lộ trình". **Error:** "Chưa tải được bài này. Kiểm tra mạng rồi thử lại."; "Không tìm thấy bài này."; lỗi lưu ở CMP-07-22. **Success:** kết quả. **Read-only:** sau "Kiểm tra".
- Tải lại hoặc thoát giữa chừng làm mất câu đang làm (không lưu nháp).

### F. Interaction & Responsive
- Focus tự chuyển: sau "Kiểm tra" tới khay phản hồi; sau "Câu tiếp" tới câu mới; đầu phần tới phần giới thiệu.
- **Enter không kiểm tra câu trả lời** ở ô gõ (`fill`, `fix` không nằm trong form, không có xử lý phím); phải Tab tới "Kiểm tra". `choice` dùng mũi tên trong nhóm radio.
- Không tắt hay kéo dài được đồng hồ.
- Âm thanh: đúng, sai, hết giờ, combo, kết thúc (theo Cài đặt).
- Từ 768 px: cột giữa rộng tối đa 680 px; nhỏ hơn: đầy ngang.

---

## 8. `SCR-08` — Của tôi

### A. Screen Info
- Full Page · `STRICT` · ROLE-02 · FR-48, 47.
- **Vào:** menu "Của tôi". **Ra:** SCR-05/13, SCR-09, 10, 11, 23, 02, `/admin`, `/welcome`.
- **Primary Action:** "Học tiếp". **Above-the-fold:** 1. tài khoản; 2. học tiếp; 3. XP, chuỗi, bài xong.

### B. Layout
- Một cột tối đa 640 px: hồ sơ → thẻ học tiếp → 3 ô số → "Tuần này" → "Học tập" → "Cài đặt" → "Đăng xuất".

### C. UI Components
| ID | Thành phần | Label | Nguồn | Ràng buộc | Điều kiện & lỗi |
|---|---|---|---|---|---|
| CMP-08-01 | Hồ sơ | Chữ cái đầu, tên, email | System | Xuống dòng khi dài | Chưa có người dùng: tiêu đề "Của tôi" |
| CMP-08-02 | Nhắc khách | "Bạn đang học với tư cách khách: tiến độ lưu trên máy này. Đăng nhập (góc trên) để lưu và đồng bộ." | System | — | Khi nguồn là máy; header không có nút đăng nhập |
| CMP-08-03 | Thẻ học tiếp | Như CMP-03-03 đến 05 | System | — | — |
| CMP-08-04 | Ô số | "{n} XP" "Điểm"; "{n} ngày" "Chuỗi học"; "{x}/{y}" "Bài đã xong" | System | "–" khi chưa biết | Bài tính theo lộ trình Ngữ pháp |
| CMP-08-05 | Tuần này | 7 chấm | System | — | Chỉ khi biết ngày làm |
| CMP-08-06 | Nhóm "Học tập" | "Theo trình độ" ("A1 · 3/16"), "Lịch sử làm bài" ("{n} lần"), "XP theo cấp" ("{n} XP") | Display | Cả dòng là liên kết | Giá trị ẩn khi chưa biết |
| CMP-08-07 | Nhóm "Cài đặt" | "Âm thanh và hiệu ứng" ("Bật"/"Tắt"), "Chính sách quyền riêng tư", "Quản trị" | Display | — | "Quản trị" theo quyền |
| CMP-08-08 | Đăng xuất | "Đăng xuất" | Input | Xem mục 0 | Khi có người dùng |

### D. Sample Data
| Trường | Giá trị |
|---|---|
| Tên, email | Nguyễn Thị Lan, lan.nguyen@example.com |
| Ô số | 60 XP; 3 ngày; 3/40 |
| Dòng | "A1 · 3/16"; "12 lần"; "Bật" |
| Rỗng | 0 XP; 0 ngày; 0/40 |

### E. UI States
- **Loading:** khung "Đang tải..." ở thẻ học tiếp; ô số "–". **Error:** "Không tải được tiến độ." + "Thử lại". **Empty:** số 0. **Read-only:** `[N/A]`.

### F. Interaction & Responsive
- Tab theo thứ tự khối. Ba ô luôn 3 cột; dưới 360 px thu chữ và lề.
- Điện thoại: đây là lối vào duy nhất tới Cài đặt, Quản trị, Đăng xuất. Desktop: "Đăng xuất" có ở cả header.

---

## 9. `SCR-09` — XP theo cấp

### A. Screen Info
- Full Page · `STRICT` · ROLE-02 · FR-48, 40. Vào từ SCR-08; ra: mũi tên "Quay lại Của tôi".
- **Primary Action:** không. **Above-the-fold:** XP từng cấp.

### C. UI Components
| ID | Thành phần | Label | Điều kiện |
|---|---|---|---|
| CMP-09-01 | Đầu trang | nút "Quay lại Của tôi", "XP theo cấp" | Luôn |
| CMP-09-02 | Danh sách | "Dễ {n} XP", "Vừa {n} XP", "Khó {n} XP", "Game {n} XP" | Dòng Game khi > 0 |
| CMP-09-03 | Rỗng | "Chưa có điểm XP theo cấp. Làm một bài để bắt đầu." | Mọi số 0; không có nút |

### E. UI States
- **Loading:** "Đang tải điểm XP". **Error:** "Không tải được tiến độ." + "Thử lại". **Empty:** CMP-09-03. Mẫu: Dễ 30, Vừa 20, Khó 0, Game 15. XP từ khoá từ vựng nằm ở mục nào: `[TBD]` (màn không có dòng riêng).

---

## 10. `SCR-10` — Theo trình độ

### A. Screen Info
- Full Page · `STRICT` · ROLE-02 · FR-03, 48. Vào từ SCR-08; ra SCR-08. Không có hành động chính.
- Chỉ tính lộ trình **Ngữ pháp**.

### C. UI Components
| ID | Thành phần | Label | Điều kiện |
|---|---|---|---|
| CMP-10-01 | Đầu trang | "Quay lại Của tôi", "Theo trình độ" | Luôn |
| CMP-10-02 | Danh sách | "Tiến độ theo trình độ"; "A1 · Căn bản" "3/16 bài hoàn thành" + thanh | Dòng không bấm được |
| CMP-10-03 | Trình độ rỗng | "Đang soạn" (MSG-03) | Tổng = 0, không có thanh |

### E. UI States
- **Loading:** "Đang tải tiến độ". **Error:** "Không tải được tiến độ." + "Thử lại" (thiếu lộ trình thì tải lại trang).

---

## 11. `SCR-11` — Lịch sử làm bài

### A. Screen Info
- Full Page · `STRICT` · ROLE-02 · FR-48. Vào từ SCR-08; ra SCR-08, SCR-05.
- Tối đa 20 lần gần nhất, mới nhất trước. Chỉ bài ngữ pháp.

### C. UI Components
| ID | Thành phần | Label | Điều kiện |
|---|---|---|---|
| CMP-11-01 | Đầu trang | "Quay lại Của tôi", "Lịch sử làm bài" | Luôn |
| CMP-11-02 | Dòng | Tên bài; "Cấp Vừa · hôm nay, 08:05" / "hôm qua, 20:15" / "03/12, 20:15"; "Đạt"/"Chưa đạt"; "{n}%" | Đạt khi điểm ≥ 100 |
| CMP-11-03 | XP | "+{n} XP" (đọc "Nhận thêm {n} điểm XP") | n > 0 |
| CMP-11-04 | Bài ngoài lộ trình Ngữ pháp | "Bài đã làm" | Không bấm được |
| CMP-11-05 | Rỗng | "Bạn chưa làm bài nào. Bắt đầu với bài đầu tiên." + "Bắt đầu" | Chưa có lần làm |

### E. UI States
- **Loading:** "Đang tải lịch sử làm bài". **Error:** "Không tải được tiến độ." + "Thử lại". **Empty:** CMP-11-05.
- Cấp chỉ có câu `open` được lưu điểm 0 nên hiện "Chưa đạt 0%" dù đã đạt.

---

## 12. `SCR-12` — Đường học bộ thẻ

### A. Screen Info
- Full Page · `STRICT` · ROLE-02 · FR-90, 91, 92.
- **Vào:** SCR-04 tab CEFR, SCR-13. **Ra:** `/roadmap?track=cefr`, SCR-13.
- **Primary Action:** "Học thẻ · {n} thẻ". **Above-the-fold:** 1. tên bộ; 2. tiến độ; 3. bài đang học.

### B. Layout
- Thanh đầu (quay lại, tên bộ) → tóm tắt bộ → đường các bài. Từ 860 px: cột phải dính (tối đa 400 px) hiện bảng bài. Nhỏ hơn: bảng trượt từ đáy.

### C. UI Components
| ID | Thành phần | Label | Nguồn | Ràng buộc | Điều kiện & lỗi |
|---|---|---|---|---|---|
| CMP-12-01 | Thanh đầu | "Về lộ trình", tên bộ | Display | — | — |
| CMP-12-02 | Tóm tắt | Huy hiệu cấp, "TỪ VỰNG CEFR", "{m} thẻ", "{k} bài", thanh "Tiến độ bộ từ" | System | — | — |
| CMP-12-03 | Nốt bài | "Bài {n}", chủ đề, "{m} thẻ", sao "{s}/4"; đọc "Đã xong"/"Đang học"/"Đã mở"/"Chưa mở" | System | Mở bài 1 và bài sau bài đã xem hết thẻ | Nốt khoá không bấm, không nhận focus |
| CMP-12-04 | Bảng bài | "Bài {n} · {chủ đề}", tên bộ, sao | System | Xem CMP-13-02 đến 06 | — |
| CMP-12-05 | Đóng bảng | "Đóng bảng" (tay nắm) | Input | Chỉ < 860 px | Escape, chạm nền cũng đóng |
| CMP-12-06 | Nhắc đăng nhập | "Đăng nhập để lưu tiến độ và nhận XP." | System | — | Hết phiên |
| CMP-12-07 | Lỗi tiến độ | "Không tải được tiến độ." + "Thử lại" | System | `role="alert"` | — |

### D. Sample Data
| Bộ | Bài | Thẻ | Trạng thái |
|---|---|---|---|
| Từ vựng cơ bản A1 (92 bài, 1.092 thẻ) | Bài 1 Chào hỏi | 12 | Đã xong, 2/4 |
| | Bài 2 Con người | 12 | Đang học |
| | Bài 3 Con người | 12 | Chưa mở |
| | Bài 11 Cơ thể, sức khoẻ | 4 (ít nhất) | Chưa mở |
| | Bài 74 Từ chức năng và từ thông dụng (tên dài) | 12 | Chưa mở |

### E. UI States
- **Loading:** "Đang tải…", mọi nốt khoá. **Error:** CMP-12-07 (nốt theo tiến độ rỗng: chỉ bài 1 mở); không có bộ: 404 mặc định; lỗi API: trang lỗi mặc định `[TBD]`. **Empty:** bộ không có bài `[TBD]`.

### F. Interaction & Responsive
- Cuộn tới bài đang học khi tải xong.
- Bảng đáy là hộp thoại modal: focus vào bảng, Tab quay vòng trong bảng, Escape đóng và trả focus về nốt.
- Dưới 860 px header chung bị ẩn trên mọi trang `/course/*` (`site-header-focus`), gồm cả SCR-13.

---

## 13. `SCR-13` — Học thẻ và bài tập

### A. Screen Info
- Full Page · `STRICT` · ROLE-02 · FR-91.
- **Vào:** SCR-12, SCR-03/08. Tham số `?mode=cards|quiz`, `&dir=reverse`. **Ra:** `/course/[deckId]`.
- **Primary Action:** "Lật thẻ" → "Hoàn tất bài" → "Bắt đầu bài tập".
- **Above-the-fold:** 1. mặt thẻ hoặc câu hỏi; 2. tiến độ; 3. nút chính.

### B. Layout
Một màn nhiều chế độ: bảng bài → thẻ → hoàn thành → chọn độ khó → bài tập → kết quả → xem lại.

### C. UI Components
| ID | Thành phần | Label | Nguồn | Ràng buộc | Điều kiện & lỗi |
|---|---|---|---|---|---|
| CMP-13-01 | Thanh đầu | "Về đường học" / "Thoát bài" / "Thoát bài tập", "{bộ} · Bài {n}" | Display | Thoát không hỏi | — |
| CMP-13-02 | Học thẻ | "Học thẻ" "{0\|1}/1"; nút "Học thẻ · {m} thẻ" | Input | — | — |
| CMP-13-03 | Bài tập | "Bài tập" "{k}/3" hoặc ổ khoá; "Xem hết thẻ để mở Bài tập" | System | Khoá đến khi xem hết thẻ | — |
| CMP-13-04 | Sắp có | "Nghe viết", "Luyện nói", "Sắp có" | Display | Không bấm | — |
| CMP-13-05 | Hướng học | "Từ → Nghĩa" / "Nghĩa → Từ" | Input | Mặc định Từ → Nghĩa | Chỉ áp dụng cho thẻ |
| CMP-13-06 | Sao | "{s}/4" | System | 1 cho thẻ, 1 mỗi độ khó đạt | — |
| CMP-13-07 | Thẻ | "{i} / {m}"; từ, "/{ipa}/" hoặc nghĩa; mặt sau thêm từ loại, ghi chú, ví dụ | Display | Bấm thẻ để lật | — |
| CMP-13-08 | Loa | "Nghe từ {word}" | Input | Giọng máy của trình duyệt | Ẩn ở mặt chỉ có nghĩa |
| CMP-13-09 | Hướng dẫn | "?" → "Bấm vào thẻ hoặc nút Lật thẻ để xem nghĩa. Lật hết các thẻ để hoàn tất bài." | Input | — | — |
| CMP-13-10 | Điều khiển thẻ | "Đã mở {x}/{m} thẻ", "Lật thẻ", "Trước", "Sau", "Hoàn tất bài" | Input | "Trước"/"Sau" khoá ở hai đầu | "Hoàn tất bài" khi đã mở hết |
| CMP-13-11 | Hoàn thành | "Hoàn thành bài học", "+{n} XP" "XP nhận được", "Luyện tập", "Về lộ trình", "Xem lại thẻ" | System | "Về lộ trình" khoá khi đang lưu | "Về lộ trình" thực ra về đường học bộ thẻ |
| CMP-13-12 | Trạng thái lưu | "Đang lưu…" / "Đã lưu. Phần này đã nhận XP trước đó." / "Đăng nhập để lưu tiến độ và nhận XP." / "Bài này vừa được cập nhật nên chưa lưu được." + "Tải lại trang" / "Chưa lưu được." + "Thử lại" | System | `role="status"` | — |
| CMP-13-13 | Chọn độ khó | "Chọn độ khó": "Dễ", "Vừa", "Khó" (sao "đã đạt"); "Bắt đầu bài tập" | Input | Mặc định Dễ | — |
| CMP-13-14 | Câu hỏi | "“{word}” có nghĩa là “{nghĩa}”. Đúng hay sai?"; "“{word}” nghĩa là gì?"; "Từ nào có nghĩa “{nghĩa}”?"; "Viết từ tiếng Anh có nghĩa “{nghĩa}” (/{ipa}/)" | System | "{cấp} · {i}/{n}", thanh "Tiến độ bài tập"; không giới hạn giờ | — |
| CMP-13-15 | Trả lời | Nút A–D hoặc "Đúng"/"Sai"; ô "Câu trả lời" (≤ 80 ký tự) + "Kiểm tra" | Input | Bấm lựa chọn là chấm ngay | — |
| CMP-13-16 | Phản hồi | "Đúng rồi!" / "Chưa đúng. Đáp án: {…}", "Tiếp" | System | — | — |
| CMP-13-17 | Kết quả | "Hoàn thành bài tập" / "Chưa đạt, thử lại nhé"; "{p}%" "{r}/{t} câu đúng"; "Đạt từ 80%"; "Về lộ trình", "Làm lại bài", "Xem lại bài làm" | System | Đạt từ **80%** | "+{n} XP" khi đạt lần đầu |
| CMP-13-18 | Xem lại | "Xem lại bài làm", "Về kết quả"; mỗi câu "Đúng"/"Sai", "Bạn chọn: … · Đáp án: …" | System | — | — |
| CMP-13-19 | Bài chưa mở | "Bài này chưa mở" / "Học hết thẻ của bài trước đã." / "Về đường học" | System | — | Mở thẳng URL bài khoá |

### D. Sample Data
| Từ | Từ loại | IPA | Nghĩa |
|---|---|---|---|
| hello | Thán từ | həˈloʊ | xin chào |
| goodbye | Thán từ | ˌɡʊdˈbaɪ | tạm biệt |
| thank you | Cụm từ | ˈθæŋk ju | cảm ơn |

Ví dụ của "hello": "Hello, I am Lan." / "Xin chào, tôi là Lan." Ghi chú: "Dùng để chào khi gặp ai đó hoặc khi nghe điện thoại. …"

### E. UI States
- **Loading:** "Đang tải…". **Error:** "Không tải được tiến độ." + "Thử lại" (không khoá bài khi lỗi); bài không tồn tại: 404 mặc định. **Success:** CMP-13-11, 17. **Hết phiên:** vẫn học và mở bài tập trong lượt đó, không lưu. **Empty:** bài không có thẻ: màn trống `[TBD]`.
- Thoát giữa chừng: mất số thẻ đã mở và câu đã trả lời.

### F. Interaction & Responsive
- Bấm thẻ (trừ nút loa, trừ khi đang bôi chữ) hoặc "Lật thẻ". Không có vuốt, không có phím mũi tên.
- Mặt thẻ ẩn bị `inert`; vùng đọc "Mặt trước:/Mặt sau:" đọc từ tiếng Anh đúng giọng.
- Gõ từ: Enter gửi. Sau khi chọn đáp án các nút bị khoá và focus không tự chuyển sang "Tiếp".
- Một cột ở mọi bề rộng (`course-page`).

---

## 14. `SCR-22` — Bảng IPA

### A. Screen Info
- Full Page · `STRICT` · ROLE-02 · FR-120, 122.
- **Vào:** SCR-03, SCR-04. **Ra:** header hoặc menu (không có nút quay lại).
- **Primary Action:** bấm một âm. **Above-the-fold:** 1. lưới âm; 2. âm đang chọn; 3. hình miệng.

### B. Layout
- Tiêu đề "Bảng IPA" + mô tả → lưới 3 nhóm | bảng chi tiết. Từ 800 px hai cột, bảng chi tiết dính; nhỏ hơn: xếp dọc.

### C. UI Components
| ID | Thành phần | Label | Nguồn | Ràng buộc | Điều kiện |
|---|---|---|---|---|---|
| CMP-22-01 | Mô tả | "41 âm của giọng Mỹ. Bấm một âm để nghe và xem lưỡi, môi, luồng hơi chuyển động. Tiếng do máy đọc; một số âm có kèm một nguyên âm ngắn để nghe được. Nghe thêm từ ví dụ để chắc." | Display | — | — |
| CMP-22-02 | Nhóm âm | "Nguyên âm đơn", "Nguyên âm đôi", "Phụ âm"; "Ô nền xanh là âm hữu thanh (dây thanh rung), ô nền trắng là âm vô thanh." | Display | — | — |
| CMP-22-03 | Ô âm | Ký hiệu + từ ví dụ | Input | `aria-pressed` | Âm đầu chọn sẵn, không tự phát |
| CMP-22-04 | Tên âm | "/{ký hiệu}/ {loại}" | System | `aria-live` | — |
| CMP-22-05 | Hình cắt miệng | Đọc "Hình cắt miệng khi đọc âm {…}" | Display | SVG | — |
| CMP-22-06 | Nghe và xem | "▶ Nghe và xem" | Input | — | — |
| CMP-22-07 | Tốc độ | "0.5x", "0.75x", "1x", "1.5x", "2x" (nhóm "Tốc độ") | Input | Mặc định 1x, không lưu | — |
| CMP-22-08 | Thanh "Tiến trình" | — | System | — | — |
| CMP-22-09 | Các bước, mẹo | Danh sách đánh số, mẹo | Display | — | — |
| CMP-22-10 | Từ ví dụ | "🔊 {từ}" | Input | Tệp ghi sẵn; lỗi thì giọng máy | — |

### D. Sample Data
| Âm | Loại | Từ ví dụ | Mẹo |
|---|---|---|---|
| iː | Nguyên âm dài | see, green, teacher | "Giống “i” trong tiếng Việt nhưng căng hơn và dài hơn. …" |
| ɪ | Nguyên âm ngắn | sit, ship, big | "Nằm giữa “i” và “ê”. …" |
| æ | Nguyên âm ngắn | cat, apple, man | "Ở giữa “a” và “e”. …" |

### E. UI States
- **Loading, Empty:** `[N/A]` (dữ liệu đóng trong app). **Error:** tệp âm của một âm lỗi hoặc bị chặn thì im lặng, hình vẫn chạy, không báo.

### F. Interaction & Responsive
- Dưới 800 px, chọn âm thì cuộn tới bảng chi tiết; không có nút trở lại lưới.
- Tab qua 41 ô; Enter/Space chọn. Không có phím mũi tên trong lưới.
- Giảm chuyển động (Cài đặt hoặc thiết bị): hình đứng ở khẩu hình chính. Bấm nghe vẫn phát dù tắt hiệu ứng âm thanh (khi đó âm lượng 100%).

---

## 15. `SCR-23` — Cài đặt

### A. Screen Info
- Full Page · `STRICT` · ROLE-02 · FR-80, 81, 82.
- **Vào:** bánh răng ở header, SCR-08. **Ra:** SCR-02, SCR-24, `/welcome` (đăng xuất).
- **Primary Action:** bật/tắt. **Above-the-fold:** âm thanh; âm lượng; chuyển động.

### B. Layout
- "Cài đặt" → "Âm thanh và hiệu ứng" → 2 liên kết → "Tài khoản".

### C. UI Components
| ID | Thành phần | Label | Nguồn | Ràng buộc | Điều kiện |
|---|---|---|---|---|---|
| CMP-23-01 | Công tắc âm | "Hiệu ứng âm thanh" / "Phát âm khi trả lời đúng, sai, hết giờ và hoàn thành bài." | Input | `role="switch"`, mặc định bật | — |
| CMP-23-02 | Âm lượng | "Âm lượng" "{n}%" | Input | 0–100, bước 5, mặc định 80 | Khoá khi tắt âm |
| CMP-23-03 | Nghe thử | "Nghe thử"; 'Phát thử âm "đúng" ở mức âm lượng hiện tại' → 'Đã phát thử âm "đúng" ở mức {n}%' | Input | Khoá khi tắt âm | — |
| CMP-23-04 | Rung | "Rung" / "Rung nhẹ khi ghép đúng hoặc sai trong game Lật thẻ." | Input | switch | Chỉ thiết bị rung được |
| CMP-23-05 | Chuyển động | "Hiệu ứng chuyển động" / "Pháo giấy, Mầm nhảy và thanh tiến độ. Tắt nếu bạn thấy chóng mặt." (+ " Đang theo cài đặt của thiết bị.") | Input | Mặc định theo thiết bị | Đã đổi thì không có nút quay về "theo thiết bị" |
| CMP-23-06 | Liên kết | "Chính sách quyền riêng tư", "Nguồn dữ liệu" | Display | — | — |
| CMP-23-07 | Tài khoản | Tên, email, "Đăng xuất" | System | — | Khi có người dùng |

### D. Sample Data
| Âm | Âm lượng | Rung | Chuyển động |
|---|---|---|---|
| Bật | 80% | Bật/ẩn theo máy | Theo thiết bị |
| Tắt | 0% (biên) | Tắt | Tắt |

### E. UI States
- Áp dụng ngay, lưu trên máy (`ielts-settings-v1`), không gắn tài khoản; không có nút Lưu. **Error:** dữ liệu hỏng hoặc bị chặn lưu thì dùng mặc định, không báo. **Loading, Empty:** `[N/A]`.

### F. Interaction & Responsive
- Space/Enter đổi công tắc; mũi tên đổi âm lượng.
- Một cột. Điện thoại không có menu đáy và không có nút quay lại trên trang này.

---

## 16. `SCR-24` — Nguồn dữ liệu

### A. Screen Info
- Full Page · `STRICT` · **công khai** (`PUBLIC_PATHS`) · FR-94.
- **Vào:** SCR-23. **Ra:** liên kết ngoài (mở tab mới), logo. Không có nút quay lại; header tối giản cả khi đã đăng nhập.

### C. UI Components
| ID | Thành phần | Label | Điều kiện |
|---|---|---|---|
| CMP-24-01 | Mở đầu | "Nguồn dữ liệu"; "Khoá từ vựng dùng các nguồn mở dưới đây. Nghĩa tiếng Việt, ghi chú và các câu ví dụ còn lại do AI soạn và được người quản trị duyệt trước khi đăng." | Luôn |
| CMP-24-02 | Mỗi nguồn | "CEFR-J Wordlist 1.6", "ipa-dict (tiếng Anh Mỹ)", "Tatoeba": liên kết, cách dùng, "Giấy phép: …" | Luôn |
| CMP-24-03 | Giấy phép gốc | "Nguyên văn giấy phép" (mở/đóng) | ipa-dict |
| CMP-24-04 | Người viết | "Người viết câu trên Tatoeba"; "{tác giả} ({n} câu)" → "#{id}" | Khi có danh sách |

### E. UI States
- Nội dung tĩnh; Loading, Empty, Error: `[N/A]`.
