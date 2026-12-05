---
name: project-status
description: Liệt kê tiến độ dự án Anki DevOps Saver theo 3 nhóm Đã làm / Đang làm / Dự định làm, đọc từ README.md và trạng thái git. Dùng skill này mỗi khi người dùng hỏi "đã làm gì", "đang làm gì", "việc cần làm", "dự định", "tiến độ", "những việc đã làm và dự định", "todo", "roadmap", hoặc muốn xem tổng quan công việc của extension, kể cả khi họ không nhắc tới README.
---

# Tiến độ dự án: Đã làm / Đang làm / Dự định làm

README.md là nơi người dùng ghi danh sách công việc, nên đó là nguồn chính. Git bổ sung phần "đang làm" mà README thường không ghi: code chưa commit, nhánh chưa merge.

## Bước 1: Đọc README.md

Đọc `README.md` ở thư mục gốc dự án và tìm các phần sau (tên có thể hơi khác, đọc theo ý nghĩa):

| Phần trong README | Thuộc nhóm |
|---|---|
| `### Đã làm` (các dòng `- [x]`) | Đã làm |
| `## Lịch sử thay đổi` (các bản 0.x.0) | Đã làm, dùng để biết phiên bản và chi tiết |
| `### Đang làm` (nếu có) | Đang làm |
| `## Việc cần làm` (các dòng `- [ ]`, trừ phần Đã làm bên dưới) | Dự định làm |

Giữ nguyên các dòng con (gạch đầu dòng thụt vào) của mỗi việc, rút gọn nếu quá dài. Bỏ qua phần hướng dẫn cài đặt và sử dụng vì không phải công việc.

## Bước 2: Xem trạng thái git

Chạy các lệnh sau trong thư mục dự án:

```
git branch --show-current
git status --short
git log --oneline -5
git log --oneline main..HEAD
```

Từ kết quả, xác định thêm cho nhóm **Đang làm**:
- File đã sửa nhưng chưa commit. Bỏ qua `.claude/` vì đó là cài đặt máy, không phải code.
- Nhánh hiện tại có commit chưa merge vào `main`: ghi số commit và tên nhánh.
- Commit chưa push: kiểm tra bằng `git status -sb` (dòng đầu có `ahead N`).

Nếu một việc trong "Việc cần làm" trùng với file đang sửa dở, chuyển việc đó sang **Đang làm**.

## Bước 3: Trình bày

Trả lời bằng tiếng Việt, theo mẫu:

```
**Phiên bản hiện tại:** <version trong manifest.json> · nhánh `<branch>`

## ✅ Đã làm
| Bản | Nội dung |
|---|---|
| 0.x.0 | ... |
(việc không gắn phiên bản thì để cột Bản là "–")

## 🔨 Đang làm
- ...
(không có gì thì ghi "Không có việc nào đang dở.")

## 📋 Dự định làm
- [ ] ...
```

Sắp xếp Đã làm từ bản cũ đến bản mới. Chỉ liệt kê những gì có trong README và git, không tự thêm việc mới. Nếu thấy README và git mâu thuẫn (ví dụ README ghi đã làm nhưng code chưa commit), nêu ngắn gọn ở cuối.
