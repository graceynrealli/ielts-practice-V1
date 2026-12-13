# FEAT-015: Giống Duolingo hơn (cổng đăng nhập, âm thanh, cài đặt)

Trạng thái: **bản nháp chờ grace duyệt**. Chưa sửa code sản phẩm. Research: [research-duolingo.md](research-duolingo.md). Việc: [tasks.md](tasks.md).

Yêu cầu của grace (2026-12-13): phần điểm, streak và giữ chân (logic tính điểm, tích điểm) nằm ở [diem-xp-streak.md](diem-xp-streak.md).
1. Phải đăng nhập mới thấy màn Home (Lộ trình). Chưa đăng nhập chỉ thấy màn chờ.
2. Có hiệu ứng âm thanh, có menu cấu hình để bật/tắt.
3. Giống Duolingo nhất có thể.

## 1. Hiện trạng và khác biệt

| Mục | Duolingo | Web hiện tại | Mobile hiện tại | Khác biệt |
|---|---|---|---|---|
| Vào app khi chưa đăng nhập | Màn welcome (Bắt đầu / Tôi đã có tài khoản), học thử một bài rồi mới yêu cầu tạo hồ sơ | `/` chuyển thẳng sang `/roadmap` (`apps/web/app/page.tsx`); khách xem và học được mọi thứ, nút Google nằm ở header (`components/auth-menu.tsx`) | `app/index.tsx` chuyển thẳng vào tab Lộ trình; khách học được | **Lớn.** Chưa có màn welcome, chưa có cổng |
| Chặn Home | Cần tài khoản (sau bài thử) | Không chặn. Không có `middleware`/`proxy`. Cookie phiên đặt `path=/api` (`lib/bff.ts:47`) nên trang Next **không đọc được** cookie ở tầng middleware | Không chặn | Cần cổng ở web (đổi path cookie hoặc kiểm tra phía client) và mobile |
| Dữ liệu khách | Khách học thử rồi tạo hồ sơ, tiến độ được giữ | Có đầy đủ: lưu cục bộ, gộp khi đăng nhập (FEAT-005 `merge-guest`, `local-store`, `sync-queue`) | Tương tự | Nếu bỏ khách, khối mã này thành thừa (xem Q1) |
| Home dạng đường đi | Con đường dọc các nút tròn, bài hiện tại nhấp nháy | Web: danh sách thẻ theo cấp (`roadmap-view.tsx`, `lesson-row.tsx`). Mobile: đã có `path-node.tsx`, `path-layout.ts` (dạng đường) | Đã có | Web chưa là đường đi; mobile gần giống. Ngoài phạm vi bản này (xem mục 5) |
| Âm thanh | Âm cho đúng, sai, combo, hoàn thành, streak, mở app | **Không có** âm thanh nào (không có `Audio`, không có file âm) | Không có (`expo-audio` chưa cài) | **Lớn.** Phải làm từ đầu |
| Cài đặt | Bánh răng: hiệu ứng âm thanh, hoạt ảnh, nghe, nói, động viên, nhắc học | Không có trang cài đặt; header chỉ có tên và nút Đăng xuất. Có tôn trọng `prefers-reduced-motion` trong CSS | Hook `use-reduce-motion.ts`, không có màn cài đặt | **Lớn.** Phải làm từ đầu |
| Streak | Ngọn lửa trên thanh trên, màn tăng streak toàn màn hình, freeze | Có số streak ở header (`header-stats.tsx`), chưa có màn tăng streak | Có số streak ở header | Thiếu màn tăng streak và freeze |
| XP | Hiện ở tổng kết, quyết định league | Có XP thật (FEAT-014), chip ở header, dòng XP ở kết quả | Có | Gần đủ; thiếu hiệu ứng "đếm lên" |
| Tim | 5 tim, mất tim khi sai | Không có. Bài **đạt khi đúng 100%** (`packages/shared/src/practice.ts:94`), có đếm ngược theo câu | Tương tự | Không cần nếu giữ luật 100% (xem Q5) |
| Ăn mừng | Pháo giấy, linh vật, lời khen ngẫu nhiên | Có `confetti.tsx`, `mascot.tsx`, panel đúng/sai | Có | Gần đủ |
| Onboarding sau đăng ký | Mục tiêu hằng ngày, trình độ | Chưa có (FEAT-012 kiểm tra đầu vào ở giai đoạn 3) | Chưa có | Chưa làm trong bản này |
| Đăng nhập | Email, Google, Apple, Facebook | Chỉ Google (web đã hoạt động ở production, grace xác nhận 2026-12-13) | Google (chưa thử trên máy thật) | Đủ cho bản này |

