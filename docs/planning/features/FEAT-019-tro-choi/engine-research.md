# Nghiên cứu game engine cho game kiểu arcade (FEAT-019)

Trạng thái: **đề xuất, chờ grace chốt**. Chỉ nghiên cứu, chưa sửa code sản phẩm. Ngày tra cứu: 2026-12-23.
Nghiên cứu sâu phương án canvas: [canvas-research.md](canvas-research.md).
Phạm vi: hai game kiểu arcade đang cân nhắc, **từ rơi** và **bong bóng**, trên web (Next.js) và mobile (Expo). Ba game hiện có (Lật thẻ, Ghép chữ, Tìm từ) không cần engine.

## 1. Kết luận
**Không thêm game engine.** Viết luật chơi thành hàm thuần trong `packages/shared`, web vẽ bằng DOM + CSS/`requestAnimationFrame`, mobile vẽ bằng Reanimated.

Lý do:
1. Hai game này chỉ cần khoảng 5 đến 15 vật thể cùng lúc **[Giả định]**, chủ yếu là chữ, không cần vật lý hay sprite.
2. Không engine nào trong danh sách chạy được cả web lẫn React Native mà không phải bọc WebView hoặc thêm lớp native.
3. Chữ tiếng Việt, trợ năng (bàn phím, trình đọc màn hình) và giảm chuyển động làm trên DOM/View dễ hơn hẳn trên canvas.

## 2. Hiện trạng repo
- Web: Next 15, React 19, không có thư viện animation; game dùng CSS (`apps/web/components/games/games.css`).
- Mobile: Expo 58, React Native 0.88, New Architecture bật. **Chưa cài Reanimated**, chưa có Skia hay Gesture Handler. Spec FEAT-019 định dùng Reanimated cho mobile, nên đây là phụ thuộc mới phải thêm.
- `packages/shared/src/games.ts` đã có `createRng` (hạt giống), `shuffle`, `pickWords`: dùng lại được.

## 3. So sánh

Dung lượng là số **tự đo** bằng esbuild (bundle + minify + gzip -9), không phải số nhà phát triển công bố.

| Phương án | Phiên bản | JS gzip thêm vào web | Mobile (Expo) | Nhận xét |
|---|---|---|---|---|
| **Không engine** (DOM/CSS + Reanimated) | Reanimated 4.7.1 theo Expo 58 | 0 | Native, chỉ thêm Reanimated | **Đề xuất** |
| PixiJS (+ `@pixi/react` 9.0.1) | 8.24.0 | tối đa khoảng 172 KB | Qua DOM component (WebView) | Chỉ là bộ vẽ, vẫn tự viết luật chơi |
| Phaser | 4.3.0 | khoảng 427 KB | Qua DOM component | Engine đầy đủ, thừa so với nhu cầu |
| Excalibur | 1.0.1 | khoảng 171 KB | Qua DOM component | Cộng đồng nhỏ hơn Phaser |
| KAPLAY | 3001.0.19 | khoảng 69 KB | Qua DOM component | Nhẹ, nhưng API kiểu biến toàn cục khó ghép với React **[Đánh giá]** |
| matter-js | 0.20.0 | khoảng 27 KB | Chạy được (chỉ tính vật lý) | Hai game này không cần vật lý; bản mới nhất cập nhật từ 2024 |
| React Native Skia | v2 2.14.0 (Expo 58) | khoảng 2,9 MB wasm (CanvasKit) | Native | Chỉ đáng dùng trên mobile khi có rất nhiều vật thể |
| react-native-game-engine | 1.2.0 | không áp dụng | Native | Không cập nhật từ 2022, **loại** |

Tất cả engine web ở trên dùng giấy phép MIT, riêng Excalibur là BSD-2-Clause.

### Mobile: các điểm đã kiểm
- **DOM component** (chạy code web trong WebView): theo tài liệu Expo, JS trong đó khởi động chậm hơn Hermes, trao đổi với phần native chỉ qua JSON bất đồng bộ, và máy ở chế độ tiết kiệm pin thường bị bóp tốc độ khung hình.
- **Reanimated**: tài liệu khuyên không quá khoảng 100 vật thể chuyển động cùng lúc trên Android yếu, 500 trên iOS. Nhu cầu của ta thấp hơn nhiều.
- **Skia**: bản v3 (gói npm `react-native-skia`) yêu cầu Android API 26+ và Vulkan; máy không có Vulkan thì canvas trắng, và không chạy trong Expo Go. Người dùng của ta có thể dùng máy yếu, nên **nếu sau này cần Skia thì dùng v2** (`@shopify/react-native-skia`, đúng bản Expo 58 đi kèm).
- **PixiJS/Phaser chạy thẳng trên React Native**: không tìm thấy hỗ trợ chính thức. Chưa thử các cầu nối cộng đồng qua `expo-gl`.

## 3.1 Thư viện canvas (bổ sung theo câu hỏi của grace)

Thư viện canvas chỉ giúp **vẽ**; lịch xuất hiện, chạm, tính điểm vẫn tự viết. Dung lượng đo như mục 3, không tính React.

