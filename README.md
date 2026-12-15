# Anki DevOps Saver

Extension Chrome (Manifest V3) để lưu từ vựng kỹ thuật vào Anki trong lúc đọc tài liệu (K8s, OpenShift, cloud…).
Xem video thì vẫn dùng eJOY bản free. Extension này làm việc "bôi đen → lưu", và dịch cả câu hoặc đoạn văn (0.23.0).

## Cách dùng

1. Bôi đen thuật ngữ bằng chuột là **hộp thoại tự mở** (mặc định; đổi thành "hiện icon, bấm mới mở" hoặc "không làm gì" trong Options → Giao diện → **Khi bôi đen từ hoặc cụm từ**). Cũng mở được bằng chuột phải chọn **Lưu vào Anki** hoặc **Alt+Shift+T**. Hộp thoại lưu từ dành cho **một từ hoặc cụm từ ngắn** (tối đa 8 từ, 80 ký tự, không chứa dấu kết thúc câu); bôi đen cả câu hoặc đoạn văn thì mở **hộp thoại dịch đoạn** (xem mục [Dịch đoạn văn](#dịch-đoạn-văn) bên dưới). Hộp thoại không tự mở khi bôi đen chữ trong ô nhập liệu; bôi đen bằng bàn phím (Shift + mũi tên) thì hiện icon nhỏ cạnh chữ thay vì tự mở.
2. Hộp thoại tự chọn vị trí và cỡ theo độ dài chữ bôi đen: **1–2 từ** thì hộp cỡ vừa hiện **ngay dưới, lệch về bên phải** chữ, không che dòng chữ đang đọc (sát đáy màn hình thì lên phía trên chữ), **từ 3 từ trở lên** thì hộp to hơn hiện **giữa màn hình**. Hộp tự canh lại khi AI điền nội dung làm nó cao lên, không tràn khỏi màn hình. Trong hộp: thuật ngữ kèm phiên âm IPA, trạng thái Anki (*Anki sẵn sàng* / *Anki tắt · sẽ lưu tạm*), câu ngữ cảnh một dòng (bấm để xem cả câu). Nội dung chia 3 tab, tab nào có nội dung thì có chấm xanh:
   - **Nghĩa**: dòng loại từ kèm nghĩa ngắn, rồi ô **giải thích** (tối đa 2 câu, thêm 1 dòng ghi chú ngữ cảnh kỹ thuật như `Cloud: …` nếu có).
     - **Từ đơn**: mỗi dòng một từ loại, dòng đầu là loại đúng ngữ cảnh, vd `N: vết đánh dấu` / `V: đánh dấu`.
     - **Cụm từ**: chỉ **một dòng** cho cả cụm, vd `NP: không đủ tiền (số dư)`, không liệt kê từ loại của từng chữ trong cụm. IPA có cho cả cụm.
     - Nhãn từ đơn: **N** danh từ, **V** động từ, **Adj** tính từ, **Adv** trạng từ, **Prep** giới từ, **Pron** đại từ, **Conj** liên từ, **Det** từ hạn định, **Interj** thán từ, **Abbr** từ viết tắt.
     - Nhãn cụm từ: **NP** cụm danh từ, **VP** cụm động từ, **PhrV** phrasal verb (vd `roll back`), **AdjP** cụm tính từ, **AdvP** cụm trạng từ, **PrepP** cụm giới từ, **Idiom** thành ngữ.
   - **Ví dụ**: một câu ví dụ tiếng Anh kèm bản dịch. Với cụm từ có thêm mục **Hay đi với**: 2–3 cụm hay dùng (collocation), vd `due to insufficient funds`.
   - **Đồng / Trái nghĩa**: mỗi dòng một từ dạng `mark /mɑːrk/ – đánh dấu`.
   - **Họ từ** (word family): các từ cùng gốc, mỗi dòng dạng `deployment /dɪˈplɔɪmənt/ (N) – sự triển khai`. Cụm từ thường không có, trừ dạng gộp phổ biến (`roll back` → `rollback`).

   Có OpenAI API key (danh mục **Giọng đọc**) thì có nút **🔊** cạnh thuật ngữ để nghe phát âm, và nút **🔊 Nghe câu ví dụ** trong tab Ví dụ (chỉ đọc phần tiếng Anh, bỏ bản dịch trong ngoặc).

   Mọi ô đều sửa được và có thể bỏ trống. Bấm **✨ AI** (cạnh nút Lưu) để AI (Claude hoặc DeepSeek) điền tất cả theo ngữ cảnh. AI chỉ điền vào ô còn trống, riêng ô nghĩa thì nối thêm. Từ không có trái nghĩa phù hợp thì AI để trống, không bịa. Nút AI chỉ hiện khi đã nhập API key.
3. Chọn deck bằng nút **📚** ở góc dưới bên trái (mặc định là deck lần trước), rồi bấm **Lưu vào Anki** (hoặc Ctrl+Enter). `Esc` hoặc ✕ để đóng. Hộp thoại che mất chữ? Giữ chuột trái ở tiêu đề hoặc chỗ trống bất kỳ (không phải ô nhập, nút bấm) rồi kéo sang chỗ khác.
4. Hộp thoại thu thành thông báo nhỏ, tự tắt sau 4 giây. Bấm **Hoàn tác** nếu lưu nhầm (xoá thẻ khỏi Anki, hoặc khỏi hàng đợi nếu Anki đang tắt).

Thẻ vào deck chọn ở nút **📚**. Danh sách deck lấy từ Anki; deck con hiện thụt lề (`DevOps::Kubernetes`); **＋ Deck mới…** để gõ tên deck mới, deck được tạo khi lưu. Hộp thoại nhớ deck chọn lần trước; deck mặc định (`DevOps Vocab`) đặt ở Options → Thẻ Anki. Nếu thuật ngữ đã có trong Anki, chip góc trên báo "Đã có ở <deck>" (vẫn lưu được vào deck khác) hoặc "Đã có trong deck này" (Anki sẽ không lưu trùng). Khi Anki tắt vẫn chọn được deck từ danh sách lần trước, thẻ chờ giữ đúng deck.

Thẻ gồm:

- **Mặt trước:** thuật ngữ và IPA trên cùng một dòng, ví dụ `taint /teɪnt/` (IPA chữ nhỏ, nhạt hơn).
- **Mặt sau:** mở đầu bằng nút phát âm thuật ngữ, rồi chia mục có tiêu đề: Từ loại (loại đúng ngữ cảnh in đậm), Giải thích, Ví dụ, Hay đi với, Đồng nghĩa, Trái nghĩa, Họ từ, Ngữ cảnh (thuật ngữ in đậm ở câu ví dụ và câu ngữ cảnh), link nguồn. Mục trống thì không hiện. Nếu bật lưu âm thanh, ở đầu mặt sau và cạnh câu ví dụ có file mp3 (`[sound:...]`), nghe được khi ôn trong Anki và AnkiDroid. Mặc định thẻ luôn có giọng đọc: phần đã nghe bằng 🔊 lấy lại trên máy, phần chưa nghe được tạo bằng OpenAI khi lưu (chế độ **Tiết kiệm** trong Options chỉ kèm âm thanh đã nghe). Thẻ được lưu ngay với phần chữ, âm thanh được gắn vào ngay sau đó; thông báo đổi từ "đang thêm âm thanh…" sang 🔊 khi xong.
- **Tag:** `devops` và `src::<tên miền>`, ví dụ `src::kubernetes.io`.

**Anki đang tắt vẫn lưu được.** Nếu Anki chưa mở, thẻ được lưu tạm vào hàng đợi trên máy (số trên icon extension là số thẻ đang chờ). Extension tự đẩy các thẻ này vào Anki khi bạn lưu từ tiếp theo lúc Anki đang mở, khi Chrome khởi động, và cứ 2 phút một lần nếu còn thẻ chờ. Danh mục **Hàng đợi** trong trang Options có danh sách thẻ chờ, nút **Đồng bộ ngay** và nút xoá từng thẻ. Thẻ đã có sẵn trong deck sẽ bị bỏ qua khi đồng bộ.

> Hướng dẫn có ảnh chụp: [docs/huong-dan-su-dung.html](docs/huong-dan-su-dung.html) (mở bằng trình duyệt).

## Dịch đoạn văn

Bôi đen một câu hoặc đoạn văn (tối đa **1.500 ký tự**, khoảng 1–2 đoạn) để AI dịch sang tiếng Việt. Có 4 cách mở:

1. **Nút "Dịch" cạnh chữ** (mặc định): bôi đen bằng chuột thì cạnh chữ hiện một nút nhỏ có logo và chữ **Dịch**, bấm vào mới dịch. Không tự mở vì người ta hay bôi đen đoạn văn chỉ để copy, và mỗi lần dịch là một lần gọi AI. Đổi trong Options → Giao diện → **Khi bôi đen câu hoặc đoạn văn**: nút bấm / tự mở / không làm gì. Ai đã đặt "Không làm gì" cho từ ở bản cũ thì mục này cũng là "Không làm gì".
2. **Chuột phải → Dịch đoạn: "…"** (dòng **Lưu vào Anki** cũng mở hộp thoại dịch khi chữ bôi đen là đoạn văn).
3. **Alt+Shift+T** tự nhận biết: từ hoặc cụm ngắn thì mở hộp thoại lưu từ, câu hoặc đoạn văn thì mở hộp thoại dịch.
4. **Bấm icon extension** trên thanh công cụ: menu nhỏ có **📄 Dịch đoạn đang bôi đen**, **➕ Lưu từ đang bôi đen**, ô **dán đoạn văn** để dịch ngay trong menu (cho chữ không bôi đen được trên trang: trình xem PDF, trang `chrome://`, ứng dụng khác), **⚙️ Cài đặt** và số thẻ đang chờ. Trước đây bấm icon là mở trang Options.

Hộp thoại dịch đoạn hiện to ở giữa màn hình, AI dịch ngay khi mở (cần API key Claude hoặc DeepSeek):

- Tiêu đề và hàng nút dưới cùng (📚 deck, ✨ Dịch lại, **Lưu vào Anki**) luôn hiện; chỉ phần giữa cuộn.
- **Đoạn gốc** thu gọn 3 dòng, các thuật ngữ được tô vàng; **Xem cả đoạn ▾** / **Thu gọn ▴** khi đoạn dài.
- **Bản dịch**: đầy đủ, sát nghĩa, giữ nguyên thuật ngữ kỹ thuật (pod, node, rollout…) và cách chia đoạn; có nút copy. Bản dịch dài thì cuộn trong khung của nó.
- **Thuật ngữ trong đoạn** (tiêu đề ghi số từ): 3–6 từ đáng học theo thứ tự xuất hiện, mỗi từ có pill loại từ, IPA, nghĩa ngắn, **🔊** (nếu có key OpenAI) và nút **＋** để lưu từ. Danh sách cao tối đa khoảng 4 dòng, nhiều hơn thì cuộn riêng, đáy mờ dần báo còn từ bên dưới. Bấm ＋ thì hộp thoại lưu từ quen thuộc mở cho từ đó, câu ngữ cảnh lấy từ đoạn văn, AI giải thích đầy đủ như khi bôi đen từ; đóng hoặc lưu xong thì quay lại bản dịch, từ đã lưu hiện **✓** xanh.
- **✏️ Chỉnh sửa** để sửa bản dịch hoặc danh sách thuật ngữ; **✨ Dịch lại** để AI dịch lại.
- **Lưu vào Anki** (tuỳ chọn, Ctrl+Enter): một thẻ với **mặt trước** là đoạn tiếng Anh (canh trái, thuật ngữ in đậm), **mặt sau** là bản dịch, danh sách thuật ngữ và link nguồn. Thẻ có thêm tag `passage`, không có âm thanh (không đọc cả đoạn). Có chọn deck 📚, Hoàn tác, và hàng đợi khi Anki tắt như thẻ từ.

Không có API key thì hộp thoại vẫn mở, bạn tự nhập bản dịch. Bôi đen quá 1.500 ký tự thì hiện thông báo, không gửi gì cho AI. Trong menu của icon extension không có nút ➕ (hộp thoại lưu từ chỉ chạy trên trang web).

## Setup

1. **Cài AnkiConnect:** trong Anki, Tools → Add-ons → Get Add-ons, nhập mã `2055492159`, rồi khởi động lại Anki.
2. **Load extension:** xem [Cài extension vào Chrome](#cài-extension-vào-chrome) bên dưới.
3. **Cho phép CORS (hay quên nhất):** bấm vào icon extension rồi chọn **⚙️ Cài đặt** để mở trang Options (danh mục **Kết nối**). Copy origin `chrome-extension://...` hiển thị ở đó, thêm vào `webCorsOriginList` trong config AnkiConnect, rồi **restart Anki**. Thiếu bước này bạn sẽ gặp lỗi HTTP 403.

Bấm **Kiểm tra kết nối Anki** ở danh mục **Kết nối**. Nếu Anki để giao diện tiếng Việt, tên note type và tên trường có thể khác `Basic / Front / Back`. Kết quả kiểm tra sẽ liệt kê các note type và trường đang có để bạn sửa cho khớp ở danh mục **Thẻ Anki**.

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

## Trang Options (cài đặt)

Bấm icon extension rồi chọn **⚙️ Cài đặt** (hoặc chuột phải icon → **Tùy chọn**) để mở. Menu bên trái chia theo danh mục:

| Danh mục | Nội dung |
|---|---|
| 🔌 Kết nối | Origin cho CORS, AnkiConnect URL, nút Kiểm tra kết nối |
| 🗂 Thẻ Anki | Deck mặc định, note type, tên trường mặt trước/sau, tag mặc định |
| ✨ AI | Nhà cung cấp, API key, model, tự động giải thích |
| 🔊 Giọng đọc | OpenAI API key, model (mặc định `tts-1`) và giọng TTS, nút Nghe thử, lưu giọng đọc vào thẻ (luôn tạo / tiết kiệm), tự đọc khi mở hộp thoại, bộ đếm số lần gọi API / lấy từ cache |
| 🎨 Giao diện | Kích thước, cỡ chữ, sáng/tối, nhớ vị trí, xem trước |
| ⏱ Hàng đợi | Thẻ lưu lúc Anki tắt, Đồng bộ ngay (số bên cạnh là số thẻ chờ) |
| ℹ️ Giới thiệu | Phiên bản, phím tắt hiện tại, link hướng dẫn |

Thanh dưới cùng có **một nút Lưu cài đặt chung** (hoặc Ctrl+S) và nút **Hoàn tác thay đổi**. Danh mục nào có thay đổi chưa lưu sẽ có dấu ● trên menu. Đóng trang khi chưa lưu, trình duyệt sẽ hỏi lại.

## Giao diện hộp thoại

Trang Options, danh mục **Giao diện**, chỉnh bằng thanh trượt và có hộp thoại mẫu xem trước ngay bên dưới:

| Tuỳ chọn | Mặc định | Khoảng |
|---|---|---|
| Chiều rộng hộp thoại | 340px | 280–600px. Cụm từ 3 từ trở lên mở rộng gấp ~1,5 lần (tối đa 640px), ô nhập cao hơn ~1,4 lần. |
| Cỡ chữ | 14px | 12–20px |
| Chiều cao tối đa ô nghĩa / các ô nhỏ (từ loại, ví dụ, đồng/trái nghĩa) | 220px / 120px | 100–500px / 60–300px |
| Thông báo "Đã lưu" tự tắt sau | 4 giây | 2–15 giây |
| Giao diện | Tự động theo hệ thống | Tự động / Sáng / Tối |
| Khi bôi đen từ hoặc cụm từ | Tự mở hộp thoại | **Tự mở hộp thoại** / **Hiện icon nhỏ cạnh chữ, bấm vào mới mở** / **Không làm gì** (chỉ mở bằng menu chuột phải hoặc Alt+Shift+T). Bật Tự giải thích hoặc Tự đọc thì mỗi lần bôi đen gọi API một lần. |
| Khi bôi đen câu hoặc đoạn văn | Nút "Dịch" | **Hiện nút nhỏ "Dịch" cạnh chữ, bấm vào mới dịch** / **Tự mở hộp thoại dịch đoạn** (mỗi lần bôi đen gọi AI một lần) / **Không làm gì** (dùng menu chuột phải, Alt+Shift+T hoặc icon extension). |
| Nhớ vị trí đã kéo | tắt | Bật thì hộp thoại mở lại đúng chỗ kéo lần trước. Nút **Đặt lại vị trí** để quay về vị trí tự động (cạnh chữ hoặc giữa màn hình). |

Bấm **Lưu cài đặt**, lần mở hộp thoại tiếp theo sẽ dùng giao diện mới. **Khôi phục mặc định** đưa mọi giá trị về như bảng trên (vẫn cần bấm Lưu).

### Các tab trong hộp thoại

Mọi tab hiện dạng **thẻ đọc**, không phải ô nhập, nên không còn gạch đỏ chính tả. Mỗi tab có nút **✏️ Chỉnh sửa** riêng để hiện ô nhập, sửa xong bấm **✓ Xong**. Tab còn trống thì bấm vào khung trống để tự nhập.

**Nghĩa**

- **Nghĩa cốt lõi**: mỗi loại từ một dòng, nhãn dạng pill (`N`, `V`, `Abbr`, `NP`…) và nghĩa tiếng Việt in đậm. Dòng đầu (nghĩa đúng ngữ cảnh) tô nền xanh, chữ lớn hơn. Nút ⧉ cuối dòng copy nhanh nghĩa đó.
- **Ngữ cảnh**: một hai câu giải thích theo câu đang đọc, chữ màu nhạt hơn.
- **Ghi chú chuyên ngành / bảo mật**: khung nhỏ nền nhạt. Ghi chú về bảo mật (Security, RBAC, TLS, token…) có 🛡️ nền đỏ nhạt, còn lại 💡 nền vàng nhạt.
- Cạnh tiêu đề mỗi khối có nhãn `→ Back` / `→ Extra` cho biết phần đó vào trường nào của thẻ Anki.

**Ví dụ**

- Câu tiếng Anh chữ lớn, thuật ngữ được tô vàng; 🔊 đọc câu (chỉ phần tiếng Anh), ⧉ copy câu.
- Bản dịch tiếng Việt ở dòng dưới, chữ nghiêng màu nhạt. Khi sửa, ghi bản dịch trong ngoặc ở cuối câu.
- **Hay đi với**: mỗi cụm một chip, thuật ngữ in đậm, bấm vào chip để copy.

**Đồng / Trái nghĩa**

- Hai nhóm ≈ Đồng nghĩa (viền xanh lá) và ≠ Trái nghĩa (viền đỏ). Mỗi từ: **từ** in đậm, IPA nhạt, nghĩa ở dòng dưới.
- 🔊 cạnh mỗi từ để nghe (chỉ gọi OpenAI khi bấm, nghe lại thì dùng cache); bấm vào chữ của từ để copy.
- Không có trái nghĩa thì hiện dòng nhạt "Không có từ trái nghĩa phù hợp."

**Họ từ**

- Mỗi từ có pill loại từ màu riêng: `N` xanh dương, `V` xanh lá, `Adj` tím, `Adv` cam; sắp theo N → V → Adj → Adv.
- Phần gốc chung với thuật ngữ được gạch chân (vd. un<u>taint</u>ed), có 🔊 và bấm để copy như tab Đồng / Trái nghĩa.

**Trường Extra / Notes** (Options → Thẻ Anki, tuỳ chọn): nghĩa cốt lõi luôn vào mặt sau. Điền tên một trường khác của note type (ví dụ `Extra`) thì phần ngữ cảnh và ghi chú vào trường đó, mặt sau gọn hơn. Để trống thì tất cả ở mặt sau như trước. Note type `Basic` mặc định không có trường Extra, cần thêm trong Anki (Tools → Manage Note Types → Fields) rồi bấm **Kiểm tra kết nối**.

## Giải thích nghĩa bằng AI (tuỳ chọn)

Trong trang Options, danh mục **AI**: chọn nhà cung cấp, dán API key, rồi bấm **Lưu cài đặt**. Extension gửi thuật ngữ và câu ngữ cảnh đi, nhận về nghĩa tiếng Việt đúng ngữ cảnh DevOps. Các từ như *pod*, *ingress*, *taint* được giữ nguyên thay vì dịch máy móc.

| Nhà cung cấp | Model | Ghi chú |
|---|---|---|
| Claude (Anthropic) | Opus 5.5 (mặc định), Sonnet 5.5, Haiku 5.5 | Key tại console.anthropic.com. Haiku 5.5 rẻ nhất, đủ dùng cho tra từ. |
| DeepSeek | `deepseek-flash` (mặc định), `deepseek-v4-pro` | Key tại platform.deepseek.com. Rẻ hơn ngoài giờ cao điểm. Extension tắt chế độ thinking để trả lời nhanh. |

- Tuỳ chọn *Tự động giải thích* sẽ gọi AI ngay khi hộp thoại mở.
- Dịch đoạn văn dùng cùng nhà cung cấp và model, gọi AI ngay khi mở hộp thoại dịch (mỗi lần mở là một lần gọi).
- API key chỉ lưu trong `chrome.storage.local` trên máy và chỉ được gửi tới API của nhà cung cấp đang chọn.

## Cấu trúc

```
manifest.json     # MV3, context menu, phím tắt Alt+Shift+T, icon, content script icon nổi, popup của icon
icons/            # icon16/32/48/128.png + icon.svg, vẽ bằng make_icons.py (Python thuần)
background.js     # service worker: mở hộp thoại, gọi AnkiConnect / AI
content.js        # inject khi cần: lấy selection + câu ngữ cảnh, hiển thị hộp thoại lưu từ hoặc dịch đoạn
popup.html/js     # menu khi bấm icon extension: dịch đoạn / lưu từ đang bôi đen, dán đoạn văn để dịch
options.html      # trang cài đặt: menu danh mục + thanh Lưu
options/          # code trang cài đặt, mỗi danh mục một file
  core.js         #   gắn ô [data-setting], theo dõi thay đổi, Lưu, chuyển danh mục
  connection.js ai.js voice.js appearance.js queue.js about.js
  main.js         #   điểm vào
lib/selection-icon.js # content script trên mọi trang: bôi đen thì tự mở hộp thoại, hoặc hiện icon / nút "Dịch" cạnh chữ (theo cài đặt)
lib/term.js       # phân loại chữ bôi đen: từ / cụm ngắn hay câu, đoạn văn (tối đa 1.500 ký tự)
lib/fields.js     # đọc các ô (câu ví dụ, dòng từ /IPA/ (loại) – nghĩa) cho thẻ đọc và mặt sau thẻ Anki
lib/settings.js   # giá trị mặc định, giới hạn của các tuỳ chọn giao diện
lib/dialog-ui.js  # CSS + markup hộp thoại, dùng chung cho trang web và bản xem trước ở Options
lib/passage-ui.js # hộp thoại dịch đoạn: đoạn gốc, bản dịch, thuật ngữ (🔊, ➕), lưu thẻ đoạn văn
lib/anki.js       # client AnkiConnect (API v6)
lib/queue.js      # hàng đợi offline khi Anki chưa mở
lib/prompt.js     # prompt giải thích từ và dịch đoạn, dùng chung cho mọi nhà cung cấp
lib/claude.js     # gọi Claude Messages API
lib/deepseek.js   # gọi DeepSeek Chat Completions API
lib/tts.js        # gọi OpenAI TTS, cache âm thanh (Cache Storage), tên file mp3 cho Anki
offscreen.html/js # trang ẩn phát âm thanh (CSP của trang web không chặn được)
docs/             # hướng dẫn có ảnh (huong-dan-su-dung.html) + ảnh chụp
anki-devops-saver.zip  # bản đóng gói để copy sang máy chạy Chrome
```

## Hạn chế

- Icon nổi, nút "Dịch" và việc tự mở hộp thoại cần extension được phép chạy trên trang (mặc định là **Trên tất cả các trang web**). Nếu bạn đã đổi Quyền truy cập trang web của extension thành "Khi nhấp" hoặc "Trên các trang web cụ thể", thì ở những trang khác chỉ phím tắt, menu chuột phải và icon extension còn mở được hộp thoại; bấm icon nổi sẽ hiện thông báo hướng dẫn.
- Không chạy trên `chrome://`, Chrome Web Store hay trình xem PDF tích hợp (Chrome chặn inject script ở đó). Chữ ở những chỗ này dịch được bằng cách dán vào menu của icon extension.
- Thẻ trùng thuật ngữ trong cùng deck sẽ bị AnkiConnect từ chối ("duplicate").

## Kết quả test (30/11 – 01/12/2026)

| Hạng mục | Kết quả | Ghi chú |
|---|---|---|
| Gọi DeepSeek (`deepseek-flash`, tắt thinking) | Đạt | Request thật của extension: HTTP 200, 1,3 s, 301 token vào / 74 ra. |
| Lấy câu ngữ cảnh trên kubernetes.io | Đạt | Lấy đúng câu chứa từ được bôi đen, kể cả câu có "e.g." |
| Hộp thoại: hiển thị, Giải thích, Lưu, giao diện tối | Đạt | Code hộp thoại thật, chạy trong tab web thường. |
| Trang Options | Đạt | Đổi nhà cung cấp thì đổi ô nhập tương ứng. |
| Trang Options theo danh mục (0.8.0) | Đạt (02/12, Chrome headless, API giả lập) | Đủ 6 danh mục, chấm ● khi chưa lưu, Lưu ghi đủ cài đặt, Hoàn tác, giao diện hẹp. Chưa thử trên extension thật. |
| Từ loại, đồng/trái nghĩa, popup chia tab (0.9.0) | Đạt (02/12, Chrome headless + node, AI giả lập) | 3 tab và chấm báo nội dung, sáng/tối, AI chỉ điền ô trống, Lưu gửi đủ trường, mặt sau thẻ chia mục, thẻ cũ trong hàng đợi vẫn lưu được, đọc được cả câu trả lời AI dạng cũ. Chưa gọi API Claude/DeepSeek thật. |
| Giọng đọc OpenAI TTS (0.10.0) | Đạt (03/12, node + Chrome headless, API giả lập) | 17 kiểm tra: đọc từ và câu ví dụ (bỏ bản dịch), cache không gọi API lần 2, lưu thẻ dùng lại âm thanh đã cache, 2 file mp3 + `[sound:]` ở mặt sau, key sai thì thẻ vẫn lưu và báo thiếu âm thanh, tắt lưu âm thanh, Anki tắt vẫn vào hàng đợi. Chưa gọi API OpenAI thật, chưa nghe thử trên extension thật. |
| Tách từ đơn / cụm từ (0.11.0) | Đạt (03/12, node + Chrome headless, AI giả lập) | 10 kiểm tra: cụm → một dòng NP, nhãn tiếng Việt/tiếng Anh đổi đúng (cụm danh từ → NP, noun → NP với cụm, phrasal verb → PhrV), từ đơn vẫn nhiều từ loại, giải thích + ghi chú không lặp nghĩa ngắn, collocation, đọc được câu trả lời bản 0.10, mặt sau thẻ có Giải thích và Hay đi với. Popup "insufficient funds" hiện đủ IPA cả cụm. Chưa gọi API thật. |
| Báo chữ bôi đen quá dài (0.16.1) | Đạt (03/12, node + Chrome headless) | 25 kiểm tra: từ, cụm 7 từ, `kube-apiserver`, `Node.js`, `v1.2.3` được nhận; đoạn văn 2 câu 24 từ (đoạn gây lỗi thật), 9 từ, 2 câu ngắn, trên 80 ký tự bị chặn; không bôi đen gì → thông báo thay cho `alert()`; đoạn dài → thông báo cảnh báo cạnh chữ, không mở hộp thoại, không gọi AI kể cả khi bật tự giải thích; phía nền cũng chặn; thông báo đóng bằng ✕, Esc, bấm chỗ khác. |
| Sửa lỗi 🔊 "Receiving end does not exist" (0.16.2) | Đạt (03/12, node, Chrome giả lập) | 6 kiểm tra: bấm 🔊 lần đầu mở trang phát âm thanh, lần sau dùng lại; Chrome tự đóng trang đó thì 🔊 mở lại; đóng đúng lúc đang gửi thì mở lại và gửi lại một lần; Chrome cũ không có `getContexts` vẫn chạy. Cùng bài test với code cũ báo đúng lỗi `Receiving end does not exist`. Chưa nghe thử trên extension thật. |
| Tab Nghĩa dạng thẻ đọc, trường Extra (0.17.0) | Đạt (03/12, node + Chrome headless, AI và Anki giả lập) | 30 kiểm tra node: AI trả riêng giải thích và ghi chú chuyên ngành, mặt sau có pill từ loại, nghĩa đầu in đậm, khung ghi chú 🛡️/💡, đặt trường Extra thì giải thích + ghi chú vào Extra và mặt sau không lặp lại, trường Extra trùng Back thì bỏ qua, hàng đợi giữ ghi chú, quy tắc 🛡️ không nhầm "author", "certain". 20 kiểm tra trên hộp thoại thật: mở ở chế độ đọc, pill Abbr/N, ngữ cảnh chữ nhạt, khung 🛡️, nhãn → Back / → Extra, tắt gạch đỏ chính tả ở cả 8 ô, Chỉnh sửa ↔ Xong, sửa xong thẻ đọc cập nhật, Lưu gửi đủ 3 phần, trạng thái trống. Ảnh chụp phát hiện và đã sửa lỗi thẻ đọc vẫn hiện khi đang sửa. Nút copy chỉ thử được phản hồi (headless không có clipboard), chưa thử copy thật và chưa thử trên Anki thật. |
| Thẻ đọc cho tab Ví dụ, Đồng / Trái nghĩa, Họ từ (0.18.0) | Đạt (04/12, node + Chrome headless, AI giả lập) | 26 kiểm tra node: tách câu ví dụ / bản dịch (cả khi có ngoặc giữa câu, dịch ở dòng 2), tách dòng `từ /IPA/ (loại) – nghĩa` (thiếu phần, dấu `-`, từ có gạch nối), sắp họ từ N → V → Adj → Adv, tìm gốc từ (deploy/deployment, taint/untainted), mặt sau thẻ có bản dịch nghiêng, pill màu theo loại từ, escape HTML, thẻ cũ vẫn tạo được. 23 kiểm tra trên hộp thoại thật: 3 tab mở ở chế độ đọc, tô thuật ngữ trong câu, 3 chip Hay đi với, 🔊 câu ví dụ và 🔊 từng từ gửi đúng, không có key OpenAI thì không có 🔊, sửa → Xong cập nhật thẻ đọc, trái nghĩa rỗng → dòng nhạt, tab rỗng → gợi ý mở ô sửa, chấm xanh trên tab, Lưu gửi đúng dữ liệu. Bản xem trước trong Options hiện đủ 4 tab. Copy chỉ thử được phản hồi (headless không có clipboard); chưa thử trên Anki thật. |
| Luôn tạo giọng đọc khi lưu (0.19.0) | Đạt (04/12, node, Anki và OpenAI giả lập) | 13 kiểm tra: mặc định "luôn tạo"; chưa nghe 🔊 vẫn có 2 âm thanh (thuật ngữ + câu ví dụ, câu ví dụ chỉ gửi phần tiếng Anh), thẻ vào Anki trước rồi gắn giọng; phần đã có trong cache không gọi lại API; không có key OpenAI thì không tạo; key sai thì thẻ vẫn lưu và thông báo thiếu âm thanh; tắt lưu giọng thì không gọi API; chế độ tiết kiệm giữ như 0.13.0 (23 kiểm tra cũ vẫn qua); thẻ trong hàng đợi được tạo giọng khi Anki mở. Chưa thử với OpenAI và Anki thật. |
| Sửa lỗi 🔊 im lặng với một số từ (0.19.1) | Đạt (04/12, node + Chrome headless, OpenAI và Anki giả lập) | 10 kiểm tra node: file im lặng đã lưu cho "Username" được bỏ và tạo lại một lần, lần sau lấy từ cache; từ bình thường không bị ảnh hưởng; OpenAI trả im lặng 2 lần → báo lỗi rõ (độ dài, độ to), không lưu cache, không phát; lưu thẻ không gắn file im lặng (cả chế độ tiết kiệm); trang phát bản cũ không đo được → phát bình thường. 7 kiểm tra đo âm thanh thật trên Chrome: tiếng nói → nghe được, im lặng, quá nhỏ (-48 dB), quá ngắn (0,05 s) → không nghe được, dữ liệu hỏng → để trình phát báo lỗi; giải mã quá 1,5 s → vẫn phát. Chưa thử với file mp3 thật của OpenAI cho "Username". |
| Tự mở hộp thoại khi bôi đen (0.20.0) | Đạt (04/12, node + Chrome headless) | 22 kiểm tra trên trang thật với script chọn chữ thật: mặc định bôi đen bằng chuột một từ là hộp thoại mở ngay, không hiện icon; nhả chuột lần nữa trên cùng vùng chọn không mở lại; chọn từ khác thì mở cho từ đó; cụm 2 từ mở; cả câu/đoạn văn và chữ trong ô nhập liệu không mở; bôi đen bằng bàn phím hiện icon; nhả chuột bên trong hộp thoại không tính; đổi sang "icon" trong Options có tác dụng ngay; chế độ icon: bấm icon mới mở; chế độ tắt và cài đặt cũ "bỏ tick icon" → không làm gì. 16 kiểm tra node: manifest nạp term.js trước script chọn chữ, mặc định "popup", đổi cài đặt cũ đúng, Options có 3 lựa chọn. Chưa thử trên Chrome thật. |
| Chọn deck trong popup (0.21.0) | Đạt (04/12, node + Chrome headless) | 26 kiểm tra trên hộp thoại thật (AnkiConnect giả lập): nút 📚 hiện deck lần trước (tên ngắn, tooltip tên đủ); danh sách lấy từ Anki, deck cha trước deck con, deck con thụt lề (deck con không có deck cha trong danh sách thì hiện tên đầy đủ), "＋ Deck mới…" luôn thấy ở cuối danh sách dài, deck đang chọn có ✓ và được focus; ↑/↓ chuyển, Esc chỉ đóng danh sách; chọn deck → nút đổi; "＋ Deck mới…" mở ô nhập bắt đầu bằng deck cha, Esc huỷ, tên rỗng bị từ chối, Enter chọn deck mới (tên được làm gọn) và deck mới nằm đúng chỗ trong danh sách; chip "Đã có ở Linux" / "Đã có trong deck này"; Ctrl+Enter gửi deck, thông báo "Đã lưu … vào Terraform"; Anki tắt: vẫn chọn được deck đã nhớ, thẻ chờ vào đúng deck; lưu trùng → báo rõ tên deck. 32 kiểm tra node: addNote/createDeck dùng deck đã chọn, nhớ deck lần trước và quên khi đổi deck mặc định trong Options, danh sách deck lưu lại khi Anki tắt, tìm thẻ trùng (escape ký tự đặc biệt của Anki), hàng đợi giữ deck, thẻ chờ từ bản cũ vào deck mặc định. Chưa thử trên Chrome và Anki thật. |
| Sửa lỗi bấm icon nổi / tự mở không hiện gì (0.23.2) | Đạt (15/12, extension thật trên Edge headless + node) | Lần đầu chạy **extension thật** (không giả lập API Chrome) trên trang localhost: trước khi sửa, bôi đen một từ hay bấm nút "Dịch" đều không hiện gì, service worker báo `Cannot access contents of the page`. Sau khi sửa: bôi đen "taint" → hộp thoại lưu từ tự mở; bôi đen đoạn → nút "Dịch" → hộp thoại dịch mở; bản sao thiếu quyền → thông báo ⚠ hướng dẫn cấp quyền cạnh chữ. 52 kiểm tra node (thêm: bấm icon chèn hộp thoại, thiếu quyền → báo lỗi rõ, manifest có quyền mọi trang) và 46 kiểm tra giao diện vẫn đạt. Chưa thử trên Chrome thật (Chrome bản chính thức không cho nạp extension bằng dòng lệnh). |
| Giao diện hộp thoại dịch đoạn (0.23.1) | Đạt (15/12, Chrome headless) | 13 kiểm tra trên trang thật: 9 thuật ngữ → danh sách cao 212px, cuộn riêng, đáy mờ khi còn từ bên dưới và hết mờ khi cuộn tới cuối; bản dịch dài cuộn trong khung, có mờ đáy, danh sách từ vẫn thấy được; cả hộp thoại nằm trong màn hình và nút Lưu luôn thấy; đoạn dài có "Xem cả đoạn" mở rộng được rồi "Thu gọn", đoạn ngắn không có; mọi khung cùng viền 1px. 42 kiểm tra cũ của hộp thoại dịch, nút Dịch, popup và 49 kiểm tra node vẫn đạt. Ảnh chụp sáng/tối. |
| Dịch đoạn văn (0.23.0) | Đạt (15/12, node + Chrome headless, AI và Anki giả lập) | 49 kiểm tra node: phân biệt từ / đoạn văn, giữ chia đoạn, giới hạn 1.500 ký tự (từ chối trước khi gọi AI); Claude và DeepSeek được gọi với prompt và schema dịch, câu trả lời không phải JSON vẫn dùng được; tìm thuật ngữ trong đoạn (không phân biệt hoa thường, dạng chia `evicts`, cụm có nhiều khoảng trắng, không khớp giữa từ); menu chuột phải có "Dịch đoạn"; thẻ đoạn văn: mặt trước canh trái, thuật ngữ in đậm, mặt sau bản dịch + thuật ngữ đúng thứ tự + link nguồn, tag `passage`, không gửi đoạn văn cho TTS, escape HTML; Anki tắt → vào hàng đợi giữ đủ bản dịch, không trùng, đồng bộ lại đúng; thẻ từ không đổi; cài đặt nút "Dịch" mặc định và theo cài đặt cũ. 42 kiểm tra trên trang thật (script content + icon nổi thật): hai đoạn văn → hộp thoại dịch giữa màn hình, "Đang dịch…", gửi đoạn có giữ chia đoạn, bản dịch, 5 thuật ngữ tô trong đoạn gốc, 🔊 đọc thuật ngữ; ➕ mở hộp thoại lưu từ với câu ngữ cảnh từ đoạn văn, AI tự giải thích, ✕ quay lại bản dịch, lưu từ → ✓ Đã lưu; sửa thuật ngữ → tô lại; lưu đoạn văn, Hoàn tác; một từ vẫn mở hộp thoại lưu từ; "Dịch đoạn" trên một từ → dịch; không có key → gợi ý tự nhập, không lưu khi chưa có bản dịch, Esc đóng; quá 1.500 ký tự → thông báo; nút "Dịch" hiện cạnh đoạn bôi đen, không tự mở, từ vẫn tự mở, chế độ tự mở / tắt. Menu icon extension (trang popup thật, API giả lập): dán đoạn → dịch, không có ➕, hiện số thẻ chờ. Chưa gọi API Claude/DeepSeek thật, chưa thử trên Chrome và Anki thật. |
| IPA trên mặt trước (0.22.0) | Đạt (05/12, node + ảnh xem trước) | 10 kiểm tra node: mặt trước thành `taint /teɪnt/` (IPA chữ nhỏ, nhạt), không có IPA thì chỉ có thuật ngữ như cũ, escape HTML, IPA không còn ở mặt sau, 🔊 mở đầu mặt sau ngay trên mục Nghĩa (không còn dòng riêng giữa hai vạch kẻ), thẻ trong hàng đợi cũng vậy, tìm thẻ trùng khớp cả mặt trước kiểu cũ lẫn kiểu mới. Chạy lại test cũ (deck, nghĩa, tab, giọng đọc, hàng đợi) đều đạt. Chưa thử trong Anki thật. |
| Icon extension + icon nổi khi bôi đen (0.16.0) | Đạt (03/12, node + Chrome headless) | 25 kiểm tra: 4 file PNG đúng cỡ 16/32/48/128, khai báo icon và content script trong manifest; bấm icon mở hộp thoại đúng tab và frame với chữ đã bôi đen; icon hiện ngay sau cuối chữ bôi đen, bấm vào không làm mất vùng bôi đen, ẩn khi bấm chỗ khác, khi bỏ bôi đen, khi bôi đen đoạn dài, trong ô nhập liệu, khi hộp thoại đang mở, khi tắt trong Options. Chưa thử trên Chrome thật. |
| Tab Họ từ (0.15.0) | Đạt (03/12, node + Chrome headless, AI giả lập) | 14 kiểm tra: schema bắt buộc `family`, loại từ chỉ N/V/Adj/Adv; mỗi dòng `từ /IPA/ (loại) – nghĩa`, thiếu IPA vẫn gọn, tên loại đầy đủ đổi sang viết tắt; câu trả lời bản cũ không có `family` vẫn đọc được; mặt sau thẻ có mục Họ từ sau Đồng/Trái nghĩa; hàng đợi offline giữ trường mới; hộp thoại có tab Họ từ, AI điền và Lưu gửi đi. Chưa gọi API thật. |
| Popup dưới từ vựng (0.14.1) | Đạt (03/12, Chrome headless, cửa sổ 1280×800) | 8 kiểm tra: 1 từ → góc trên-trái của hộp ở góc dưới-phải của từ, không che dòng chữ, sau khi AI điền vẫn ở dưới; sát mép phải → dịch sang trái, vẫn ở dưới; sát đáy sau khi AI điền → lên trên từ, không che dòng; cụm dài vẫn ở giữa; thông báo gọn. Chưa thử trên Chrome thật. |
| Bố cục hộp thoại theo độ dài (0.14.0) | Đạt (03/12, Chrome headless, cửa sổ 1280×800) | 6 kiểm tra: 1 từ → bên phải chữ, ngang dòng, rộng 340px; 2 từ sát mép phải → sang bên trái chữ; cụm dài → rộng 510px, giữa màn hình; cụm dài sau khi AI điền → cao lên vẫn ở giữa; từ sát đáy màn hình sau khi AI điền → tự đẩy lên, không tràn; thông báo sau khi lưu cụm dài → gọn 340px, ở giữa. Chưa thử trên trang thật. |
| Giảm chi phí giọng đọc (0.13.0) | Đạt (03/12, node + Chrome headless, Anki/OpenAI giả lập) | 23 kiểm tra: mặc định `tts-1`, không gửi câu hướng dẫn giọng (cả với `gpt-4o-mini-tts`); bộ đếm gọi API, số ký tự, lấy từ cache, đặt lại; lưu thẻ không gọi API, chỉ gắn âm thanh đã nghe (chỉ thuật ngữ, cả hai, hoặc không có gì); âm thanh nghe bằng model khác không bị dùng lại; tắt lưu âm thanh; không có key vẫn gắn được âm thanh đã nghe; hoàn tác, lỗi cập nhật thẻ, hàng đợi offline. Chưa thử với Anki và OpenAI thật. |
| Lưu nhanh, gắn âm thanh sau (0.12.0) | Đạt (03/12, node + Chrome headless, Anki/OpenAI giả lập) | 21 kiểm tra: khi OpenAI còn đang tạo âm thanh thì lưu đã trả kết quả, thẻ vào Anki chỉ có chữ; sau đó 2× `storeMediaFile` → `updateNoteFields` đúng note, giữ nguyên các mục chữ; báo về hộp thoại (xong / lỗi key / thiếu một file / note đã bị xoá); Hoàn tác trước khi xong thì không cập nhật thẻ; tắt lưu âm thanh hoặc không có key thì không tạo; hàng đợi offline gắn âm thanh sau khi thêm, lỗi âm thanh không đưa thẻ vào hàng đợi lại. Toast trên Chrome: "đang thêm âm thanh…" → 🔊. Chưa thử với Anki và OpenAI thật. |
| Menu chuột phải, phím tắt Alt+Shift+T | Đạt (01/12) | Thử tay trên Chrome thật. |
| Lưu thẻ thật vào Anki | Đạt (01/12) | Anki + AnkiConnect + CORS thật trên Windows. Deck `DevOps Vocab` nhận thẻ với tag `devops`, `src::<tên miền>`. |
| Hàng đợi offline (0.4.0) | Đạt (01/12) | Thử tay: tắt Anki → lưu từ → hộp thoại báo "đã lưu tạm", icon hiện `1`. Mở Anki → **Đồng bộ ngay** → thẻ vào deck, số trên icon biến mất. |

## Việc cần làm

Chưa có việc nào trong danh sách.

### Đã làm

- [x] **Dịch đoạn văn** (tham khảo eJOY): bôi đen câu hoặc đoạn (tối đa 1.500 ký tự) → bản dịch tiếng Việt + 3–6 thuật ngữ có IPA, 🔊, ➕ lưu từng từ; lưu cả đoạn thành thẻ Anki tuỳ chọn. Mở bằng nút "Dịch" cạnh chữ, chuột phải, Alt+Shift+T, hoặc menu mới của icon extension (có ô dán đoạn văn) (0.23.0).
- [x] Thẻ Anki: thuật ngữ và IPA chung một dòng ở mặt trước (`taint /teɪnt/`) (0.22.0).
- [x] Chọn deck ngay trong popup (nút 📚): danh sách deck từ Anki, tạo deck mới, nhớ deck lần trước, báo khi từ đã có ở deck khác (0.21.0).
- [x] Bôi đen chữ là tự mở hộp thoại; chọn trong Options → Giao diện: tự mở / hiện icon / không làm gì (0.20.0).
- [x] Sửa lỗi bấm 🔊 ở một số từ (vd. "Username") không nghe thấy gì: phát hiện âm thanh im lặng, tạo lại, không gắn vào thẻ (0.19.1).
- [x] Lưu thẻ luôn có giọng đọc thuật ngữ và câu ví dụ, kể cả khi chưa bấm 🔊; chế độ tiết kiệm vẫn chọn được trong Options (0.19.0).
- [x] Thẻ đọc cho tab **Ví dụ** (câu + bản dịch, chip Hay đi với), **Đồng / Trái nghĩa** và **Họ từ** (từ, IPA, nghĩa, pill loại từ, 🔊 từng từ, bấm để copy); mặt sau thẻ Anki cùng kiểu (0.18.0).
- [x] Tab **Nghĩa** dạng thẻ đọc: pill từ loại + nghĩa in đậm có nút copy, ngữ cảnh chữ nhạt, khung ghi chú 🛡️/💡, chỉ sửa khi bấm ✏️ Chỉnh sửa; tuỳ chọn trường Extra/Notes cho thẻ Anki (0.17.0).
- [x] Sửa lỗi thỉnh thoảng bấm 🔊 báo `Could not establish connection. Receiving end does not exist.` (0.16.2).
- [x] Kiểm tra chữ bôi đen: cả câu hoặc đoạn văn thì báo "quá dài" thay vì gửi AI và trả kết quả sai (0.16.1).
- [x] Bộ icon extension (16/32/48/128px) và icon nổi cạnh chữ khi bôi đen, bấm vào mở hộp thoại lưu từ; bật/tắt trong Options (0.16.0).
- [x] Tab **Họ từ** (word family, tham khảo eJOY): AI trả các từ cùng gốc kèm IPA, loại từ, nghĩa; mặt sau thẻ có mục Họ từ (0.15.0).
- [x] Popup của 1–2 từ hiện ngay dưới từ vựng (lệch phải), không che dòng chữ đang đọc (0.14.1).
- [x] Bố cục hộp thoại theo độ dài chữ bôi đen: 1–2 từ hiện cạnh phải chữ, cụm dài hiện to ở giữa màn hình, tự canh lại khi cao lên (0.14.0).
- [x] Giảm chi phí giọng đọc: bỏ câu hướng dẫn giọng, lưu thẻ chỉ dùng âm thanh đã nghe, bộ đếm trong Options, mặc định `tts-1` (0.13.0).
- [x] Lưu thẻ nhanh: thẻ vào Anki ngay, âm thanh gắn sau bằng `updateNoteFields`, không phải chờ OpenAI (0.12.0).
- [x] Tách từ đơn và cụm từ: cụm chỉ một nhãn (NP, VP, PhrV…), IPA cả cụm, ô giải thích ngắn gọn, thêm mục Hay đi với (0.11.0).
- [x] Giọng đọc bằng **OpenAI TTS**: nút 🔊 đọc thuật ngữ và câu ví dụ, lưu mp3 vào thẻ Anki, cache âm thanh, danh mục Giọng đọc trong Options (0.10.0).
- [x] Cập nhật ảnh chụp trang Options trong `docs/huong-dan-su-dung.html` theo bố cục danh mục: Kết nối, Thẻ Anki, AI (0.9.0).
- [x] Hiện từ loại (dịch ngắn), đồng nghĩa và trái nghĩa có IPA; popup chia tab Nghĩa / Ví dụ / Đồng-Trái nghĩa (0.9.0).
- [x] Sửa lỗi `importScripts ... lib/settings.js failed to load` khi nạp service worker (0.8.0).
- [x] Tổ chức lại trang Options theo danh mục, một nút Lưu chung (0.8.0).
- [x] Chỉnh giao diện hộp thoại trong trang Options: chiều rộng, cỡ chữ, chiều cao ô, sáng/tối, thời gian thông báo, nhớ vị trí đã kéo, có xem trước (0.7.0).
- [x] Kéo thả hộp thoại sang chỗ khác bằng chuột trái (0.6.0).
- [x] Thêm ô **Ví dụ** trong hộp thoại, AI tự đặt câu ví dụ (0.6.0).
- [x] Hộp thoại lưu từ gọn và thân thiện hơn (0.5.0).
- [x] Thử phím tắt Alt+Shift+T và menu chuột phải.
- [x] Cập nhật hướng dẫn có ảnh `docs/huong-dan-su-dung.html` cho bản 0.4.0.

## Lịch sử thay đổi

- **0.23.2**
  - Sửa lỗi **bấm icon nổi cạnh chữ (hoặc nút "Dịch", hoặc tự mở khi bôi đen) không hiện gì**. Nguyên nhân: hộp thoại được service worker chèn vào trang (`chrome.scripting.executeScript`), việc này cần quyền truy cập trang. Phím tắt và menu chuột phải có quyền tạm thời (`activeTab`) nên vẫn chạy, còn bấm icon trên trang thì không, nên việc chèn thất bại âm thầm. Lỗi có từ khi thêm icon nổi (0.16.0); test trước đây giả lập API Chrome nên không phát hiện.
  - Thêm quyền host `<all_urls>`. Extension vốn đã có content script trên mọi trang nên Chrome đã báo "đọc và thay đổi dữ liệu trên mọi trang web"; không có cảnh báo mới.
  - Nếu vẫn không mở được (ví dụ đã giới hạn quyền truy cập trang web của extension), icon nổi hiện thông báo ⚠ cạnh chữ kèm cách bật lại, thay vì im lặng. Menu của icon extension cũng báo lỗi.

- **0.23.1**
  - Hộp thoại dịch đoạn gọn hơn: tiêu đề và hàng nút (📚, ✨ Dịch lại, Lưu vào Anki) cố định, chỉ phần giữa cuộn, nên nút Lưu luôn thấy.
  - **Danh sách thuật ngữ cuộn được**: cao tối đa khoảng 4 dòng, các dòng ngăn bằng đường kẻ mảnh, đáy mờ dần khi còn từ bên dưới, tiêu đề ghi số từ. Bản dịch dài cũng cuộn trong khung của nó thay vì đẩy danh sách xuống.
  - Viền thống nhất: mỗi phần (đoạn gốc, bản dịch, thuật ngữ) là một khung viền 1px bo góc như nhau, bỏ vạch xanh bên trái bản dịch và vạch xám dọc danh sách từ.
  - Đoạn gốc thu gọn 3 dòng (bỏ dòng trống giữa các đoạn) với nút **Xem cả đoạn ▾ / Thu gọn ▴**; chữ trong đoạn gốc bôi đen được mà không kéo hộp thoại.
  - Nút lưu từ thành nút **＋** nhỏ (đã lưu → **✓** xanh), thanh cuộn mảnh.

- **0.23.0**
  - **Dịch đoạn văn**: bôi đen một câu hoặc đoạn văn (tối đa 1.500 ký tự) thì AI dịch đầy đủ sang tiếng Việt, giữ nguyên thuật ngữ kỹ thuật và cách chia đoạn, kèm 3–6 thuật ngữ đáng học (loại từ, IPA, nghĩa ngắn). Trước đây chỉ báo "Đoạn bôi đen quá dài".
  - Hộp thoại dịch riêng, to ở giữa màn hình: đoạn gốc có tô thuật ngữ, bản dịch có nút copy, danh sách thuật ngữ có 🔊 và **➕ Lưu từ** (mở hộp thoại lưu từ cho từ đó, câu ngữ cảnh lấy từ đoạn, đóng thì quay lại bản dịch). ✏️ sửa, ✨ Dịch lại.
  - **Lưu đoạn văn vào Anki** (tuỳ chọn): mặt trước đoạn tiếng Anh, thuật ngữ in đậm; mặt sau bản dịch và thuật ngữ; tag `passage`; không có âm thanh. Chọn deck, Hoàn tác, hàng đợi khi Anki tắt như thẻ từ.
  - 4 cách mở: nút nhỏ **Dịch** cạnh đoạn bôi đen (mặc định, không tự mở vì mỗi lần dịch tốn một lần gọi AI), chuột phải **Dịch đoạn**, **Alt+Shift+T** (tự nhận biết từ hay đoạn), và **menu mới khi bấm icon extension**.
  - **Bấm icon extension giờ mở menu nhỏ** thay vì trang Options: dịch đoạn / lưu từ đang bôi đen, ô dán đoạn văn để dịch ngay trong menu (dùng cho PDF, trang `chrome://`…), nút ⚙️ Cài đặt, số thẻ đang chờ.
  - Options → Giao diện: mục mới **Khi bôi đen câu hoặc đoạn văn** (nút bấm / tự mở / không làm gì); mục cũ đổi tên thành **Khi bôi đen từ hoặc cụm từ**. Ai đã tắt icon ở bản cũ thì nút Dịch cũng tắt.
  - Danh mục Hàng đợi hiện thẻ đoạn văn bằng 📄 và phần đầu đoạn.

- **0.22.0**
  - **Thuật ngữ và IPA chung một dòng ở mặt trước thẻ**: `taint /teɪnt/`, IPA chữ nhỏ và nhạt hơn. Trước đây IPA là dòng đầu của mặt sau nên khi lật thẻ thấy hai dòng tách nhau.
  - Nút phát âm thuật ngữ vẫn ở mặt sau (không tự phát lúc hỏi), nằm ngay trên mục Nghĩa, không còn một dòng riêng giữa hai vạch kẻ.
  - Chip "Đã có ở …" tìm được cả thẻ cũ (mặt trước chỉ có thuật ngữ) lẫn thẻ mới. Anki chỉ tự chặn thẻ trùng khi mặt trước giống hệt, nên lưu lại cùng từ với IPA khác sẽ không bị chặn: hãy để ý chip. Thẻ đã lưu trước đây không đổi.

- **0.21.0**
  - **Chọn deck ngay trong hộp thoại**: nút 📚 ở chân hộp thoại (thay dòng gợi ý phím tắt, gợi ý chuyển vào tooltip nút Lưu). Danh sách lấy từ Anki (`deckNames`), deck con thụt lề, dùng được bằng bàn phím (↑/↓, Enter, Esc).
  - **＋ Deck mới…**: gõ tên (gợi ý sẵn deck cha, vd. `DevOps::`), deck được tạo khi lưu thẻ.
  - Nhớ deck chọn lần trước. Đổi deck mặc định trong Options → Thẻ Anki thì hộp thoại quay về deck mặc định mới.
  - Chip góc trên báo khi thuật ngữ đã có trong Anki: "Đã có ở Kubernetes" (deck khác, vẫn lưu được) hoặc "Đã có trong deck này". Lưu trùng thì báo rõ tên deck thay vì lỗi tiếng Anh của AnkiConnect.
  - Thông báo sau khi lưu ghi tên deck. Anki tắt: vẫn chọn deck từ danh sách lần trước, thẻ chờ giữ deck đã chọn; danh mục Hàng đợi hiện deck của từng thẻ. Thẻ chờ từ bản cũ vào deck mặc định.

- **0.20.0**
  - **Bôi đen là tự mở hộp thoại**: bôi đen bằng chuột một từ hoặc cụm ngắn (tối đa 8 từ) thì hộp thoại lưu từ mở ngay, không cần bấm icon.
  - Options → Giao diện → **Khi bôi đen chữ**: "Tự mở hộp thoại" (mặc định), "Hiện icon nhỏ cạnh chữ, bấm vào mới mở" (như 0.16.0), "Không làm gì".
  - Không tự mở khi bôi đen cả câu, đoạn văn, chữ trong ô nhập liệu, hoặc chữ bên trong hộp thoại. Nhả chuột lần nữa trên cùng vùng chọn không mở lại. Bôi đen bằng bàn phím thì hiện icon.
  - Ai đã bỏ tick "Hiện icon nhỏ cạnh chữ" ở bản cũ thì được chuyển thành "Không làm gì".

- **0.19.1**
  - Sửa lỗi bấm 🔊 ở một số từ (ví dụ "Username") không nghe thấy gì, trong khi từ khác vẫn nghe được.
  - Nguyên nhân: OpenAI đôi khi trả về một đoạn gần như im lặng cho một từ đơn. Extension giữ âm thanh trên máy để không tốn tiền lần sau, nên đoạn im lặng đó bị phát lại mãi.
  - Giờ trước khi phát, trang phát âm thanh đo độ dài và độ to. Đoạn im lặng (dưới 0,15 giây hoặc nhỏ hơn -40 dB) bị bỏ khỏi bộ nhớ và được tạo lại một lần. Vẫn im lặng thì báo lỗi kèm số đo, gợi ý đổi giọng.
  - Lưu thẻ cũng kiểm tra như vậy, không gắn đoạn im lặng vào Anki.
  - Bước đo không bao giờ chặn âm thanh: đo quá 1,5 giây hoặc không đo được thì vẫn phát như trước.

- **0.19.0**
  - Lưu thẻ **luôn có giọng đọc** (thuật ngữ và câu ví dụ), kể cả khi chưa bấm 🔊 trong hộp thoại. Từ 0.13.0 thẻ chỉ kèm âm thanh đã nghe, nên quên bấm 🔊 là thẻ không có giọng.
  - Phần đã nghe lấy lại từ cache, không tốn thêm; phần chưa nghe gọi OpenAI lúc lưu (với `tts-1` khoảng 0,002 USD một thẻ). Thuật ngữ và câu ví dụ được tạo cùng lúc.
  - Thẻ vẫn vào Anki ngay với phần chữ, giọng được gắn sau vài giây (thông báo "đang thêm âm thanh…" rồi 🔊). Lỗi OpenAI thì thẻ vẫn lưu, thông báo ghi thiếu âm thanh.
  - Options → Giọng đọc → **Khi lưu thẻ**: "Luôn tạo giọng đọc" (mặc định) hoặc "Tiết kiệm: chỉ âm thanh đã bấm 🔊 nghe" (như 0.13.0).
  - Thẻ đã lưu trước đây không có giọng sẽ không tự được thêm: xoá thẻ trong Anki rồi lưu lại.

- **0.18.0**
  - Tab **Ví dụ**, **Đồng / Trái nghĩa**, **Họ từ** chuyển sang thẻ đọc như tab Nghĩa, mỗi tab có ✏️ Chỉnh sửa riêng:
    - Ví dụ: câu tiếng Anh tô thuật ngữ, bản dịch tách dòng nghiêng; 🔊 và ⧉ ngay trên câu (bỏ nút "🔊 Nghe câu ví dụ" to); Hay đi với thành chip bấm để copy.
    - Đồng / Trái nghĩa: hai nhóm viền xanh/đỏ, mỗi từ có IPA, nghĩa, 🔊 riêng, bấm để copy.
    - Họ từ: pill loại từ có màu, sắp N → V → Adj → Adv, gạch chân phần gốc chung với thuật ngữ.
  - Mặt sau thẻ Anki: bản dịch câu ví dụ xuống dòng nghiêng; đồng/trái nghĩa và họ từ in đậm từ, IPA nhạt; họ từ có pill màu.
  - File mới `lib/fields.js`: đọc câu ví dụ và các dòng từ, dùng chung cho hộp thoại, trang Options và mặt sau thẻ.
  - Copy không được (trang chặn clipboard) thì hiện ✗ thay vì im lặng.

- **0.17.0**
  - Tab **Nghĩa** thiết kế lại thành thẻ đọc thay cho 2 ô nhập:
    - Nghĩa cốt lõi: pill từ loại, nghĩa in đậm cỡ lớn, nút copy từng nghĩa.
    - Ngữ cảnh: dòng giải thích chữ nhạt.
    - Ghi chú chuyên ngành / bảo mật: khung 🛡️ hoặc 💡 nền nhạt.
  - Chỉ sửa khi bấm **✏️ Chỉnh sửa**. Mọi ô nhập tắt kiểm tra chính tả (`spellcheck="false"`).
  - Ghi chú chuyên ngành tách thành ô riêng: AI trả riêng phần giải thích và ghi chú, không gộp chung một ô như trước.
  - Mặt sau thẻ Anki: mục **Nghĩa** có pill từ loại, mục **Ghi chú** dạng khung màu.
  - Tuỳ chọn mới **Trường Extra / Notes**: ngữ cảnh + ghi chú vào trường riêng, mặt sau chỉ giữ nghĩa cốt lõi. Kiểm tra kết nối báo nếu note type thiếu trường này.

- **0.16.2**
  - Sửa lỗi thỉnh thoảng bấm 🔊 báo `Could not establish connection. Receiving end does not exist.`
  - Nguyên nhân: âm thanh phát trong một trang ẩn (offscreen document). Chrome tự đóng trang này sau khoảng 30 giây không phát gì, nhưng extension vẫn nhớ là đã mở nên gửi âm thanh tới trang không còn tồn tại.
  - Giờ mỗi lần bấm 🔊 đều kiểm tra trang còn mở không (`chrome.runtime.getContexts`), đóng rồi thì mở lại; nếu trang đóng đúng lúc đang gửi thì mở lại và gửi lại một lần.

- **0.16.1**
  - Kiểm tra chữ bôi đen trước khi mở hộp thoại. Extension chỉ giải thích **một từ hoặc cụm từ ngắn** (tối đa 8 từ, 80 ký tự, không chứa dấu kết thúc câu). Trước đây bôi đen cả đoạn thì AI coi cả đoạn là một "thuật ngữ" và chỉ trả nghĩa khoảng 6 từ, nên dịch không đủ ý.
  - Bôi đen cả câu hoặc đoạn văn thì hiện **thông báo cảnh báo** cạnh chữ, nói rõ đoạn dài bao nhiêu và giới hạn; không mở hộp thoại, không gửi gì cho AI. Phía nền cũng từ chối giải thích đoạn dài.
  - Chưa bôi đen gì thì cũng hiện thông báo này, thay cho hộp `alert()` của trình duyệt.
  - Dịch đoạn văn được ghi vào Việc cần làm.

- **0.16.0**
  - Bộ **icon** cho extension: nền xanh bo góc, thẻ ghi nhớ trắng có dấu nhắc lệnh `>_`. Có cỡ 16/32/48/128px cho thanh công cụ và trang extensions; file `icons/icon.svg` và script vẽ lại `icons/make_icons.py`.
  - **Icon nổi khi bôi đen**: bôi đen chữ trên bất kỳ trang nào thì một icon nhỏ hiện ngay sau chữ, bấm vào mở hộp thoại lưu từ (giống Alt+Shift+T).
    - Không hiện khi bôi đen đoạn dài trên 120 ký tự, trong ô nhập liệu, hoặc khi hộp thoại đang mở.
    - Tự ẩn khi bấm chỗ khác, cuộn trang, bỏ bôi đen hoặc nhấn Esc.
    - Bật/tắt trong Options → Giao diện, mặc định bật.
  - **Quyền mới**: để icon hiện trên mọi trang, extension có một content script nhỏ chạy trên tất cả trang web, nên Chrome báo extension "đọc và thay đổi dữ liệu trên mọi trang web". Script chỉ theo dõi việc bôi đen để hiện icon, không gửi dữ liệu đi đâu cho tới khi bạn bấm icon. Các tab đã mở trước khi cài hoặc reload extension phải tải lại trang mới có icon.

- **0.15.0**
  - Tab mới **Họ từ** (word family) trong hộp thoại, tham khảo eJOY: các từ cùng gốc phổ biến, mỗi dòng `từ /IPA/ (loại) – nghĩa`, vd `deploy` → `deployment (N)`, `deployable (Adj)`, `redeploy (V)`.
  - AI trả thêm trường `family` (2–5 từ có thật, loại từ N/V/Adj/Adv). Cụm từ thường để trống, trừ dạng gộp phổ biến như `roll back` → `rollback`.
  - Mặt sau thẻ có thêm mục **Họ từ** sau Đồng/Trái nghĩa. Hàng đợi offline và bản xem trước trong Options có trường mới.

- **0.14.1**
  - Popup của 1–2 từ hạ xuống **ngay dưới từ vựng**: góc trên-trái của hộp nằm ở góc dưới-phải của chữ bôi đen, nên phần chữ phía sau từ trên cùng dòng không bị che (bản 0.14.0 đặt hộp ngang hàng với từ).
  - Bên dưới không đủ chỗ (từ sát đáy màn hình, hoặc hộp cao lên sau khi AI điền) thì hộp lên phía trên từ, vẫn không che dòng chữ. Sát mép phải thì hộp dịch sang trái cho vừa màn hình.

- **0.14.0**: bố cục hộp thoại tự thay đổi theo độ dài chữ bôi đen.
  - **1–2 từ**: hộp cỡ vừa (chiều rộng trong Options) hiện **bên phải** chữ, mép trên ngang dòng chữ. Hết chỗ bên phải thì sang bên trái, cửa sổ quá hẹp thì xuống dưới như trước.
  - **Từ 3 từ trở lên**: hộp rộng hơn ~1,5 lần (tối đa 640px), các ô nhập cao hơn ~1,4 lần, hiện **giữa màn hình**.
  - Hộp tự canh lại khi đổi kích thước (AI điền nội dung, đổi tab, đổi cỡ cửa sổ) nên không tràn khỏi màn hình; cao quá màn hình thì cuộn bên trong. Đã kéo hộp đi chỗ khác thì hộp đứng yên.
  - Thông báo "Đã lưu" luôn ở cỡ gọn, hiện đúng chỗ hộp thoại vừa đứng.

- **0.13.0**: giảm chi phí OpenAI TTS.
  - Bỏ câu hướng dẫn giọng gửi kèm mỗi lần đọc. Với `gpt-4o-mini-tts`, câu này tính là token đầu vào và chiếm phần lớn chi phí khi đọc một từ đơn.
  - Lưu thẻ **không gọi API**: thẻ chỉ kèm âm thanh đã nghe bằng 🔊 trong hộp thoại (lấy từ cache). Mỗi từ chỉ tốn đúng số lần nghe lần đầu. Muốn thẻ có âm thanh câu ví dụ thì bấm 🔊 cạnh câu ví dụ trước khi lưu.
  - Bộ đếm trong Options → Giọng đọc: số lần gọi API (kèm số ký tự) và số lần lấy từ cache, có nút đặt lại.
  - Model mặc định đổi sang `tts-1` (tính theo ký tự). Ai đã lưu cài đặt với `gpt-4o-mini-tts` thì vẫn giữ model đó, đổi trong Options nếu muốn.
  - Âm thanh đã cache phát được cả khi chưa nhập key.

- **0.12.0**
  - Bấm **Lưu** không còn phải chờ OpenAI tạo âm thanh (trước đây 2–5 giây). Thẻ được thêm vào Anki ngay với phần chữ, hộp thoại báo "Đã lưu" luôn.
  - Âm thanh được tạo ở nền rồi gắn vào thẻ bằng AnkiConnect `updateNoteFields`. Thông báo hiện "đang thêm âm thanh…", đổi thành 🔊 khi xong, hoặc "thiếu âm thanh: …" nếu lỗi. Thẻ vẫn giữ nguyên khi tạo âm thanh lỗi.
  - Bấm **Hoàn tác** trong lúc âm thanh đang tạo thì thẻ bị xoá và không bị cập nhật lại.
  - Hàng đợi offline: thêm thẻ trước, gắn âm thanh sau; lỗi âm thanh không làm thẻ quay lại hàng đợi.

- **0.11.0**
  - AI phân biệt **từ đơn** và **cụm từ**. Cụm từ chỉ có một dòng nhãn cho cả cụm (**NP**, **VP**, **PhrV**, **AdjP**, **AdvP**, **PrepP**, **Idiom**) thay vì liệt kê từ loại của từng chữ trong cụm (trước đây "insufficient funds" hiện "Adj: không đủ / N: thiếu tiền", dễ gây hiểu nhầm).
  - IPA có cho cả cụm từ. Ô IPA tự giãn theo độ dài, tiêu đề tự xuống dòng khi chật.
  - Nghĩa ngắn chỉ nằm ở dòng loại từ. Ô dưới đổi thành **Giải thích**: tối đa 2 câu và 1 dòng ghi chú ngữ cảnh kỹ thuật (`Cloud: …`, `Kubernetes: …`).
  - Mục mới **Hay đi với** (2–3 collocation) trong tab Ví dụ, cho cụm từ. Mặt sau thẻ có thêm mục Hay đi với, mục Nghĩa đổi tên thành Giải thích. Hàng đợi offline giữ trường mới.

- **0.10.1**
  - Từ loại hiện bằng chữ viết tắt (N, V, Adj, Adv, Prep, Pron, Conj, Det, Interj, Abbr) thay cho "danh từ", "cụm danh từ"... Claude bị ràng buộc theo danh sách này; câu trả lời của DeepSeek hoặc dạng cũ ghi đầy đủ cũng được đổi sang chữ viết tắt.

- **0.10.0**
  - Giọng đọc bằng **OpenAI TTS**: nút 🔊 cạnh thuật ngữ và nút **Nghe câu ví dụ** trong tab Ví dụ (chỉ đọc phần tiếng Anh).
  - Thẻ Anki kèm mp3 của thuật ngữ và câu ví dụ (qua `storeMediaFile`), bật/tắt trong Options. Lỗi giọng đọc không chặn việc lưu: thẻ vẫn lưu, thông báo ghi "thiếu âm thanh".
  - Âm thanh được cache trên máy (Cache Storage) theo model/giọng/chữ: bấm 🔊 rồi lưu thẻ chỉ tốn một lần gọi API. Thẻ trong hàng đợi offline lấy âm thanh lúc đồng bộ.
  - Danh mục mới **Giọng đọc** trong Options: API key, model (`gpt-4o-mini-tts`, `tts-1`, `tts-1-hd`), giọng, nút Nghe thử (dùng giá trị đang nhập, kể cả chưa lưu), tự đọc khi mở hộp thoại (mặc định tắt).
  - Phát âm thanh qua offscreen document nên trang có CSP chặt vẫn nghe được. Thêm quyền `offscreen` và `https://api.openai.com/*`.

- **0.9.0**
  - Popup chia 3 tab: **Nghĩa** (từ loại + nghĩa), **Ví dụ**, **Đồng / Trái nghĩa**. Tab có nội dung có chấm xanh. Phiên âm IPA hiện cạnh thuật ngữ, sửa được.
  - **Từ loại**: loại đúng ngữ cảnh ở dòng đầu, thêm tối đa 2 loại phổ biến khác, mỗi loại dịch vài từ.
  - **Đồng nghĩa / trái nghĩa** theo nghĩa trong ngữ cảnh, mỗi từ kèm IPA và nghĩa ngắn. Không có trái nghĩa phù hợp thì để trống.
  - AI trả lời dạng JSON có cấu trúc (Claude: structured outputs; DeepSeek: JSON mode), một lần gọi điền cả 6 ô. Vẫn đọc được câu trả lời dạng văn bản cũ.
  - Nút **✨ AI** chuyển xuống cạnh nút Lưu để dùng được ở mọi tab.
  - Mặt sau thẻ chia mục có tiêu đề. Hàng đợi offline giữ đủ các trường mới.
  - Thanh trượt "Chiều cao tối đa ô ví dụ" đổi tên thành "các ô nhỏ" (áp dụng cho từ loại, ví dụ, đồng/trái nghĩa).

- **0.8.0**
  - Trang Options chia theo danh mục với menu bên trái (Kết nối, Thẻ Anki, AI, Giao diện, Hàng đợi, Giới thiệu). Màn hình hẹp thì menu thành hàng tab.
  - Một nút **Lưu cài đặt** chung ở thanh dưới cùng (Ctrl+S), có **Hoàn tác thay đổi**, dấu ● ở danh mục chưa lưu, hỏi lại khi đóng trang lúc chưa lưu.
  - Danh mục mới **Giới thiệu**: phiên bản, phím tắt hiện tại, nút mở trang đổi phím tắt.
  - **Khôi phục mặc định** (Giao diện) không tự lưu nữa, cần bấm Lưu.
  - Code trang cài đặt tách thành `options/*.js` (ES module). Ô cài đặt khai báo bằng `data-setting` nên thêm cài đặt mới chỉ cần một dòng HTML.

- **0.7.0**
  - Trang Options có mục mới **Giao diện hộp thoại**: chiều rộng, cỡ chữ, chiều cao tối đa ô nghĩa/ô ví dụ, giao diện Sáng/Tối/Tự động, thời gian thông báo tự tắt, nhớ vị trí đã kéo (có nút Đặt lại vị trí). Kéo thanh trượt là thấy ngay ở hộp thoại mẫu, có nút Khôi phục mặc định.
  - CSS và markup hộp thoại tách ra `lib/dialog-ui.js`, dùng chung cho trang web và bản xem trước.

- **0.6.0**
  - Kéo thả hộp thoại: giữ chuột trái ở tiêu đề hoặc chỗ trống rồi kéo. Đã kéo thì thông báo sau khi lưu hiện tại chỗ mới.
  - Hộp thoại có thêm ô **Ví dụ** dưới ô nghĩa. Nút ✨ AI điền cả câu ví dụ (tiếng Anh, kèm bản dịch). Câu ví dụ được lưu thành một mục riêng ở mặt sau thẻ, thuật ngữ được in đậm, và cũng được giữ lại trong hàng đợi offline.

- **0.5.0**
  - Hộp thoại mới gọn hơn: hiện cạnh chữ được bôi đen, chip trạng thái Anki, câu ngữ cảnh một dòng có in đậm thuật ngữ, nút ✨ AI trong ô nghĩa, ô nghĩa tự giãn, một nút chính **Lưu vào Anki**, bỏ nút Huỷ (dùng ✕ / Esc).
  - Lưu xong hiện thông báo nhỏ có **Hoàn tác** (xoá thẻ vừa lưu hoặc bỏ khỏi hàng đợi).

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
