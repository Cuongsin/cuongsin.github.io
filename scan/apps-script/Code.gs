/**
 * Máy chủ nhận mã đơn hàng từ app "Quét Đơn" và ghi vào Google Sheet.
 *
 * Cách cài (xem chi tiết trong scan/HUONG-DAN.md):
 *   1. Mở Google Sheet → Tiện ích mở rộng → Apps Script.
 *   2. Xoá hết code mẫu, dán toàn bộ file này vào, bấm Lưu.
 *   3. Triển khai → Tùy chọn triển khai mới → Loại: Ứng dụng web
 *        - Thực thi với tư cách: Tôi
 *        - Người có quyền truy cập: Bất kỳ ai
 *   4. Sao chép "URL ứng dụng web" (kết thúc bằng /exec).
 *
 * Quản lý nhân viên: tab "NhanVien" trong Sheet (tự tạo lần đầu).
 *   Cột A: Tên   – Cột B: Mã PIN   – Cột C: Đang làm (TRUE/FALSE)
 *   Thêm dòng = thêm nhân viên. Bỏ tick "Đang làm" = khoá tài khoản ngay.
 */

var TEN_TRANG = 'DonHang';     // tab lưu đơn
var TEN_NHAN_VIEN = 'NhanVien'; // tab danh sách nhân viên
var TIEU_DE = ['Thời gian', 'Mã đơn (số)', 'Nội dung QR gốc', 'Nhân viên', 'Ghi chú', 'Trùng?'];

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000); // tránh 2 người quét cùng lúc ghi đè nhau
    var data = JSON.parse(e.postData.contents || '{}');
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    if (!ss) return traVe({ ok: false, error: 'Script phải được mở từ trong Google Sheet (Tiện ích mở rộng → Apps Script)' });

    var dsNV = layNhanVien(ss);

    // Danh sách tên để hiện ở màn hình đăng nhập (không gửi PIN)
    if (data.action === 'staff') {
      return traVe({ ok: true, staff: dsNV.filter(function (n) { return n.active; }).map(function (n) { return n.name; }) });
    }

    // Mọi thao tác khác đều phải đúng tên + PIN
    var nv = timNhanVien(dsNV, data.name, data.pin);
    if (!nv) return traVe({ ok: false, auth: true, error: 'Sai tên hoặc mã PIN' });
    if (!nv.active) return traVe({ ok: false, auth: true, error: 'Tài khoản đã bị khoá' });

    var sheet = layTrangDon(ss);

    if (data.action === 'login') {
      return traVe({ ok: true, v: 2, name: nv.name, sheet: ss.getName(), sheetUrl: ss.getUrl(), todayMine: demHomNay(sheet, nv.name) });
    }

    // Danh sách mã đang có trên Sheet (để app kiểm tra trùng ngay khi quét)
    if (data.action === 'codes') {
      return traVe({ ok: true, v: 2, codes: Object.keys(layMaDaCo(sheet)) });
    }

    // Kiểm tra 1 mã có trên Sheet không (đọc lại Sheet nên đơn đã xoá sẽ không còn tính là trùng)
    if (data.action === 'check') {
      var info = layMaDaCo(sheet)[String(data.code || '').trim()];
      return traVe({ ok: true, v: 2, exists: !!info, row: info ? info.row : null, staff: info ? info.staff : null, time: info ? info.time : null });
    }

    var items = Array.isArray(data.items) ? data.items : [];
    var daCo = layMaDaCo(sheet);
    var ketQua = [];
    var rows = [];

    items.forEach(function (it) {
      var ma = String(it.code || '').trim();
      if (!ma) return;
      var cu = daCo[ma];
      // Mã đã có và người quét không bấm "Vẫn lưu" → không ghi thêm
      if (cu && !it.force) {
        ketQua.push({ id: it.id, code: ma, duplicate: true, skipped: true, firstRow: cu.row, firstStaff: cu.staff, firstTime: cu.time });
        return;
      }
      var thoiGian = it.time ? new Date(it.time) : new Date();
      rows.push([
        thoiGian,
        "'" + ma,                      // dấu ' giữ nguyên số 0 ở đầu và không bị đổi thành 1.2E+15
        String(it.raw || ''),
        nv.name,                       // tên lấy từ tài khoản đã đăng nhập, không tin máy gửi lên
        String(it.note || ''),
        cu ? 'TRÙNG (dòng ' + cu.row + ')' : ''
      ]);
      ketQua.push({ id: it.id, code: ma, duplicate: !!cu, skipped: false, firstRow: cu ? cu.row : null, firstStaff: cu ? cu.staff : null, firstTime: cu ? cu.time : null });
      if (!cu) daCo[ma] = { row: sheet.getLastRow() + rows.length, staff: nv.name, time: thoiGian.toISOString() }; // trùng trong cùng một lần gửi
    });

    if (rows.length) {
      sheet.getRange(sheet.getLastRow() + 1, 1, rows.length, TIEU_DE.length).setValues(rows);
    }
    return traVe({ ok: true, v: 2, saved: ketQua, todayMine: demHomNay(sheet, nv.name) });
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

