# Nghiên cứu engine cho game arcade (từ rơi, bắn bong bóng, nối từ)

Trạng thái: **đề xuất, chờ grace chốt mục 8**. Chỉ là nghiên cứu, chưa sửa code sản phẩm.
Bối cảnh: 3 game từ vựng hiện có (lật thẻ, ghép chữ, tìm từ, FEAT-019) đã chạy trên web bằng React thuần. grace muốn thêm game kiểu arcade, tham khảo [parroto.app/vi/games](https://parroto.app/vi/games), và về sau chạy cả trên mobile (Expo). Tài liệu này trả lời: **dùng engine nào, hay không cần engine?**

Quy ước nhãn: **[Đã kiểm]** là số liệu lấy từ npm hoặc trang Parroto ngày 2026-12-23. **[Giả định]** là nhận định của người soạn, chưa đo trên máy thật.

## 1. Kết luận ngắn
1. **Chưa cần engine game.** Cả ba game mục tiêu (từ rơi, bong bóng, nối từ) chỉ có vài chục đối tượng trên màn hình, di chuyển theo đường thẳng, không có va chạm vật lý. Đây là việc của DOM và animation, không phải của engine.
2. **Tách logic game khỏi phần vẽ.** Viết lõi game bằng TypeScript thuần trong `packages/shared` (hàm `step(state, dt, input) -> state`, bộ sinh số ngẫu nhiên có seed). Web vẽ bằng DOM + `transform`, mobile vẽ bằng Reanimated. Cùng một lõi, hai bộ vẽ. Cách này giống `packages/shared/src/games.ts` đang dùng.
3. **Có đường lui khi cần canvas**: PixiJS 8 cho web, `@shopify/react-native-skia` cho mobile. Chỉ chuyển khi đo thấy giật (tiêu chí ở mục 6). Vì lõi game độc lập, đổi bộ vẽ không phải viết lại luật chơi.
4. **Không dùng**: Phaser, Unity, Godot, react-native-game-engine, Matter.js (lý do ở mục 4).
5. **Điểm khó thật sự không phải engine mà là bàn phím**: game gõ chữ (Luyện Gõ, Mưa Từ) trên điện thoại cần ô nhập thật để bật bàn phím ảo. Canvas không làm được việc này, DOM thì được (mục 5).

## 2. Các game arcade của Parroto và độ nặng kỹ thuật
Trang `parroto.app/vi/games` [Đã kiểm] liệt kê 11 game từ vựng. Gom theo kiểu điều khiển:

| Game (Parroto) | Cơ chế | Cần gì |
|---|---|---|
| Luyện Gõ | Từ tiếng Anh rơi, gõ đúng thì bắn hạ trước khi chạm đất | Ô nhập, danh sách đối tượng rơi |
| Mưa Từ Vựng | Nghĩa tiếng Việt rơi, gõ từ tiếng Anh | Như trên |
| Thiên Thạch Trắc Nghiệm | Chọn đáp án trước khi thiên thạch rơi | Nút bấm, một đối tượng rơi |
| Bắn Bong Bóng | Từ trôi lên thành bong bóng, chạm đúng bong bóng khớp nghĩa | Chạm, vài đối tượng trôi lên |
| Nối Từ | Chạm từ Anh với nghĩa, xoá hết bảng trước khi hết giờ | Lưới nút bấm, đồng hồ (gần giống Lật thẻ đã có) |
| Ong Chính Tả | Nghe rồi gõ lại từ | Audio, liên quan FEAT-018 |
| Ném Hoa Quả, Vẹt Bay Trên Mây, Xây Cầu | Có nhân vật, quái, làn đường, cầu | Hoạt hình nhân vật, nhiều tài nguyên đồ hoạ |
| Đấu Trường Từ Vựng | 1v1 thời gian thực | Máy chủ realtime (đã quyết không làm) |
| Đoán Từ | Wordle | Đã bỏ (grace thấy kém hấp dẫn) |

Ba nhóm đáng làm trước, theo thứ tự: **Nối Từ**, **Bắn Bong Bóng**, **Mưa Từ Vựng** (kèm Thiên Thạch). Nhóm có nhân vật và quái (Ném Hoa Quả, Vẹt Bay, Xây Cầu) là nhóm duy nhất có thể cần engine hoặc sprite sheet, và cần hoạ sĩ; đề nghị để sau.

## 3. Các lựa chọn đã xem xét
| Lựa chọn | Dùng cho | Điểm mạnh | Điểm yếu với dự án này |
|---|---|---|---|
| **DOM + CSS transform / Web Animations** (hiện tại) | Web | Không thêm thư viện, trùng quy tắc "chỉ animate transform và opacity" của FEAT-019, chữ có dấu tiếng Việt và bàn phím ảo hoạt động tự nhiên, dễ truy cập (đọc màn hình, phóng chữ) | Quá khoảng vài trăm phần tử chuyển động thì giật [Giả định] |
| **Motion** (framer-motion) `motion@15.0.3`, MIT, ~1,1 MB gói npm [Đã kiểm] | Web | Spring, layout animation cho chuyển cảnh | Không phải vòng lặp game; mỗi frame đẩy qua React nếu dùng sai |
| **PixiJS 8** `pixi.js@8.24.0`, `@pixi/react@9.0.1` (peer React >= 19), MIT [Đã kiểm] | Web | Renderer WebGL/WebGPU nhanh, hạt (particles), sprite sheet; chỉ là renderer nên không áp luật engine lên mình | Chữ trong canvas phải tự xử lý (font, dấu tiếng Việt, độ nét retina); không có bàn phím ảo; hỗ trợ đọc màn hình kém; chỉ chạy web, không dùng cho RN |
| **Phaser** `phaser@4.3.0`, MIT, gói npm rất lớn (~120 MB giải nén, chủ yếu tài liệu và nguồn; bundle trình duyệt vẫn nặng hơn nhiều so với nhu cầu) [Đã kiểm, bundle cần đo] | Web | Đủ bộ: scene, vật lý, input, tween, âm thanh | Quá nặng cho vài game chữ; có vòng đời scene riêng, kéo ngược với React; không chạy trong React Native; nhập chữ vẫn không có bàn phím ảo |
| **Kaplay** `kaplay@3001.0.19`, MIT, ~4 MB npm [Đã kiểm] | Web | Nhẹ, API gọn, hợp game nhỏ | Vẫn là canvas (cùng vấn đề chữ và bàn phím); cộng đồng nhỏ; không có RN |
| **Matter.js** `matter-js@0.20.0` [Đã kiểm] | Web | Vật lý 2D | Không có va chạm vật lý nào trong 3 game mục tiêu |
| **Reanimated 4** `react-native-reanimated@4.8.1` + `react-native-worklets` [Đã kiểm] | Mobile | Chạy trên luồng UI, 60 fps cho chuyển động đơn giản; đã nằm trong kế hoạch mobile của FEAT-019 | Cần thêm vào `apps/mobile` (hiện chưa có trong `package.json`); dùng sai (đẩy mỗi frame qua JS) sẽ giật |
| **`@shopify/react-native-skia` 2.14.0** (peer: RN >= 0.78, Reanimated >= 4) [Đã kiểm] | Mobile, cũng chạy web | Vẽ canvas GPU trong RN, hạt, shader; một API cho cả mobile và web | Dùng khi Reanimated + View không đủ; thêm ~10 MB npm và code native, build EAS lâu hơn [Giả định] |
| **`react-native-game-engine`** `1.2.0`, cập nhật lần cuối 2022-06 [Đã kiểm] | Mobile | Vòng lặp entity-system đơn giản | Bỏ hoang bốn năm, chưa chắc chạy với RN 0.88 (New Architecture) |
| **Unity, Godot** | Cả hai | Engine đầy đủ | Xuất web là bản WASM nặng, tách rời React, không nhúng gọn vào Next.js và Expo, không chia sẻ UI, đăng nhập, XP; không phù hợp một đội một người |

## 4. Vì sao không chọn Phaser và các engine canvas
1. **Chữ là nội dung chính.** Mọi game ở đây là chữ có dấu tiếng Việt và từ tiếng Anh. DOM vẽ chữ, phóng to, đọc màn hình và chọn font hệ thống tốt hơn canvas. Canvas phải dựng lại bitmap font hoặc text texture, dễ mờ hoặc mất dấu.
2. **Bàn phím ảo.** Game gõ chữ cần một `<input>` thật. Trên điện thoại, canvas không gọi được bàn phím. Với engine canvas vẫn phải chồng một `<input>` ẩn lên trên, nên lợi ích của engine mất đi một nửa.
3. **Hai nền tảng, một lõi.** Phaser và Pixi chỉ chạy web. Mobile (Expo) vẫn phải có bộ vẽ riêng. Nếu chọn engine web thì logic game sẽ dính vào engine và phải viết hai lần.
4. **Quy mô nhỏ.** Vài chục đối tượng, không vật lý, không map tile. Engine là công cụ quá khổ.
5. **Phù hợp bộ nhớ dự án**: giao diện game đã chốt là DOM + CSS neo-brutal, chỉ animate `transform` và `opacity`, tôn trọng `prefers-reduced-motion`.

## 5. Kiến trúc đề xuất

```
packages/shared/src/arcade/          (TypeScript thuần, không import React hay DOM)
  rng.ts           bộ sinh số ngẫu nhiên có seed (để test và phát lại)
  falling.ts       step() cho Mưa Từ / Luyện Gõ / Thiên Thạch
  bubbles.ts       step() cho Bắn Bong Bóng
  scoring.ts       tính điểm, combo, mạng; hàm thuần
  *.test.ts        vitest: cùng seed + cùng input => cùng kết quả

apps/web/components/games/arcade/    bộ vẽ DOM
  use-game-loop.ts requestAnimationFrame, dt cố định (ví dụ 1/60 s), dừng khi tab ẩn
  <FallingWords/>  mỗi từ là một <div> có style transform; vị trí ghi qua ref, KHÔNG setState mỗi frame
apps/mobile/...                      bộ vẽ Reanimated (useFrameCallback + shared value), cùng lõi
```

Nguyên tắc:
1. **Vòng lặp cố định bước thời gian** (fixed timestep) để game chạy cùng tốc độ ở máy 60 Hz và 120 Hz; chỉ nội suy khi vẽ.
2. **Không đẩy vị trí từng frame qua trạng thái React.** Giữ vị trí trong ref hoặc shared value; chỉ `setState` khi có sự kiện (đúng, sai, hết mạng, kết thúc ván).
3. **Chỉ animate `transform` và `opacity`**, thêm `will-change: transform` cho đối tượng đang chuyển động, tôn trọng `prefers-reduced-motion` (chế độ giảm chuyển động: từ rơi chậm hơn hoặc dùng game dạng lượt).
4. **Nhập chữ**: một `<input>` thật (ẩn bằng CSS nhưng vẫn focus được), `autoCapitalize="off"`, `autoCorrect="off"`, `spellCheck={false}`; ghi nhận bằng sự kiện `input`, không dùng `keydown` (bàn phím ảo Android hay trả `Unidentified`). Có chế độ **chạm** thay cho gõ (chọn trong khay chữ như Ghép chữ) cho người gõ chậm; hợp với đối tượng người học trình độ thấp.
5. **Cùng mô hình ván chơi như game hiện tại**: máy chủ chọn từ (`/games/rounds`), client chạy ván, nộp kết quả (`/complete`). Điểm do client tính nên **không dùng cho bảng xếp hạng** (đã quyết hoãn); XP vẫn bị chặn bởi trần 20 XP/ngày và kiểm tra ván quá nhanh.
6. **Âm thanh**: dùng chung cơ chế âm thanh của FEAT-015/018; âm bắn trúng, sai, hết giờ là tệp ngắn.

## 6. Khi nào chuyển sang canvas (Pixi hoặc Skia)
Làm một bản thử (spike) Bắn Bong Bóng bằng DOM trước, đo trên **điện thoại Android cấu hình thấp** (loại người học Việt hay dùng) và trình duyệt di động:
- Chuyển sang canvas nếu **không giữ được ~50 fps** với 15 đối tượng cộng hiệu ứng nổ, hoặc nếu grace muốn **hạt (pháo hoa, mưa kim tuyến) dày** hay nhân vật hoạt hình nhiều khung.
- Khi chuyển: web dùng PixiJS qua `@pixi/react`, mobile dùng Skia. Lõi `packages/shared/src/arcade` giữ nguyên; chỉ viết lại bộ vẽ. Phần nhập chữ vẫn là `<input>` DOM chồng lên canvas.
- Lottie hoặc Rive là lựa chọn phụ cho **nhân vật hoạt hình** (vẹt, quái) thay vì dựng bằng engine; chưa đánh giá kỹ, nếu cần thì mở nghiên cứu riêng.

## 7. Kế hoạch theo giai đoạn (đề xuất, chưa phải tasks.md)
| Giai đoạn | Việc | Ghi chú |
|---|---|---|
| A0 | Spike đo hiệu năng: 15 bong bóng DOM trên Android thấp cấu hình | Quyết định có cần canvas không |
| A1 | Lõi `arcade/` (RNG, step, scoring) kèm test | Không phụ thuộc web hay mobile |
| A2 | **Nối Từ** (web) | Nhanh nhất, gần Lật thẻ; kiểm tra đồng hồ và XP |
| A3 | **Bắn Bong Bóng** (web) | Nhóm "chạm", chưa cần bàn phím |
| A4 | **Mưa Từ Vựng** và **Thiên Thạch** (web) | Có ô nhập và chế độ chạm |
| A5 | Bộ vẽ mobile (Reanimated) | Sau khi web ổn định; cần thêm Reanimated vào `apps/mobile` |
| Sau | Nhân vật (Ném Hoa Quả, Vẹt Bay), Ong Chính Tả | Cần hoạ sĩ, audio (FEAT-018) |

Mỗi giai đoạn một nhánh một PR, `reviewer` chạy trước PR, theo quy trình `CLAUDE.md`. Nếu chốt hướng này thì cần lập `FEAT-0xx` mới (spec, hợp đồng API nếu thêm loại ván, tasks) trước khi viết code; hợp đồng `/games/rounds` hiện tại cần mở rộng thêm loại game mới.

## 8. Điểm cần grace chốt
1. **Q-A1**: Đồng ý hướng "không engine, lõi chung + DOM/Reanimated, canvas khi đo thấy cần"? (khuyến nghị: có)
2. **Q-A2**: Thứ tự game: Nối Từ, Bắn Bong Bóng, Mưa Từ Vựng, hay thứ tự khác?
3. **Q-A3**: Game gõ chữ có cần chế độ chạm thay gõ cho người mới? (khuyến nghị: có, vì người học trình độ thấp)
4. **Q-A4**: Có muốn nhân vật hoạt hình (vẹt, quái) không? Nếu có cần hoạ sĩ hoặc bộ hình có giấy phép rõ ràng; khi đó đánh giá thêm Rive hoặc Lottie.
5. **Q-A5**: Điểm game arcade vẫn chỉ cộng XP nhỏ có trần (như game hiện tại), không bảng xếp hạng. Giữ nguyên?

## 9. Hạn chế của tài liệu này
- Số liệu phiên bản và kích thước gói lấy từ npm ngày 2026-12-23; **kích thước bundle thực tế khi build chưa đo**.
- Chưa chạy thử bất kỳ engine nào; mọi nhận định về hiệu năng là **[Giả định]** cho tới khi làm spike A0.
- Chưa kiểm tra Reanimated 4, Skia 2 với Expo 58 và RN 0.88 trên máy thật (mobile chưa từng chạy trên thiết bị, xem ghi chú trong `docs/project-knowledge`).
- Mô tả game Parroto lấy từ trang liệt kê, chưa chơi từng game.
