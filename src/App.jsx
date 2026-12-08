import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import {
  LayoutDashboard, Compass, Package, Wallet, LineChart, Flag, Upload, FileSpreadsheet, FileJson, Printer, Sparkles, RotateCcw,
  Download, CheckCircle2, Circle, Menu, X, FileDown, Save, GraduationCap, Smile, Users, LogOut,
} from 'lucide-react';
import { compute, alerts, fmtM, pct, div } from './engine.js';
import { demoState, emptyState, BMC_KEYS, DATA_VERSION } from './demo.js';
import { templateWorkbook, workbookBytes, importWorkbook, exportWorkbook, validateJSON } from './io.js';
import { Btn, Modal, Progress, cx, ConfirmCtx } from './ui.jsx';
import { Dashboard, Strategy, Products, CapexOpex, Finance, Roadmap } from './tabs.jsx';
import { Guide, guideSteps } from './guide.jsx';
import { Simple } from './simple.jsx';
import { AuthGate, isAdmin, session, signOut } from './auth.jsx';
import { AdminTab } from './admin.jsx';

const KEY = 'bpstudio.gooms.v3';
const TABS = [
  { id: 'tong-quan', label: 'Tổng quan', short: 'Executive Dashboard', icon: LayoutDashboard, C: Dashboard },
  { id: 'chien-luoc', label: 'Chiến lược & Mô hình', short: 'BMC, đối thủ', icon: Compass, C: Strategy },
  { id: 'san-pham', label: 'Sản phẩm & Unit Economics', short: 'Giá, giá vốn, AOV', icon: Package, C: Products },
  { id: 'von-nhan-su', label: 'Vốn & Nhân sự', short: 'CAPEX, lương, định phí', icon: Wallet, C: CapexOpex },
  { id: 'tai-chinh', label: 'Dự phóng tài chính', short: 'P&L, dòng tiền, hòa vốn', icon: LineChart, C: Finance },
  { id: 'lo-trinh', label: 'Lộ trình & Rủi ro', short: '90 ngày, risk matrix', icon: Flag, C: Roadmap },
  { id: 'de-hieu', label: 'Tóm tắt dễ hiểu', short: 'Không cần biết kế toán', icon: Smile, C: Simple },
];

const ADMIN_TAB = { id: 'quan-tri', label: 'Quản trị', short: 'Người dùng, phân quyền', icon: Users, C: AdminTab };

const load = () => {
  try { const raw = localStorage.getItem(KEY); if (raw) return validateJSON(JSON.parse(raw)); } catch (e) { /* storage unavailable */ }
  return demoState();
};

let dlPromise = null;
async function saveFile(filename, data) {
  try {
    if (!dlPromise) dlPromise = window.claude?.use ? window.claude.use('downloads') : Promise.resolve(null);
    const dl = await dlPromise;
    if (dl) { await dl.save({ filename, data }); return 'saved'; }
  } catch (e) {
    if (e?.code === 'declined') return 'declined';
    if (e?.code && !['unavailable', 'not_granted', 'capability_disabled', 'capability_removed'].includes(e.code)) throw new Error(e.message || e.code);
  }
  const blob = data instanceof Blob ? data : new Blob([data]);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return 'fallback';
}

function completeness(s) {
  const m = s.meta;
  const checks = [
    ['Thông tin định vị', !!(m.name && m.industry && m.usp && m.icp)],
    ['Business Model Canvas 9 ô', BMC_KEYS.every(([k]) => (s.bmc[k] || []).length > 0)],
    ['≥ 3 đối thủ', s.competitors.length >= 3],
    ['Danh mục sản phẩm', s.products.some((p) => p.price > 0)],
    ['Sản lượng 12 tháng', s.products.some((p) => (p.vol || []).some((v) => v > 0))],
    ['Bảng CAPEX', s.capex.length > 0],
    ['Định biên nhân sự', s.hr.length > 0],
    ['Định phí vận hành', s.opex.length > 0],
    ['Vốn chủ sở hữu', s.settings.capital > 0],
    ['Lộ trình 90 ngày', s.tasks.length >= 5],
    ['Ma trận rủi ro', s.risks.length >= 3],
  ];
  return { checks, score: div(checks.filter((c) => c[1]).length, checks.length) };
}

