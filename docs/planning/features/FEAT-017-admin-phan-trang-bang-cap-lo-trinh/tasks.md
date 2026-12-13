# FEAT-017: việc cần làm

Hợp đồng API: [api-contract.yaml](api-contract.yaml) (bản nháp, chốt khi bắt đầu thực thi). Chưa làm việc nào cho đến khi grace chốt [spec.md](spec.md).

## Việc
| Mã | Nơi làm | Nhánh | Việc | Phụ thuộc | AC |
|---|---|---|---|---|---|
| T017-1 | apps/api (backend) | `feature/feat-017-t1-taxonomy-tables` | Migration `0007`: `levels`, `tracks`, `lesson_tracks`, seed, chuyển dữ liệu từ `lessons.tracks`, khóa ngoại `lessons.level`, chỉ mục; store và service đồng bộ khi lưu bản nháp; kiểm cấp và lộ trình khi lưu | không | AC4, AC5, AC9 |
| T017-2 | apps/api (backend) | `feature/feat-017-t2-paged-lists` | `GET /admin/lessons` lọc và phân trang bằng SQL; `GET /admin/users` phân trang; `GET /admin/levels`, `GET /admin/tracks`; test e2e và test tích hợp Postgres | T017-1 | AC1, AC2, AC3, AC8 |
| T017-3 | apps/web (frontend) | `feature/feat-017-t3-lesson-list` | Bảng bài dùng API mới: ô chọn cấp, lộ trình, trạng thái, tìm; điều khiển trang; trạng thái nằm trên URL | T017-2 | AC6 |
| T017-4 | apps/web (frontend) | `feature/feat-017-t4-people-paging` | Trang Người dùng và quyền: tìm và điều khiển trang | T017-2 | AC7 |
| T017-5 | reviewer | kèm PR khác | Đối chiếu số bài theo cấp và lộ trình trước và sau migration trên DB có 14 bài; thử `pageSize` biên | T017-1 | AC4 |
| T017-6 | apps/api (backend) | `chore/feat-017-t6-drop-tracks-column` | Bỏ cột mảng `lessons.tracks` sau một đợt phát hành | T017-3 | |

## Thứ tự
T017-1 -> T017-2 -> (T017-3, T017-4 song song) -> T017-6.

## Rủi ro
Migration chạy trên DB production (Render). Làm theo expand rồi contract: thêm bảng và dữ liệu trước, chưa bỏ cột cũ. Cần grace đồng ý trước khi merge T017-1 (đổi schema production).
