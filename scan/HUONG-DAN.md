# 📦 Quét Đơn – Hướng dẫn cài đặt

App chạy trên trình duyệt điện thoại (Android/iPhone), không cần cài từ cửa hàng ứng dụng.
Mỗi lần quét QR/mã vạch trên đơn hàng, app **tự lấy phần số** và **ghi ngay vào Google Sheet** chung của cửa hàng.

## Phần 1 – Chủ cửa hàng làm 1 lần (khoảng 5 phút)

1. Tạo một Google Sheet mới, đặt tên ví dụ **"Đơn hàng"**.
2. Trong Sheet: menu **Tiện ích mở rộng → Apps Script**.
3. Xoá hết code có sẵn, dán toàn bộ nội dung file [`apps-script/Code.gs`](apps-script/Code.gs) vào.
4. Sửa dòng `var MAT_KHAU = 'doi-mat-khau-nay';` thành mật khẩu riêng (VD: `'shopquanao2026'`). Bấm 💾 **Lưu**.
5. Bấm **Triển khai → Tùy chọn triển khai mới** → biểu tượng ⚙️ → chọn **Ứng dụng web**:
   - *Thực thi với tư cách*: **Tôi**
   - *Người có quyền truy cập*: **Bất kỳ ai**
6. Bấm **Triển khai** → **Cấp quyền truy cập** → chọn tài khoản Google → nếu thấy "Google chưa xác minh ứng dụng này" bấm **Nâng cao → Đi tới… (không an toàn)** → **Cho phép**. (Đây là script do chính bạn tạo, chỉ có quyền với Sheet của bạn.)
7. Sao chép **URL ứng dụng web** (dạng `https://script.google.com/macros/s/…/exec`).

> Nếu sau này sửa code Apps Script: **Triển khai → Quản lý các lần triển khai → ✏️ → Phiên bản: Phiên bản mới → Triển khai** (URL giữ nguyên).

## Phần 2 – Mỗi nhân viên cài trên điện thoại

1. Mở **https://cuongsin.github.io/scan/** bằng Chrome (Android) hoặc Safari (iPhone).
2. Màn hình Cài đặt hiện ra, điền:
   - Tên nhân viên
   - URL ở bước 7 phần 1
   - Mật khẩu ở bước 4 phần 1
3. Bấm **Kiểm tra kết nối** → thấy ✅ là được → **Lưu cài đặt**.
4. Thêm ra màn hình chính cho tiện:
   - Android/Chrome: menu ⋮ → **Thêm vào màn hình chính**
   - iPhone/Safari: nút Chia sẻ → **Thêm vào MH chính**

## Cách dùng hằng ngày

- Bấm **▶ Bật camera** → đưa mã QR/mã vạch vào khung → nghe "bíp" là xong, quét tiếp đơn khác.
- **Quét trùng**: app kêu cảnh báo và hỏi *Vẫn lưu / Bỏ qua*. Sheet cũng đánh dấu cột "Trùng?" nếu mã đã có (kể cả do người khác quét).
- **Mất mạng**: cứ quét bình thường, đơn được giữ trên máy (mục "Chờ gửi") và tự gửi khi có mạng lại.
- **Mã mờ không quét được**: gõ tay vào ô "Nhập tay".
- **Ghi chú** (Cài đặt): VD "Đóng gói", "Giao Shopee", "Hàng hoàn" – sẽ ghi kèm mỗi đơn để phân loại.

## Cách "chuyển QR thành số"

| Nội dung QR | Dãy số dài nhất (mặc định) | Tất cả chữ số | Giữ nguyên |
|---|---|---|---|
| `DH-2024-000123` | `000123` | `2024000123` | `DH-2024-000123` |
| `https://shop.vn/order?id=58812345` | `58812345` | `58812345` | (nguyên link) |

Đổi kiểu trong ⚙️ Cài đặt nếu mã đơn của bạn có dạng khác.

## Sheet nhận được

| Thời gian | Mã đơn (số) | Nội dung QR gốc | Nhân viên | Ghi chú | Trùng? |
|---|---|---|---|---|---|
| 05/12/2026 09:15:02 | 000123 | DH-2024-000123 | Lan | Đóng gói | |

Mã được lưu dạng chữ nên **không mất số 0 ở đầu** và không bị biến thành `1.2E+15`.
