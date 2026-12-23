# Game từ vựng (FEAT-019)

Spec đầy đủ: `docs/planning/features/FEAT-019-tro-choi/spec.md`. ADR: `docs/adr/0004-vocabulary-data-for-games.md`.

## Quá trình quyết định (grace, 2026-12-21 đến 22)
- Hỏi có nên thêm game một người, nhiều người, chơi với máy. Khuyến nghị ban đầu: thêm theo giai đoạn; thời gian thực và bảng xếp hạng hoãn vì API Render Free ngủ, ít người dùng, chưa có chính sách riêng tư.
- **Đã bỏ**: game ngữ pháp "Thử thách 60 giây" và "Đấu với Bot Mầm" (grace chê). Svelte không có engine game dựng sẵn, nên vẫn dùng Next.js và Expo.
- **Giữ 3 game từ vựng**: Lật thẻ, Ghép chữ, Tìm từ. Đoán từ kiểu Wordle bị bỏ (grace thấy kém hấp dẫn), thay bằng **Ghép chữ**: hiện nghĩa tiếng Việt, lộ sẵn khoảng 40% chữ, người chơi chạm chữ cái trong khay (có 2 chữ nhiễu) điền chỗ trống, 3 từ một ván.
- Yêu cầu giao diện: có animation và phong cách "trending" (bố cục neo-brutal tím/vàng/mint, chỉ animate transform và opacity, tôn trọng giảm chuyển động).
- Dữ liệu: bảng `vocab_items` (ADR 0004), từ chọn theo cấp người học (cấp cao nhất trong các bài đã mở, mặc định A1; khoảng 70% cấp hiện tại, 30% thấp hơn). Server chọn từ, không gửi cả bảng xuống client. Từ do mình tự soạn (không chép Oxford 3000/5000 hay English Profile vì bản quyền); từ điển Anh-Việt mở (CC BY-SA) chỉ để tham khảo. grace rà nghĩa tiếng Việt.
- Phần thưởng và chơi tiếp (grace duyệt 2026-12-22): XP nhỏ cho ván hoàn thành (Lật thẻ theo số lượt 1-6, Ghép chữ và Tìm từ 1 mỗi từ), trần 20 XP mỗi ngày từ game, hết trần vẫn chơi. Ván mới luôn ra từ khác (nhớ 30 từ gần nhất mỗi người; hết từ mới thì lấy từ lâu chưa gặp). Ván bỏ dở hoặc quá nhanh (dưới 1 giây mỗi từ) không có XP.

## Đã làm (đều merge vào main)
ADR 0004 (#100), bảng từ vựng và 210 từ A1-A2 (#101), logic chung (#103, nay ở `packages/shared/src/games/`), API `/games/rounds`, `/check`, `/complete` với `game_rounds` và `game_word_seen` (#105), giao diện web `/games` (#108), cập nhật spec (#109), tự nạp từ vựng khi API khởi động (#110). Migration 0007, 0008 chạy qua `db:migrate`.

## Chưa làm
- XP game chưa cộng vào `totalXp` của `/me/stats` và mục tiêu ngày; chưa có XP lặp lại (FEAT-015 Q9) làm nền; giá trị XP game chưa chỉnh được ở `/admin/xp`.
- Tab quản lý Từ vựng ở `/admin` (quyền riêng), xuất ra JSON; `lesson_vocab`, `vocab_progress` hoãn.
- Mobile (Reanimated). Giao diện chưa chạy với API và DB thật hay trên điện thoại thật (chỉ chụp Playwright với API giả).
- Chưa rà nghĩa tiếng Việt của 210 từ; chúng đã được xuất bản tự động. Cần ≥ khoảng 40 từ năm chữ (hiện có 112).
- Game kiểu arcade (từ rơi, bong bóng): nghiên cứu engine ở `docs/research/game-arcade-engine.md` (khuyến nghị: chưa cần engine, lõi TS chung + DOM/Reanimated; chờ grace chốt).

## Tham khảo
- Parroto (`parroto.app/vi/games`) là trang grace gửi để tham khảo. Đáng học: Nối Từ (chạm từ với nghĩa, có đồng hồ), Bắn Bong Bóng, Ong Chính Tả (cần audio, liên quan FEAT-018). Không bắt chước: đấu 1v1 thời gian thực, bảng xếp hạng hiện tên người dùng, game chạy hoặc đánh quái cần engine.
- Mock hoạt hình từng làm bằng artifact (đã gỡ khỏi doc để tuân quy tắc không dẫn link claude.ai).
