// Đăng nhập Google + quản trị người dùng cho bản web trên GitHub Pages.
// LƯU Ý: repo đang public nên số liệu vẫn tải được trực tiếp; đây là lớp khóa giao diện.
// Cấu hình:
//   GOOGLE_CLIENT_ID: OAuth Client ID (Google Cloud > Google Auth Platform > Clients, Web application).
//   API_URL: URL web app Apps Script (apps-script/Code.gs). Trống = chỉ dùng danh sách dự phòng bên dưới.
//   ALLOWED_EMAIL_HASHES: danh sách dự phòng (SHA-256 email viết thường), dùng khi chưa có API_URL
//     hoặc Apps Script không phản hồi, để chủ dự án không bị khóa ngoài.
//     Tạo hash: node -e "console.log(require('crypto').createHash('sha256').update('ten@gmail.com').digest('hex'))"
import React, { useEffect, useRef, useState } from 'react';

export const GOOGLE_CLIENT_ID = '55934168054-ov4803726jimvshcd0h55dchp3mqqtla.apps.googleusercontent.com';
export const API_URL = 'https://script.google.com/macros/s/AKfycbykpYFfPPt0OXPrElaclcFyu_z97YodXm4Gfq511NEVXJkzMenCkGKS1jPKtd0NaJBX/exec';
export const ALLOWED_EMAIL_HASHES = [
  '3445eef8358283857fe1ad6d488e18fe9ec3fdf0b085ff6831525603edbec790',
];
const GATED_HOSTS = [/\.github\.io$/];
const KEY = 'bpstudio.auth';

export const gateActive = () =>
  !!GOOGLE_CLIENT_ID && (!!API_URL || ALLOWED_EMAIL_HASHES.length > 0) && GATED_HOSTS.some((r) => r.test(location.hostname));

// Phiên hiện tại: { email, role: 'owner'|'admin'|'viewer'|'fallback', token, exp }
let current = null;
export const session = () => current;
export const isAdmin = () => !!current && ['owner', 'admin', 'fallback'].includes(current.role);

async function sha256(s) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
}

function decodeJwt(t) {
  const p = t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
  return JSON.parse(decodeURIComponent(escape(atob(p))));
}

function loadGis() {
  return new Promise((res, rej) => {
    if (window.google?.accounts?.id) return res();
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.onload = res;
    s.onerror = rej;
    document.head.appendChild(s);
  });
}

// Gọi Apps Script: thử POST (text/plain, không preflight); nếu trình duyệt chặn thì dùng JSONP qua GET.
function jsonp(payload) {
  return new Promise((resolve, reject) => {
    const cb = '__bpgooms_' + Math.random().toString(36).slice(2);
    const s = document.createElement('script');
    const done = () => { delete window[cb]; s.remove(); clearTimeout(t); };
    const t = setTimeout(() => { done(); reject(new Error('Apps Script không phản hồi (hết 20 giây).')); }, 20000);
    window[cb] = (data) => { done(); resolve(data); };
    s.onerror = () => { done(); reject(new Error('Không gọi được Apps Script. Kiểm tra lại bản Deploy mới nhất.')); };
    s.src = API_URL + '?callback=' + cb + '&p=' + encodeURIComponent(JSON.stringify(payload));
    document.head.appendChild(s);
  });
}

export async function api(action, body = {}) {
  if (!API_URL) throw new Error('Chưa nối Apps Script (API_URL trống).');
  if (!current?.token || current.exp * 1000 < Date.now()) throw new Error('Phiên đăng nhập hết hạn, hãy đăng nhập lại.');
  const payload = { ...body, action, idToken: current.token };
  let data;
  try {
    const res = await fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(payload) });
    data = await res.json();
  } catch (e) {
    data = await jsonp(payload);
  }
  if (!data.ok) throw new Error(data.error || 'Lỗi máy chủ');
  return data;
}

export function signOut() {
  localStorage.removeItem(KEY);
  window.google?.accounts?.id?.disableAutoSelect?.();
  location.reload();
}

async function authorize(token) {
  const p = decodeJwt(token);
  const email = String(p.email || '').toLowerCase();
  if (!p.email_verified) return { error: `Tài khoản ${email} chưa xác minh email.` };
  current = { email, token, exp: p.exp, role: null };
  if (API_URL) {
    try {
      const r = await api('me');
      current.role = r.role;
      return { ok: true };
    } catch (e) {
      if (/denied/.test(e.message)) { current = null; return { error: `Tài khoản ${email} chưa được cấp quyền xem. Liên hệ quản trị viên.` }; }
      // Apps Script lỗi hoặc không phản hồi: dùng danh sách dự phòng.
    }
  }
  if (ALLOWED_EMAIL_HASHES.includes(await sha256(email))) { current.role = 'fallback'; return { ok: true }; }
  current = null;
  return { error: `Tài khoản ${email} chưa được cấp quyền xem. Liên hệ quản trị viên.` };
}

export function AuthGate({ children }) {
  const [ok, setOk] = useState(() => !gateActive());
  const [busy, setBusy] = useState(gateActive());
  const [err, setErr] = useState('');
  const btn = useRef(null);

  useEffect(() => {
    if (ok) return;
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch {}
    const fresh = saved?.token && saved.exp * 1000 > Date.now() + 60000;
    (fresh ? authorize(saved.token) : Promise.resolve(null)).then((r) => {
      if (r?.ok) { setOk(true); return; }
      setBusy(false);
      loadGis()
        .then(() => {
          window.google.accounts.id.initialize({
            client_id: GOOGLE_CLIENT_ID,
            callback: async ({ credential }) => {
              setBusy(true); setErr('');
              const a = await authorize(credential);
              setBusy(false);
              if (a.error) { setErr(a.error); return; }
              localStorage.setItem(KEY, JSON.stringify({ token: credential, exp: current.exp }));
              setOk(true);
            },
          });
          window.google.accounts.id.renderButton(btn.current, { theme: 'outline', size: 'large', text: 'signin_with', locale: 'vi' });
        })
        .catch(() => setErr('Không tải được Google Sign-In. Kiểm tra mạng rồi tải lại trang.'));
    });
  }, [ok]);

  if (ok) return children;
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8 w-full max-w-sm text-center">
        <div className="text-xl font-semibold text-slate-800">BP GOOMS</div>
        <div className="text-sm text-slate-500 mt-1 mb-6">Đăng nhập bằng tài khoản Google đã được cấp quyền</div>
        {busy && <div className="text-sm text-slate-500 mb-3">Đang kiểm tra quyền…</div>}
        <div className="flex justify-center" ref={btn} />
        {err && <div className="mt-4 text-sm text-red-600">{err}</div>}
      </div>
    </div>
  );
}