function layNhanVien(ss) {
  var sh = ss.getSheetByName(TEN_NHAN_VIEN);
  if (!sh) {
    sh = ss.insertSheet(TEN_NHAN_VIEN);
    sh.getRange('B:B').setNumberFormat('@'); // PIN dạng chữ để giữ số 0 ở đầu
    sh.getRange(1, 1, 2, 3).setValues([['Tên', 'Mã PIN', 'Đang làm'], ['Chủ shop', '1234', true]]);
    sh.getRange(1, 1, 1, 3).setFontWeight('bold').setBackground('#e8f0fe');
    sh.getRange('C2:C200').insertCheckboxes();
    sh.setFrozenRows(1);
    sh.setColumnWidth(1, 160);
  }
  var last = sh.getLastRow();
  if (last < 2) return [];
  return sh.getRange(2, 1, last - 1, 3).getDisplayValues()
    .filter(function (r) { return String(r[0]).trim(); })
    .map(function (r) {
      return { name: String(r[0]).trim(), pin: String(r[1]).trim(), active: String(r[2]).toUpperCase() !== 'FALSE' };
    });
}

function timNhanVien(ds, name, pin) {
  var n = String(name || '').trim().toLowerCase();
  var p = String(pin || '').trim();
  for (var i = 0; i < ds.length; i++) {
    if (ds[i].name.toLowerCase() === n && ds[i].pin && ds[i].pin === p) return ds[i];
  }
  return null;
}

function layTrangDon(ss) {
  var sheet = ss.getSheetByName(TEN_TRANG);
  if (!sheet) sheet = ss.insertSheet(TEN_TRANG, 0);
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

// Trả về { mã: {row, staff, time} } – lần lưu đầu tiên của mỗi mã đang có trên Sheet.
function layMaDaCo(sheet) {
  var map = {};
  var last = sheet.getLastRow();
  if (last < 2) return map;
  var values = sheet.getRange(2, 1, last - 1, 4).getValues();
  var shown = sheet.getRange(2, 2, last - 1, 1).getDisplayValues();
  for (var i = 0; i < values.length; i++) {
    var ma = String(shown[i][0]).replace(/^'/, '').trim();
    if (ma && !map.hasOwnProperty(ma)) {
      var t = values[i][0];
      map[ma] = { row: i + 2, staff: String(values[i][3] || ''), time: t instanceof Date ? t.toISOString() : null };
    }
  }
  return map;
}

// Số đơn nhân viên này đã quét hôm nay (theo giờ của Sheet).
function demHomNay(sheet, name) {
  var last = sheet.getLastRow();
  if (last < 2) return 0;
  var tz = sheet.getParent().getSpreadsheetTimeZone();
  var today = Utilities.formatDate(new Date(), tz, 'yyyyMMdd');
  var start = Math.max(2, last - 3000); // chỉ xem 3000 dòng gần nhất cho nhanh
  var v = sheet.getRange(start, 1, last - start + 1, 4).getValues();
  var n = 0;
  for (var i = 0; i < v.length; i++) {
    if (v[i][3] === name && v[i][0] instanceof Date && Utilities.formatDate(v[i][0], tz, 'yyyyMMdd') === today) n++;
  }
  return n;
}

function traVe(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
