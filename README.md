# Anki DevOps Saver

Extension Chrome (Manifest V3) để lưu từ vựng kỹ thuật vào Anki trong lúc đọc tài liệu (K8s, OpenShift, cloud…).
Xem video thì vẫn dùng eJOY bản free. Extension này chỉ làm việc "bôi đen → lưu".

## Cách dùng

1. Bôi đen thuật ngữ, chuột phải chọn **Lưu vào Anki**, hoặc nhấn **Alt+Shift+T**.
2. Hộp thoại hiện ra với thuật ngữ và câu ngữ cảnh. Nhập nghĩa (có thể bỏ trống), hoặc bấm **✨ Giải thích** để AI (Claude hoặc DeepSeek) điền nghĩa theo ngữ cảnh.
3. Bấm **Lưu** (hoặc Ctrl+Enter). `Esc` để huỷ.

Thẻ tạo trong deck `DevOps Vocab`:

- **Mặt trước:** thuật ngữ.
- **Mặt sau:** ghi chú/nghĩa, câu ngữ cảnh (thuật ngữ được in đậm), link nguồn.
- **Tag:** `devops` và `src::<tên miền>`, ví dụ `src::kubernetes.io`.

**Anki đang tắt vẫn lưu được.** Nếu Anki chưa mở, thẻ được lưu tạm vào hàng đợi trên máy (số trên icon extension là số thẻ đang chờ). Extension tự đẩy các thẻ này vào Anki khi bạn lưu từ tiếp theo lúc Anki đang mở, khi Chrome khởi động, và cứ 2 phút một lần nếu còn thẻ chờ. Trang Options có danh sách thẻ chờ, nút **Đồng bộ ngay** và nút xoá từng thẻ. Thẻ đã có sẵn trong deck sẽ bị bỏ qua khi đồng bộ.

> Hướng dẫn có ảnh chụp: [docs/huong-dan-su-dung.html](docs/huong-dan-su-dung.html) (mở bằng trình duyệt).

## Setup

