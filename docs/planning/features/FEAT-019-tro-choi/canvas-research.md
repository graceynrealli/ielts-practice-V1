# Phương án canvas: react-konva (web) + Skia v2 (mobile)

Trạng thái: **đề xuất, chờ grace chốt**. grace thấy phương án này "nghe có vẻ ổn" (2026-12-23) và yêu cầu nghiên cứu kỹ. Chưa sửa code sản phẩm.
Bối cảnh và các phương án khác: [engine-research.md](engine-research.md). Game áp dụng: bong bóng và từ rơi.

## 1. Kết luận
1. **Khả thi** về phiên bản trên cả web và mobile.
2. **Chỉ nên vẽ hiệu ứng trên canvas** (bong bóng, hạt). Chữ và vùng chạm để ở DOM (web) và `View`/`Pressable` (mobile) đặt chồng lên.
3. Số đo web cho thấy vài trăm hạt là đủ mượt nếu **hạ `pixelRatio` của lớp hiệu ứng xuống 1**.
4. Trên iPhone, Skia đạt khoảng 121 FPS ở mọi mức tới 1000 hạt (mục 3.1). **Chưa đo trên Android**, nhất là máy yếu: đây là rủi ro lớn nhất còn lại.

## 2. Thiết kế

```
packages/shared   luật chơi thuần: lịch xuất hiện (createRng), vị trí theo thời gian,
                  chấm lượt chạm, sinh tham số hạt
apps/web          lớp DOM: nút bong bóng + chữ   |  lớp canvas react-konva: hiệu ứng
apps/mobile       lớp View: Pressable + chữ      |  lớp Canvas Skia v2: hiệu ứng
```

Vì sao tách chữ khỏi canvas:
- Bàn phím và trình đọc màn hình dùng được ngay, không phải dựng lớp nút ẩn.
- Không phải tự dò điểm chạm trên Skia (Skia không có sự kiện chạm cho từng hình).
- Không phải nạp font riêng cho Skia để vẽ chữ tiếng Việt.
- Canvas hỏng hoặc bị tắt (giảm chuyển động) thì game vẫn chơi được.

Hạt chỉ để trang trí nên sinh và vẽ ở client, không ảnh hưởng kết quả ván.

### Web
- `"use client"`; Konva 10 chạy với Next.js không cần cấu hình canvas thêm (theo README react-konva).
- Tải lười component game để trang khác không gánh khoảng 105 KB gzip.
- Vẽ mọi hạt trong **một** `Shape` với `sceneFunc`, không tạo mỗi hạt một node; cập nhật bằng ref và `requestAnimationFrame`, **không** qua React state.
- Lớp hiệu ứng `listening={false}`; đặt `Konva.pixelRatio = 1`; giữ 1 đến 2 lớp.

### Mobile
- Cài bằng `npx expo install @shopify/react-native-skia react-native-reanimated react-native-worklets`, để lấy đúng bản Expo 58: **Skia 2.14.0, Reanimated 4.7.1, worklets 0.13.0**.
  - Đừng cài bản mới nhất bằng `pnpm add`: Reanimated 4.8.1 đòi worklets 0.14.
  - Đừng nhầm với gói `react-native-skia` (v3): cần Android API 26+ và Vulkan.
- Hạt: component `Atlas` + `useRSXformBuffer`, tính trên UI thread bằng worklet.
- Expo Go đi kèm Skia v2 nên vẫn thử được bằng Expo Go.
- Jest cần thêm `testEnvironment` và `setupFilesAfterEnv` của Skia trong `apps/mobile/jest.config.js`; phải kiểm là không làm vỡ test hiện có.

## 3. Số đo web
Bản thử: 12 bong bóng có chữ, thêm N hạt, khung 390x700, mật độ điểm ảnh 2, react-konva 19.3.2, Chrome headless.

**Giới hạn:** máy dev 12 nhân, GPU giả lập bằng phần mềm (SwiftShader), "máy yếu" là làm chậm CPU 4 và 6 lần. Số này để **so sánh các cách làm**, không phải số của điện thoại thật.

