// Màn hình đăng nhập Google cho bản web trên GitHub Pages.
// LƯU Ý: đây chỉ là lớp khóa giao diện. Repo đang public nên số liệu vẫn tải được trực tiếp.
// Cấu hình:
//   GOOGLE_CLIENT_ID: OAuth Client ID (Google Cloud Console > Credentials > Web application).
//   ALLOWED_EMAIL_HASHES: SHA-256 của email viết thường (để không lộ email trên repo public).
//     Tạo hash: node -e "console.log(require('crypto').createHash('sha256').update('ten@gmail.com').digest('hex'))"
import React, { useEffect, useRef, useState } from 'react';

export const GOOGLE_CLIENT_ID = '55934168054-ov4803726jimvshcd0h55dchp3mqqtla.apps.googleusercontent.com';
export const ALLOWED_EMAIL_HASHES = [
  '3445eef8358283857fe1ad6d488e18fe9ec3fdf0b085ff6831525603edbec790',
];
const GATED_HOSTS = [/\.github\.io$/];
const KEY = 'bpstudio.auth';

export const gateActive = () =>
  !!GOOGLE_CLIENT_ID && ALLOWED_EMAIL_HASHES.length > 0 && GATED_HOSTS.some((r) => r.test(location.hostname));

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

export function signOut() {
  localStorage.removeItem(KEY);
  window.google?.accounts?.id?.disableAutoSelect?.();
  location.reload();
}

export function AuthGate({ children }) {
  const [state, setState] = useState(() => {
    if (!gateActive()) return { ok: true };
    try {
      const s = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (s && s.exp * 1000 > Date.now()) return { ok: true, email: s.email };
    } catch {}
    return { ok: false };
  });
  const [err, setErr] = useState('');
  const btn = useRef(null);

  useEffect(() => {
    if (state.ok) return;
    loadGis()
      .then(() => {
        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: async ({ credential }) => {
            const p = decodeJwt(credential);
            const email = String(p.email || '').toLowerCase();
            if (!p.email_verified || !ALLOWED_EMAIL_HASHES.includes(await sha256(email))) {
              setErr(`Tài khoản ${email} chưa được cấp quyền xem. Liên hệ chủ dự án.`);
              return;
            }
            localStorage.setItem(KEY, JSON.stringify({ email, exp: p.exp }));
            setState({ ok: true, email });
          },
        });
        window.google.accounts.id.renderButton(btn.current, { theme: 'outline', size: 'large', text: 'signin_with', locale: 'vi' });
      })
      .catch(() => setErr('Không tải được Google Sign-In. Kiểm tra mạng rồi tải lại trang.'));
  }, [state.ok]);

  if (state.ok) return children;
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8 w-full max-w-sm text-center">
        <div className="text-xl font-semibold text-slate-800">BP GOOMS</div>
        <div className="text-sm text-slate-500 mt-1 mb-6">Đăng nhập bằng tài khoản Google đã được cấp quyền</div>
        <div className="flex justify-center" ref={btn} />
        {err && <div className="mt-4 text-sm text-red-600">{err}</div>}
      </div>
    </div>
  );
}
