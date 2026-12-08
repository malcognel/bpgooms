import React, { useState } from 'react';
import {
  ResponsiveContainer, ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, AreaChart, Area,
  PieChart, Pie, Cell, ReferenceLine, BarChart,
} from 'recharts';
import {
  RotateCcw, Wallet, TrendingUp, PiggyBank, Target, AlertTriangle, CheckCircle2, AlertCircle, Pencil, Plus, Check, X, Users, Building2,
  Receipt, SlidersHorizontal, Calculator, ListChecks, ShieldAlert, Swords, LayoutGrid, Package,
} from 'lucide-react';
import { Card, Btn, DelBtn, useAsk, AddBtn, TextInput, NumInput, PctInput, SliderField, Field, Select, Th, Td, Badge, Progress, cx } from './ui.jsx';
import { fmt, fmtM, pct, num, div, sum, SCENARIOS, monthLabels, mixStats, hrUnitCost, calMonths, HOLIDAYS } from './engine.js';
import { uid, BMC_KEYS } from './demo.js';
import { CAPEX_TYPES } from './io.js';

const C = { indigo: '#4f46e5', indigoL: '#a5b4fc', slate: '#94a3b8', emerald: '#10b981', rose: '#f43f5e', amber: '#f59e0b', sky: '#0ea5e9', violet: '#8b5cf6' };
const tickM = (v) => (Math.abs(v) >= 1e6 ? Math.round(v / 1e6) + 'tr' : v === 0 ? '0' : Math.round(v / 1e3) + 'k');
const TT = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 shadow-md text-xs">
      <div className="font-semibold text-slate-900 mb-1">{label}</div>
      {payload.map((p) => (
        <div key={p.dataKey} className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-slate-600"><span className="h-2 w-2 rounded-full" style={{ background: p.color || p.payload?.fill }} />{p.name}</span>
          <span className="tabular-nums font-medium text-slate-900">{fmt(p.value)} đ</span>
        </div>
      ))}
    </div>
  );
};
const monthNo = (i) => (i === 0 ? 'T0' : 'T' + i);

