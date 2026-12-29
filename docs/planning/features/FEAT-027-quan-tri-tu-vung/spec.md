# FEAT-027: Tab quản trị Từ vựng ở /admin

Trạng thái: **đã chốt ngày 29/12/2026**, theo các đề xuất ở mục 9. Quyết định nền: [ADR 0004](../../../adr/0004-vocabulary-data-for-games.md).

## 1. Vấn đề và mục tiêu
Các game từ vựng lấy từ trong bảng `vocab_items`, nhưng `/admin` chưa có chỗ quản lý bảng này:
- Sửa một nghĩa sai phải vào thẳng database (lệnh nạp không ghi đè từ đã có).
- Từ mới trong `content/vocab` được xuất bản ngay khi API khởi động, không qua duyệt.
- Không biết từ nào đã được người rà.

Mục tiêu: người được cấp quyền xem, thêm, sửa, ẩn, rà và xuất bản từ ngay trên web, không cần deploy.

## 2. Cách làm đã cân nhắc
| Cách | Được | Mất |
|---|---|---|
| **A. Mỗi từ một dòng, ba trạng thái; sửa từ đang đăng có hiệu lực ngay với người có quyền xuất bản (đề xuất)** | Không đổi database, sửa lỗi nhanh | Không có bản nháp song song với bản đang đăng |
| B. Sửa từ đang đăng thì đưa về nháp, duyệt lại | Mọi thay đổi đều được duyệt | Từ biến khỏi game trong lúc chờ |
| C. Lưu phiên bản như bài học | Duyệt chặt, quay lại được bản cũ | Thêm bảng và nhiều code cho một mục dữ liệu rất ngắn |

## 3. Quyền
| Quyền mới | Làm được |
|---|---|
| `vocab.read` | Xem danh sách và chi tiết từ |
| `vocab.edit` | Thêm từ, sửa từ `draft` và `in_review`, gửi duyệt |
| `vocab.publish` | Xuất bản, sửa từ đang đăng, ẩn, đánh dấu đã rà |

- `vocab.edit` và `vocab.publish` chỉ dùng được cùng `vocab.read`.
- Vai trò Quản trị tự nhận đủ quyền mới. Vai trò Biên tập và Duyệt bài **đã có trong database không tự nhận**; Quản trị tick thêm ở trang "Người dùng và quyền". Cài mới thì Biên tập có `read`, `edit`; Duyệt bài có `read`, `publish`.

## 4. Quy tắc
- R1: Vòng đời `draft → in_review → published`. Ẩn từ là đưa `published` về `draft`. Người có `vocab.publish` được xuất bản thẳng từ `draft`.
- R1a: Sửa từ `draft` hoặc `in_review` đưa nó về `draft` và xoá người rà (nội dung đã đổi), phải gửi duyệt lại.
- R2: Chỉ từ `published` được chia vào ván mới (giữ như hiện nay). Ván đang chơi vẫn chạy hết với từ đã chia.
- R3: **Chính tả (`word`) không sửa được sau khi tạo.** Ván cũ và câu đố dựng lại từ chữ của từ. Sai chính tả thì ẩn rồi thêm từ mới.
- R4: Không xoá hẳn từ. Từ bị xoá mà còn trong file sẽ bị nạp lại.
- R5: Lưu và đổi trạng thái kèm `rowVersion`. Lệch thì 409, không đổi gì.
- R6: Xuất bản hoặc "Đánh dấu đã rà" ghi người làm vào `reviewed_by`. Người không có `vocab.publish` không làm được.
- R7: Sửa từ đang đăng thì `reviewed_by` thành người vừa sửa.
- R8: Mọi thao tác ghi nhật ký (`audit_logs`): ai, từ nào, làm gì, giá trị cũ và mới.
- R9: Kiểm tra theo `vocabSeedWordSchema`: từ 3-12 chữ a-z, không trùng; từ loại `n|v|adj|adv`; nghĩa 1-80 ký tự; câu ví dụ 3-160 ký tự; cấp A1-C2; chủ đề trong danh sách có sẵn (`VOCAB_TOPIC_LABELS`).
- R10: Lệnh nạp khi khởi động: bảng đang trống thì xuất bản như cũ (cài mới, máy dev); bảng đã có từ thì từ mới vào ở `draft`.