1. **Cài AnkiConnect:** trong Anki, Tools → Add-ons → Get Add-ons, nhập mã `2055492159`, rồi khởi động lại Anki.
2. **Load extension:** xem [Cài extension vào Chrome](#cài-extension-vào-chrome) bên dưới.
3. **Cho phép CORS (hay quên nhất):** bấm vào icon extension để mở trang Options. Copy origin `chrome-extension://...` hiển thị ở đó, thêm vào `webCorsOriginList` trong config AnkiConnect, rồi **restart Anki**. Thiếu bước này bạn sẽ gặp lỗi HTTP 403.

Bấm **Kiểm tra kết nối Anki** trên trang Options. Nếu Anki để giao diện tiếng Việt, tên note type và tên trường có thể khác `Basic / Front / Back`. Trang Options sẽ liệt kê các note type và trường đang có để bạn sửa cho khớp.

### Cài extension vào Chrome

Chrome nạp extension từ một thư mục **trên chính máy đang chạy Chrome**. Nếu Chrome chạy trên máy khác với máy chứa mã nguồn này, copy file `anki-devops-saver.zip` sang máy đó và giải nén ra một thư mục cố định (đừng xoá thư mục này sau khi cài).

1. Gõ `chrome://extensions` vào thanh địa chỉ.
2. Bật **Developer mode** (Chế độ dành cho nhà phát triển) ở góc trên bên phải.
3. Bấm **Load unpacked** (Tải tiện ích đã giải nén) ở góc trên bên trái.
4. Chọn **thư mục** có file `manifest.json` nằm ngay bên trong (không chọn file zip, không chọn thư mục cha). Chọn sai thì Chrome báo "Manifest file is missing".
5. Ô **Anki DevOps Saver** hiện ra trong danh sách.

**Không thấy icon trên thanh công cụ?** Chrome ẩn icon extension mới vào menu mảnh ghép 🧩 ở góc trên bên phải. Bấm 🧩 rồi bấm ghim 📌 cạnh Anki DevOps Saver. Nếu trong menu 🧩 không có, extension chưa được cài: làm lại các bước trên.

### Cập nhật bản mới (Reload)

1. Nếu Chrome ở máy khác: copy `anki-devops-saver.zip` mới sang, giải nén **đè** lên thư mục cũ.
2. Mở `chrome://extensions`, tìm ô Anki DevOps Saver, bấm **mũi tên tròn ⟳** ở góc dưới bên phải ô.
3. Tải lại (F5) trang web đang đọc rồi mới thử bôi đen từ.

Không thấy nút ⟳: bật Developer mode. Không thấy ô Anki DevOps Saver: extension chưa được cài.

### Dùng trên 2 máy (đồng bộ qua AnkiWeb)

AnkiConnect chỉ chạy khi Anki đang mở, nên mỗi máy cần có đủ Anki, AnkiConnect và extension. Thẻ đi giữa các máy nhờ tính năng Sync miễn phí của AnkiWeb.

1. Tạo tài khoản tại ankiweb.net.
2. Trên **từng máy**: mở Anki, bấm **Sync**, đăng nhập cùng một tài khoản. Lần đầu, nếu cả hai máy đều có dữ liệu, chọn **Upload** trên máy có dữ liệu cần giữ, rồi **Download** trên máy kia.
3. Bật **Tools → Preferences → Syncing → Automatically sync on profile open/close**.
4. (Nên làm) Cho Anki tự mở khi bật máy: `Win+R` → `shell:startup` → copy shortcut Anki vào thư mục đó.
5. Trên **từng máy**: mở trang Options của extension, lấy origin `chrome-extension://...` của máy đó, thêm vào `webCorsOriginList`. ID extension có thể khác nhau giữa hai máy. Nhập lại API key và các cài đặt, vì `chrome.storage.local` không tự đồng bộ.

Lưu ý:
- Deck, note type và tên trường phải giống nhau trên hai máy.
- Sửa note type, xoá deck hay chạy Check Database có thể buộc **đồng bộ toàn bộ một chiều**, làm mất thay đổi chưa Sync ở máy kia. Vì vậy hãy làm các việc này trên một máy và Sync xong rồi mới mở máy còn lại.
- Lưu cùng một từ trên hai máy trước khi Sync sẽ tạo thẻ trùng. Khi đó xoá bớt một thẻ.

## Giải thích nghĩa bằng AI (tuỳ chọn)

Trên trang Options, chọn nhà cung cấp, dán API key, rồi bấm **Lưu cài đặt**. Extension gửi thuật ngữ và câu ngữ cảnh đi, nhận về nghĩa tiếng Việt đúng ngữ cảnh DevOps. Các từ như *pod*, *ingress*, *taint* được giữ nguyên thay vì dịch máy móc.

| Nhà cung cấp | Model | Ghi chú |
|---|---|---|
| Claude (Anthropic) | Opus 5.5 (mặc định), Sonnet 5.5, Haiku 5.5 | Key tại console.anthropic.com. Haiku 5.5 rẻ nhất, đủ dùng cho tra từ. |
| DeepSeek | `deepseek-flash` (mặc định), `deepseek-v4-pro` | Key tại platform.deepseek.com. Rẻ hơn ngoài giờ cao điểm. Extension tắt chế độ thinking để trả lời nhanh. |

- Tuỳ chọn *Tự động giải thích* sẽ gọi AI ngay khi hộp thoại mở.
- API key chỉ lưu trong `chrome.storage.local` trên máy và chỉ được gửi tới API của nhà cung cấp đang chọn.

## Cấu trúc

```
manifest.json     # MV3, context menu, phím tắt Alt+Shift+T
background.js     # service worker: mở hộp thoại, gọi AnkiConnect / AI
content.js        # inject khi cần: lấy selection + câu ngữ cảnh, hiển thị hộp thoại
options.html/js   # cài đặt, hiển thị origin cho CORS, kiểm tra note type
lib/settings.js   # giá trị mặc định
lib/anki.js       # client AnkiConnect (API v6)
lib/queue.js      # hàng đợi offline khi Anki chưa mở
lib/prompt.js     # prompt giải thích dùng chung
lib/claude.js     # gọi Claude Messages API
lib/deepseek.js   # gọi DeepSeek Chat Completions API
docs/             # hướng dẫn có ảnh (huong-dan-su-dung.html) + ảnh chụp
anki-devops-saver.zip  # bản đóng gói để copy sang máy chạy Chrome
```

## Hạn chế

- Không chạy trên `chrome://`, Chrome Web Store hay trình xem PDF tích hợp (Chrome chặn inject script ở đó).
- Thẻ trùng thuật ngữ trong cùng deck sẽ bị AnkiConnect từ chối ("duplicate").

## Kết quả test (30/11/2026)

| Hạng mục | Kết quả | Ghi chú |
|---|---|---|
| Gọi DeepSeek (`deepseek-flash`, tắt thinking) | Đạt | Request thật của extension: HTTP 200, 1,3 s, 301 token vào / 74 ra. |
| Lấy câu ngữ cảnh trên kubernetes.io | Đạt | Lấy đúng câu chứa từ được bôi đen, kể cả câu có "e.g." |
| Hộp thoại: hiển thị, Giải thích, Lưu, giao diện tối | Đạt | Code hộp thoại thật, chạy trong tab web thường. |
| Trang Options | Đạt | Đổi nhà cung cấp thì đổi ô nhập tương ứng. |
| Menu chuột phải, phím tắt (lúc test là Alt+Shift+A) | Chưa test | Trình duyệt tự động không bấm được menu hệ thống và phím tắt extension. |
| Lưu thẻ thật vào Anki | Chưa test | Máy test không có Anki; bước Lưu dùng phản hồi giả lập. |

## Lịch sử thay đổi

- **0.4.0**
  - Hàng đợi offline: Anki tắt thì thẻ được lưu tạm và tự đẩy vào Anki sau (khi lưu từ mới, khi Chrome khởi động, mỗi 2 phút). Badge trên icon hiện số thẻ chờ. Trang Options có danh sách thẻ chờ và nút **Đồng bộ ngay**.
  - Thêm quyền `alarms` (dùng cho việc thử lại định kỳ).
  - Đổi phím tắt mặc định từ Alt+Shift+A sang **Alt+Shift+T**. Bản đã cài sẵn giữ phím cũ: đổi tay tại `chrome://extensions/shortcuts`.

- **0.3.1**
  - Ô nghĩa trong hộp thoại tự giãn cao vừa với câu giải thích của AI.
  - Thêm hướng dẫn có ảnh (`docs/`), hướng dẫn cài/reload extension, kết quả test.
- **0.3.0**
  - Thêm DeepSeek làm nhà cung cấp AI thứ hai (`deepseek-flash`, `deepseek-v4-pro`), chọn trong trang Options.
  - Prompt giải thích dùng chung cho mọi nhà cung cấp (`lib/prompt.js`).
  - Sửa lỗi: câu chứa "e.g." hoặc số phiên bản như "v1.2" bị bỏ qua khi lấy câu ngữ cảnh.
- **0.2.0**
  - Nút ✨ Giải thích: Claude giải thích nghĩa theo ngữ cảnh bằng tiếng Việt (Opus 5.5 / Sonnet 5.5 / Haiku 5.5).
- **0.1.0**
  - Bôi đen → chuột phải hoặc Alt+Shift+A → nhập nghĩa → lưu thẻ vào deck `DevOps Vocab` qua AnkiConnect, kèm câu ngữ cảnh, link nguồn và tag `src::<tên miền>`.
"# anki-vocabulary" 