## 2. Quyết định đề xuất (grace duyệt hoặc đổi)

**Q1. Khách có được học thử không?**
- **A (đề xuất cho giai đoạn 1): chặn hẳn.** Chưa đăng nhập chỉ thấy màn welcome (mascot, tên app, một nút "Đăng nhập với Google"). Khớp đúng câu của grace. Đơn giản, làm nhanh.
- B: giống Duolingo thật, cho học thử **một** bài rồi hiện "Tạo hồ sơ để lưu tiến độ". Giữ được khối mã khách đã có. Làm sau A nếu grace muốn.
- Hệ quả của A: `local-store`/`merge-guest` trên web không còn đường vào; **không xóa** trong bản này (rủi ro thấp, dễ hoàn nguyên), dọn ở một PR riêng sau khi grace chọn A hoặc B hẳn.
- Hệ quả khác của A: **không đăng nhập được thì không dùng được app.** Production hiện đăng nhập Google chạy; trên máy cục bộ vẫn dùng đăng nhập thử (mock). Mobile cần Google client Android/iOS (grace chưa tạo), nên **mobile giữ chế độ khách cho đến khi có client** (xem Q2).

**Q2. Mobile có chặn cùng lúc không?** Đề xuất: làm web trước. Mobile chỉ bật cổng khi grace đã tạo Google client Android/iOS và thử đăng nhập được trên máy thật (đang là việc mở của grace). Làm sẵn màn welcome mobile nhưng giấu sau cờ cấu hình.

**Q3. Trang nào vẫn công khai?** Màn welcome (`/welcome`), `/privacy`, các route `/api/*`. Mọi trang khác (`/roadmap`, `/lessons/*`, `/me`, `/settings`) cần phiên. `/admin` giữ quyền riêng như hiện tại.

**Q4. Nguồn file âm thanh** (grace chọn):
- A (đề xuất): **bộ âm miễn phí giấy phép CC0** (ví dụ Kenney UI/Interface sounds, hoặc mục CC0 trên Freesound/Pixabay). Tôi chọn, ghi nguồn và giấy phép vào `CREDITS`, grace nghe thử trên bản preview rồi duyệt. Không tốn tiền, dùng thương mại được.
- B: tổng hợp bằng Web Audio API ngay trong code (không cần file). Nhẹ, không lo bản quyền, nhưng nghe "máy" hơn và mobile vẫn cần file riêng.
- C: thuê/tạo âm thanh riêng cho thương hiệu. Hay nhất nhưng tốn tiền và thời gian. Có thể thay file sau mà không đổi code (tên file cố định).
- **Không** dùng âm thanh của Duolingo (có bản quyền).
- Ghi chú: Tôi không kiểm được giấy phép từng file ở bước lập kế hoạch; sẽ kiểm khi chọn file ở T015-4.

**Q5. Tim?** Đề xuất **không làm** ở bản này. Bài đã có luật đạt 100% và đếm ngược; thêm tim dễ làm người học trình độ thấp nản (chính Duolingo bị chê vì tim). Nếu grace vẫn muốn, đề xuất bản nhẹ: 5 tim **chỉ trong một lượt luyện**, hết tim thì "Chưa đạt", không chờ hồi, không thu phí. Để giai đoạn 4.

**Q6. Âm thanh mặc định bật hay tắt?** Đề xuất bật (như Duolingo), không phát gì cho đến khi người dùng chạm lần đầu (trình duyệt chặn tự phát). Cài đặt lưu theo thiết bị trước; đồng bộ theo tài khoản là bước sau.

**Q7. Có thanh âm lượng không?** Đề xuất có một thanh âm lượng hiệu ứng (Duolingo không có, nhưng người dùng hay xin). Nếu muốn giống tuyệt đối, bỏ thanh âm lượng, chỉ giữ công tắc.