| Phương án | Phiên bản | JS gzip trên web | Mobile (Expo) | Nhận xét |
|---|---|---|---|---|
| Canvas 2D thuần (API của trình duyệt) | có sẵn | 0 | Không có; phải qua DOM component | Tự viết vòng vẽ, dò điểm chạm, co theo mật độ điểm ảnh |
| Konva (chỉ phần lõi + Circle, Text) | 10.14.0 | khoảng 38 KB | Qua DOM component | Có sẵn sự kiện chạm trên từng hình |
| react-konva | 19.3.2 | khoảng 105 KB | **Không hỗ trợ React Native** (README ghi rõ) | Viết kiểu React; gọn nhất nếu chỉ làm web |
| Two.js | 0.8.26 | khoảng 54 KB | Qua DOM component | Vẽ hình vector, yếu về chữ và tương tác **[Đánh giá]** |
| Fabric.js | 7.4.0 | khoảng 88 KB | Qua DOM component | Hợp trình chỉnh sửa hình hơn là game |
| Skia | xem mục 3 | khoảng 2,9 MB wasm | **Native** | Canvas duy nhất trong nhóm chạy native trên mobile và có bản web |
| react-native-canvas | 0.1.40 | không áp dụng | Bọc WebView | Cập nhật lần cuối 2024, không nên dùng |
| expo-2d-context | 0.0.4 | không áp dụng | Canvas 2D trên `expo-gl` | Bản 0.0.x, chưa thử, không nên dựa vào |

Đánh giá:
- **Không có thư viện canvas nhẹ nào dùng chung được cho web và mobile native.** Muốn một mã vẽ cho cả hai thì chỉ có Skia (web phải tải thêm khoảng 2,9 MB) hoặc chạy trong WebView.
- Canvas có lợi khi có nhiều vật thể hoặc hiệu ứng vẽ tự do. Với vài chục chữ và bong bóng thì DOM đủ.
- Cái giá của canvas: trình đọc màn hình và bàn phím không thấy vật thể bên trong, phải làm thêm lớp nút ẩn; chữ tiếng Việt phải đợi font tải xong mới vẽ.
- Nếu grace vẫn muốn canvas: web dùng **react-konva**, mobile dùng **Skia v2** hoặc Reanimated; chung luật chơi ở `packages/shared`, mã vẽ viết hai lần. react-konva yêu cầu `react ^19.3.0`; `node_modules` đang có 19.3, còn `apps/web` khai báo `^19.0.0`, nên nâng khai báo lên khi thêm.

## 4. Thiết kế đề xuất (khi làm)
1. `packages/shared`: hàm thuần sinh **lịch xuất hiện** từ hạt giống (từ nào, ra lúc nào, cột nào, rơi bao lâu) và chấm một lượt chạm. Test bằng hạt giống cố định.
2. Chuyển động rơi/bay là tuyến tính theo thời gian, nên **không cần vòng lặp vật lý**: mỗi vật một animation `transform` (CSS trên web, `withTiming` trên mobile). Chạm và hết giờ xử lý ở JS thread.
   - Nếu sau này dùng `useFrameCallback`, hàm shared gọi trong đó phải là worklet; tránh được thì tránh.
3. Bong bóng: làm kiểu **chạm để bắn vỡ**. Kiểu ngắm bắn nảy tường tốn hơn nhiều (cử chỉ, va chạm) và không giúp học từ thêm **[Đánh giá]**.
4. Trợ năng: mỗi vật là nút bấm được; giảm chuyển động thì chuyển sang chế độ đứng yên, có đồng hồ.
5. Tạm dừng khi ẩn tab hoặc app xuống nền.

Ngoài phạm vi tài liệu này: loại ván mới cho API (`GameKind`), kiểm tra kết quả và XP ở server.

## 5. Khi nào xét lại
Chỉ xét engine khi grace muốn thứ cần **một trong**: trên 100 vật thể, hiệu ứng hạt dày, nhân vật có sprite động, hoặc vật lý (kiểu game chạy, đánh quái). Lúc đó: web dùng PixiJS (vẽ) hoặc Phaser (cần cả cảnh, va chạm), mobile dùng Skia v2; và ghi thành ADR.

## 6. Chưa kiểm
- Chưa làm bản thử, **chưa đo khung hình trên điện thoại thật** (kể cả Android tầm trung).
- Chưa đo mức tăng dung lượng file cài khi thêm Reanimated hoặc Skia.
- Bước nên làm trước khi code cả game: thử "từ rơi" 15 vật trên một máy Android yếu bằng Reanimated.

## 7. Cần grace quyết
| Câu hỏi | Đề xuất |
|---|---|
| Có thêm engine không? | Không |
| Làm game nào trước? | Từ rơi (đơn giản nhất, dùng lại `pickWords`) |
| Bong bóng kiểu chạm hay ngắm bắn? | Chạm |

## Nguồn
- [Expo DOM components](https://docs.expo.dev/guides/dom-components/)
- [Reanimated: Performance](https://docs.swmansion.com/react-native-reanimated/docs/guides/performance/)
- [React Native Skia: cài đặt](https://wcandillon.github.io/react-native-skia/docs/getting-started/installation/), [web](https://wcandillon.github.io/react-native-skia/docs/getting-started/web/)
- Phiên bản và giấy phép: `npm view`; phiên bản đi kèm Expo: `expo/bundledNativeModules.json`.
