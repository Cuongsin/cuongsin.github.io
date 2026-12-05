/**
 * Máy chủ nhận mã đơn hàng từ app "Quét Đơn" và ghi vào Google Sheet.
 *
 * Cách cài (xem chi tiết trong scan/HUONG-DAN.md):
 *   1. Mở Google Sheet → Tiện ích mở rộng → Apps Script.
 *   2. Xoá hết code mẫu, dán toàn bộ file này vào, bấm Lưu.
 *   3. Sửa MAT_KHAU bên dưới thành mật khẩu riêng của cửa hàng.
 *   4. Triển khai → Tùy chọn triển khai mới → Loại: Ứng dụng web
 *        - Thực thi với tư cách: Tôi
 *        - Người có quyền truy cập: Bất kỳ ai
 *   5. Sao chép "URL ứng dụng web" (kết thúc bằng /exec) dán vào app.
 */

// Mật khẩu chung cho cả nhóm. App phải nhập đúng mới ghi được vào Sheet.
var MAT_KHAU = 'doi-mat-khau-nay';

// Tên trang tính (tab) để lưu đơn. Tự tạo nếu chưa có.
var TEN_TRANG = 'DonHang';

// Tiêu đề các cột.
var TIEU_DE = ['Thời gian', 'Mã đơn (số)', 'Nội dung QR gốc', 'Nhân viên', 'Ghi chú', 'Trùng?'];

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000); // tránh 2 người quét cùng lúc ghi đè nhau
    var data = JSON.parse(e.postData.contents || '{}');

    if (String(data.key || '') !== MAT_KHAU) {
      return traVe({ ok: false, error: 'Sai mật khẩu' });
    }

    var sheet = layTrang();

    // Kiểm tra trước (không ghi) – app dùng khi bấm "Kiểm tra kết nối"
    if (data.action === 'ping') {
      return traVe({ ok: true, sheet: sheet.getParent().getName(), rows: Math.max(sheet.getLastRow() - 1, 0) });
    }

    var items = Array.isArray(data.items) ? data.items : [data];
    var daCo = layMaDaCo(sheet);
    var ketQua = [];
    var rows = [];

    items.forEach(function (it) {
      var ma = String(it.code || '').trim();
      if (!ma) return;
      var trung = daCo.hasOwnProperty(ma);
      var thoiGian = it.time ? new Date(it.time) : new Date();
      rows.push([
        thoiGian,
        "'" + ma,                      // dấu ' giữ nguyên số 0 ở đầu và không bị đổi thành 1.2E+15
        String(it.raw || ''),
        String(it.staff || ''),
        String(it.note || ''),
        trung ? 'TRÙNG (dòng ' + daCo[ma] + ')' : ''
      ]);
      ketQua.push({ id: it.id, code: ma, duplicate: trung, firstRow: trung ? daCo[ma] : null });
      daCo[ma] = sheet.getLastRow() + rows.length; // để phát hiện trùng trong cùng một lần gửi
    });

    if (rows.length) {
      sheet.getRange(sheet.getLastRow() + 1, 1, rows.length, TIEU_DE.length).setValues(rows);
    }
    return traVe({ ok: true, saved: ketQua });
  } catch (err) {
    return traVe({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

// Mở URL /exec trên trình duyệt để kiểm tra script đã chạy chưa.
function doGet() {
  return traVe({ ok: true, message: 'Máy chủ Quét Đơn đang hoạt động.' });
}

function layTrang() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(TEN_TRANG);
  if (!sheet) {
    sheet = ss.insertSheet(TEN_TRANG);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(TIEU_DE);
    sheet.getRange(1, 1, 1, TIEU_DE.length).setFontWeight('bold').setBackground('#e8f0fe');
    sheet.setFrozenRows(1);
    sheet.getRange('A:A').setNumberFormat('dd/MM/yyyy HH:mm:ss');
    sheet.getRange('B:B').setNumberFormat('@');
    sheet.setColumnWidth(1, 150);
    sheet.setColumnWidth(2, 180);
    sheet.setColumnWidth(3, 260);
  }
  return sheet;
}

// Trả về { mã: số dòng đầu tiên } của các mã đã lưu.
function layMaDaCo(sheet) {
  var map = {};
  var last = sheet.getLastRow();
  if (last < 2) return map;
  var values = sheet.getRange(2, 2, last - 1, 1).getDisplayValues();
  for (var i = 0; i < values.length; i++) {
    var ma = String(values[i][0]).replace(/^'/, '').trim();
    if (ma && !map.hasOwnProperty(ma)) map[ma] = i + 2;
  }
  return map;
}

function traVe(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