## 3. Thiết kế

### 3.1 Cổng đăng nhập (web)
- Trang mới `/welcome`: mascot, tên app, câu giới thiệu tiếng Việt, nút "Đăng nhập với Google" (dùng lại Google Identity Services ở `auth-menu.tsx`, tách phần nút ra thành component dùng chung), liên kết quyền riêng tư. Không có menu điều hướng, không có chip streak/XP.
- `/` chuyển tới `/roadmap` nếu có phiên, `/welcome` nếu không.
- Cổng phía máy chủ: đổi `COOKIE_PATH` từ `/api` sang `/` (vẫn `httpOnly`, `sameSite`, `secure` ở production) rồi thêm `apps/web/middleware.ts` kiểm **sự tồn tại** cookie refresh (`ielts_rt`) cho các route cần phiên; thiếu thì chuyển `/welcome`. Middleware không kiểm chữ ký token; dữ liệu thật vẫn do API kiểm quyền (cổng này là UX, không phải bảo mật). Cần ghi một dòng trong `docs/architecture.md`.
  - Phương án thay thế nếu không muốn đổi path cookie: cổng phía client (`AuthGate` gọi `fetchSession`, hiện khung chờ, rồi chuyển hướng). Nhược: nháy giao diện, nội dung được tải rồi mới ẩn. Đề xuất dùng middleware.
- Sau đăng nhập thành công: chuyển tới `/roadmap` (hiện chỉ làm tươi trang). Đăng xuất: chuyển về `/welcome`.
- Header khi chưa đăng nhập (chỉ trên các trang công khai): chỉ logo.
- API `GET /roadmap`, `GET /lessons/*` hiện công khai. Giữ nguyên ở bản này (cổng là UX). Nếu grace muốn không lộ nội dung cho người chưa đăng nhập, mở thêm việc API (ghi ở Q8).

**Q8 (nhỏ).** Có cần API cũng từ chối người chưa đăng nhập đọc bài không? Đề xuất không (nội dung không nhạy cảm, và đổi sẽ làm vỡ client cũ).

### 3.2 Cổng đăng nhập (mobile)
- Màn welcome mobile dùng chung chữ và mascot với web; `app/index.tsx` chuyển theo `session`. Làm sau cờ cấu hình (Q2).

### 3.3 Âm thanh
- **Một bảng sự kiện chung** trong `packages/shared` (`sound-events.ts`): tên sự kiện, tên file, quy tắc phát (thuần, có test). Web và mobile cùng dùng nên không lệch nhau.
- Sự kiện đề xuất (giữ ít để dễ nghe và dễ thay): `tap` (bấm nút chính), `select` (chọn đáp án/ghép từ), `correct`, `wrong`, `combo5`, `combo10` (đúng liên tiếp trong một lượt), `timeout` (hết giờ), `levelPass`, `levelFail`, `perfect` (đúng 100% không phải thử lại), `xp` (đếm XP ở màn kết quả), `streak` (màn tăng streak), `loginSuccess`.
- Điểm gắn vào code hiện có: `components/practice/practice-shell.tsx` (kiểm tra đáp án, hết giờ, kết quả), `result-view.tsx` (đạt/chưa, XP), `confetti.tsx` (cùng lúc với pháo giấy), nút chính (`btn`). Mobile: `components/practice/practice-shell.tsx`, `feedback-sheet.tsx`, `result-view.tsx`, `game-button.tsx`.
- Web: lớp mỏng `lib/sound.ts` dùng `HTMLAudioElement`/Web Audio, tải trước file nhỏ, mở khóa ở lần chạm đầu, tôn trọng cài đặt. Mobile: `expo-audio` (gói chính thức của Expo, thay `expo-av`; kiểm phiên bản khớp SDK khi code), `playsInSilentMode: false` để công tắc im lặng của iPhone có tác dụng.
- Âm đúng/sai phát **ngay khi bấm Kiểm tra**, trước khi panel trượt lên (giống Duolingo). Âm thanh và chuyển động là hai cài đặt riêng: bật "giảm chuyển động" không tắt âm.
- File: `.mp3` (web) và `.mp3`/`.m4a` (mobile), mỗi file dưới ~50 KB, tên cố định theo sự kiện để thay file không phải đổi code. Thư mục: `apps/web/public/sounds/`, `apps/mobile/assets/sounds/`, kèm `CREDITS.md`.