function App() {
  const [state, setState] = useState(load);
  const NAV = useMemo(() => (isAdmin() ? [...TABS, ADMIN_TAB] : TABS), []);
  const initial = NAV.some((t) => '#' + t.id === location.hash) ? location.hash.slice(1) : TABS[0].id;
  const [tab, setTab] = useState(initial);
  const [toast, setToast] = useState(null);
  const [modal, setModal] = useState(null); // 'import' | 'reset' | 'demo' | 'print'
  const [nav, setNav] = useState(false);
  const [guide, setGuide] = useState(() => { try { return localStorage.getItem('bpstudio.guide.seen') ? null : 0; } catch (e) { return null; } });
  useEffect(() => { try { localStorage.setItem('bpstudio.guide.seen', '1'); } catch (e) { /* ignore */ } }, []);
  const [printAll, setPrintAll] = useState(false);
  const [saved, setSaved] = useState(true);
  const fileRef = useRef(null);
  const reportRef = useRef('');

  const stateRef = useRef(state); stateRef.current = state;
  const [confirm, setConfirm] = useState(null); // { what, fn }
  const [undo, setUndo] = useState(null); // { msg, prev, id }
  const ask = useCallback((what, fn, undoFn) => setConfirm({ what, fn, undoFn }), []);
  // Chạy một thao tác làm mất dữ liệu, giữ bản trước đó để bấm "Hoàn tác".
  const withUndo = (msg, fn) => { const prev = stateRef.current; fn(); setUndo({ msg, prev, id: Date.now() }); };
  const doUndo = async () => {
    if (!undo) return;
    const u = undo; setUndo(null);
    try { if (u.undoFn) await u.undoFn(); else setState(u.prev); say('Đã hoàn tác.'); } catch (e) { say('Không hoàn tác được: ' + e.message, 'err'); }
  };
  // Thao tác xóa ngoài dữ liệu app (vd: người dùng trên Google Sheet): chạy fn (có thể async), Hoàn tác gọi undoFn.
  const runRemote = async (c) => {
    try { await c.fn(); setUndo({ msg: `Đã xóa ${c.what}.`, undoFn: c.undoFn, id: Date.now() }); } catch (e) { say('Không xóa được: ' + e.message, 'err'); }
  };
  useEffect(() => { if (!undo) return undefined; const t = setTimeout(() => setUndo(null), 10000); return () => clearTimeout(t); }, [undo]);
  const upd = useCallback((fn) => setState((s) => { const d = structuredClone(s); fn(d); return d; }), []);
  const r = useMemo(() => compute(state), [state]);
  const al = useMemo(() => alerts(state, r), [state, r]);
  const comp = useMemo(() => completeness(state), [state]);

  useEffect(() => {
    setSaved(false);
    const t = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(state)); setSaved(true); } catch (e) { setSaved(null); } }, 400);
    return () => clearTimeout(t);
  }, [state]);
  useEffect(() => {
    const h = () => { const id = location.hash.slice(1); if (NAV.some((t) => t.id === id)) setTab(id); };
    window.addEventListener('hashchange', h); return () => window.removeEventListener('hashchange', h);
  }, []);
  useEffect(() => { if (!toast) return undefined; const t = setTimeout(() => setToast(null), 4200); return () => clearTimeout(t); }, [toast]);

  const go = (id) => { setTab(id); setNav(false); try { history.replaceState(null, '', '#' + id); } catch (e) { /* ignore */ } window.scrollTo({ top: 0 }); };
  const say = (msg, tone = 'ok') => setToast({ msg, tone });
  const slug = (state.meta.name || 'du-an').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'du-an';
  const report = async (fn, label) => {
    try { const res = await fn(); if (res === 'declined') say('Đã hủy tải xuống.', 'warn'); else say(`Đã xuất ${label}.`); }
    catch (e) { say('Không xuất được: ' + e.message, 'err'); }
  };

  const doExportXlsx = () => report(() => saveFile(`${slug}_business-plan.xlsx`, new Uint8Array(exportWorkbook(state))), 'file Excel nhiều sheet');
  const doExportJson = () => report(() => saveFile(`${slug}_backup.json`, JSON.stringify(state, null, 2)), 'bản sao lưu JSON');
  const doTemplate = () => report(() => saveFile('mau-nhap-lieu_business-plan.xlsx', new Uint8Array(workbookBytes(templateWorkbook(state)))), 'file Excel mẫu');

  const onFile = async (e) => {
    const f = e.target.files?.[0]; e.target.value = '';
    if (!f) return;
    try {
      if (/\.json$/i.test(f.name)) {
        const next = validateJSON(JSON.parse(await f.text()));
        withUndo('Đã khôi phục dự án từ JSON.', () => setState(next)); setModal(null);
      } else {
        const { next, done } = importWorkbook(await f.arrayBuffer(), state);
        withUndo('Đã nhập: ' + done.join(', ') + '.', () => setState(next)); setModal(null);
      }
    } catch (err) { say(err.message || 'File không đọc được.', 'err'); }
  };

  const startPrint = () => { setPrintAll(true); setModal('print'); };
  useEffect(() => {
    if (!printAll) return undefined;
    const t = setTimeout(() => {
      const root = document.documentElement.cloneNode(true);
      root.querySelectorAll('script, .no-print, [role=dialog]').forEach((n) => n.remove());
      root.querySelectorAll('.fixed').forEach((n) => n.remove());
      const s = document.createElement('script');
      s.textContent = 'window.addEventListener("load",function(){setTimeout(function(){window.print()},400)})';
      root.querySelector('body').appendChild(s);
      reportRef.current = '<!DOCTYPE html>\n' + root.outerHTML;
    }, 700);
    return () => clearTimeout(t);
  }, [printAll, state]);
  const closePrint = () => { setModal(null); setPrintAll(false); };

  const current = NAV.find((t) => t.id === tab) || TABS[0];
  const props = { state, upd, r, al };
  const actions = (
    <>
      <Btn icon={GraduationCap} onClick={() => setGuide(0)}>Hướng dẫn</Btn>
      <Btn icon={Upload} onClick={() => setModal('import')}>Import</Btn>
      <Btn icon={FileSpreadsheet} onClick={doExportXlsx}>Excel</Btn>
      <Btn icon={FileJson} onClick={doExportJson}>JSON</Btn>
      <Btn icon={Printer} onClick={startPrint}>In / PDF</Btn>
      <Btn icon={Sparkles} variant="primary" onClick={() => setModal('demo')}>Nạp bản GOOMS chuẩn</Btn>
    </>
  );

  return (
    <ConfirmCtx.Provider value={ask}>
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv,.json" className="hidden" onChange={onFile} />
      {/* Sidebar */}
      <aside className={cx('no-print fixed inset-y-0 left-0 z-40 w-64 border-r border-slate-200 bg-white flex flex-col transition-transform lg:translate-x-0', nav ? 'translate-x-0 shadow-xl' : '-translate-x-full')}>
        <div className="flex items-center gap-2.5 px-5 h-16 border-b border-slate-100">
          <div className="h-8 w-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center"><LineChart size={17} /></div>
          <div className="leading-tight"><div className="text-sm font-semibold">Business Plan Studio</div><div className="text-xs text-slate-500">Kế hoạch & mô hình tài chính</div></div>
          <button type="button" aria-label="Đóng menu" className="ml-auto lg:hidden text-slate-400" onClick={() => setNav(false)}><X size={18} /></button>
        </div>
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {NAV.map((t, i) => (
            <button key={t.id} type="button" onClick={() => go(t.id)}
              className={cx('w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500',
                tab === t.id ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900')}>
              <t.icon size={18} className="shrink-0" />
              <span className="min-w-0"><span className="block text-sm font-medium truncate">{i + 1}. {t.label}</span><span className="block text-xs text-slate-400 truncate">{t.short}</span></span>
            </button>
          ))}
        </nav>
        <div className="border-t border-slate-100 p-4">
          <div className="flex items-baseline justify-between mb-1.5"><span className="text-[13px] font-medium text-slate-700">Hoàn thiện kế hoạch</span><span className="text-sm font-semibold tabular-nums text-indigo-700">{pct(comp.score, 0)}</span></div>
          <Progress value={comp.score} />
          <ul className="mt-3 space-y-1 max-h-40 overflow-y-auto">
            {comp.checks.map(([l, ok]) => (
              <li key={l} className={cx('flex items-center gap-2 text-xs', ok ? 'text-slate-500' : 'text-slate-800')}>
                {ok ? <CheckCircle2 size={13} className="text-emerald-500 shrink-0" /> : <Circle size={13} className="text-slate-300 shrink-0" />}{l}
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => setModal('reset')} className="mt-3 w-full inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 py-2 text-[13px] text-slate-600 hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50"><RotateCcw size={14} />Tạo dự án mới (Reset)</button>
          {session() && <button type="button" onClick={signOut} className="mt-2 w-full inline-flex items-center justify-center gap-2 rounded-lg py-1.5 text-xs text-slate-500 hover:text-slate-800"><LogOut size={13} />Đăng xuất {session().email}</button>}
        </div>
      </aside>
      {nav && <div className="no-print fixed inset-0 z-30 bg-slate-900/30 lg:hidden" onClick={() => setNav(false)} />}

      <div className="lg:pl-64 print-main">
        {/* Header */}
        <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur print-header">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3 px-4 sm:px-6 py-3">
            <button type="button" aria-label="Mở menu" className="no-print lg:hidden -ml-1 h-9 w-9 inline-flex items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100" onClick={() => setNav(true)}><Menu size={20} /></button>
            <div className="min-w-0 flex-1 basis-[220px]">
              <div className="text-xs text-slate-500 flex items-center gap-1.5">
                {saved === true ? <><Save size={12} />Đã tự lưu trên trình duyệt</> : saved === false ? 'Đang lưu…' : 'Trình duyệt chặn lưu tự động – hãy xuất JSON'}
              </div>
              <h1 className="text-lg font-semibold truncate">{state.meta.name || 'Dự án chưa đặt tên'}</h1>
            </div>
            <dl className="flex gap-6 text-sm">
              <div><dt className="text-xs text-slate-500">Tổng vốn đầu tư</dt><dd className="font-semibold tabular-nums">{fmtM(r.cx.total)} <span className="text-slate-400 font-normal">/ {fmtM(state.settings.capital)}</span></dd></div>
              <div><dt className="text-xs text-slate-500">Điểm hòa vốn</dt><dd className={cx('font-semibold tabular-nums', r.beMonth ? 'text-emerald-600' : 'text-rose-600')}>{r.beMonth ? `T${r.beMonth} · ${fmtM(r.beRevenue)}/th` : 'Chưa đạt'}</dd></div>
            </dl>
            <div className="no-print flex flex-wrap gap-2">{actions}</div>
          </div>
        </header>

        <main className="px-4 sm:px-6 py-6 max-w-[1440px]">
          {!printAll && /GOOMS/.test(state.meta.name || '') && state.dataVersion !== DATA_VERSION && (
            <div className="no-print mb-5 rounded-xl border border-amber-300 bg-amber-50 px-5 py-4">
              <div className="text-sm font-semibold text-amber-900">Có số liệu mới sau buổi phỏng vấn audit</div>
              <p className="mt-1 text-[13px] text-amber-900/80">Trình duyệt đang giữ bản cũ. Bản mới đã áp: vay 300tr lãi 10% trả góp 24 tháng, hệ số mùa vụ, lương founder sàn 15tr trần 18tr, PT 25,5k/h, bỏ B2B khỏi kế hoạch gốc, ngưỡng dừng lỗ, presale 100 vé. Kết quả: DT 1,57 tỷ, LN 155tr, hoàn vốn T10.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Btn variant="primary" icon={Sparkles} onClick={() => setModal('demo')}>Cập nhật số liệu mới</Btn>
                <Btn onClick={() => upd((d) => { d.dataVersion = DATA_VERSION; })}>Giữ bản của tôi</Btn>
              </div>
            </div>
          )}
          {printAll ? (
            <div className="space-y-10">
              <div className="print-only hidden">
                <h1 className="text-2xl font-semibold">{state.meta.name}</h1>
                <p className="text-sm text-slate-600">{state.meta.industry} · {state.meta.location} · Kịch bản đang chọn: {['low', 'base', 'high'].includes(state.settings.scenario) ? { low: 'Thận trọng', base: 'Khả thi', high: 'Lạc quan' }[state.settings.scenario] : ''}</p>
              </div>
              {TABS.map((t, i) => (
                <section key={t.id} className={cx('print-section', i > 0 && 'print-break')}>
                  <h2 className="text-xl font-semibold mb-4 text-slate-900">{i + 1}. {t.label}</h2>
                  <t.C {...props} />
                </section>
              ))}
            </div>
          ) : (
            <>
              <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
                <div>
                  <div className="text-xs font-medium text-indigo-600">Phân hệ {NAV.indexOf(current) + 1}/{NAV.length}</div>
                  <h2 className="text-2xl font-semibold tracking-tight">{current.label}</h2>
                </div>
              </div>
              <current.C {...props} />
            </>
          )}
          <footer className="mt-10 text-xs text-slate-400 no-print">Bản GOOMS chuẩn: {DATA_VERSION}. Mọi số liệu lưu trên trình duyệt của bạn.</footer>
        </main>
      </div>

      {!printAll && guide !== null && <Guide step={guide} setStep={setGuide} steps={guideSteps(r, state.settings)} go={go} />}

      {/* Modals */}
      <Modal open={modal === 'import'} title="Import dữ liệu" wide onClose={() => setModal(null)}
        footer={<><Btn icon={Download} onClick={doTemplate}>Tải file Excel mẫu</Btn><Btn icon={Upload} variant="primary" onClick={() => fileRef.current?.click()}>Chọn file (.xlsx, .csv, .json)</Btn></>}>
        <p className="mb-3">Tải file mẫu (đã điền sẵn dữ liệu hiện tại), sửa số liệu rồi upload lại. Sheet nào có trong file sẽ thay phần tương ứng; sheet không có giữ nguyên. File <b>.json</b> khôi phục toàn bộ dự án.</p>
        <div className="overflow-x-auto rounded-lg border border-slate-200">
          <table className="w-full text-[13px]">
            <thead className="bg-slate-50 text-slate-500"><tr><th className="px-3 py-2 text-left">Sheet</th><th className="px-3 py-2 text-left">Cột bắt buộc (dòng 1)</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              <tr><td className="px-3 py-2 font-medium">SanPham</td><td className="px-3 py-2"><code>TenSanPham, PhanLoai (Phễu/Chủ lực/Upsell), DonVi, GiaBan, GiaVonDonVi, PhiDonVi, PhiPhanTram, ThuSauThang (0/1), T1…T12</code></td></tr>
              <tr><td className="px-3 py-2 font-medium">CAPEX</td><td className="px-3 py-2"><code>HangMuc, SoTien, LoaiCapex (Khấu hao/Cọc/Tồn kho/Chi phí 1 lần)</code></td></tr>
              <tr><td className="px-3 py-2 font-medium">NhanSu</td><td className="px-3 py-2"><code>ChucDanh, SoLuong, LuongCoBan, PhuCapBHXH, ThangBatDau</code></td></tr>
              <tr><td className="px-3 py-2 font-medium">DinhPhi</td><td className="px-3 py-2"><code>HangMuc, SoTienThang, Nhom (Mặt bằng/Điện nước/Phần mềm/Marketing/Khác)</code></td></tr>
              <tr><td className="px-3 py-2 font-medium">ThietLap</td><td className="px-3 py-2"><code>ThongSo, GiaTri</code> (capital, loanAmount, loanRate, minCash, revTaxPct…)</td></tr>
              <tr><td className="px-3 py-2 font-medium">File .csv</td><td className="px-3 py-2">Đọc như sheet SanPham (cùng tên cột).</td></tr>
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-slate-500">Tiền nhập số VNĐ (450000). Phần trăm nhập dạng thập phân (0.28 = 28%).</p>
      </Modal>

      <Modal open={modal === 'reset'} title="Tạo dự án mới?" onClose={() => setModal(null)}
        footer={<><Btn onClick={() => setModal(null)}>Hủy</Btn><Btn icon={FileJson} onClick={doExportJson}>Sao lưu JSON trước</Btn><Btn variant="danger" icon={RotateCcw} onClick={() => { withUndo('Đã xóa và tạo dự án trống.', () => setState(emptyState())); setModal(null); go('chien-luoc'); }}>Xóa & tạo mới</Btn></>}>
        Toàn bộ dữ liệu hiện tại trong trình duyệt sẽ bị thay bằng dự án trống. Nên xuất JSON trước nếu muốn giữ lại.
      </Modal>

      <Modal open={modal === 'demo'} title="Nạp số liệu GOOMS sau phỏng vấn?" onClose={() => setModal(null)}
        footer={<><Btn onClick={() => setModal(null)}>Hủy</Btn><Btn variant="primary" icon={Sparkles} onClick={() => { withUndo('Đã nạp bản GOOMS chuẩn.', () => setState(demoState())); setModal(null); }}>Nạp dữ liệu mẫu</Btn></>}>
        Thay dữ liệu hiện tại bằng GOOMS v3 bản FINAL sau audit (Excel 11:35, 07/12/2026): nguồn vốn 377tr (vay 300tr lãi 10%/năm, gốc trả 1 lần T12), B2B và quà Tết DN chuyển sang upside, sản phẩm bình quân 420k (thang 3 tầng), 4 PT 25,5k/h, founder sàn 15tr, trần 18tr. Kết quả: DT 1,56 tỷ, EBITDA 214tr (13,7%), LN sau lãi vay 146tr, hòa vốn ~T3, hoàn vốn T10, đáy tiền 147tr ở T3, tiền T12 sau trả nợ 84tr.
      </Modal>

      <Modal open={modal === 'print'} title="Báo cáo A4 đã sẵn sàng" onClose={closePrint}
        footer={<>
          <Btn onClick={closePrint}>Đóng</Btn>
          <Btn icon={FileDown} onClick={() => report(() => saveFile(`${slug}_bao-cao.html`, reportRef.current || '<!DOCTYPE html><p>Chưa dựng xong, thử lại.</p>'), 'báo cáo HTML (mở file, bản in tự bật)')}>Tải báo cáo để in</Btn>
          <Btn icon={Printer} variant="primary" onClick={() => { try { window.print(); } catch (e) { say('Trình xem này chặn hộp thoại in. Dùng "Tải báo cáo để in".', 'warn'); } }}>In ngay</Btn>
        </>}>
        Trang đã chuyển sang chế độ báo cáo: 6 phân hệ xếp liên tiếp, mỗi phân hệ một trang A4. Bấm <b>In ngay</b> rồi chọn "Lưu thành PDF". Nếu khung xem chặn hộp thoại in, bấm <b>Tải báo cáo để in</b>: mở file .html vừa tải, hộp thoại in tự bật.
      </Modal>

      <Modal open={!!confirm} title={confirm ? `Xóa ${confirm.what}?` : ''} onClose={() => setConfirm(null)}
        footer={<><Btn onClick={() => setConfirm(null)}>Hủy</Btn><Btn variant="danger" onClick={() => { const c = confirm; setConfirm(null); if (c.undoFn) runRemote(c); else withUndo(`Đã xóa ${c.what}.`, c.fn); }}>Xóa</Btn></>}>
        <p className="text-sm text-slate-600">Lỡ tay thì bấm <b>Hoàn tác</b> ở góc dưới màn hình trong 10 giây sau khi xóa.</p>
      </Modal>

      {undo && (
        <div role="status" className="no-print fixed bottom-4 left-1/2 z-[70] -translate-x-1/2 flex items-center gap-3 rounded-lg bg-slate-900 px-4 py-2.5 text-sm text-white shadow-xl">
          <span>{undo.msg}</span>
          <button type="button" onClick={doUndo} className="rounded-md bg-white/15 px-2.5 py-1 font-semibold text-emerald-400 hover:bg-white/25 hover:text-emerald-300">Hoàn tác</button>
          <button type="button" aria-label="Đóng" onClick={() => setUndo(null)} className="text-slate-400 hover:text-white">×</button>
        </div>
      )}

      {toast && (
        <div role="status" className={cx('no-print fixed bottom-4 right-4 z-[60] max-w-sm rounded-lg border px-4 py-3 text-sm shadow-lg',
          toast.tone === 'err' ? 'border-rose-200 bg-rose-50 text-rose-800' : toast.tone === 'warn' ? 'border-amber-200 bg-amber-50 text-amber-900' : 'border-emerald-200 bg-white text-slate-800')}>{toast.msg}</div>
      )}
    </div>
    </ConfirmCtx.Provider>
  );
}

createRoot(document.getElementById('root')).render(<AuthGate><App /></AuthGate>);
