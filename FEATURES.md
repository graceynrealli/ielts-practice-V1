# [Nhập tên Dự án / Tính năng] — TÀI LIỆU YÊU CẦU NGHIỆP VỤ (BRD)

> **Mục đích tài liệu:** Xác định và thống nhất bối cảnh kinh doanh, mục tiêu, phạm vi triển khai, quy trình nghiệp vụ và các quy tắc cốt lõi giữa Khách hàng / Ban lãnh đạo và Đội dự án. Tài liệu sau khi được phê duyệt là cơ sở chính thức để xây dựng Tài liệu Đặc tả Yêu cầu Phần mềm (SRS) và triển khai phát triển sản phẩm.
>
> **Quy ước thẻ trạng thái:** `[CONFIRMED]` Đã chốt · `[ASSUMPTION]` Giả định cần xác nhận · `[TBD]` Chưa xác định · `[OUT OF SCOPE]` Ngoài phạm vi · `[N/A]` Không áp dụng.
>
> **Quy ước mã định danh (Truy vết sang SRS):** `BO-xx` Mục tiêu kinh doanh · `MOD-xx` Phân hệ / `FEAT-xx` Tính năng · `ROLE-xx` Vai trò người dùng · `BP-xx` Quy trình nghiệp vụ · `REQ-xx` Yêu cầu nghiệp vụ · `BR-xx` Quy tắc nghiệp vụ · `CALC-xx` Công thức tính toán · `DATA-xx` Dữ liệu cốt lõi · `RPT-xx` Báo cáo · `NTF-xx` Thông báo · `INT-xx` Tích hợp · `NFR-xx` Yêu cầu phi chức năng · `BAC-xx` Tiêu chí nghiệm thu · `RSK-xx` Rủi ro · `Q-xx` Điểm mở · `DEC-xx` Quyết định.

---

## 0. Thông tin tài liệu & Thuật ngữ `[Mandatory]`

> **[BA GUIDE – XÓA KHI GỬI KHÁCH HÀNG]:** Dùng `v0.x` cho bản nháp nội bộ/review; nâng lên `v1.0` khi Khách hàng ký duyệt. Đảm bảo mọi thay đổi sau khi duyệt đều ghi rõ mục bị ảnh hưởng.

### 0.1. Thông tin chung `[Mandatory]`
| Thuộc tính | Nội dung |
|---|---|
| **Tên dự án / Tính năng** | [Nhập tên dự án hoặc tính năng] |
| **Mã dự án / Mã tính năng** | `[PRJ-xx]` / `[FEAT-xx]` |
| **Loại hình triển khai** | `[ ] Dự án mới` · `[ ] Tính năng mới` · `[ ] Nâng cấp hệ thống` · `[ ] Tích hợp hệ thống` |
| **Nền tảng mục tiêu** | `[ ] Web` · `[ ] Mobile (iOS/Android)` · `[ ] Enterprise / Backend` · `[ ] IoT / Thiết bị` |
| **Phiên bản / Trạng thái** | `v0.1` · `Draft / In Review / Approved` |
| **Ngày cập nhật** | `[DD/MM/YYYY]` |
| **Người lập tài liệu (BA/PM)** | [Nhập họ tên, chức vụ] |
| **Người phê duyệt (Sponsor / Khách hàng)** | [Nhập họ tên, chức vụ] |
| **Tài liệu đầu vào tham chiếu** | [Nhập tên Hợp đồng / Proposal / Biên bản khảo sát / Quy trình hiện tại] |

### 0.2. Lịch sử phiên bản `[Mandatory]`
| Phiên bản | Ngày | Người cập nhật | Nội dung thay đổi | Mục bị ảnh hưởng |
|---|---|---|---|---|
| `v0.1` | `[DD/MM/YYYY]` | [Nhập tên] | Khởi tạo tài liệu | Toàn bộ |

### 0.3. Thuật ngữ & Từ viết tắt `[Conditional – Bắt buộc nếu có thuật ngữ chuyên ngành]`
| Thuật ngữ / Từ viết tắt | Định nghĩa theo ngữ cảnh nghiệp vụ |
|---|---|
| [Nhập thuật ngữ] | [Giải thích ngắn gọn, dễ hiểu cho cả Khách hàng và Đội kỹ thuật] |

