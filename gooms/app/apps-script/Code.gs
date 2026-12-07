/**
 * BP GOOMS – máy chủ quản lý người dùng (Google Apps Script, gắn vào 1 Google Sheet).
 *
 * Cài đặt: xem README.md mục "Quản trị người dùng".
 * Triển khai: Deploy > New deployment > Web app
 *   - Execute as: Me (chủ Sheet)
 *   - Who has access: Anyone
 *
 * Chủ Sheet (người deploy) luôn là admin, không bị xoá hay khoá, nên không thể tự khoá mình ngoài.
 * Mọi yêu cầu phải kèm Google ID token; script kiểm tra token với Google trước khi làm gì.
 */

// Phải trùng với GOOGLE_CLIENT_ID trong src/auth.jsx
const CLIENT_ID = '55934168054-ov4803726jimvshcd0h55dchp3mqqtla.apps.googleusercontent.com';
const USERS = 'Users';
const AUDIT = 'Audit';
const USER_HEADERS = ['email', 'role', 'active', 'added_at', 'added_by', 'note'];
const AUDIT_HEADERS = ['time', 'actor', 'action', 'target', 'detail'];
const ROLES = ['admin', 'viewer'];

// GET không tham số: kiểm tra sống. GET ?p=<json>&callback=<tên>: gọi API kiểu JSONP
// (trình duyệt tải như <script>, không vướng CORS).
function doGet(e) {
  const prm = (e && e.parameter) || {};
  if (!prm.p) {
    setup_();
    return json_({ ok: true, service: 'BP GOOMS users', owner: owner_() ? 'set' : 'missing' });
  }
  let out;
  try { out = handle_(JSON.parse(prm.p)); } catch (err) { out = { ok: false, error: String(err && err.message || err) }; }
  const cb = String(prm.callback || '');
  if (!/^[A-Za-z_$][\w$]{0,63}$/.test(cb)) return json_(out);
  return ContentService.createTextOutput(cb + '(' + JSON.stringify(out) + ');').setMimeType(ContentService.MimeType.JAVASCRIPT);
}

function doPost(e) {
  try {
    return json_(handle_(JSON.parse((e && e.postData && e.postData.contents) || '{}')));
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message || err) });
  }
}

function handle_(req) {
  const email = verify_(req.idToken);
  setup_();
  const me = roleOf_(email);
  if (!me) {
    audit_(email, 'denied', email, '');
    return { ok: false, error: 'denied', email: email };
  }
  switch (req.action) {
    case 'me':
      return { ok: true, email: email, role: me };
    case 'list':
      requireAdmin_(me);
      return { ok: true, users: listUsers_(), audit: lastAudit_(50), owner: owner_() };
    case 'add':
      requireAdmin_(me);
      return addUser_(email, req.email, req.role, req.note);
    case 'update':
      requireAdmin_(me);
      return updateUser_(email, req.email, req.role, req.active);
    case 'remove':
      requireAdmin_(me);
      return removeUser_(email, req.email);
    default:
      return { ok: false, error: 'unknown action' };
  }
}

// ---------- auth ----------
function verify_(token) {
  if (!token) throw new Error('missing token');
  const cache = CacheService.getScriptCache();
  const key = 'tok_' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, token));
  const hit = cache.get(key);
  if (hit) return hit;
  const res = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(token), { muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) throw new Error('invalid token');
  const p = JSON.parse(res.getContentText());
  if (p.aud !== CLIENT_ID) throw new Error('wrong client');
  if (String(p.email_verified) !== 'true') throw new Error('email not verified');
  if (Number(p.exp) * 1000 < Date.now()) throw new Error('token expired');
  const email = String(p.email).toLowerCase();
  cache.put(key, email, Math.max(60, Math.min(3000, Number(p.exp) - Math.floor(Date.now() / 1000))));
  return email;
}

function owner_() {
  return String(Session.getEffectiveUser().getEmail() || '').toLowerCase();
}

function roleOf_(email) {
  if (email && email === owner_()) return 'owner';
  const u = listUsers_().find(function (x) { return x.email === email; });
  return u && u.active ? u.role : null;
}

function requireAdmin_(role) {
  if (role !== 'owner' && role !== 'admin') throw new Error('admin only');
}

