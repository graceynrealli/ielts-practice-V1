# Report 3: So sánh chéo

## Bảng so sánh (main; Bắn chữ theo luật shared và spec)
| | Lật thẻ | Ghép chữ | Tìm từ | Bắn chữ |
|---|---|---|---|---|
| Chơi được | web | web | web | chưa |
| Mobile | không | không | không | không |
| Từ mỗi ván | 6 | 3 | 5 | 50-80 |
| Độ dài từ | 3-12 | 4-8 | 3-7 | 3-8 |
| Cấp từ tối đa | +1 khi thiếu (lỗi GAP-14) | như trái | như trái | +1, lọc cứng |
| Đồng hồ / thua | không / không | không / không | không / không | 120s / 3 tim |
| Tạm dừng, xác nhận thoát | không | không | không | đặc tả |
| Gợi ý | không | không (FEAT-022 đã chốt, chưa làm) | không | "Đổi", đáp án khi trượt |
| Hiện nghĩa | có | có | **không** | có |
| Đáp án ở client | có (cả cặp) | **không** | có (danh sách từ) | có |
| Server chấm | `moves ≥ 6` | chấm chữ | từ trong đề | id trong lô |
| Chống nhanh | giờ client | giờ client | giờ client | giờ server |
| XP | 1-6 theo lượt | 1/từ (3) | 1/từ (5) | 1/từ, tối đa 8 |
| XP ván dở | 0 | 0 | 0 | 0 nếu thoát; thua vẫn có (Q25) |
| "Đã gặp" ghi khi | chia ván | chia ván | chia ván | nộp ván |
| Điểm, sao, chuỗi | không | không | không | điểm, chuỗi |
| Âm thanh | không | không | không | web (đặc tả) |
| Cờ bật/tắt | không | không | không | đặc tả |

## Dùng chung đã có
`createRng`/`shuffle`, `pickWords`, `learnerLevelFrom`, trần XP ngày, bảng `vocab_items`, `game_rounds`, `game_word_seen`, API `rounds` (G1-G3), `RoundRunner` + `ResultView` (web), `games.css`, cổng đăng nhập.

## Điểm không nhất quán
| ID | Nội dung | Gap |
|---|---|---|
| X1 | "Đã gặp" ghi lúc chia (G1-G3) và lúc nộp (G4) | GAP-15 |
| X2 | Đo thời gian bằng client (G1-G3), server (G4) | GAP-11 |
| X3 | Đáp án: G2 giấu theo AC-V3; FEAT-022 và Tìm từ bản mới gửi cả từ xuống client | PD-06 |
| X4 | Gợi ý: FEAT-022 có kho giới hạn; Tìm từ bản mới không giới hạn, trừ sao; Lật thẻ bản mới dùng xem trước | PD-08 |
| X5 | Sao: 3 cách tính khác nhau (Lật thẻ theo số cặp 8/14/20; Tìm từ theo số gợi ý; Ghép chữ theo tỉ lệ đúng ngay) | PD-08 |
| X6 | Nhớ từ gần đây: 30 (FEAT-021 Q2 đã chốt giữ) và 68 (Lật thẻ bản mới), trong khi là hằng số dùng chung | PD-07 |
| X7 | Lật thẻ bản mới thêm cấu hình admin; game khác hằng số | PD-09 |
| X9 | CLAUDE.md đòi game gốc: Tìm từ bản mới nêu (word search cổ điển), Ghép chữ (FEAT-022) chưa | PD-12 |
| X10 | Lật thẻ bản mới có cấu hình ở `/admin` (`game_config`), FEAT-022 để số luật trong code, không cờ tắt | PD-09 |
| X8 | Công thức XP theo ngưỡng thời gian, số từ riêng từng game, nằm rải ở `svc:12-17` | FEAT-021 R02 |

## Tái sử dụng được
| Thành phần | Đề xuất | Đã có kế hoạch |
|---|---|---|
| Khung ván web (gửi lại khi lỗi, xác nhận thoát, tạm dừng) | Một chỗ trong `components/games/core` | R05; `latthe-stages` đang thêm gửi lại |
| Khung ván mobile | Tương tự ở `apps/mobile/components/games/core` | một phần |
| Tự tạm dừng khi ẩn tab / app ra nền | hook dùng chung | chưa |
| Chủ đề (`VOCAB_TOPIC_LABELS`) | `games/core` | FEAT-022 G02 |
| Bàn ghép chữ | `shared` cho web và mobile | FEAT-022 G07 |
| Đo giờ phía server (`createdAt`) | áp cho mọi game | FEAT-021 T07 thêm `createdAt` |

## Phân loại quy tắc
- **Chung toàn hệ thống:** cần đăng nhập; chỉ từ `published`; chọn theo cấp; XP server tính, trần 20/ngày; idempotent; ván bỏ dở không XP; tôn trọng giảm chuyển động.
- **Riêng từng game:** số từ, độ dài, thắng/thua, đồng hồ, công thức XP và điểm, hướng chữ, vật lý bóng.
- **Nên cấu hình (PO chốt):** bật/tắt game, trần XP ngày, XP mỗi game, thời lượng, số gợi ý.

Không đề xuất gộp gameplay.
