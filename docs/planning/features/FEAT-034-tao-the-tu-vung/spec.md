# FEAT-034: Tạo thẻ từ vựng hàng loạt từ nguồn mở

## Mục tiêu
Tạo thẻ cho khoá CEFR (FEAT-031) từ A1 đến B2, đúng và tốn ít token. Kết quả là file nhập được ở `/admin/course`; người quản trị soát rồi mới xuất bản.

## Đã chốt (31/12/2026)
- Tiếng Anh Mỹ.
- Không dùng nguồn buộc chia sẻ lại nội dung.

## Nguồn
| Phần | Nguồn | Giấy phép |
|---|---|---|
| Từ, từ loại, cấp | CEFR-J Wordlist 1.6 (cefr-j.org) | dùng được cả thương mại, phải trích dẫn |
| Phiên âm | ipa-dict `en_US` | MIT |
| Câu ví dụ có sẵn | Tatoeba | CC BY 2.0 FR, ghi tên người viết |
| Nghĩa, ghi chú, ví dụ còn thiếu | model viết | |
| Đối chiếu nghĩa | không dùng: bản thử cho thấy không bắt được lỗi (xem trial/report.md) | |

Không dùng: Octanove, NGSL/NAWL (chia sẻ lại), SUBTLEX-US (cấm thương mại), English Vocabulary Profile, Oxford 3000/5000 (chưa được phép). Chưa làm C1, C2.

## Yêu cầu
- R1. Script làm mọi phần không cần model: chọn từ, chia bài (4 đến 40 thẻ), phiên âm, tìm câu ví dụ, ghép JSON, kiểm tra.
- R2. Model chỉ nhận và trả dòng văn bản gọn, không viết JSON hay phiên âm.
- R3. Phiên âm quy về một kiểu: `ɫ` thành `l`, `ɹ` thành `r`, `ə` được nhấn thành `ʌ`, bỏ dấu `/`, từ một âm tiết không ghi trọng âm.
- R4. Mỗi câu lấy từ Tatoeba phải lưu id và tên người viết (cả câu tiếng Anh lẫn bản dịch).
- R5. Trước khi nội dung nhập từ nguồn này được xuất bản, web và app phải có màn "Nguồn dữ liệu".

## Tiêu chí nghiệm thu bản thử (50 từ A1)
| Mã | Tiêu chí | Ngưỡng |
|---|---|---|
| AC1 | File qua `parseCourseFile` | không lỗi |
| AC2 | Phiên âm lấy từ từ điển | 50/50 |
| AC3 | Nghĩa tiếng Việt đúng, đúng từ loại, là nghĩa người mới cần | ít nhất 48/50 thẻ |
| AC4 | Ví dụ chứa từ đang học | 100% |
| AC5 | Ví dụ đúng ngữ pháp, tự nhiên, phù hợp, dịch đúng | ít nhất 95% số câu |
| AC6 | Ví dụ chỉ dùng từ A1, A2 | ít nhất 90% số câu |
| AC7 | Câu Tatoeba có id và tác giả | 100% |
| AC8 | Đầu ra của model mỗi từ | không quá 150 token |

Trượt AC3 hoặc AC5 với model rẻ thì chạy lại cùng dữ liệu với model thường một lần để so.

Người chấm AC3 và AC5 là Claude, không phải giáo viên bản ngữ. Kết quả chấm phải ghi từng lỗi để người soát lại được.
