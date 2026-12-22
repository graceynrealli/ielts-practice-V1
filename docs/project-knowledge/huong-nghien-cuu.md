# Hướng nghiên cứu khác

## Phát âm IPA (FEAT-018)
- Đề xuất ở PR #97, `docs/planning/features/FEAT-018-phat-am-ipa/`: bảng 44 âm, phần `pronunciation` trong bài, `audio` tuỳ chọn trên item choice/tap, 10 đến 14 bài.
- grace quyết 2026-12-21: âm thanh là mp3 sinh sẵn bằng TTS đám mây (script giống `generate-sounds.py`), có Web Speech làm dự phòng; sau có thể thay bằng bản thu người thật. Một kế hoạch giọng Mỹ và schema phát âm đã merge ở PR #104 sau đó.
- Còn mở: giọng (mặc định Anh Anh RP, nhưng có kế hoạch giọng Mỹ ở #104: xem file trong thư mục FEAT-018), tab thứ tư (cần FEAT-017), điều khoản và giá TTS cần kiểm lại trước khi sinh hàng loạt.
- Rủi ro: client mobile cũ vỡ khi gặp loại section lạ, nên phát hành hỗ trợ mobile trước.

## Phân tích bài hát (FEAT-020) — đã bỏ
- 2026-12-22 grace hỏi nghiên cứu "phân tích bài hát (lyric + sub lời)". Spec ở PR #102 (chỉ tài liệu).
- Phát hiện: Spotify không có API lời bài hát công khai (chỉ phát nhạc cho tài khoản Premium hoặc dẫn link); LRCLIB đẩy rủi ro pháp lý sang người dùng; Musixmatch gói miễn phí chỉ 30% lời, phi thương mại.
- Khuyến nghị lúc đó: P1 bài tự soạn hoặc phạm vi công cộng; P2 nhúng YouTube kèm chú thích riêng (không chép lời đầy đủ); P3 lời có bản quyền sau này. Cần ADR và luật sư trước P2.
- Sau phát hiện về bản quyền grace nói "thế thì thôi": tính năng bị bỏ, PR #102 đóng không merge. Đừng khơi lại trừ khi grace hỏi.
