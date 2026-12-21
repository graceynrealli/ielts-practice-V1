# Âm thanh phát âm (FEAT-018)

Các file trong `ipa/` do `scripts/generate-ipa-audio.py` tạo từ danh sách `content/ipa/words.txt` bằng Piper TTS (giấy phép MIT), giọng `en_US-ljspeech` (tiếng Anh Mỹ, huấn luyện trên bộ LJ Speech, phạm vi công cộng). Chạy trên máy trong dự án, không dùng dịch vụ đám mây, không cần khóa API.

Cần làm trước khi phát hành: kiểm lại giấy phép của model `en_US-ljspeech` trên trang rhasspy/piper-voices (huggingface.co) tại thời điểm dùng, và nghe từng file mới. Muốn thay bằng bản thu thật: chép file cùng tên vào `ipa/`, ghi nguồn và giấy phép ở đây.