## 5. Màn hình
Mục "Từ vựng" trong thanh điều hướng admin, hiện khi có `vocab.read`.

**Danh sách** (phân trang ở server, 50 từ một trang):
- Cột: từ, nghĩa, từ loại, cấp, chủ đề, trạng thái, đã rà.
- Tìm theo từ hoặc nghĩa; lọc theo cấp, chủ đề, trạng thái, "chưa rà".
- Dòng tổng: số từ đang đăng theo cấp.
- Chọn nhiều từ trong trang: đánh dấu đã rà, xuất bản, ẩn.

**Thêm / sửa:** form các trường ở R9, nút theo quyền (Lưu, Gửi duyệt, Xuất bản, Ẩn).

| Trạng thái | Hiển thị |
|---|---|
| Không có quyền | "Bạn chưa được cấp quyền vào mục này." |
| Không có từ khớp bộ lọc | "Không có từ nào." và nút bỏ lọc |
| Lỗi nhập | Lỗi cạnh đúng trường, giữ nội dung đang nhập |
| Trùng từ | "Từ này đã có." kèm liên kết tới từ đó |
| 409 | "Từ này vừa được người khác sửa" và nút tải bản mới |
| Thao tác nhiều từ có từ lỗi | Báo số thành công và liệt kê từ không làm được |

## 6. Tiêu chí chấp nhận
- AC1: Thiếu đăng nhập thì 401; thiếu đúng quyền ở mục 3 thì 403, cho mọi điểm cuối từ vựng.
- AC2: Danh sách tìm, lọc, phân trang đúng; bộ lọc "chưa rà" trả đúng từ có `reviewed_by` trống.
- AC3: Thêm từ hợp lệ tạo bản `draft`; dữ liệu sai R9 thì 400 kèm lỗi theo trường; trùng từ thì 409.
- AC4: Người chỉ có `vocab.edit` không xuất bản, ẩn hay sửa được từ đang đăng (403).
- AC5: Xuất bản xong, từ có thể được chia ở ván mới; ẩn xong, không ván mới nào chia từ đó; ván đang dở vẫn hoàn thành được.
- AC6: Sửa nghĩa từ đang đăng thì ván mới hiện nghĩa mới, không cần deploy.
- AC7: Yêu cầu đổi `word` của từ đã có bị từ chối.
- AC8: Hai người sửa cùng một từ: người lưu sau nhận 409.
- AC9: Đánh dấu đã rà nhiều từ một lần ghi đúng `reviewed_by` cho từng từ.
- AC10: Mỗi thao tác ở R8 có một dòng nhật ký.
- AC11: Khởi động lại API trên database đã có từ: từ mới trong file vào `draft`, từ đã sửa hoặc đã ẩn không đổi. Database trống: từ vào `published`.

## 7. Bên bị ảnh hưởng
| Nơi | Thay đổi |
|---|---|
| apps/api | Module admin từ vựng (controller, service, store Prisma và bộ nhớ); `cli/vocab.ts` và `docker-start.sh` theo R10 |
| packages/shared | 3 quyền mới, vai trò mặc định, schema và client admin |
| apps/web | `/admin/vocab`, mục điều hướng, nhãn quyền |
| apps/mobile | không |
| database | không cần migration (`status`, `reviewed_by`, `row_version`, `audit_logs` đã có) |

## 8. Ngoài phạm vi
Nhập hàng loạt và xuất JSON (ADR 0004 có yêu cầu, làm đợt sau), quản lý chủ đề, gắn từ với bài học, ôn theo từng từ, soạn từ B1 trở lên, `example_vi`.

Lưu ý: cho tới khi có xuất JSON, từ thêm và sửa trên web chỉ nằm trong database, repo không có bản sao.

## 9. Đã chốt
- Q1: Chưa cấm tự duyệt từ mình viết.
- Q2: Đổi lệnh nạp theo R10.
- Q3: Các từ đang đăng chưa rà vẫn giữ đăng, rà dần bằng bộ lọc "chưa rà".
- Q4: Xuất JSON làm đợt sau.

Hợp đồng: [api-contract.yaml](api-contract.yaml). Việc: [tasks.md](tasks.md).