---

## 1. Bối cảnh kinh doanh & Mục tiêu `[Mandatory]`

> **[BA GUIDE – XÓA KHI GỬI KHÁCH HÀNG]:** Tập trung vào bài toán kinh doanh (Why), không mô tả giải pháp kỹ thuật. Mỗi `BO-xx` phải đo lường được để dùng làm gốc truy vết cho `MOD-xx`, `REQ-xx` và `BAC-xx` (và sau này là `BO-xx` trong SRS).

### 1.1. Hiện trạng, Vấn đề & Trạng thái mục tiêu `[Mandatory]`
- **Bối cảnh hiện tại (As-Is):** [Mô tả ngắn gọn cách nghiệp vụ/hệ thống hiện tại đang vận hành.]
- **Vấn đề / Điểm đau cần giải quyết (Pain Points):**
  1. [Mô tả vấn đề 1 và tác động đến chi phí, thời gian, doanh thu hoặc vận hành.]
  2. [Mô tả vấn đề 2.]
- **Trạng thái mục tiêu (To-Be):** [Mô tả bức tranh vận hành kỳ vọng sau khi triển khai giải pháp mới.]

### 1.2. Mục tiêu kinh doanh (`BO-xx`) `[Mandatory]`
| Mã mục tiêu | Mục tiêu kinh doanh | Chỉ số đo lường thành công (KPI / Target) | Thời điểm đánh giá | Trạng thái |
|---|---|---|---|---|
| `BO-01` | [Mô tả mục tiêu] | [Nhập chỉ số đo lường cụ thể] | [Nhập mốc đánh giá] | `[CONFIRMED/TBD]` |

---

## 2. Phạm vi, Ràng buộc & Phụ thuộc `[Mandatory]`

> **[BA GUIDE – XÓA KHI GỬI KHÁCH HÀNG]:** Mục 2.1 giúp khóa phạm vi với Khách hàng (tránh scope creep). Mục 2.2 chỉ điền khi làm Feature mới/Nâng cấp trên hệ thống đang chạy. Mục 2.3 là đầu vào trực tiếp cho System Constraints & Dependencies ở SRS.

### 2.1. Phạm vi triển khai `[Mandatory]`
- **Trong phạm vi (In Scope):** `[CONFIRMED]`
  - [Liệt kê các phân hệ, quy trình hoặc nhóm tính năng nằm trong phạm vi thực hiện.]
- **Ngoài phạm vi (Out of Scope):** `[OUT OF SCOPE]`
  - [Liệt kê rõ các hạng mục KHÔNG thuộc phạm vi đợt này để tránh hiểu nhầm.]

### 2.2. Điểm chạm & Tác động hệ thống hiện tại `[Conditional – Chỉ dùng cho Feature mới / Nâng cấp]`
- **Điểm vào (Entry Point):** [Mô tả vị trí/quy trình hiện tại mà tính năng mới sẽ gắn vào, hoặc ghi `[N/A]`.]
- **Tác động lên hệ thống cũ (Impact):** [Liệt kê các luồng nghiệp vụ, dữ liệu hoặc báo cáo hiện có bị thay đổi, hoặc ghi `[N/A]`.]

### 2.3. Giả định, Ràng buộc & Phụ thuộc `[Mandatory]`
- **Giả định (Assumptions):** `[ASSUMPTION]` [Liệt kê các điều kiện đang giả định là đúng khi chốt phạm vi.]
- **Ràng buộc (Constraints):** [Liệt kê ràng buộc về thời gian Go-live, ngân sách, pháp lý/tuân thủ, hạ tầng sẵn có, chính sách App Store/Google Play.]
- **Phụ thuộc bên ngoài (Dependencies):** [Liệt kê các bên thứ ba, hệ thống đối tác, thiết bị phần cứng/IoT hoặc dữ liệu đầu vào cần hoàn thành trước.]

---

## 3. Các bên liên quan & Nhóm người dùng `[Mandatory]`

> **[BA GUIDE – XÓA KHI GỬI KHÁCH HÀNG]:** Tách bạch rõ giữa *Stakeholders* (người quản lý/duyệt dự án) và *User Roles* (người trực tiếp thao tác hệ thống). Bảng `ROLE-xx` sẽ chuyển trực tiếp sang mục RBAC của SRS.