### 3.4 Cài đặt
- Web: trang `/settings` (liên kết bánh răng ở header và trong menu avatar); mobile: màn Cài đặt mở từ tab "Của tôi".
- Mục (giai đoạn 2): **Hiệu ứng âm thanh** (công tắc, mặc định bật), **Âm lượng** (Q7), **Hiệu ứng chuyển động** (bật/tắt, mặc định theo hệ thống `prefers-reduced-motion`), nút "Nghe thử" (phát `correct`), phần Tài khoản (Đăng xuất). Giai đoạn sau: Tự phát âm từ (khi có TTS), Nhắc học, Tin nhắn động viên, Giao diện sáng/tối.
- Lưu: web `localStorage` (khóa `ielts-settings-v1`), mobile `AsyncStorage`; có schema zod trong `packages/shared` và giá trị mặc định khi đọc lỗi. Chưa đồng bộ theo tài khoản (cần API; để sau, hợp đồng riêng).
- Truy cập: công tắc dùng `role="switch"` + `aria-checked`, điều hướng bàn phím, chữ tiếng Việt, mục tiêu chạm tối thiểu 44 px.

### 3.5 Ăn mừng và streak (giai đoạn 3)
- Màn tăng streak sau bài đầu tiên trong ngày: ngọn lửa lớn, số nhảy lên, hàng 7 ngày với dấu tích. Dữ liệu streak đã có (`Stats`, `streakLabel`); cần biết "bài này có làm tăng streak không" (so sánh streak trước/sau khi lưu).
- Lời khen ngẫu nhiên trên panel đúng, đếm XP nhảy lên ở kết quả.

## 4. Tiêu chí chấp nhận (giai đoạn 1 và 2)
- AC1. Chưa đăng nhập, mở `/`, `/roadmap`, `/lessons/<bài>`, `/me`, `/settings` đều dẫn tới `/welcome`; `/welcome` không hiện lộ trình, streak, XP.
- AC2. Đăng nhập Google thành công từ `/welcome` thì vào `/roadmap` không cần tải lại tay. Đăng xuất thì về `/welcome`.
- AC3. `/privacy` và `/welcome` mở được khi chưa đăng nhập; `/admin` giữ quyền như cũ.
- AC4. Phiên hết hạn giữa chừng (API trả 401) đưa về `/welcome` mà không mất kết quả đang chờ gửi.
- AC5. Có phát âm khi: trả lời đúng, sai, hết giờ, xong bài đạt/chưa đạt, combo 5 và 10, bài hoàn hảo; không phát khi tắt công tắc; không phát gì trước lần chạm đầu của người dùng.
- AC6. Công tắc Âm thanh trong `/settings` có hiệu lực **ngay** (không cần tải lại) và còn nguyên sau khi tải lại trang và khởi động lại app.
- AC7. Cài đặt hỏng hoặc thiếu trong bộ nhớ thì dùng mặc định, không báo lỗi.
- AC8. Điều khiển bằng bàn phím và trình đọc màn hình được; công tắc có nhãn tiếng Việt.
- AC9. Âm thanh không làm chậm ô trả lời: thời gian từ bấm Kiểm tra đến panel hiện không tăng quá 50 ms so với hiện tại (đo trên máy dev).
- AC10. Tệp âm thanh có ghi nguồn và giấy phép trong `CREDITS.md`; không có tệp lấy từ Duolingo.

## 5. Ngoài phạm vi (ghi để khỏi hiểu nhầm)
Phần điểm và streak đã có đề xuất riêng (diem-xp-streak.md). Chưa làm: League, nhiệm vụ, cửa hàng gems, kết bạn, Super, thông báo đẩy, đăng nhập Apple/Facebook/email, web Home dạng đường đi dọc (mobile đã có; làm riêng nếu grace muốn), kiểm tra đầu vào (FEAT-012).