/* ---------------- Shared: scenario + sensitivity controls ---------------- */
export function ScenarioControls({ state, upd, compact }) {
  const s = state.settings;
  return (
    <div className="space-y-4">
      <div>
        <div className="text-[13px] font-medium text-slate-700 mb-1.5">Kịch bản</div>
        <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1" role="radiogroup">
          {Object.entries(SCENARIOS).map(([k, v]) => (
            <button key={k} type="button" role="radio" aria-checked={s.scenario === k} onClick={() => upd((d) => { d.settings.scenario = k; })}
              className={cx('rounded-md px-2 py-1.5 text-[13px] font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500',
                s.scenario === k ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600 hover:text-slate-900')}>
              {v.label} <span className="text-slate-400 font-normal">{Math.round(v.mult * 100)}%</span>
            </button>
          ))}
        </div>
        {!compact && <p className="mt-1.5 text-xs text-slate-500">Bán được bao nhiêu so với kế hoạch: Thận trọng = chỉ 70% số khách, Lạc quan = 130%. Xem xong nhớ bấm lại "Khả thi".</p>}
      </div>
      <SliderField label="Khách tăng thêm mỗi tháng" value={s.momGrowth} min={-0.1} max={0.15} step={0.005} format={(v) => pct(v)}
        onChange={(v) => upd((d) => { d.settings.momGrowth = v; })} hint={compact ? null : 'Ví dụ 2%: tháng sau đông hơn tháng trước thêm 2% so với kế hoạch (cộng dồn). 0% = giữ đúng kế hoạch.'} />
      <SliderField label="Giá vốn (đất, men, nung, nguyên liệu) tăng/giảm" value={s.cogsAdj} min={-0.3} max={0.5} step={0.01} format={(v) => (v >= 0 ? '+' : '') + pct(v, 0)}
        onChange={(v) => upd((d) => { d.settings.cogsAdj = v; })} hint={compact ? null : 'Ví dụ +10%: Latacita hoặc đất men tăng giá 10%. Áp cho mọi sản phẩm.'} />
      <SliderField label="Ngân sách quảng cáo (% doanh thu)" value={s.adsPct} min={0} max={0.3} step={0.005} format={(v) => pct(v)}
        onChange={(v) => upd((d) => { d.settings.adsPct = v; })} hint={compact ? null : 'Bao nhiêu % doanh thu chi cho quảng cáo Facebook/Google. Chưa gồm phí KOC cố định ở Tab 4.'} />
    </div>
  );
}

/* ================= TAB 1: DASHBOARD ================= */
function Kpi({ icon: Icon, label, value, sub, tone = 'slate' }) {
  const t = { slate: 'text-slate-900', emerald: 'text-emerald-600', rose: 'text-rose-600', indigo: 'text-indigo-700' }[tone];
  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-4 break-inside-avoid">
      <div className="flex items-center gap-2 text-[13px] font-medium text-slate-500"><Icon size={16} className="text-indigo-500" />{label}</div>
      <div className={cx('mt-2 text-2xl font-semibold tabular-nums tracking-tight', t)}>{value}</div>
      <div className="mt-1 text-[13px] text-slate-500 leading-snug">{sub}</div>
    </div>
  );
}

export function AlertsList({ items }) {
  const I = { red: AlertTriangle, amber: AlertCircle, ok: CheckCircle2 };
  const cls = { red: 'border-rose-200 bg-rose-50 text-rose-900', amber: 'border-amber-200 bg-amber-50 text-amber-900', ok: 'border-emerald-200 bg-emerald-50 text-emerald-900' };
  const ic = { red: 'text-rose-600', amber: 'text-amber-600', ok: 'text-emerald-600' };
  return (
    <div className="grid gap-2">
      {items.map((a, i) => {
        const Ic = I[a.lvl];
        return (
          <div key={i} className={cx('flex gap-3 rounded-lg border px-3 py-2.5 break-inside-avoid', cls[a.lvl])}>
            <Ic size={18} className={cx('mt-0.5 shrink-0', ic[a.lvl])} />
            <div className="min-w-0"><div className="text-sm font-semibold">{a.t}</div><div className="text-[13px] opacity-90">{a.d}</div></div>
          </div>
        );
      })}
    </div>
  );
}

export function Dashboard({ state, r, upd, al }) {
  const full = monthLabels(state.meta.openMonth);
  const labels = full.map((l) => (l.includes('·') ? 'Th' + l.split('· ')[1] : l));
  const t0 = (() => { const m = /^(\d{1,2})\/(\d{4})$/.exec(String(state.meta.openMonth || '').trim()); if (!m) return 'T0'; const mm = ((num(m[1]) + 10) % 12) + 1; const yy = num(m[1]) === 1 ? num(m[2]) - 1 : num(m[2]); return 'Th' + String(mm).padStart(2, '0') + '/' + String(yy).slice(2); })();
  const flow = r.months.map((m, i) => ({ name: labels[i], 'Doanh thu thuần': m.rev, 'Tổng chi phí': m.totalCost, 'Lợi nhuận ròng': m.net }));
  const cash = r.cashSeries.map((c, i) => ({ name: i === 0 ? t0 : labels[i - 1], 'Tiền mặt cuối kỳ': c }));
  const mx = Math.max(...r.cashSeries), mn = Math.min(...r.cashSeries);
  const off = mx <= 0 ? 0 : mn >= 0 ? 1 : mx / (mx - mn);
  const offFill = mx <= 0 ? 0 : mx / (mx - Math.min(mn, 0));
  const fg = r.fixedGroupsYear;
  const pie = [
    { name: 'Giá vốn (COGS)', value: r.year.cogs, color: C.indigo },
    { name: 'Mặt bằng', value: num(fg['Mặt bằng']), color: C.sky },
    { name: 'Nhân sự', value: r.year.payroll, color: C.emerald },
    { name: 'Marketing', value: r.year.marketing, color: C.amber },
    { name: 'Khác (phí, thuế DT, điện nước, phần mềm…)', value: r.year.fees + r.year.revTax + sum(Object.entries(fg).filter(([k]) => !['Mặt bằng', 'Marketing'].includes(k)).map(([, v]) => v)), color: C.slate },
  ].filter((x) => x.value > 0);
  const pieTotal = sum(pie.map((p) => p.value));
  return (
    <div className="space-y-5">
      <div className="kpi-grid grid gap-4 grid-cols-1 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi icon={Wallet} label="Tổng vốn đầu tư (CAPEX)" value={fmtM(r.cx.total)} tone="indigo"
          sub={<>Nguồn vốn {fmtM(state.settings.capital)}{r.loan > 0 ? <> (vay {fmtM(r.loan)})</> : null} · quỹ OPEX còn {fmtM(r.reserve)}</>} />
        <Kpi icon={TrendingUp} label="Doanh thu dự kiến năm 1" value={fmtM(r.year.rev)}
          sub={<>EBITDA {fmtM(r.year.ebitda)} ({pct(r.ebitdaMargin)}) · COGS {pct(r.cogsPct)}</>} />
        <Kpi icon={PiggyBank} label="Lợi nhuận ròng năm 1" value={fmtM(r.year.net)} tone={r.year.net >= 0 ? 'emerald' : 'rose'}
          sub={<>Biên ròng {pct(r.netMargin)} · thuế {state.settings.taxMode === 'profit' ? 'TNDN' : 'khoán trên DT'}</>} />
        <Kpi icon={Target} label="Hòa vốn & đáy dòng tiền" value={r.beMonth ? `Tháng ${r.beMonth}` : 'Chưa hòa vốn'} tone={r.beMonth ? 'slate' : 'rose'}
          sub={<>Đáy tiền {fmtM(r.minCash)} tại {r.minIdx ? full[r.minIdx - 1] : 'T0'} (≈{r.runway.toFixed(1)} tháng chi) · hoàn vốn {r.paybackMonth ? 'T' + r.paybackMonth : 'sau T12'}</>} />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card title="Cảnh báo CFO" subtitle="Tự kiểm tra quỹ dự phòng, giá vốn, quỹ lương, marketing, mục tiêu hòa vốn" className="lg:col-span-2">
          <AlertsList items={al} />
        </Card>
        <Card title="Độ nhạy nhanh" subtitle="Kéo để xem biểu đồ đổi ngay" className="no-print">
          <ScenarioControls state={state} upd={upd} compact />
        </Card>
      </div>

      <Card title="Doanh thu, tổng chi phí và lợi nhuận ròng" subtitle={`12 tháng · kịch bản ${SCENARIOS[state.settings.scenario].label} · triệu VNĐ`}>
        <div className="h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={flow} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748b' }} tickLine={false} axisLine={{ stroke: '#cbd5e1' }} />
              <YAxis tickFormatter={tickM} tick={{ fontSize: 12, fill: '#64748b' }} tickLine={false} axisLine={false} width={48} />
              <Tooltip content={<TT />} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <ReferenceLine y={0} stroke="#94a3b8" />
              <Bar dataKey="Doanh thu thuần" fill={C.indigo} radius={[4, 4, 0, 0]} maxBarSize={28} isAnimationActive={false} />
              <Bar dataKey="Tổng chi phí" fill={C.indigoL} radius={[4, 4, 0, 0]} maxBarSize={28} isAnimationActive={false} />
              <Line dataKey="Lợi nhuận ròng" stroke={C.emerald} strokeWidth={2.5} dot={{ r: 3 }} isAnimationActive={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-5">
        <Card title="Dòng tiền tích lũy" subtitle={`Số dư tiền mặt cuối kỳ T0–T12 · ngưỡng an toàn ${fmtM(state.settings.minCash)}`} className="lg:col-span-3">
          <div className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={cash} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="cashFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset={0} stopColor={C.emerald} stopOpacity={0.35} />
                    <stop offset={offFill} stopColor={C.emerald} stopOpacity={0.08} />
                    <stop offset={offFill} stopColor={C.rose} stopOpacity={0.12} />
                    <stop offset={1} stopColor={C.rose} stopOpacity={0.4} />
                  </linearGradient>
                  <linearGradient id="cashStroke" x1="0" y1="0" x2="0" y2="1">
                    <stop offset={off} stopColor={C.emerald} /><stop offset={off} stopColor={C.rose} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748b' }} tickLine={false} axisLine={{ stroke: '#cbd5e1' }} />
                <YAxis tickFormatter={tickM} tick={{ fontSize: 12, fill: '#64748b' }} tickLine={false} axisLine={false} width={48} />
                <Tooltip content={<TT />} />
                <ReferenceLine y={0} stroke="#64748b" />
                {num(state.settings.minCash) > 0 && <ReferenceLine y={num(state.settings.minCash)} stroke={C.amber} strokeDasharray="4 4" label={{ value: 'Ngưỡng', fontSize: 11, fill: '#b45309', position: 'insideTopLeft' }} />}
                <Area type="monotone" dataKey="Tiền mặt cuối kỳ" stroke={mn >= 0 ? C.emerald : mx <= 0 ? C.rose : 'url(#cashStroke)'} strokeWidth={2.5} fill="url(#cashFill)" isAnimationActive={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card title="Cơ cấu chi phí năm 1" subtitle={`Tổng ${fmtM(pieTotal)} (chưa gồm khấu hao)`} className="lg:col-span-2">
          <div className="h-[190px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pie} dataKey="value" nameKey="name" innerRadius="58%" outerRadius="92%" paddingAngle={2} isAnimationActive={false}>
                  {pie.map((p) => <Cell key={p.name} fill={p.color} stroke="#fff" />)}
                </Pie>
                <Tooltip content={<TT />} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <ul className="mt-3 space-y-1.5">
            {pie.map((p) => (
              <li key={p.name} className="flex items-center justify-between gap-3 text-[13px]">
                <span className="flex items-center gap-2 text-slate-600 min-w-0"><span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: p.color }} /><span className="truncate">{p.name}</span></span>
                <span className="tabular-nums text-slate-900 whitespace-nowrap">{fmtM(p.value)} · {pct(div(p.value, pieTotal), 0)}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}

/* ================= TAB 2: STRATEGY ================= */
function BmcBlock({ k, label, items, upd, className }) {
  const ask = useAsk();
  const [edit, setEdit] = useState(null); // index or 'new'
  const [txt, setTxt] = useState('');
  const save = () => {
    const v = txt.trim();
    upd((d) => {
      const arr = d.bmc[k] || (d.bmc[k] = []);
      if (edit === 'new') { if (v) arr.push(v); } else if (v) arr[edit] = v; else arr.splice(edit, 1);
    });
    setEdit(null); setTxt('');
  };
  const Editor = (
    <div className="flex gap-1 mt-1">
      <input autoFocus className="flex-1 min-w-0 rounded-md border border-indigo-300 px-2 py-1 text-[13px] focus:outline-none focus:ring-2 focus:ring-indigo-500/20" value={txt}
        onChange={(e) => setTxt(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') save(); if (e.key === 'Escape') { setEdit(null); setTxt(''); } }} />
      <button type="button" aria-label="Lưu" onClick={save} className="h-7 w-7 inline-flex items-center justify-center rounded-md bg-indigo-600 text-white"><Check size={14} /></button>
      <button type="button" aria-label="Hủy" onClick={() => { setEdit(null); setTxt(''); }} className="h-7 w-7 inline-flex items-center justify-center rounded-md text-slate-500 hover:bg-slate-100"><X size={14} /></button>
    </div>
  );
  return (
    <div className={cx('group rounded-lg border border-slate-200 bg-white p-3 flex flex-col min-h-[150px] break-inside-avoid', className)}>
      <div className="flex items-center justify-between gap-2 mb-2">
        <h4 className="text-[13px] font-semibold text-indigo-700">{label}</h4>
        <button type="button" aria-label={`Thêm vào ${label}`} onClick={() => { setEdit('new'); setTxt(''); }} className="no-print h-7 w-7 inline-flex items-center justify-center rounded-md text-slate-400 hover:text-indigo-700 hover:bg-indigo-50"><Plus size={15} /></button>
      </div>
      <ul className="space-y-1 flex-1">
        {(items || []).map((it, i) => (
          <li key={i}>
            {edit === i ? Editor : (
              <div className="group/i flex items-start gap-1.5 rounded-md px-1 py-0.5 hover:bg-slate-50">
                <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400" />
                <button type="button" className="flex-1 text-left text-[13px] text-slate-700 leading-snug" onClick={() => { setEdit(i); setTxt(it); }}>{it}</button>
                <button type="button" aria-label="Sửa" onClick={() => { setEdit(i); setTxt(it); }} className="no-print opacity-0 group-hover/i:opacity-100 text-slate-400 hover:text-indigo-600"><Pencil size={13} /></button>
                <button type="button" aria-label="Xóa" onClick={() => ask(`ý “${it}”`, () => upd((d) => { d.bmc[k].splice(i, 1); }))} className="no-print opacity-0 group-hover/i:opacity-100 text-slate-400 hover:text-rose-600"><X size={14} /></button>
              </div>
            )}
          </li>
        ))}
        {edit === 'new' && <li>{Editor}</li>}
        {!items?.length && edit !== 'new' && <li className="text-[13px] text-slate-400 italic">Bấm + để thêm</li>}
      </ul>
    </div>
  );
}

export function Strategy({ state, upd }) {
  const m = state.meta;
  const B = (k, cls) => { const l = BMC_KEYS.find((x) => x[0] === k)[1]; return <BmcBlock key={k} k={k} label={l} items={state.bmc[k]} upd={upd} className={cls} />; };
  return (
    <div className="space-y-5">
      <Card title="Thông tin định vị dự án" subtitle="Dùng trong header, báo cáo in và file Excel">
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Tên dự án"><TextInput value={m.name} onChange={(v) => upd((d) => { d.meta.name = v; })} /></Field>
          <Field label="Ngành hàng / phân khúc"><TextInput value={m.industry} onChange={(v) => upd((d) => { d.meta.industry = v; })} /></Field>
          <Field label="Địa điểm"><TextInput value={m.location} onChange={(v) => upd((d) => { d.meta.location = v; })} /></Field>
          <Field label="Tháng khai trương (T1)" hint="Định dạng MM/YYYY, dùng để đặt tên cột tháng"><TextInput value={m.openMonth} placeholder="03/2027" onChange={(v) => upd((d) => { d.meta.openMonth = v; })} /></Field>
          <Field label="Tuyên ngôn giá trị (USP)"><TextInput multiline value={m.usp} onChange={(v) => upd((d) => { d.meta.usp = v; })} /></Field>
          <Field label="Khách hàng mục tiêu (ICP)"><TextInput multiline value={m.icp} onChange={(v) => upd((d) => { d.meta.icp = v; })} /></Field>
        </div>
      </Card>

      <Card title="Business Model Canvas" subtitle="Bấm vào một dòng để sửa, Enter để lưu, xóa hết chữ để bỏ dòng" right={<LayoutGrid size={16} className="text-slate-400" />}>
        <div className="grid gap-2 grid-cols-1 md:grid-cols-2 xl:grid-cols-10">
          {B('partners', 'xl:col-span-2 xl:row-span-2')}
          {B('activities', 'xl:col-span-2')}
          {B('value', 'xl:col-span-2 xl:row-span-2')}
          {B('relations', 'xl:col-span-2')}
          {B('segments', 'xl:col-span-2 xl:row-span-2')}
          {B('resources', 'xl:col-span-2')}
          {B('channels', 'xl:col-span-2')}
          {B('costs', 'xl:col-span-5')}
          {B('revenue', 'xl:col-span-5')}
        </div>
      </Card>

      <CompetitorMatrix state={state} upd={upd} />
    </div>
  );
}

/* ---- Ma trận đối thủ ---- */
export const COMP_CRITERIA = [
  ['price', 'Giá dễ mua', 'Khách thấy giá vừa túi tiền (5 = rất rẻ so với giá trị)'],
  ['craft', 'Thủ công & chất lượng', 'Hàng làm tay, độc bản, men đẹp, bền'],
  ['design', 'Thẩm mỹ & gu', 'Đẹp, hợp gu người trẻ thành phố, chụp ảnh đẹp'],
  ['experience', 'Trải nghiệm workshop', 'Có workshop, hướng dẫn tốt, không gian, câu chuyện'],
  ['brand', 'Độ nổi tiếng', 'Bao nhiêu người đã biết đến, review, follower'],
  ['access', 'Vị trí & kênh bán', 'Dễ tới, gần khách; bán online tiện'],
];
const COMP_TYPES = ['Studio workshop', 'Thương hiệu gốm', 'Thương hiệu + workshop', 'Cafe + workshop', 'Bán lẻ / outlet', 'Khác'];
const THREATS = ['Cao', 'Trung bình', 'Thấp'];
const SELF = '__gooms';
const scoreTone = (v) => (v >= 4 ? 'bg-emerald-100 text-emerald-800' : v >= 3 ? 'bg-slate-100 text-slate-700' : v > 0 ? 'bg-rose-100 text-rose-700' : 'bg-white text-slate-300');

function CompetitorMatrix({ state, upd }) {
  const list = state.competitors;
  const self = state.selfScore || {};
  const rows = [{ id: SELF, name: (state.meta.name || 'Dự án của bạn').split('–')[0].trim() + ' (mình)', scores: self, self: true }, ...list];
  const total = (sc) => sum(COMP_CRITERIA.map(([k]) => num(sc?.[k])));
  const setScore = (id, k, v) => upd((d) => {
    if (id === SELF) { d.selfScore = { ...(d.selfScore || {}), [k]: v }; return; }
    const c = d.competitors.find((x) => x.id === id); c.scores = { ...(c.scores || {}), [k]: v };
  });
  const T = (f, i, cls, ph) => <TextInput cell multiline rows={2} placeholder={ph} className={cx('min-h-[40px] text-[13px]', cls)} value={list[i][f]} onChange={(v) => upd((d) => { d.competitors[i][f] = v; })} />;
  return (
    <>
      <div className="rounded-xl border border-indigo-200 bg-indigo-50 px-5 py-3 text-[13px] text-indigo-900 leading-relaxed">
        <b>Bảng này để làm gì?</b> Để trả lời 3 câu trước khi mở cửa: (1) khách đang mua gốm và đi workshop ở đâu, giá bao nhiêu; (2) GOOMS hơn và thua họ ở điểm nào; (3) vì sao khách chọn GOOMS thay vì họ. Bước 1 ghi sự thật, Bước 2 chấm điểm kèm bằng chứng và rút ra kết luận. Kết luận ở cột cuối dùng để đặt giá, chọn nội dung marketing và thiết kế workshop.
      </div>
      <Card title="Ma trận đối thủ · Bước 1: Hồ sơ từng đối thủ" subtitle="Ghi sự thật: họ là ai, ở đâu, bán gì, giá bao nhiêu, mạnh yếu chỗ nào. Cột Nguồn để biết số liệu lấy từ đâu; tick “Đã kiểm” khi đã tự đến xem hoặc hỏi giá."
        right={<AddBtn onClick={() => upd((d) => { d.competitors.push({ id: uid(), name: '', type: 'Studio workshop', location: '', production: '', workshopPrice: '', price: '', channel: '', strength: '', weakness: '', scores: {}, evidence: '', threat: 'Trung bình', counter: '', source: '', verified: false }); })}>Thêm đối thủ</AddBtn>} pad={false}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1650px] text-sm">
            <thead><tr><Th className="min-w-[170px]">Tên đối thủ</Th><Th className="min-w-[170px]">Loại</Th><Th className="min-w-[150px]">Vị trí</Th><Th className="min-w-[150px]">Cách sản xuất</Th><Th className="min-w-[130px]">Giá workshop</Th><Th className="min-w-[160px]">Giá sản phẩm</Th><Th className="min-w-[150px]">Kênh bán</Th><Th className="min-w-[180px]">Điểm mạnh</Th><Th className="min-w-[180px]">Điểm yếu / lỗ hổng</Th><Th className="min-w-[140px]">Nguồn</Th><Th>Đã kiểm</Th><Th className="w-10" /></tr></thead>
            <tbody>
              {list.map((c, i) => (
                <tr key={c.id} className="align-top">
                  <Td>{T('name', i, 'font-medium')}</Td>
                  <Td><Select cell value={c.type || 'Khác'} options={COMP_TYPES} onChange={(v) => upd((d) => { d.competitors[i].type = v; })} className="w-[160px]" /></Td>
                  <Td>{T('location', i, '', 'Quận, đường')}</Td>
                  <Td>{T('production', i, '', 'làm tay / đổ khuôn…')}</Td>
                  <Td>{T('workshopPrice', i, '', 'vd 350–450k/người')}</Td>
                  <Td>{T('price', i)}</Td>
                  <Td>{T('channel', i)}</Td>
                  <Td>{T('strength', i)}</Td>
                  <Td>{T('weakness', i)}</Td>
                  <Td>{T('source', i, 'text-slate-500', 'web, IG, đến tận nơi…')}</Td>
                  <Td className="text-center"><input type="checkbox" className="mt-2 h-4 w-4 accent-emerald-600 cursor-pointer" aria-label="Đã kiểm" checked={!!c.verified} onChange={(e) => upd((d) => { d.competitors[i].verified = e.target.checked; })} /></Td>
                  <Td><DelBtn what={`đối thủ “${c.name || 'chưa đặt tên'}”`} onClick={() => upd((d) => { d.competitors.splice(i, 1); })} /></Td>
                </tr>
              ))}
              {!list.length && <tr><td colSpan={12} className="px-4 py-8 text-center text-slate-400">Chưa có đối thủ. Bấm "Thêm đối thủ".</td></tr>}
            </tbody>
          </table>
        </div>
      </Card>

      <Card title="Ma trận đối thủ · Bước 2: Chấm điểm và so với mình" subtitle="Chấm 1–5 cho từng tiêu chí (5 = mạnh nhất). Dòng đầu là chính mình, để thấy mình hơn ai, thua ai, ở điểm nào. Rê chuột vào tên tiêu chí để xem giải thích." pad={false}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1520px] text-sm">
            <thead><tr><Th className="min-w-[190px]">Đối thủ</Th>{COMP_CRITERIA.map(([k, l, h]) => <Th key={k} title={h} className="text-center min-w-[92px] whitespace-normal leading-tight">{l}</Th>)}<Th className="text-center">Tổng /30</Th><Th className="min-w-[240px]">Bằng chứng cho điểm chấm</Th><Th className="min-w-[120px]">Mức đe dọa</Th><Th className="min-w-[260px]">Kết luận: GOOMS làm gì để thắng</Th></tr></thead>
            <tbody>
              {rows.map((c) => {
                const t = total(c.scores);
                const i = list.findIndex((x) => x.id === c.id);
                return (
                  <tr key={c.id} className={cx('align-top', c.self && 'bg-indigo-50')}>
                    <td className={cx('px-3 py-2 border-b border-slate-100 text-[13px]', c.self ? 'font-semibold text-indigo-800' : 'font-medium text-slate-800')}>{c.name || '(chưa đặt tên)'}{!c.self && c.type ? <div className="text-xs font-normal text-slate-400">{c.type}</div> : null}</td>
                    {COMP_CRITERIA.map(([k]) => {
                      const v = num(c.scores?.[k]);
                      return <Td key={k} className="text-center"><select aria-label={k} value={v || ''} onChange={(e) => setScore(c.id, k, num(e.target.value))}
                        className={cx('w-14 rounded-md border border-slate-200 px-1 py-1 text-center text-sm font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500/30', scoreTone(v))}>
                        <option value="">–</option>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}</select></Td>;
                    })}
                    <Td className="text-center"><span className="inline-block mt-1.5 text-sm font-semibold tabular-nums">{t || '–'}</span></Td>
                    <Td>{c.self ? <TextInput cell multiline rows={2} className="min-h-[40px] text-[13px]" placeholder="vd: giá trung bình 420k; founder đứng lớp; chưa có khách quen" value={state.selfEvidence || ''} onChange={(v) => upd((d) => { d.selfEvidence = v; })} /> : <TextInput cell multiline rows={2} className="min-h-[40px] text-[13px]" placeholder="vd: workshop 450k (web 12/2026); 20k follow IG; 4,8★ 300 review Maps" value={list[i].evidence || ''} onChange={(v) => upd((d) => { d.competitors[i].evidence = v; })} />}</Td>
                    <Td>{c.self ? <span className="text-xs text-slate-400">—</span> : <Select cell value={c.threat || 'Trung bình'} options={THREATS} onChange={(v) => upd((d) => { d.competitors[i].threat = v; })}
                      className={cx('w-[118px] font-medium', c.threat === 'Cao' ? '!text-rose-700' : c.threat === 'Thấp' ? '!text-emerald-700' : '!text-amber-700')} />}</Td>
                    <Td>{c.self ? <span className="text-xs text-slate-500">Điểm của chính mình: chấm thật lòng, không chấm theo mong muốn.</span> : <TextInput cell multiline rows={2} className="min-h-[40px] text-[13px]" placeholder="vd: không giảm giá; workshop theo chủ đề; founder đứng lớp" value={list[i].counter} onChange={(v) => upd((d) => { d.competitors[i].counter = v; })} />}</Td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="px-5 py-3 border-t border-slate-100 text-xs text-slate-500 space-y-1">
          <p><b>Cách đọc:</b> ô xanh = mạnh (4–5), xám = trung bình (3), đỏ = yếu (1–2). Cột nào mình đỏ mà đối thủ xanh là chỗ mình đang thua, cần lý do khác để khách chọn mình. Mỗi điểm nên có <b>bằng chứng</b> (giá thật, số follow, số review, đã đến xem); điểm không có bằng chứng chỉ là cảm tính.</p>
          <p><b>Mức đe dọa Cao</b> = cùng khách, cùng khu vực, cùng tầm giá. Với những đối thủ này, cột "GOOMS làm gì" phải ghi việc cụ thể, có thể làm ngay.</p>
        </div>
      </Card>
    </>
  );
}

/* ================= TAB 3: PRODUCTS ================= */
const CATS = ['Phễu', 'Chủ lực', 'Upsell'];
const catTone = { 'Phễu': 'indigo', 'Chủ lực': 'emerald', 'Upsell': 'amber' };

export function Products({ state, upd }) {
  const mx = mixStats(state);
  const labels = monthLabels(state.meta.openMonth).map((l) => l.split(' ·')[0]);
  const fullLabels = monthLabels(state.meta.openMonth);
  const cal = calMonths(state.meta.openMonth);
  const byCat = CATS.map((c) => ({ name: c, value: sum(mx.rows.filter((x) => x.p.cat === c).map((x) => x.rev)) }));
  const add = () => upd((d) => { d.products.push({ id: uid(), name: 'Sản phẩm mới', cat: 'Chủ lực', unit: 'sp', price: 0, cogs: 0, feeUnit: 0, feePct: 0, lag: 0, vol: Array(12).fill(0) }); });
  return (
    <div className="space-y-5">
      <div className="kpi-grid grid gap-4 grid-cols-1 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi icon={Receipt} label="AOV bình quân / khách trả tiền" value={fmt(mx.aov) + ' đ'} sub={`Chỉ tính SKU có đánh dấu AOV · ${fmt(mx.aovVol)} lượt/năm`} tone="indigo" />
        <Kpi icon={TrendingUp} label="Biên lãi gộp bình quân gia quyền" value={pct(mx.gmPct)} sub="Sau giá vốn và phí trực tiếp/đơn vị" tone={mx.gmPct >= 0.6 ? 'emerald' : mx.gmPct >= 0.4 ? 'slate' : 'rose'} />
        <Kpi icon={Package} label="Doanh thu kế hoạch (100%)" value={fmtM(mx.totalRev)} sub={`${state.products.length} SKU / gói dịch vụ`} />
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-4">
          <div className="text-[13px] font-medium text-slate-500 mb-2">Doanh thu theo vai trò</div>
          {byCat.map((c) => (
            <div key={c.name} className="mb-1.5">
              <div className="flex justify-between text-[13px]"><span>{c.name}</span><span className="tabular-nums">{pct(div(c.value, mx.totalRev), 0)}</span></div>
              <div className="h-1.5 rounded-full bg-slate-100"><div className="h-full rounded-full" style={{ width: pct(div(c.value, mx.totalRev), 1).replace(',', '.'), background: { 'Phễu': C.indigo, 'Chủ lực': C.emerald, 'Upsell': C.amber }[c.name] }} /></div>
            </div>
          ))}
        </div>
      </div>

      <Card title="Danh mục sản phẩm / dịch vụ (Product Mix)" subtitle="Biên gộp và tỷ trọng tự tính. AOV và biên bình quân đẩy thẳng sang Tab Tài chính." right={<AddBtn onClick={add}>Thêm SKU</AddBtn>} pad={false}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1180px] text-sm">
            <thead><tr>
              <Th className="min-w-[230px]">Tên sản phẩm / gói</Th><Th>Phân loại</Th><Th>Đơn vị</Th><Th className="text-right">Giá bán</Th><Th className="text-right">Giá vốn (COGS)</Th>
              <Th className="text-right">Phí bao bì/ship/đv</Th><Th className="text-right">Phí sàn/TT %</Th><Th className="text-right">Lãi gộp/đv</Th><Th className="text-right">Biên %</Th>
              <Th className="text-right">Tỷ trọng DT</Th><Th className="text-right">Tỷ trọng SL</Th><Th>Mùa vụ</Th><Th>Thu tiền</Th><Th title="Tính vào AOV khách trả tiền">AOV</Th><Th className="w-10" />
            </tr></thead>
            <tbody>
              {mx.rows.map((x, i) => (
                <tr key={x.p.id}>
                  <Td><TextInput cell className="min-w-[240px]" value={x.p.name} onChange={(v) => upd((d) => { d.products[i].name = v; })} /></Td>
                  <Td><Select cell value={x.p.cat} options={CATS} onChange={(v) => upd((d) => { d.products[i].cat = v; })} className="w-[100px]" /></Td>
                  <Td><TextInput cell value={x.p.unit} className="w-[96px]" onChange={(v) => upd((d) => { d.products[i].unit = v; })} /></Td>
                  <Td><NumInput cell className="w-[112px]" value={x.p.price} onChange={(v) => upd((d) => { d.products[i].price = v; })} /></Td>
                  <Td><NumInput cell className="w-[104px]" value={x.p.cogs} onChange={(v) => upd((d) => { d.products[i].cogs = v; })} /></Td>
                  <Td><NumInput cell className="w-[96px]" value={x.p.feeUnit} onChange={(v) => upd((d) => { d.products[i].feeUnit = v; })} /></Td>
                  <Td><PctInput cell className="w-[86px]" value={x.p.feePct} onChange={(v) => upd((d) => { d.products[i].feePct = v; })} /></Td>
                  <Td className={cx('text-right tabular-nums px-2 font-medium', x.gm < 0 ? 'text-rose-600' : 'text-slate-900')}>{fmt(x.gm)}</Td>
                  <Td className="text-right px-2"><Badge tone={x.gmPct >= 0.6 ? 'emerald' : x.gmPct >= 0.35 ? 'slate' : 'rose'}>{pct(x.gmPct)}</Badge></Td>
                  <Td className="text-right tabular-nums px-2">{pct(x.shareRev)}</Td>
                  <Td className="text-right tabular-nums px-2 text-slate-500">{pct(x.shareVol)}</Td>
                  <Td><Select cell value={x.p.season || ''} options={[{ value: '', label: 'Không' }, ...(state.seasons || []).map((g) => ({ value: g.id, label: g.name }))]} onChange={(v) => upd((d) => { d.products[i].season = v; })} className="w-[150px]" /></Td>
                  <Td><Select cell value={String(num(x.p.lag))} options={[{ value: '0', label: 'Thu ngay' }, { value: '1', label: 'Tháng sau' }]} onChange={(v) => upd((d) => { d.products[i].lag = num(v); })} className="w-[104px]" /></Td>
                  <Td className="text-center"><input type="checkbox" className="h-4 w-4 accent-indigo-600 cursor-pointer" aria-label="Tính vào AOV" checked={x.p.inAov !== false} onChange={(e) => upd((d) => { d.products[i].inAov = e.target.checked; })} /></Td>
                  <Td><DelBtn what={`sản phẩm “${x.p.name || 'chưa đặt tên'}”`} onClick={() => upd((d) => { d.products.splice(i, 1); })} /></Td>
                </tr>
              ))}
              {!mx.rows.length && <tr><td colSpan={15} className="px-4 py-8 text-center text-slate-400">Chưa có sản phẩm. Bấm "Thêm SKU" hoặc Import Excel.</td></tr>}
            </tbody>
            {mx.rows.length > 0 && (
              <tfoot><tr className="bg-slate-50 font-semibold">
                <td className="px-3 py-2 text-sm" colSpan={3}>Bình quân gia quyền</td>
                <td className="px-3 py-2 text-right tabular-nums text-sm">{fmt(mx.aov)}</td><td colSpan={3} />
                <td className="px-3 py-2 text-right tabular-nums text-sm">{fmt(div(sum(mx.rows.map((x) => x.gmTotal)), mx.totalVol))}</td>
                <td className="px-3 py-2 text-right text-sm">{pct(mx.gmPct)}</td><td className="px-3 py-2 text-right text-sm">100%</td><td colSpan={5} />
              </tr></tfoot>
            )}
          </table>
        </div>
        <p className="px-5 py-3 text-xs text-slate-500 border-t border-slate-100">Cột AOV: bỏ chọn cho SKU không phải lượt khách (cafe, wholesale) để AOV khớp sheet 7_ChiSo_KPI. Phí sàn/TT % tính trên giá bán (vd Etsy 15%, OTA workshop 20% × 20% khách = 4%, cổng TT web 2%). Phí thẻ/ví chung và thuế nằm ở Tab 5.</p>
      </Card>

      <Card title="Mùa vụ, thời tiết & lễ Tết" subtitle="Hệ số nhân lên sản lượng từng tháng: 100% = bình thường, 120% = đông hơn 20%. Gán nhóm cho từng sản phẩm ở cột Mùa vụ bảng trên. Hệ số theo tháng dương lịch, đổi tháng khai trương thì tự dời theo."
        right={<AddBtn onClick={() => upd((d) => { (d.seasons || (d.seasons = [])).push({ id: uid(), name: 'Nhóm mới', vals: Array(12).fill(1) }); })}>Thêm nhóm</AddBtn>} pad={false}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1200px] text-sm">
            <thead>
              <tr><Th className="sticky left-0 z-10 min-w-[280px]">Nhóm</Th>{fullLabels.map((l) => <Th key={l} className="text-right whitespace-nowrap">{l}</Th>)}<Th className="text-right">TB năm</Th><Th /></tr>
              <tr><th className="sticky left-0 z-10 bg-amber-50 px-3 py-1 text-left text-[11px] font-normal text-amber-800 border-b border-slate-100">Dịp trong tháng</th>
                {cal.map((c, m) => <th key={m} className="bg-amber-50/60 px-1 py-1 text-right text-[11px] font-normal text-amber-800 border-b border-slate-100 leading-tight">{c === null ? '' : HOLIDAYS[c]}</th>)}<th className="bg-amber-50/60 border-b border-slate-100" colSpan={2} /></tr>
            </thead>
            <tbody>
              {(state.seasons || []).map((g, gi) => (
                <tr key={g.id}>
                  <Td className="sticky left-0 z-10 bg-white"><TextInput cell value={g.name} title={g.note || ''} onChange={(v) => upd((d) => { d.seasons[gi].name = v; })} /></Td>
                  {cal.map((c, m) => {
                    const k = c ?? m, v = g.vals?.[k] ?? 1;
                    return <Td key={m}><PctInput cell className={cx('w-[78px]', num(v) > 1.005 ? '!text-emerald-700' : num(v) < 0.995 ? '!text-rose-600' : '')} value={v} onChange={(nv) => upd((d) => { const a = Array.from({ length: 12 }, (_, j) => d.seasons[gi].vals?.[j] ?? 1); a[k] = nv; d.seasons[gi].vals = a; })} /></Td>;
                  })}
                  <Td className="text-right tabular-nums px-2 text-slate-500">{pct(sum((g.vals || []).map((x) => num(x ?? 1))) / 12, 0)}</Td>
                  <Td><DelBtn what={`nhóm mùa vụ “${g.name}”`} onClick={() => upd((d) => { d.products.forEach((p) => { if (p.season === g.id) p.season = ''; }); d.seasons.splice(gi, 1); })} /></Td>
                </tr>
              ))}
              {!(state.seasons || []).length && <tr><td colSpan={15} className="px-5 py-4 text-[13px] text-slate-400 italic">Chưa có nhóm mùa vụ. Bấm "Thêm nhóm".</td></tr>}
            </tbody>
          </table>
        </div>
        <p className="px-5 py-3 text-xs text-slate-500 border-t border-slate-100">Giữ "TB năm" quanh 100% nếu chỉ muốn dời doanh thu giữa các tháng mà không đổi tổng năm. Xanh = tháng cao điểm, đỏ = tháng thấp điểm.</p>
      </Card>

      <Card title="Sản lượng kế hoạch theo tháng" subtitle="Sản lượng gốc (xu hướng tăng dần), CHƯA nhân hệ số mùa vụ. Tab 5 nhân thêm hệ số mùa vụ, kịch bản và tăng trưởng." right={<AddBtn onClick={add}>Thêm sản phẩm</AddBtn>} pad={false}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1100px] text-sm">
            <thead><tr><Th className="sticky left-0 z-10 min-w-[220px]">Sản phẩm (đơn vị)</Th>{fullLabels.map((l) => <Th key={l} className="text-right whitespace-nowrap">{l}</Th>)}<Th className="text-right">Cả năm</Th></tr></thead>
            <tbody>
              {state.products.map((p, i) => (
                <tr key={p.id}>
                  <td className="sticky left-0 z-10 bg-white px-3 py-1 border-b border-slate-100 text-[13px] text-slate-700 whitespace-nowrap max-w-[260px] truncate">{p.name} <span className="text-slate-400">({p.unit})</span></td>
                  {Array.from({ length: 12 }, (_, m) => (
                    <Td key={m}><NumInput cell dec={2} className="w-[72px]" value={p.vol?.[m]} min={0} onChange={(v) => upd((d) => { d.products[i].vol = Array.from({ length: 12 }, (_, j) => num(d.products[i].vol?.[j])); d.products[i].vol[m] = v; })} /></Td>
                  ))}
                  <Td className="text-right tabular-nums px-2 font-medium">{fmt(sum(p.vol || []))}</Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

/* ================= TAB 4: CAPEX & OPEX ================= */
const OPEX_GROUPS = ['Mặt bằng', 'Điện nước', 'Phần mềm', 'Marketing', 'Khác'];

export function CapexOpex({ state, upd, r }) {
  const s = state.settings, cx2 = r.cx;
  const labels = monthLabels(state.meta.openMonth).map((l) => l.split(' ·')[0]);
  const payrollRow = r.months.map((m) => m.payroll);
  const fixedCash = sum(state.opex.map((o) => o.amount));
  return (
    <div className="space-y-5">
      <Card title="Bảng 1 · Phân bổ vốn đầu tư ban đầu (CAPEX)" subtitle="Chi ở T0. Chỉ nhóm Khấu hao được phân bổ vào P&L; cọc và tồn kho đầu là tài sản."
        right={<AddBtn onClick={() => upd((d) => { d.capex.push({ id: uid(), name: 'Hạng mục mới', amount: 0, type: 'dep' }); })}>Thêm hạng mục</AddBtn>} pad={false}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead><tr><Th className="min-w-[280px]">Hạng mục</Th><Th>Loại</Th><Th className="text-right">Số tiền (VNĐ)</Th><Th className="text-right">% CAPEX</Th><Th className="w-10" /></tr></thead>
            <tbody>
              {state.capex.map((c, i) => (
                <tr key={c.id}>
                  <Td><TextInput cell value={c.name} onChange={(v) => upd((d) => { d.capex[i].name = v; })} /></Td>
                  <Td><Select cell className="w-[150px]" value={c.type} options={Object.entries(CAPEX_TYPES).map(([value, label]) => ({ value, label }))} onChange={(v) => upd((d) => { d.capex[i].type = v; })} /></Td>
                  <Td><NumInput cell className="w-[150px] ml-auto" value={c.amount} min={0} onChange={(v) => upd((d) => { d.capex[i].amount = v; })} /></Td>
                  <Td className="text-right tabular-nums px-2 text-slate-500">{pct(div(c.amount, cx2.total))}</Td>
                  <Td><DelBtn what={`khoản đầu tư “${c.name || ''}”`} onClick={() => upd((d) => { d.capex.splice(i, 1); })} /></Td>
                </tr>
              ))}
              <tr className="bg-slate-50/60">
                <td className="px-3 py-2 text-[13px] text-slate-600" colSpan={2}>Dự phòng phát sinh ({pct(s.contingencyPct, 0)} × hạng mục khấu hao {fmtM(cx2.dep)})</td>
                <td className="px-3 py-2 text-right tabular-nums">{fmt(cx2.contingency)}</td><td className="px-3 py-2 text-right tabular-nums text-slate-500">{pct(div(cx2.contingency, cx2.total))}</td><td />
              </tr>
            </tbody>
            <tfoot><tr className="bg-slate-50 font-semibold"><td className="px-3 py-2" colSpan={2}>Tổng vốn đầu tư ban đầu</td><td className="px-3 py-2 text-right tabular-nums">{fmt(cx2.total)}</td><td className="px-3 py-2 text-right">100%</td><td /></tr></tfoot>
          </table>
        </div>
        <div className="grid gap-5 p-5 border-t border-slate-100 md:grid-cols-2">
          <SliderField label="% Quỹ dự phòng phát sinh CAPEX" value={s.contingencyPct} min={0} max={0.3} step={0.01} format={(v) => pct(v, 0)}
            onChange={(v) => upd((d) => { d.settings.contingencyPct = v; })} hint="Khuyến nghị 10–15%. Tính trên nhóm Khấu hao, chi ở T0 và khấu hao cùng nhóm." />
          <div className="grid grid-cols-2 gap-2 text-[13px]">
            {[['Khấu hao', cx2.dep], ['Cọc (hoàn lại)', cx2.deposit], ['Tồn kho đầu', cx2.inventory], ['Chi phí 1 lần', cx2.expense], ['Thuê tháng setup (T0)', cx2.setupRent], ['Quỹ OPEX còn lại sau T0', r.reserve]].map(([l, v]) => (
              <div key={l} className="rounded-lg bg-slate-50 px-3 py-2"><div className="text-slate-500">{l}</div><div className={cx('font-semibold tabular-nums', v < 0 ? 'text-rose-600' : 'text-slate-900')}>{fmt(v)} đ</div></div>
            ))}
          </div>
        </div>
      </Card>

      <Card title="Bảng 2 · Định biên nhân sự & quỹ lương" subtitle="Lương/người = max(lương cơ bản, % DT tháng), không vượt trần; cộng phụ cấp/BHXH. Để % DT = 0 nếu lương cố định."
        right={<AddBtn onClick={() => upd((d) => { d.hr.push({ id: uid(), title: 'Vị trí mới', qty: 1, base: 0, allow: 0, start: 1 }); })}>Thêm vị trí</AddBtn>} pad={false}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-sm">
            <thead><tr><Th className="min-w-[240px]">Chức danh</Th><Th className="text-right">Số lượng</Th><Th className="text-right">Lương cơ bản (sàn)</Th><Th className="text-right">% DT tháng</Th><Th className="text-right">Trần</Th><Th className="text-right">Phụ cấp/BHXH</Th><Th className="text-right">Tháng bắt đầu</Th><Th className="text-right">Chi phí BQ/tháng</Th><Th className="w-10" /></tr></thead>
            <tbody>
              {state.hr.map((h, i) => (
                <tr key={h.id}>
                  <Td><TextInput cell value={h.title} onChange={(v) => upd((d) => { d.hr[i].title = v; })} /></Td>
                  <Td><NumInput cell className="w-[72px] ml-auto" value={h.qty} min={0} dec={1} onChange={(v) => upd((d) => { d.hr[i].qty = v; })} /></Td>
                  <Td><NumInput cell className="w-[120px] ml-auto" value={h.base} min={0} onChange={(v) => upd((d) => { d.hr[i].base = v; })} /></Td>
                  <Td><PctInput cell className="w-[76px] ml-auto" value={h.pctRev} dec={1} onChange={(v) => upd((d) => { d.hr[i].pctRev = v; })} /></Td>
                  <Td><NumInput cell className="w-[116px] ml-auto" value={h.cap} min={0} onChange={(v) => upd((d) => { d.hr[i].cap = v; })} /></Td>
                  <Td><NumInput cell className="w-[120px] ml-auto" value={h.allow} min={0} onChange={(v) => upd((d) => { d.hr[i].allow = v; })} /></Td>
                  <Td><Select cell className="w-[80px] ml-auto" value={String(h.start || 1)} options={Array.from({ length: 12 }, (_, j) => ({ value: String(j + 1), label: 'T' + (j + 1) }))} onChange={(v) => upd((d) => { d.hr[i].start = num(v); })} /></Td>
                  <Td className="text-right tabular-nums px-2 font-medium">{fmt(sum(r.months.map((m) => (m.m >= num(h.start || 1) ? num(h.qty) * hrUnitCost(h, m.rev) : 0))) / 12)}</Td>
                  <Td><DelBtn what={`vị trí “${h.title || ''}”`} onClick={() => upd((d) => { d.hr.splice(i, 1); })} /></Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="overflow-x-auto border-t border-slate-100">
          <table className="w-full min-w-[1000px] text-[13px]">
            <thead><tr><Th className="sticky left-0 z-10">Quỹ lương</Th>{labels.map((l) => <Th key={l} className="text-right">{l}</Th>)}<Th className="text-right">Cả năm</Th></tr></thead>
            <tbody>
              <tr><td className="sticky left-0 bg-white px-3 py-2 font-medium">Tổng quỹ lương</td>{payrollRow.map((v, i) => <td key={i} className="px-2 py-2 text-right tabular-nums">{fmtM(v)}</td>)}<td className="px-2 py-2 text-right tabular-nums font-semibold">{fmtM(r.year.payroll)}</td></tr>
              <tr><td className="sticky left-0 bg-white px-3 py-2 text-slate-500">% doanh thu</td>{r.months.map((m, i) => { const p = div(m.payroll, m.rev); return <td key={i} className={cx('px-2 py-2 text-right tabular-nums', p > 0.25 ? 'text-rose-600 font-medium' : 'text-slate-500')}>{pct(p, 0)}</td>; })}<td className="px-2 py-2 text-right tabular-nums">{pct(r.payrollPct)}</td></tr>
            </tbody>
          </table>
        </div>
      </Card>

      <Card title="Bảng 3 · Định phí vận hành hàng tháng (Fixed OPEX)" subtitle="Nhóm Mặt bằng dùng để tính tiền thuê tháng setup; nhóm Marketing cộng vào chi phí marketing."
        right={<AddBtn onClick={() => upd((d) => { d.opex.push({ id: uid(), name: 'Chi phí mới', amount: 0, group: 'Khác' }); })}>Thêm định phí</AddBtn>} pad={false}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-sm">
            <thead><tr><Th className="min-w-[280px]">Hạng mục</Th><Th>Nhóm</Th><Th className="text-right">VNĐ/tháng</Th><Th className="text-right">VNĐ/năm</Th><Th className="w-10" /></tr></thead>
            <tbody>
              {state.opex.map((o, i) => (
                <tr key={o.id}>
                  <Td><TextInput cell value={o.name} onChange={(v) => upd((d) => { d.opex[i].name = v; })} /></Td>
                  <Td><Select cell className="w-[130px]" value={o.group} options={OPEX_GROUPS.includes(o.group) ? OPEX_GROUPS : [...OPEX_GROUPS, o.group]} onChange={(v) => upd((d) => { d.opex[i].group = v; })} /></Td>
                  <Td><NumInput cell className="w-[140px] ml-auto" value={o.amount} min={0} onChange={(v) => upd((d) => { d.opex[i].amount = v; })} /></Td>
                  <Td className="text-right tabular-nums px-2 text-slate-500">{fmt(num(o.amount) * 12)}</Td>
                  <Td><DelBtn what={`chi phí “${o.name || ''}”`} onClick={() => upd((d) => { d.opex.splice(i, 1); })} /></Td>
                </tr>
              ))}
              <tr className="bg-slate-50/60 text-slate-600">
                <td className="px-3 py-2 text-[13px]">Khấu hao (tự tính: {fmtM(cx2.depBase)} / {s.depMonths} tháng) – không chi tiền</td><td className="px-3 py-2 text-[13px]">Phi tiền mặt</td>
                <td className="px-3 py-2 text-right tabular-nums">{fmt(r.depMonthly)}</td><td className="px-3 py-2 text-right tabular-nums">{fmt(r.depMonthly * 12)}</td><td />
              </tr>
            </tbody>
            <tfoot><tr className="bg-slate-50 font-semibold"><td className="px-3 py-2" colSpan={2}>Tổng định phí tiền mặt (chưa gồm lương)</td><td className="px-3 py-2 text-right tabular-nums">{fmt(fixedCash)}</td><td className="px-3 py-2 text-right tabular-nums">{fmt(fixedCash * 12)}</td><td /></tr></tfoot>
          </table>
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-1 px-5 py-3 text-[13px] text-slate-600 border-t border-slate-100">
          <span>Định phí + lương bình quân: <b className="tabular-nums">{fmt((r.year.payroll + r.year.otherFixed) / 12)} đ/tháng</b></span>
          <span>Gồm khấu hao: <b className="tabular-nums">{fmt(r.fixedMonthly)} đ/tháng</b></span>
        </div>
      </Card>
    </div>
  );
}

/* ================= TAB 5: FINANCIAL ENGINE ================= */
export function Finance({ state, upd, r }) {
  const ask = useAsk();
  const s = state.settings;
  const labels = monthLabels(state.meta.openMonth);
  const [simDay, setSimDay] = useState(null);
  const rows = [
    ['Số lượng đơn / đơn vị bán', 'orders', 'qty'],
    ['Doanh thu thuần', 'rev', 'strong'],
    ['Giá vốn (COGS)', 'cogs', 'neg'],
    ['Lãi gộp', 'gross', 'sub'],
    ['Chi phí marketing (ads + nhóm Marketing)', 'marketing', 'neg'],
    ['Phí bán hàng (sàn, cổng TT, ship, OTA)', 'fees', 'neg'],
    ...(s.taxMode === 'profit' ? [] : [['Thuế khoán trên doanh thu (hộ KD)', 'revTax', 'neg']]),
    ...((state.extraLines || []).some((x) => x.kind === 'income') ? [['Thu nhập khác (nhập tay)', 'extraIn', 'qty']] : []),
    ['Chi phí nhân sự', 'payroll', 'neg'],
    ['Định phí khác', 'otherNoMkt', 'neg'],
    ['EBITDA', 'ebitda', 'sub'],
    ['Khấu hao', 'dep', 'neg'],
    ...(r.loan > 0 ? [['Lãi vay', 'interest', 'neg']] : []),
    ['Lợi nhuận trước thuế', 'ebt', 'sub'],
    ['Thuế TNDN', 'cit', 'neg'],
    ['Lợi nhuận ròng', 'net', 'sub'],
    ...(r.loan > 0 ? [['Trả gốc vay (dòng tiền)', 'principal', 'neg']] : []),
    ['Dòng tiền thuần trong tháng', 'netCash', 'cash'],
    ['Số dư tiền mặt lũy kế cuối tháng', 'cash', 'cashEnd'],
    ...(r.loan > 0 ? [['Dư nợ vay cuối tháng', 'debtEnd', 'qty']] : []),
  ];
  const PCT_ROWS = ['cogs', 'gross', 'marketing', 'fees', 'revTax', 'extraIn', 'payroll', 'otherNoMkt', 'ebitda', 'dep', 'interest', 'ebt', 'cit', 'net'];
  const val = (m, k) => (k === 'otherNoMkt' ? m.otherFixed - num(m.fixedByGroup.Marketing) : m[k]);
  const yearVal = (k) => (k === 'otherNoMkt' ? r.year.otherFixed - num(r.fixedGroupsYear.Marketing) : k === 'cash' ? r.months[11].cash : k === 'debtEnd' ? r.months[11].debtEnd : k === 'netCash' ? r.year.netCash : r.year[k]);
  const perDay = simDay ?? (Number.isFinite(r.beOrdersDay) ? Math.ceil(r.beOrdersDay) : 0);
  const simRev = perDay * num(s.openDays) * r.aov;
  const simProfit = simRev * r.contribRatio - r.fixedMonthly;
  const beChart = r.months.map((m, i) => ({ name: (labels[i].includes('·') ? 'Th' + labels[i].split('· ')[1] : labels[i]), 'Doanh thu': m.rev }));
  return (
    <div className="space-y-5">
      <div className="grid gap-5 lg:grid-cols-3">
        <Card title="Bộ điều khiển kịch bản" subtitle="Thử “nếu… thì sao”: kéo hoặc bấm, mọi con số và biểu đồ đổi ngay. Không làm mất dữ liệu gốc." right={<SlidersHorizontal size={16} className="text-slate-400" />}>
          <ScenarioControls state={state} upd={upd} />
        </Card>
        <Card title="Thiết lập tài chính" className="lg:col-span-2">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <Field label="Tổng nguồn vốn (gồm vốn vay)" hint={`Vốn tự có ${fmtM(r.equity)}`}><NumInput value={s.capital} min={0} suffix="đ" onChange={(v) => upd((d) => { d.settings.capital = v; })} /></Field>
            <Field label="Khoản vay" hint="0 = không vay"><NumInput value={s.loanAmount} min={0} suffix="đ" onChange={(v) => upd((d) => { d.settings.loanAmount = v; })} /></Field>
            <Field label="Lãi suất vay/năm" hint={`Lãi tháng đầu ≈ ${fmtM(num(s.loanAmount) * num(s.loanRate) / 12)}`}><PctInput value={s.loanRate} onChange={(v) => upd((d) => { d.settings.loanRate = v; })} /></Field>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Trả gốc từ tháng"><NumInput value={s.loanStart} min={1} suffix="T" onChange={(v) => upd((d) => { d.settings.loanStart = v; })} /></Field>
              <Field label="Số kỳ trả gốc" hint="1 = trả 1 lần"><NumInput value={s.loanMonths} min={1} suffix="kỳ" onChange={(v) => upd((d) => { d.settings.loanMonths = v; })} /></Field>
            </div>
            <Field label="Ngưỡng tiền mặt tối thiểu"><NumInput value={s.minCash} min={0} suffix="đ" onChange={(v) => upd((d) => { d.settings.minCash = v; })} /></Field>
            <Field label="Cách tính thuế">
              <Select value={s.taxMode} options={[{ value: 'revenue', label: 'Hộ KD: % trên doanh thu' }, { value: 'profit', label: 'Doanh nghiệp: TNDN trên lợi nhuận' }]} onChange={(v) => upd((d) => { d.settings.taxMode = v; })} />
            </Field>
            {s.taxMode === 'profit'
              ? <Field label="Thuế TNDN" hint="Tính theo tháng trên LN trước thuế dương"><PctInput value={s.citPct} onChange={(v) => upd((d) => { d.settings.citPct = v; })} /></Field>
              : <Field label="Thuế trên doanh thu (GTGT + TNCN)" hint="Hộ KD: bán lẻ 1,5%, ăn uống 4,5%, dịch vụ 7%"><PctInput value={s.revTaxPct} onChange={(v) => upd((d) => { d.settings.revTaxPct = v; })} /></Field>}
            <Field label="Phí thanh toán thẻ/ví (% DT)"><PctInput value={s.cardFeePct} onChange={(v) => upd((d) => { d.settings.cardFeePct = v; })} /></Field>
            <Field label="Số ngày mở cửa/tháng"><NumInput value={s.openDays} min={1} max={31} onChange={(v) => upd((d) => { d.settings.openDays = v; })} /></Field>
            <Field label="Số tháng khấu hao"><NumInput value={s.depMonths} min={1} onChange={(v) => upd((d) => { d.settings.depMonths = v; })} /></Field>
            <Field label="Tháng thuê trả trước khai trương (T0)"><NumInput value={s.setupRentMonths} min={0} dec={1} onChange={(v) => upd((d) => { d.settings.setupRentMonths = v; })} /></Field>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Mục tiêu hòa vốn"><NumInput value={s.targetBE} min={1} suffix="th" onChange={(v) => upd((d) => { d.settings.targetBE = v; })} /></Field>
              <Field label="Mục tiêu hoàn vốn"><NumInput value={s.targetPayback} min={1} suffix="th" onChange={(v) => upd((d) => { d.settings.targetPayback = v; })} /></Field>
            </div>
          </div>
        </Card>
      </div>

      <Card title="Báo cáo kết quả kinh doanh & dòng tiền 12 tháng" subtitle={`Kịch bản ${SCENARIOS[s.scenario].label} (${Math.round(SCENARIOS[s.scenario].mult * 100)}%) · VNĐ · tiền đầu kỳ T1 = ${fmt(r.cash0)} (sau chi T0)`} right={(s.revOverride || []).some((x) => x !== null && x !== undefined && x !== '') ? <Btn icon={RotateCcw} onClick={() => ask('tất cả doanh thu nhập tay (về số tự tính)', () => upd((d) => { d.settings.revOverride = Array(12).fill(null); }))}>Bỏ hết số nhập tay</Btn> : null} pad={false}>
        <p className="no-print px-5 py-2 text-[13px] text-slate-600 bg-amber-50/60 border-b border-amber-100">Gõ thẳng số vào dòng <b>Doanh thu thuần</b> để thay số tự tính. Mọi dòng bên dưới (giá vốn, phí, lương theo DT, lãi, dòng tiền) tự chạy theo, giữ nguyên cơ cấu sản phẩm. Ô vàng = số bạn nhập; bấm ↺ để về số tự tính. Số % nhỏ màu tím dưới mỗi ô = khoản đó chiếm bao nhiêu % doanh thu tháng (vd giá vốn 29% = cứ 100k bán ra thì 29k là tiền nguyên liệu).</p>
        <div className="overflow-x-auto pl-table">
          <table className="w-full min-w-[1500px] text-[13px]">
            <thead><tr>
              <th className="sticky left-0 z-20 bg-slate-50 px-3 py-2 text-left text-xs font-semibold text-slate-500 border-b border-r border-slate-200 min-w-[260px]">Chỉ tiêu</th>
              {labels.map((l) => <th key={l} className="px-2 py-2 text-right text-xs font-semibold text-slate-500 bg-slate-50 border-b border-slate-200 whitespace-nowrap">{l}</th>)}
              <th className="px-3 py-2 text-right text-xs font-semibold text-slate-700 bg-slate-100 border-b border-slate-200 whitespace-nowrap">Cả năm</th>
            </tr></thead>
            <tbody>
              {rows.map(([label, k, kind]) => {
                const strong = ['strong', 'sub', 'cashEnd'].includes(kind);
                const bg = kind === 'sub' ? 'bg-indigo-50' : kind === 'cashEnd' ? 'bg-slate-50' : 'bg-white';
                const yv = yearVal(k);
                return (
                  <tr key={k} className={bg}>
                    <td className={cx('sticky left-0 z-10 px-3 py-2 border-b border-r border-slate-100 whitespace-nowrap', bg, strong ? 'font-semibold text-slate-900' : 'text-slate-600', kind === 'neg' && 'pl-6')}>{label}</td>
                    {r.months.map((m, i) => {
                      const v = val(m, k);
                      if (k === 'rev') {
                        const on = m.revOverridden;
                        return <td key={i} className={cx('px-1 py-1 border-b border-slate-100', on ? 'bg-amber-50' : '')}>
                          <div className="flex items-center gap-0.5">
                            <NumInput cell className="w-[118px] font-semibold" value={v} min={0} title={on ? `Nhập tay. Tự tính: ${fmt(m.autoRev)}` : 'Gõ số để ghi đè doanh thu tháng này'}
                              onChange={(nv) => upd((d) => { const a2 = Array.from({ length: 12 }, (_, j) => d.settings.revOverride?.[j] ?? null); a2[i] = nv; d.settings.revOverride = a2; })} />
                            {on && <button type="button" aria-label="Về số tự tính" title={`Về số tự tính (${fmt(m.autoRev)})`} onClick={() => ask(`doanh thu nhập tay ${labels[i] || 'T' + (i + 1)}`, () => upd((d) => { d.settings.revOverride[i] = null; }))} className="no-print h-6 w-6 shrink-0 inline-flex items-center justify-center rounded text-amber-700 hover:bg-amber-100"><RotateCcw size={12} /></button>}
                          </div></td>;
                      }
                      return <td key={i} className={cx('px-2 py-2 text-right tabular-nums border-b border-slate-100 whitespace-nowrap', strong && 'font-semibold',
                        (['sub', 'cash', 'cashEnd'].includes(kind) && v < 0) ? 'text-rose-600' : (kind === 'cashEnd' && v < num(s.minCash)) ? 'text-amber-700' : kind === 'neg' ? 'text-slate-500' : 'text-slate-900')}>
                        {kind === 'qty' ? fmt(v) : kind === 'neg' ? (v ? '(' + fmt(v) + ')' : '–') : fmt(v)}
                        {PCT_ROWS.includes(k) && m.rev > 0 && v ? <div className="text-[11px] font-normal text-indigo-400">{pct(div(v, m.rev), 0)}</div> : null}</td>;
                    })}
                    <td className={cx('px-3 py-2 text-right tabular-nums border-b border-slate-100 bg-slate-50 font-semibold whitespace-nowrap', yv < 0 && kind !== 'neg' ? 'text-rose-600' : 'text-slate-900')}>{kind === 'neg' ? (yv ? '(' + fmt(yv) + ')' : '–') : fmt(yv)}
                      {PCT_ROWS.includes(k) && r.year.rev > 0 && yv ? <div className="text-[11px] font-normal text-indigo-500">{pct(div(yv, r.year.rev), 1)}</div> : null}</td>
                  </tr>
                );
              })}
              <tr className="bg-white">
                <td className="sticky left-0 z-10 bg-white px-3 py-2 border-r border-slate-100 text-slate-500 whitespace-nowrap">Biên lợi nhuận ròng</td>
                {r.months.map((m, i) => <td key={i} className={cx('px-2 py-2 text-right tabular-nums', m.net < 0 ? 'text-rose-600' : 'text-emerald-700')}>{pct(div(m.net, m.rev), 0)}</td>)}
                <td className="px-3 py-2 text-right tabular-nums bg-slate-50 font-semibold">{pct(r.netMargin)}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="px-5 py-3 text-xs text-slate-500 border-t border-slate-100">Dòng tiền = thu tiền (sản phẩm "Thu tháng sau" dời 1 tháng) − chi vận hành − lãi vay − trả gốc vay. Khấu hao không chi tiền. T0 chi CAPEX {fmtM(r.cx.total)} + thuê setup {fmtM(r.cx.setupRent)}.</p>
      </Card>

      <Card title="Dòng thu/chi bổ sung theo kinh nghiệm thực tế" subtitle="Thêm khoản thu hoặc chi mà các bảng khác chưa có (vd: thu cho thuê không gian, chi sửa chữa đột xuất). Chi được cộng vào định phí; thu cộng thẳng vào EBITDA và dòng tiền."
        right={<AddBtn onClick={() => upd((d) => { (d.extraLines || (d.extraLines = [])).push({ id: uid(), name: 'Khoản mới', kind: 'expense', vals: Array(12).fill(0) }); })}>Thêm dòng</AddBtn>} pad={false}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1300px] text-sm">
            <thead><tr><Th className="sticky left-0 z-10 min-w-[220px]">Khoản mục</Th><Th>Loại</Th>{labels.map((l) => <Th key={l} className="text-right">{l.split(' ·')[0]}</Th>)}<Th className="text-right">Cả năm</Th><Th /></tr></thead>
            <tbody>
              {(state.extraLines || []).map((x, i) => (
                <tr key={x.id}>
                  <Td className="sticky left-0 z-10 bg-white"><TextInput cell value={x.name} onChange={(v) => upd((d) => { d.extraLines[i].name = v; })} /></Td>
                  <Td><Select cell value={x.kind} options={[{ value: 'expense', label: 'Chi' }, { value: 'income', label: 'Thu' }]} onChange={(v) => upd((d) => { d.extraLines[i].kind = v; })} className="w-[72px]" /></Td>
                  {Array.from({ length: 12 }, (_, m) => (
                    <Td key={m}><NumInput cell className="w-[96px]" value={x.vals?.[m]} min={0} onChange={(v) => upd((d) => { d.extraLines[i].vals = Array.from({ length: 12 }, (_, j) => num(d.extraLines[i].vals?.[j])); d.extraLines[i].vals[m] = v; })} /></Td>
                  ))}
                  <Td className="text-right tabular-nums px-2 font-medium">{fmt(sum(x.vals || []))}</Td>
                  <Td><DelBtn what={`dòng “${x.name || ''}”`} onClick={() => upd((d) => { d.extraLines.splice(i, 1); })} /></Td>
                </tr>
              ))}
              {!(state.extraLines || []).length && <tr><td colSpan={16} className="px-5 py-4 text-[13px] text-slate-400 italic">Chưa có dòng nào. Bấm "Thêm dòng" để nhập khoản thu/chi theo kinh nghiệm của bạn.</td></tr>}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-5">
        <Card title="Phân tích điểm hòa vốn" subtitle="Hòa vốn vận hành: đóng góp = định phí + lương + khấu hao" className="lg:col-span-2" right={<Calculator size={16} className="text-slate-400" />}>
          <dl className="grid grid-cols-2 gap-3 text-[13px]">
            {[
              ['Tỷ lệ đóng góp', pct(r.contribRatio), 'Sau COGS, phí, thuế DT, ads'],
              ['Định phí BQ/tháng', fmt(r.fixedMonthly) + ' đ', 'Gồm lương và khấu hao'],
              ['AOV / khách trả tiền', fmt(r.aov) + ' đ', 'SKU có đánh dấu AOV (Tab 3)'],
              ['Doanh thu hòa vốn/tháng', Number.isFinite(r.beRevenue) ? fmt(r.beRevenue) + ' đ' : 'Không đạt', ''],
              ['Lượt khách quy đổi/tháng', Number.isFinite(r.beOrdersMonth) ? fmt(Math.ceil(r.beOrdersMonth)) : '—', ''],
              ['Lượt khách quy đổi/ngày', Number.isFinite(r.beOrdersDay) ? fmt(Math.ceil(r.beOrdersDay)) : '—', `DT hòa vốn ÷ AOV ÷ ${s.openDays} ngày`],
            ].map(([l, v, h]) => (
              <div key={l} className="rounded-lg bg-slate-50 px-3 py-2.5">
                <dt className="text-slate-500">{l}</dt><dd className="text-base font-semibold tabular-nums text-slate-900">{v}</dd>{h && <dd className="text-xs text-slate-400">{h}</dd>}
              </div>
            ))}
          </dl>
          <div className="mt-4 rounded-lg border border-indigo-100 bg-indigo-50/50 p-3 no-print">
            <div className="text-[13px] font-medium text-slate-700 mb-2">Thử: mỗi ngày bao nhiêu lượt khách (quy đổi theo AOV)?</div>
            <div className="flex items-center gap-3">
              <NumInput className="w-24" value={perDay} min={0} onChange={(v) => setSimDay(v)} />
              <div className="text-[13px] leading-snug">DT {fmtM(simRev)}/tháng · <span className={simProfit >= 0 ? 'text-emerald-700 font-semibold' : 'text-rose-600 font-semibold'}>{simProfit >= 0 ? 'lãi' : 'lỗ'} {fmtM(Math.abs(simProfit))}</span> trước thuế TNDN</div>
            </div>
          </div>
        </Card>
        <Card title="Doanh thu tháng so với ngưỡng hòa vốn" className="lg:col-span-3">
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={beChart} margin={{ top: 16, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748b' }} tickLine={false} />
                <YAxis tickFormatter={tickM} tick={{ fontSize: 12, fill: '#64748b' }} tickLine={false} axisLine={false} width={48} />
                <Tooltip content={<TT />} />
                <Bar dataKey="Doanh thu" radius={[4, 4, 0, 0]} maxBarSize={30} isAnimationActive={false}>
                  {beChart.map((b) => <Cell key={b.name} fill={b['Doanh thu'] >= r.beRevenue ? C.emerald : C.rose} />)}
                </Bar>
                {Number.isFinite(r.beRevenue) && <ReferenceLine y={r.beRevenue} stroke="#334155" strokeDasharray="5 4" label={{ value: 'Hòa vốn ' + fmtM(r.beRevenue), position: 'insideTopRight', fontSize: 11, fill: '#334155' }} />}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </div>
  );
}

/* ================= TAB 6: ROADMAP & RISKS ================= */
const PHASES = [[1, 'Tuần 1–4 · Pháp lý & setup'], [2, 'Tuần 5–8 · Tuyển dụng & sản phẩm'], [3, 'Tuần 9–12 · Pre-launch & khai trương']];
const IMPACT = ['Cao', 'Trung bình', 'Thấp'];
const impTone = { 'Cao': 'bg-rose-50 text-rose-700 border-rose-200', 'Trung bình': 'bg-amber-50 text-amber-800 border-amber-200', 'Thấp': 'bg-emerald-50 text-emerald-700 border-emerald-200' };

function NewTask({ phase, owners, upd }) {
  const [t, setT] = useState(''); const [o, setO] = useState(owners[0] || '');
  const add = () => { if (!t.trim()) return; upd((d) => { d.tasks.push({ id: uid(), phase, title: t.trim(), owner: o, done: false }); }); setT(''); };
  return (
    <div className="flex flex-wrap gap-2 pt-3 no-print">
      <input className="flex-1 min-w-[160px] rounded-md border border-slate-200 px-2.5 py-1.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20" placeholder="Thêm việc mới…" value={t} onChange={(e) => setT(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} />
      <Select value={o} options={owners} onChange={setO} className="w-[130px]" />
      <Btn icon={Plus} size="sm" variant="primary" onClick={add}>Thêm</Btn>
    </div>
  );
}

export function Roadmap({ state, upd }) {
  const ask = useAsk();
  const [owner, setOwner] = useState('');
  const done = state.tasks.filter((t) => t.done).length;
  const ownerOpts = [...new Set([...state.owners, ...state.tasks.map((t) => t.owner).filter(Boolean)])];
  return (
    <div className="space-y-5">
      <Card title="Checklist triển khai 90 ngày" subtitle={`${done}/${state.tasks.length} việc hoàn thành`} right={<ListChecks size={16} className="text-slate-400" />}>
        <div className="mb-5"><Progress value={div(done, state.tasks.length)} tone="emerald" /><div className="mt-1 text-right text-xs text-slate-500">{pct(div(done, state.tasks.length), 0)}</div></div>
        <div className="phase-grid grid gap-4 lg:grid-cols-3">
          {PHASES.map(([ph, title]) => {
            const ts = state.tasks.map((t, i) => [t, i]).filter(([t]) => t.phase === ph);
            const d = ts.filter(([t]) => t.done).length;
            return (
              <div key={ph} className="rounded-xl border border-slate-200 p-4 break-inside-avoid">
                <div className="flex items-baseline justify-between gap-2"><h4 className="text-sm font-semibold text-slate-900">{title}</h4><span className="text-xs tabular-nums text-slate-500">{d}/{ts.length}</span></div>
                <div className="my-2"><Progress value={div(d, ts.length)} /></div>
                <ul className="divide-y divide-slate-100">
                  {ts.map(([t, i]) => (
                    <li key={t.id} className="flex items-start gap-2 py-2">
                      <input type="checkbox" checked={!!t.done} onChange={(e) => upd((dd) => { dd.tasks[i].done = e.target.checked; })} className="mt-1 h-4 w-4 shrink-0 accent-emerald-600 cursor-pointer" aria-label={t.title} />
                      <div className="flex-1 min-w-0">
                        <TextInput cell value={t.title} className={cx('!px-1 !py-0.5 text-[13px]', t.done && 'line-through text-slate-400')} onChange={(v) => upd((dd) => { dd.tasks[i].title = v; })} />
                        <Select cell value={t.owner} options={ownerOpts.includes(t.owner) ? ownerOpts : [...ownerOpts, t.owner]} onChange={(v) => upd((dd) => { dd.tasks[i].owner = v; })} className="!py-0 !px-1 text-xs text-slate-500 w-auto" />
                      </div>
                      <DelBtn what={`việc “${t.title || ''}”`} onClick={() => upd((dd) => { dd.tasks.splice(i, 1); })} />
                    </li>
                  ))}
                </ul>
                <NewTask phase={ph} owners={ownerOpts} upd={upd} />
              </div>
            );
          })}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2 no-print">
          <span className="text-[13px] text-slate-600 flex items-center gap-1.5"><Users size={14} />Người phụ trách:</span>
          {state.owners.map((o, i) => <span key={o} className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-700">{o}<button type="button" aria-label={`Bỏ ${o}`} onClick={() => ask(`người phụ trách “${o}”`, () => upd((d) => { d.owners.splice(i, 1); }))} className="text-slate-400 hover:text-rose-600"><X size={12} /></button></span>)}
          <input className="w-36 rounded-md border border-slate-200 px-2 py-1 text-[13px] focus:border-indigo-500 focus:outline-none" placeholder="Thêm người…" value={owner} onChange={(e) => setOwner(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && owner.trim()) { upd((d) => { if (!d.owners.includes(owner.trim())) d.owners.push(owner.trim()); }); setOwner(''); } }} />
        </div>
      </Card>

      <Card title="Ma trận quản trị rủi ro" subtitle={IMPACT.map((l) => `${state.risks.filter((x) => x.impact === l).length} ${l.toLowerCase()}`).join(' · ')}
        right={<AddBtn onClick={() => upd((d) => { d.risks.push({ id: uid(), risk: '', impact: 'Trung bình', signal: '', action: '' }); })}>Thêm rủi ro</AddBtn>} pad={false}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-sm">
            <thead><tr><Th className="w-[24%]">Rủi ro</Th><Th className="w-[130px]">Mức độ tác động</Th><Th>Dấu hiệu nhận biết sớm</Th><Th>Phương án hành động ứng phó</Th><Th className="w-10" /></tr></thead>
            <tbody>
              {[...state.risks].map((x, i) => [x, i]).sort((a, b) => IMPACT.indexOf(a[0].impact) - IMPACT.indexOf(b[0].impact)).map(([x, i]) => (
                <tr key={x.id} className="align-top">
                  <Td><TextInput cell multiline rows={2} className="min-h-[40px] text-[13px] font-medium" value={x.risk} onChange={(v) => upd((d) => { d.risks[i].risk = v; })} /></Td>
                  <Td><select value={x.impact} onChange={(e) => upd((d) => { d.risks[i].impact = e.target.value; })} className={cx('w-full rounded-md border px-2 py-1.5 text-[13px] font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/30', impTone[x.impact])}>{IMPACT.map((l) => <option key={l}>{l}</option>)}</select></Td>
                  <Td><TextInput cell multiline rows={2} className="min-h-[40px] text-[13px]" value={x.signal} onChange={(v) => upd((d) => { d.risks[i].signal = v; })} /></Td>
                  <Td><TextInput cell multiline rows={2} className="min-h-[40px] text-[13px]" value={x.action} onChange={(v) => upd((d) => { d.risks[i].action = v; })} /></Td>
                  <Td><DelBtn what={`rủi ro “${x.risk || ''}”`} onClick={() => upd((d) => { d.risks.splice(i, 1); })} /></Td>
                </tr>
              ))}
              {!state.risks.length && <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-400">Chưa có rủi ro nào.</td></tr>}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

export const TAB_ICONS = { LayoutGrid, Swords, Package, Building2, Calculator, ShieldAlert };