### 3.1. Danh sách Các bên liên quan (Stakeholders) `[Mandatory]`
| Họ tên / Bộ phận | Tổ chức (Khách hàng / Dự án) | Vai trò trong dự án | Trách nhiệm chính (Cung cấp nghiệp vụ / Review / Phê duyệt) |
|---|---|---|---|
| [Nhập thông tin] | [Nhập thông tin] | [Nhập vai trò] | [Nhập trách nhiệm] |

### 3.2. Danh mục Vai trò người dùng (`ROLE-xx`) `[Mandatory]`
| Role ID | Tên vai trò | Mô tả đối tượng & Nhu cầu chính | Phạm vi dữ liệu tiếp cận | Quyền mức cao (Xem / Tạo / Sửa / Xóa / Duyệt / Quản trị) | Giới hạn đặc biệt |
|---|---|---|---|---|---|
| `ROLE-01` | [Nhập tên vai trò] | [Mô tả nghiệp vụ] | [Toàn hệ thống / Đơn vị / Cá nhân] | [Nhập quyền mức cao] | [Giới hạn nghiệp vụ hoặc `[N/A]`] |

---

## 4. Quy trình nghiệp vụ & Phân rã Phân hệ `[Mandatory]`

> **[BA GUIDE – XÓA KHI GỬI KHÁCH HÀNG]:** Mô tả quy trình ở góc độ nghiệp vụ (ai làm gì, khi nào, kết quả gì), không vẽ luồng click màn hình. Đảm bảo đủ Trigger, Outcome và Ngoại lệ nghiệp vụ để BA/SA chuyển thẳng sang User Flow trong SRS.

### 4.1. Quy trình nghiệp vụ tổng thể (`BP-xx`) `[Mandatory]`
- **Mã & Tên quy trình:** `BP-01` — [Nhập tên quy trình]
- **Điểm kích hoạt (Trigger):** [Sự kiện bắt đầu quy trình]
- **Kết quả đầu ra (Outcome):** [Trạng thái/kết quả khi quy trình kết thúc thành công]

```mermaid
flowchart LR
    A[Bước 1: Nhập tên bước] --> B[Bước 2: Nhập tên bước] --> C[Bước 3: Kết thúc]
```

| Bước | Tên bước nghiệp vụ | Actor (`ROLE-xx`) | Đầu vào (Input) | Đầu ra (Output) | Ngoại lệ nghiệp vụ chính |
|---|---|---|---|---|---|
| 1 | [Nhập tên bước] | `ROLE-xx` | [Nhập đầu vào] | [Nhập đầu ra] | [Mô tả ngoại lệ hoặc `[N/A]`] |

*(Lặp lại khối 4.1 nếu dự án có nhiều quy trình nghiệp vụ độc lập.)*

### 4.2. Phân rã Phân hệ / Nhóm tính năng (`MOD-xx` / `FEAT-xx`) `[Mandatory]`
| Mã ID | Tên Phân hệ / Tính năng | Mục tiêu gắn kết (`BO-xx`) | Vai trò sử dụng (`ROLE-xx`) | Ưu tiên (Must/Should/Could) | Phase dự kiến | Mô tả nghiệp vụ cốt lõi |
|---|---|---|---|---|---|---|
| `MOD-01` | [Nhập tên phân hệ] | `BO-01` | `ROLE-01` | Must | Phase 1 | [Mô tả nghiệp vụ] |

*Ưu tiên: **Must** = bắt buộc có để Go-live · **Should** = quan trọng, có thể phát hành sau nếu cần · **Could** = mong muốn, làm khi còn nguồn lực.*

---

## 5. Yêu cầu Nghiệp vụ & Quy tắc cốt lõi `[Mandatory]`

> **[BA GUIDE – XÓA KHI GỬI KHÁCH HÀNG]:** Viết `REQ-xx` theo mẫu *"[Vai trò] cần có khả năng [hành động nghiệp vụ] để [kết quả]"*. Không trộn lẫn đặc tả nút bấm/màn hình vào đây. Mọi `BR-xx` phải đủ rõ để chuyển thành System Rule trong SRS.

