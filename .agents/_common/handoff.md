# Mẫu bàn giao

Kết quả ghi vào `docs/planning/features/FEAT-<số>-<tên-ngắn>/`. Trả về cho orchestrator đúng mẫu dưới, ngắn gọn, không dán lại cả file.

```
Trạng thái: DONE | BLOCKED | NEEDS_DECISION
Tóm tắt (tối đa 5 dòng):
File đã ghi:
Đã kiểm chứng (đọc ở file nào, dòng nào):
Giả định, rủi ro, chưa kiểm:
Câu hỏi cần grace quyết:
```

- Chưa đọc code thì ghi "chưa kiểm chứng", không khẳng định.
- Việc thuộc quyết định nghiệp vụ: không tự đoán, trả `NEEDS_DECISION`.
