# Âm thanh phát âm (FEAT-018)

Các file trong `ipa/` do Piper TTS đọc tại máy (phần mềm MIT, không dùng dịch vụ đám mây), giọng `en_US-libritts_r-medium`, người đọc số 0 (tiếng Anh Mỹ). Model huấn luyện trên bộ LibriTTS-R (Y. Koizumi và cộng sự, giấy phép CC BY 4.0, https://www.openslr.org/141/). Trang model ghi là tinh chỉnh từ giọng `lessac`, bộ dữ liệu của giọng đó có giấy phép hạn chế hơn. Từ ví dụ lấy từ `content/ipa/words.txt`, chọn bản đọc tốt nhất trong nhiều bản.

File `sound-<mã>.mp3` là âm đơn: đọc từ ký hiệu IPA, phần lớn cắt ra từ một từ đệm và một số được kéo dài. Âm tắc và âm lướt kèm một âm ngắn. Đã kiểm bằng máy nhận âm và số đo formant, người phụ trách đã nghe thử và chấp nhận (2026-12-24).

Cần làm trước khi phát hành: kiểm lại giấy phép của model (gồm phần `lessac`) tại https://huggingface.co/rhasspy/piper-voices. Muốn thay bằng bản thu thật: chép file cùng tên vào `ipa/` (web và `apps/mobile/assets/audio/ipa`), ghi nguồn và giấy phép ở đây.