| Cấu hình (FPS) | CPU thường | chậm 4 lần | chậm 6 lần |
|---|---|---|---|
| Chỉ bong bóng | 60 | 60 | 60 |
| 200 hạt, một `Shape` | 60 | 60 | 46 |
| 200 hạt, mỗi hạt một node | 60 | 60 | 42 |
| 200 hạt, một `Shape`, `pixelRatio = 1` | 60 | 60 | **60** |
| 1000 hạt, một `Shape` | 60 | 33 | 20 |
| 1000 hạt, mỗi hạt một node | 60 | 29 | 20 |

Suy ra: giữ khoảng **200 hạt trở xuống**, `pixelRatio = 1`. Ở bản thử, bong bóng vẽ trên canvas; theo thiết kế mục 2 thì chúng có thể là DOM, chưa đo riêng cấu hình đó.

## 3.1 Số đo trên iPhone (grace đo, 2026-12-23)
Bản thử: 12 bong bóng `Pressable` rơi bằng Reanimated, hạt nổ vẽ bằng Skia `Atlas`; Expo Go SDK 58, JS kiểu phát hành (`--no-dev --minify`). Đời máy iPhone chưa ghi.

| Số hạt | FPS (UI thread) | Khung chậm nhất |
|---|---|---|
| 100 | khoảng 121 | 9 ms |
| 200 | khoảng 121 | 9 ms |
| 500 | khoảng 121 | 9 ms |
| 1000 | khoảng 121 | 9 ms |

Màn 120 Hz có khung 8,3 ms, nên số này nghĩa là không rớt khung trên máy đã thử. FPS đo bằng `useFrameCallback` trên UI thread, không đo riêng thời gian GPU.

## 4. Chi phí
| Hạng mục | Web | Android | iOS |
|---|---|---|---|
| react-konva + konva | khoảng 105 KB gzip (tự đo) | không | không |
| Skia v2 (theo tài liệu Skia) | không | khoảng +4 MB tải về | khoảng +6 MB |
| Reanimated + worklets | không | chưa đo | chưa đo |

- Mã vẽ viết **hai lần**; luật chơi một lần.
- Skia và Reanimated có mã native: phải build lại app, không đưa được qua cập nhật JS.

## 5. Một điểm grace nên biết
Nếu canvas chỉ vẽ hiệu ứng thì trên web **react-konva không còn cần thiết lắm**: canvas 2D thuần vẽ được hạt và vòng nổ, thêm 0 KB.

| Cách | Được | Mất |
|---|---|---|
| react-konva (như đã nghiêng) | Viết kiểu React, sẵn hình, tween, sự kiện nếu sau này vẽ cả vật thể lên canvas | Khoảng 105 KB |
| Canvas 2D thuần | Không thêm phụ thuộc | Tự viết vòng vẽ và co theo màn hình |

Đề xuất: **canvas 2D thuần** cho web nếu chỉ làm hiệu ứng; chọn react-konva nếu muốn vẽ cả nhân vật, vật thể kéo thả trên canvas.

## 6. Kế hoạch thử trước khi làm thật
1. Bản thử mobile (iPhone đã đạt, mục 3.1): chạy tiếp 12 bong bóng `Pressable` + 200 hạt Skia `Atlas`, **bản release**, trên một máy Android tầm trung hoặc yếu. Đạt khi giữ từ khoảng 50 FPS lúc nổ **[Giả định]**.
2. Đo dung lượng AAB trước và sau.
3. Không đạt thì lùi về chỉ Reanimated với ít hạt (dưới 100 vật thể).
4. Đạt thì ghi ADR (thêm phụ thuộc native) rồi mới lên `tasks.md`.

## 7. Chưa kiểm
- Skia mới chạy ở bản thử riêng trên Expo Go (iOS), **chưa đưa vào app này**, chưa build native, chưa chạy trên Android.
- Chưa đo trên trình duyệt điện thoại, nhất là Safari trên iOS.
- Tương thích phiên bản mới dựa vào `peerDependencies` và danh sách của Expo 58.

## Nguồn
- Skia v2: [cài đặt](https://wcandillon.github.io/react-native-skia/v2/docs/getting-started/installation/), [dung lượng](https://wcandillon.github.io/react-native-skia/v2/docs/getting-started/bundle-size/), [Atlas](https://wcandillon.github.io/react-native-skia/v2/docs/shapes/atlas/)
- [Konva: mẹo hiệu năng](https://konvajs.org/docs/performance/All_Performance_Tips.html)
- Phiên bản: `npm view`, `expo/bundledNativeModules.json`.