// ---------- sheet ----------
function sheet_(name, headers) {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(name);
  if (!sh) sh = ss.insertSheet(name);
  if (sh.getLastRow() === 0) {
    sh.appendRow(headers);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, headers.length).setFontWeight('bold');
  }
  return sh;
}

function setup_() {
  sheet_(USERS, USER_HEADERS);
  sheet_(AUDIT, AUDIT_HEADERS);
}

function listUsers_() {
  const sh = sheet_(USERS, USER_HEADERS);
  const n = sh.getLastRow() - 1;
  if (n < 1) return [];
  return sh.getRange(2, 1, n, USER_HEADERS.length).getValues()
    .filter(function (r) { return r[0]; })
    .map(function (r) {
      return {
        email: String(r[0]).trim().toLowerCase(),
        role: ROLES.indexOf(r[1]) >= 0 ? r[1] : 'viewer',
        active: r[2] === true || String(r[2]).toUpperCase() === 'TRUE',
        added_at: r[3] instanceof Date ? r[3].toISOString() : String(r[3] || ''),
        added_by: String(r[4] || ''),
        note: String(r[5] || ''),
      };
    });
}

function rowOf_(email) {
  const sh = sheet_(USERS, USER_HEADERS);
  const n = sh.getLastRow() - 1;
  if (n < 1) return -1;
  const col = sh.getRange(2, 1, n, 1).getValues();
  for (let i = 0; i < col.length; i++) if (String(col[i][0]).trim().toLowerCase() === email) return i + 2;
  return -1;
}

function cleanEmail_(email) {
  const e = String(email || '').trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) throw new Error('email không hợp lệ');
  return e;
}

function addUser_(actor, email, role, note) {
  const e = cleanEmail_(email);
  const r = ROLES.indexOf(role) >= 0 ? role : 'viewer';
  if (e === owner_()) throw new Error('chủ sở hữu đã có toàn quyền');
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    if (rowOf_(e) > 0) throw new Error('email đã có trong danh sách');
    sheet_(USERS, USER_HEADERS).appendRow([e, r, true, new Date(), actor, String(note || '')]);
    audit_(actor, 'add', e, r);
  } finally { lock.releaseLock(); }
  return { ok: true };
}

function updateUser_(actor, email, role, active) {
  const e = cleanEmail_(email);
  if (e === owner_()) throw new Error('không sửa được chủ sở hữu');
  const row = rowOf_(e);
  if (row < 0) throw new Error('không tìm thấy email');
  const sh = sheet_(USERS, USER_HEADERS);
  const changes = [];
  if (role !== undefined) {
    if (ROLES.indexOf(role) < 0) throw new Error('vai trò không hợp lệ');
    sh.getRange(row, 2).setValue(role); changes.push('role=' + role);
  }
  if (active !== undefined) { sh.getRange(row, 3).setValue(!!active); changes.push('active=' + !!active); }
  audit_(actor, 'update', e, changes.join(', '));
  return { ok: true };
}

function removeUser_(actor, email) {
  const e = cleanEmail_(email);
  if (e === owner_()) throw new Error('không xoá được chủ sở hữu');
  const row = rowOf_(e);
  if (row < 0) throw new Error('không tìm thấy email');
  sheet_(USERS, USER_HEADERS).deleteRow(row);
  audit_(actor, 'remove', e, '');
  return { ok: true };
}

function audit_(actor, action, target, detail) {
  sheet_(AUDIT, AUDIT_HEADERS).appendRow([new Date(), actor, action, target, detail]);
}

function lastAudit_(n) {
  const sh = sheet_(AUDIT, AUDIT_HEADERS);
  const total = sh.getLastRow() - 1;
  if (total < 1) return [];
  const k = Math.min(n, total);
  return sh.getRange(total - k + 2, 1, k, AUDIT_HEADERS.length).getValues().reverse().map(function (r) {
    return { time: r[0] instanceof Date ? r[0].toISOString() : String(r[0]), actor: r[1], action: r[2], target: r[3], detail: r[4] };
  });
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

// Chạy hàm này 1 lần trong trình soạn Apps Script (chọn testAuth > Run) để cấp quyền gọi Google kiểm tra token.
function testAuth() {
  const r = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=test', { muteHttpExceptions: true });
  Logger.log('UrlFetch OK, HTTP ' + r.getResponseCode() + ' (400 là bình thường). Owner: ' + owner_());
}
