import React, { useCallback, useEffect, useState } from 'react';
import { Btn, useDel } from './ui.jsx';
import { api, session, signOut, API_URL } from './auth.jsx';

const ROLE_LABEL = { owner: 'Chủ sở hữu', admin: 'Quản trị', viewer: 'Chỉ xem', fallback: 'Chủ sở hữu (dự phòng)' };
const ACTION_LABEL = { add: 'Thêm', update: 'Sửa', remove: 'Xóa', denied: 'Bị chặn' };
const fmtTime = (t) => { const d = new Date(t); return isNaN(d) ? String(t || '') : d.toLocaleString('vi-VN'); };

export function AdminTab() {
  const s = session();
  const del = useDel();
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ email: '', role: 'viewer', note: '' });

  const load = useCallback(async () => {
    if (!API_URL) return;
    setErr('');
    try { setData(await api('list')); } catch (e) { setErr(e.message); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const run = async (action, body) => {
    setBusy(true); setErr('');
    try { await api(action, body); await load(); return true; } catch (e) { setErr(e.message); return false; } finally { setBusy(false); }
  };
  const add = async (e) => {
    e.preventDefault();
    if (await run('add', form)) setForm({ email: '', role: 'viewer', note: '' });
  };

  const card = 'rounded-xl border border-slate-200 bg-white p-5';
  const input = 'rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500';

  return (
    <div className="space-y-5">
      <div className={card}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-sm text-slate-500">Đang đăng nhập</div>
            <div className="font-semibold">{s?.email || 'Không có phiên (bản offline / artifact)'}</div>
            {s && <div className="text-xs text-indigo-600">{ROLE_LABEL[s.role] || s.role}</div>}
          </div>
          {s && <Btn onClick={signOut}>Đăng xuất</Btn>}
        </div>
      </div>

      {!API_URL && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-5 text-sm text-amber-900">
          Chưa nối Google Sheet quản lý người dùng. Làm theo mục “Quản trị người dùng” trong README, rồi gửi URL Apps Script để bật tab này.
        </div>
      )}
      {API_URL && s?.role === 'fallback' && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-5 text-sm text-amber-900">
          Apps Script không phản hồi nên bạn đang vào bằng danh sách dự phòng. Thử tải lại trang.
        </div>
      )}
      {err && <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{err}</div>}

      {API_URL && (
        <>
          <form onSubmit={add} className={card}>
            <div className="font-semibold mb-3">Thêm người dùng</div>
            <div className="flex flex-wrap gap-2">
              <input className={input + ' flex-1 min-w-[220px]'} type="email" required placeholder="email@gmail.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              <select className={input} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                <option value="viewer">Chỉ xem</option>
                <option value="admin">Quản trị</option>
              </select>
              <input className={input + ' flex-1 min-w-[160px]'} placeholder="Ghi chú (vd: kế toán)" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
              <Btn variant="primary" type="submit" disabled={busy}>Thêm</Btn>
            </div>
            <p className="mt-2 text-xs text-slate-500">Người được thêm đăng nhập bằng đúng Gmail này. “Quản trị” được thêm/xóa người khác.</p>
          </form>

          <div className={card}>
            <div className="flex items-center justify-between mb-3">
              <div className="font-semibold">Danh sách người dùng</div>
              <Btn onClick={load} disabled={busy}>Tải lại</Btn>
            </div>
            {!data ? <div className="text-sm text-slate-500">Đang tải…</div> : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="text-left text-xs text-slate-500 border-b border-slate-200">
                    <th className="py-2 pr-3">Email</th><th className="py-2 pr-3">Vai trò</th><th className="py-2 pr-3">Trạng thái</th>
                    <th className="py-2 pr-3">Thêm lúc</th><th className="py-2 pr-3">Thêm bởi</th><th className="py-2 pr-3">Ghi chú</th><th />
                  </tr></thead>
                  <tbody>
                    <tr className="border-b border-slate-100"><td className="py-2 pr-3">{data.owner}</td><td className="py-2 pr-3">Chủ sở hữu</td><td className="py-2 pr-3 text-emerald-600">Luôn bật</td><td colSpan={4} className="py-2 text-xs text-slate-400">Chủ Google Sheet, không xóa được</td></tr>
                    {data.users.map((u) => (
                      <tr key={u.email} className="border-b border-slate-100">
                        <td className="py-2 pr-3">{u.email}</td>
                        <td className="py-2 pr-3">
                          <select className={input + ' py-1'} value={u.role} disabled={busy} onChange={(e) => run('update', { email: u.email, role: e.target.value })}>
                            <option value="viewer">Chỉ xem</option><option value="admin">Quản trị</option>
                          </select>
                        </td>
                        <td className="py-2 pr-3">
                          <button type="button" disabled={busy} onClick={() => run('update', { email: u.email, active: !u.active })}
                            className={u.active ? 'text-emerald-600 hover:underline' : 'text-slate-400 hover:underline'}>{u.active ? 'Đang bật' : 'Đã khóa'}</button>
                        </td>
                        <td className="py-2 pr-3 text-xs text-slate-500">{fmtTime(u.added_at)}</td>
                        <td className="py-2 pr-3 text-xs text-slate-500">{u.added_by}</td>
                        <td className="py-2 pr-3 text-xs text-slate-500">{u.note}</td>
                        <td className="py-2 text-right">
                          <Btn variant="danger" disabled={busy} onClick={() => del.confirm({
                            label: `người dùng ${u.email}`,
                            run: async () => { await api('remove', { email: u.email }); await load(); },
                            undo: async () => {
                              await api('add', { email: u.email, role: u.role, note: u.note });
                              if (!u.active) await api('update', { email: u.email, active: false });
                              await load();
                            },
                          })}>Xóa</Btn>
                        </td>
                      </tr>
                    ))}
                    {!data.users.length && <tr><td colSpan={7} className="py-3 text-sm text-slate-500">Chưa có ai ngoài chủ sở hữu.</td></tr>}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {data?.audit?.length > 0 && (
            <div className={card}>
              <div className="font-semibold mb-3">Nhật ký thay đổi (50 dòng gần nhất)</div>
              <ul className="text-xs text-slate-600 space-y-1">
                {data.audit.map((a, i) => (
                  <li key={i}>{fmtTime(a.time)} · <b>{a.actor}</b> · {ACTION_LABEL[a.action] || a.action} · {a.target}{a.detail ? ` (${a.detail})` : ''}</li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </div>
  );
}