### 5.1. Yêu cầu nghiệp vụ mức cao (`REQ-xx`) `[Mandatory]`
| Req ID | Phân hệ (`MOD-xx`) | Quy trình (`BP-xx`) | Mô tả yêu cầu nghiệp vụ | Actor (`ROLE-xx`) | Ưu tiên | Trạng thái |
|---|---|---|---|---|---|---|
| `REQ-01` | `MOD-01` | `BP-01` | [Mô tả nghiệp vụ] | `ROLE-01` | Must | `[CONFIRMED/TBD]` |

### 5.2. Quy tắc nghiệp vụ cốt lõi (`BR-xx`) `[Mandatory]`
| Rule ID | Áp dụng cho (`REQ-xx` / `MOD-xx`) | Điều kiện kích hoạt | Nội dung quy tắc & Hành vi nghiệp vụ kỳ vọng | Ngoại lệ | Trạng thái |
|---|---|---|---|---|---|
| `BR-01` | `REQ-01` | [Khi nào áp dụng] | [Mô tả quy tắc bắt buộc] | [Ngoại lệ hoặc `[N/A]`] | `[CONFIRMED/TBD]` |

### 5.3. Vòng đời trạng thái nghiệp vụ `[Conditional – Ghi [N/A] nếu không có]`
| Đối tượng nghiệp vụ | Chuỗi trạng thái chuyển đổi | Điều kiện chuyển trạng thái & Vai trò thực hiện (`ROLE-xx`) |
|---|---|---|
| [Nhập đối tượng] | `[Trạng thái 1]` → `[Trạng thái 2]` → `[Trạng thái 3]` | [Mô tả điều kiện và vai trò được phép chuyển] |

### 5.4. Công thức tính toán & Chỉ số nghiệp vụ (`CALC-xx`) `[Conditional – Ghi [N/A] nếu không có]`
| Calc ID | Tên chỉ số / Giá trị | Công thức nghiệp vụ | Đơn vị & Quy tắc làm tròn | Áp dụng cho (`REQ-xx`) |
|---|---|---|---|---|
| `CALC-01` | [Nhập tên chỉ số] | [Nhập công thức] | [Nhập đơn vị, quy tắc làm tròn] | `REQ-xx` |

---

## 6. Yêu cầu Dữ liệu, Báo cáo, Thông báo & Tích hợp `[Conditional]`

> **[BA GUIDE – XÓA KHI GỬI KHÁCH HÀNG]:** Mô tả ở mức khái niệm nghiệp vụ (Business Data, không thiết kế bảng DB hay JSON API). Mục nào dự án không có thì giữ tiêu đề và ghi `[N/A]`. Đây là nguồn trực tiếp cho Tầng 3 của SRS.

### 6.1. Yêu cầu Dữ liệu cốt lõi & Chuyển đổi dữ liệu (`DATA-xx`) `[Conditional]`
| Data ID | Đối tượng dữ liệu chính | Thông tin/Thuộc tính nghiệp vụ cốt lõi cần quản lý | Quan hệ chính với đối tượng khác | Nguồn dữ liệu (Nhập mới / Đồng bộ / Migration từ hệ thống cũ) | Quy định lưu trữ / Xóa dữ liệu |
|---|---|---|---|---|---|
| `DATA-01` | [Nhập tên đối tượng] | [Liệt kê các thông tin nghiệp vụ chính] | [Đối tượng liên quan — 1-1 / 1-N / N-N] | [Nhập nguồn] | [Lưu trữ / Xóa mềm / Theo quy định] |

- **Danh mục dữ liệu dùng chung (Master Data):** [Liệt kê các danh mục chuẩn cần quản lý hoặc ghi `[N/A]`.]

### 6.2. Yêu cầu Báo cáo & Xuất dữ liệu (`RPT-xx`) `[Conditional]`
| Report ID | Tên báo cáo | Mục đích & Đối tượng xem (`ROLE-xx`) | Các chỉ số / Trường thông tin chính | Tần suất & Định dạng xuất (Xem trực tiếp / Excel / PDF) |
|---|---|---|---|---|
| `RPT-01` | [Nhập tên báo cáo] | [Nhập mục đích & vai trò] | [Nhập thông tin chính] | [Nhập tần suất & định dạng] |

