# 📦 Quét Đơn – Hướng dẫn cài đặt

App dùng trên iPhone/Android như app thật: có biểu tượng trên màn hình chính, mở toàn màn hình.
Nhân viên **chọn tên + nhập mã PIN** để đăng nhập. Mỗi lần quét QR/mã vạch, app **tự lấy phần số**
và **ghi ngay vào Google Sheet** chung, kèm tên người quét.

## Phần 1 – Chủ shop làm 1 lần

1. Tạo Google Sheet mới (https://sheets.new), đặt tên **"Đơn hàng"**.
2. Trong Sheet: **Tiện ích mở rộng → Apps Script**.
3. Xoá hết code có sẵn, dán toàn bộ file [`apps-script/Code.gs`](apps-script/Code.gs). Bấm 💾 **Lưu**.
4. **Triển khai → Tùy chọn triển khai mới** → ⚙️ **Ứng dụng web**:
   - *Thực thi với tư cách*: **Tôi**
   - *Người có quyền truy cập*: **Bất kỳ ai**
5. **Triển khai → Cấp quyền** → chọn Gmail → *Google hasn't verified this app* → bấm **Advanced**
   → **Go to … (unsafe)** → **Allow**. (Script do chính bạn tạo nên an toàn.)
6. Sao chép **URL ứng dụng web** (đuôi `/exec`) và điền vào `scriptUrl` trong file [`config.js`](config.js)
   (hoặc gửi cho Claude để điền giúp). Khi đó nhân viên không phải nhập đường dẫn này.

> Sửa code Apps Script về sau: **Triển khai → Quản lý các lần triển khai → ✏️ → Phiên bản: Phiên bản mới
> → Triển khai**. URL giữ nguyên.

## Phần 2 – Quản lý nhân viên (trong Sheet, tab **NhanVien**)

Tab này tự xuất hiện sau lần đăng nhập/mở app đầu tiên, có sẵn dòng mẫu `Chủ shop | 1234`.

| Tên | Mã PIN | Đang làm |
|---|---|---|
| Chủ shop | 1234 | ☑ |
| Lan | 2580 | ☑ |
| Minh | 7777 | ☐ ← đã nghỉ, không đăng nhập được nữa |

- **Thêm nhân viên**: thêm 1 dòng (tên + PIN, tick "Đang làm").
- **Khoá tài khoản**: bỏ tick "Đang làm" → app của người đó tự đăng xuất ở lần gửi tiếp theo.
- **Đổi PIN** của "Chủ shop" ngay lần đầu.
- Chỉ chia sẻ Sheet cho nhân viên ở quyền **Người xem** để họ không thấy/sửa được PIN của nhau…
  *Lưu ý*: người xem vẫn mở được tab NhanVien. Nếu muốn giấu PIN, tạo một Sheet riêng chỉ để xem
  (dùng hàm `=IMPORTRANGE`) hoặc không chia sẻ Sheet cho nhân viên.

## Phần 3 – Cài app trên iPhone nhân viên

1. Mở **Safari** (bắt buộc Safari) → vào **https://cuongsin.github.io/scan/**
2. Bấm nút **Chia sẻ** (ô vuông mũi tên ↑) → **Thêm vào MH chính** → **Thêm**.
3. Mở app **"Quét Đơn"** từ màn hình chính → chọn tên → nhập PIN → **Đăng nhập**.
4. Lần đầu bấm **Bật camera** → **Cho phép**.

Android: mở bằng Chrome → menu ⋮ → **Thêm vào màn hình chính**.

## Cách dùng hằng ngày

- **Bật camera** → đưa mã vào khung → "bíp" là xong, quét tiếp.
- **Giọng đọc**: quét được → đọc *"Quét thành công"* (kèm tiếng "ting-ting"); quét trùng → *"Đơn này đã quét rồi"*
  (tiếng "bù-bù"). Đổi trong ⚙️ Cài đặt: đọc thêm 4 số cuối, hoặc tắt.
  **Không nghe thấy?** ⚙️ Cài đặt → **🔊 Nghe thử** – dòng chữ bên dưới sẽ cho biết nguyên nhân:
  1. Gạt nút **im lặng** bên hông iPhone sang chế độ chuông, tăng âm lượng.
  2. Nếu báo *chưa có giọng tiếng Việt*: Cài đặt iPhone → Trợ năng → Nội dung được đọc → Giọng nói →
     **Tiếng Việt** → chọn **Linh** → tải về, rồi mở lại app.
- **Đèn flash** 🔦 hiện ở góc khung camera nếu máy hỗ trợ (chủ yếu Android).
- **Quét trùng**: app cảnh báo, hỏi *Vẫn lưu / Bỏ qua*. Sheet đánh dấu cột "Trùng?" nếu mã đã có (kể cả người khác quét).
- **Mất mạng**: cứ quét, đơn nằm ở "Chờ gửi" và tự gửi khi có mạng.
- **Mã mờ**: gõ vào ô "Nhập tay".
- **⚙️ Cài đặt**: ghi chú kèm đơn (VD "Giao Shopee"), kiểu chuyển số, đăng xuất.
- **📊 Mở Sheet**: xem toàn bộ đơn (cần được chia sẻ Sheet).

## Cách "chuyển QR thành số"

| Nội dung QR | Dãy số dài nhất (mặc định) | Tất cả chữ số | Giữ nguyên |
|---|---|---|---|
| `DH-2024-000123` | `000123` | `2024000123` | `DH-2024-000123` |
| `https://shop.vn/order?id=58812345` | `58812345` | `58812345` | (nguyên link) |

## Sheet nhận được (tab **DonHang**)

| Thời gian | Mã đơn (số) | Nội dung QR gốc | Nhân viên | Ghi chú | Trùng? |
|---|---|---|---|---|---|
| 05/12/2026 09:15:02 | 000123 | DH-2024-000123 | Lan | Đóng gói | |

Mã lưu dạng chữ nên **không mất số 0 ở đầu**.
