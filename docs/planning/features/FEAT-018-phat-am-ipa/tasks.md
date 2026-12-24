# FEAT-018: việc cần làm

Chưa làm việc nào cho đến khi grace chốt [spec.md](spec.md) (Q4 đến Q6; Q1 đến Q3 đã chốt). Hợp đồng: [api-contract.yaml](api-contract.yaml) (bản nháp, chốt khi bắt đầu thực thi).

| Mã | Nơi làm | Nhánh | Việc | Phụ thuộc | AC |
|---|---|---|---|---|---|
| T018-0 | grace + content | không | Tạo 10 từ mẫu với 2 đến 3 giọng, grace nghe và chọn giọng, xác nhận điều khoản nhà cung cấp | Q1, Q2 | |
| T018-1 | packages/shared (backend) | `feature/feat-018-t1-schema` | Khối `pronunciation`, trường `audio` cho `choice`/`tap`, tập ký tự IPA hợp lệ, test hồi quy mọi bài cũ | không | AC1, AC2 |
| T018-2 | scripts (backend) | `feature/feat-018-t2-audio-script` | Script tạo mp3 từ danh sách từ bằng Piper TTS giọng Mỹ chạy tại chỗ (không cần khóa API; thay cho Google TTS, grace đã nghe 10 từ mẫu và đồng ý), `CREDITS.md`, test đối chiếu `audio` trong bài với file có thật | T018-0 | AC5, AC8, AC9 |
| T018-3 | apps/web (frontend) | `feature/feat-018-t3-web-audio` | Hiện khối `pronunciation`, nút loa, phát âm có dự phòng Web Speech, tôn trọng cài đặt | T018-1 | AC3, AC6 |
| T018-4a | apps/web (frontend) | `feature/feat-018-t4a-ipa-mouth` | Mẫu hình miệng SVG cho 4 âm (iː, θ, p, aɪ), phát lại và tốc độ; grace xem và duyệt | không | AC12 |
| T018-4b | content | `content/feat-018-t4b-ipa-data` | Dữ liệu 41 âm: ví dụ, bước đặt miệng, mẹo, cặp dễ nhầm, thông số khẩu hình | T018-4a | AC11, AC13 |
| T018-4c | scripts (backend) | `feature/feat-018-t4c-ipa-sounds` | Tạo tiếng cho từ ví dụ và âm đơn lẻ, người nghe duyệt, ghi `CREDITS.md` | T018-4b | AC11 |
| T018-4 | apps/web (frontend) | `feature/feat-018-t4-ipa-chart` | Trang `/phat-am` theo mục 12 và mục "Phát âm" ở Lộ trình | T018-4a, T018-4b, T018-4c | AC10 đến AC14 |
| T018-4m | apps/mobile (frontend) | `feature/feat-018-t4m-ipa-mobile` | Màn bảng IPA trên app: `react-native-svg`, `expo-audio`, bảng require file tiếng, dùng dữ liệu và hình học từ shared | T018-4 | AC10 đến AC12, AC14 |
| T018-5 | content | `content/feat-018-t5-lessons-1` | 3 đến 4 bài đầu (âm khó với người Việt, âm cuối) | T018-1, T018-2 | AC7 |
| T018-6 | apps/mobile (frontend) | `feature/feat-018-t6-mobile` | Mobile hiểu khối mới, phát bằng expo-audio, dự phòng expo-speech; phát hành trước khi bài dùng khối mới vào DB | T018-1 | AC3 |
| T018-7 | apps/web admin (frontend) | `feature/feat-018-t7-admin-editor` | Mẫu soạn khối `pronunciation`, kiểm ký hiệu IPA khi lưu | T018-1 | AC1 |
| T018-8 | content | `content/feat-018-t8-lessons-2` | 6 đến 10 bài còn lại, bài tập nghe | T018-5, T018-6 | AC7 |
| T018-9 | (bỏ) | không | Đã bỏ: không làm tab/lộ trình riêng, dùng menu trang chủ (T018-4) | | |
| T018-10 | reviewer | kèm PR | Đối chiếu phiên âm với từ điển, nghe từng file, kiểm giấy phép | mọi PR nội dung | AC7, AC8 |

## Thứ tự
T018-0 -> (T018-1, T018-2 song song) -> T018-3; T018-4a -> T018-4b -> T018-4c -> T018-4; T018-5 sau T018-1 và T018-2; T018-6 và T018-7 sau T018-1; T018-8 cuối.