### 6.3. Yêu cầu Thông báo (`NTF-xx`) `[Conditional]`
| Noti ID | Sự kiện kích hoạt | Đối tượng nhận (`ROLE-xx`) | Kênh gửi (In-app / Email / Push / SMS / Zalo) | Mục đích & Nội dung cốt lõi |
|---|---|---|---|---|
| `NTF-01` | [Nhập sự kiện] | `ROLE-xx` | [Nhập kênh gửi] | [Mô tả nội dung cốt lõi] |

### 6.4. Yêu cầu Tích hợp hệ thống bên ngoài (`INT-xx`) `[Conditional]`
| Int ID | Hệ thống đối tác / Thiết bị | Mục đích tích hợp | Hướng trao đổi (Gửi đi / Nhận về / 2 chiều) | Dữ liệu trao đổi chính | Tần suất (Real-time / Định kỳ) & Ràng buộc |
|---|---|---|---|---|---|
| `INT-01` | [Nhập tên hệ thống / thiết bị IoT] | [Nhập mục đích] | [Nhập hướng] | [Nhập nhóm dữ liệu] | [Nhập tần suất / SLA] |

---

## 7. Định hướng Trải nghiệm & Yêu cầu Phi chức năng mức Nghiệp vụ `[Mandatory]`

> **[BA GUIDE – XÓA KHI GỬI KHÁCH HÀNG]:** Chỉ ghi kỳ vọng từ phía kinh doanh/khách hàng (Business NFRs). Các thông số kỹ thuật chi tiết sẽ được BA/SA cụ thể hóa trong SRS.

### 7.1. Định hướng Thương hiệu & Trải nghiệm sử dụng `[Conditional]`
- **Nhận diện thương hiệu / Design System sẵn có:** [Link Brand Guideline / Logo / Tài liệu tham chiếu hoặc `[N/A]`.]
- **Ngôn ngữ & Giao diện:** [Ngôn ngữ hiển thị · Hỗ trợ đa ngôn ngữ / White-label nếu có.]
- **Bối cảnh & Thiết bị sử dụng thực tế:** [Mô tả môi trường người dùng thao tác: văn phòng, ngoài hiện trường, di động, thiết bị chuyên dụng.]
- **Năng lực nền tảng & thiết bị cần dùng:** [Tải tệp/ảnh lên, Camera, Vị trí, Sinh trắc học, Bluetooth, hoạt động Offline… hoặc `[N/A]`.]

### 7.2. Yêu cầu Phi chức năng mức nghiệp vụ (`NFR-xx`) `[Mandatory]`
| NFR ID | Nhóm yêu cầu | Kỳ vọng từ góc độ Nghiệp vụ / Khách hàng | Trạng thái |
|---|---|---|---|
| `NFR-01` | **Quy mô sử dụng (Scale)** | [Số người dùng dự kiến, lượng giao dịch/ngày, thời điểm cao điểm] | `[CONFIRMED/TBD]` |
| `NFR-02` | **Hiệu năng & Thời gian đáp ứng (SLA)** | [Kỳ vọng tốc độ xử lý các nghiệp vụ trọng yếu] | `[CONFIRMED/TBD]` |
| `NFR-03` | **Độ sẵn sàng & Chế độ Offline** | [Khung giờ vận hành yêu cầu; có cần làm việc khi mất mạng không] | `[CONFIRMED/TBD]` |
| `NFR-04` | **Bảo mật, Phân quyền & Tuân thủ** | [Bảo vệ dữ liệu nhạy cảm, Audit Log, quy định pháp lý, chính sách Store] | `[CONFIRMED/TBD]` |
| `NFR-05` | **Lưu trữ & Sao lưu dữ liệu (Retention)** | [Thời gian lưu trữ lịch sử giao dịch/chứng từ theo quy định] | `[CONFIRMED/TBD]` |
| `NFR-06` | **Tương thích môi trường** | [Trình duyệt, phiên bản OS, thiết bị phần cứng đặc thù nếu có] | `[CONFIRMED/TBD]` |

---

## 8. Tiêu chí Nghiệm thu, Lộ trình & Quản trị Dự án `[Mandatory]`

> **[BA GUIDE – XÓA KHI GỬI KHÁCH HÀNG]:** `BAC-xx` là tiêu chí ở mức nghiệp vụ để Khách hàng nghiệm thu sản phẩm (đầu vào cho `AC-xx` chi tiết trong SRS). Mục 8.3 phải gom đủ mọi `[TBD]` và `[ASSUMPTION]` trong toàn bộ tài liệu.

### 8.1. Tiêu chí nghiệm thu nghiệp vụ (`BAC-xx`) `[Mandatory]`
| BAC ID | Liên kết (`BO-xx` / `REQ-xx`) | Tiêu chí chấp nhận từ góc độ nghiệp vụ | Phương thức kiểm chứng |
|---|---|---|---|
| `BAC-01` | `BO-01` / `REQ-01` | [Mô tả điều kiện cụ thể để Khách hàng xác nhận đạt yêu cầu] | [UAT / Báo cáo đối soát / Vận hành thử] |

### 8.2. Lộ trình phát hành dự kiến (Release Roadmap) `[Conditional]`
| Phase / Milestone | Phạm vi chính (`MOD-xx` / `FEAT-xx`) | Mốc thời gian dự kiến | Điều kiện Go-live |
|---|---|---|---|
| Phase 1 | [Nhập phạm vi] | `[DD/MM/YYYY]` | [Nhập điều kiện] |

### 8.3. Điểm mở cần chốt (`Q-xx`) `[Mandatory – Ghi [N/A] nếu đã chốt hết]`
| ID | Hạng mục liên quan | Câu hỏi / Giả định cần xác nhận | Người phụ trách | Hạn chốt | Trạng thái |
|---|---|---|---|---|---|
| `Q-01` | [Nhập mục / Mã ID] | [Nhập câu hỏi hoặc giả định] | [Nhập tên] | `[DD/MM/YYYY]` | `Open / Closed` |

### 8.4. Quản trị Rủi ro (`RSK-xx`) `[Optional / Conditional]`
| Risk ID | Mô tả rủi ro (Nghiệp vụ / Phạm vi / Phụ thuộc) | Mức độ (Cao / Trung bình / Thấp) | Phương án giảm thiểu | Người phụ trách |
|---|---|---|---|---|
| `RSK-01` | [Nhập mô tả rủi ro] | [Nhập mức độ] | [Nhập phương án] | [Nhập tên] |

### 8.5. Nhật ký quyết định (`DEC-xx`) `[Conditional]`
| DEC ID | Ngày | Quyết định đã thống nhất | Lý do | Người phê duyệt |
|---|---|---|---|---|
| `DEC-01` | `[DD/MM/YYYY]` | [Nhập nội dung quyết định] | [Nhập lý do] | [Nhập tên] |

---

## 9. Phê duyệt & Ký xác nhận (Approval / Sign-off) `[Mandatory]`

> Bằng việc ký xác nhận dưới đây, các bên thống nhất rằng các yêu cầu nghiệp vụ, phạm vi triển khai và quy tắc cốt lõi trong tài liệu này phản ánh đúng nhu cầu của dự án và làm cơ sở chính thức cho giai đoạn đặc tả kỹ thuật (SRS) và phát triển sản phẩm. Mọi thay đổi sau thời điểm phê duyệt sẽ được thực hiện theo quy trình quản lý thay đổi (Change Request).

| Vai trò | Họ và tên | Bộ phận / Tổ chức | Trạng thái duyệt | Ngày xác nhận | Chữ ký / Xác nhận |
|---|---|---|---|---|---|
| **Đại diện Khách hàng / Sponsor** | [Nhập họ tên] | [Nhập tổ chức] | `[ ] Approved` / `[ ] Comments` | `[DD/MM/YYYY]` | |
| **Product Owner / Đại diện Nghiệp vụ** | [Nhập họ tên] | [Nhập bộ phận] | `[ ] Approved` / `[ ] Comments` | `[DD/MM/YYYY]` | |
| **Project Manager / BA Lead** | [Nhập họ tên] | [Nhập bộ phận] | `[ ] Approved` / `[ ] Comments` | `[DD/MM/YYYY]` | |
| **Tech Lead / Solution Architect** | [Nhập họ tên] | [Nhập bộ phận] | `[ ] Approved` / `[ ] Comments` | `[DD/MM/YYYY]` | |