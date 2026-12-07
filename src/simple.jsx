import React from 'react';
import { CheckCircle2, AlertTriangle, XCircle, Wallet, CalendarCheck, Store, PiggyBank } from 'lucide-react';
import { fmtM, num, monthLabels } from './engine.js';
import { Card, SliderField, NumInput, cx } from './ui.jsx';

// Trang tóm tắt cho người không học tài chính: câu hỏi đời thường, câu trả lời bằng lời, vài nút kéo.
const Q = ({ icon: Icon, q, a, note, tone = 'slate' }) => (
  <div className="rounded-xl border border-slate-200 bg-white p-5">
    <div className="flex items-center gap-2 text-[13px] text-slate-500"><Icon size={16} className="text-indigo-500" />{q}</div>
    <div className={cx('mt-2 text-2xl font-semibold tracking-tight', tone === 'rose' ? 'text-rose-600' : tone === 'emerald' ? 'text-emerald-700' : 'text-slate-900')}>{a}</div>
    {note && <p className="mt-1.5 text-[13px] leading-relaxed text-slate-600">{note}</p>}
  </div>
);

export function Simple({ state, upd, r }) {
  const s = state.settings;
  const months = monthLabels(state.meta.openMonth).map((l) => (l.includes('·') ? 'Tháng ' + l.split('· ')[1] : l));
  const firstNeg = r.months.findIndex((m) => m.cash < 0);
  const lowSafe = r.minCash < num(s.minCash);
  const verdict = firstNeg >= 0 ? 'red' : (lowSafe || !r.paybackMonth) ? 'amber' : 'green';
  const V = {
    red: { icon: XCircle, cls: 'border-rose-300 bg-rose-50 text-rose-900', t: `Nguy hiểm: hết tiền vào ${months[firstNeg]}`, d: 'Với các con số hiện tại, tiền trong két xuống dưới 0 trước khi kinh doanh kịp lãi. Cần thêm vốn, giảm chi, hoặc chắc chắn bán được nhiều hơn trước khi mở.' },
    amber: { icon: AlertTriangle, cls: 'border-amber-300 bg-amber-50 text-amber-900', t: 'Cẩn thận: sống được nhưng mỏng', d: !r.paybackMonth ? 'Không hết tiền, nhưng trong 12 tháng chưa lấy lại được tiền đầu tư.' : `Có tháng tiền trong két chỉ còn ${fmtM(r.minCash)}, thấp hơn mức an toàn ${fmtM(s.minCash)}.` },
    green: { icon: CheckCircle2, cls: 'border-emerald-300 bg-emerald-50 text-emerald-900', t: 'Ổn: kế hoạch đủ tiền để chạy', d: `Tháng ít tiền nhất vẫn còn ${fmtM(r.minCash)} (${r.minIdx ? months[r.minIdx - 1] : 'trước khai trương'}). Lấy lại tiền đầu tư sau ${r.paybackMonth} tháng.` },
  }[verdict];
  const rent = state.opex.findIndex((o) => o.group === 'Mặt bằng');
  const beDay = r.beRevenue / (num(s.openDays) || 30);
  return (
    <div className="space-y-5">
      <div className={cx('rounded-2xl border p-5 flex gap-3', V.cls)}>
        <V.icon size={26} className="shrink-0 mt-0.5" />
        <div><div className="text-lg font-semibold">{V.t}</div><p className="mt-1 text-sm leading-relaxed opacity-90">{V.d}</p></div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Q icon={Wallet} q="Cần bao nhiêu tiền để mở cửa?" a={fmtM(r.cx.total)}
          note={`Sửa sang, máy móc, cọc nhà, hàng ban đầu. Bạn có ${fmtM(s.capital)}${r.loan > 0 ? ` (trong đó vay ${fmtM(r.loan)})` : ''}, phần còn lại ${fmtM(r.cash0)} để chi tiêu những tháng đầu.`} />
        <Q icon={Store} q="Mỗi ngày phải bán bao nhiêu để không lỗ?" a={Number.isFinite(beDay) ? `${fmtM(beDay)}/ngày` : 'Chưa tính được'}
          note={Number.isFinite(beDay) ? `Tức khoảng ${fmtM(r.beRevenue)} mỗi tháng. Bán dưới mức này là tháng đó lỗ.` : 'Giá bán đang thấp hơn chi phí biến đổi, bán thêm cũng không bù được chi phí cố định. Kiểm tra lại giá và giá vốn.'} />
        <Q icon={PiggyBank} q="Năm đầu còn lại bao nhiêu tiền lời?" a={fmtM(r.year.net)} tone={r.year.net >= 0 ? 'emerald' : 'rose'}
          note={`Sau khi trả hết chi phí, lương (gồm lương của bạn) và lãi vay. Trên tổng doanh thu ${fmtM(r.year.rev)}.`} />
        <Q icon={CalendarCheck} q="Khi nào lấy lại tiền đầu tư?" a={r.paybackMonth ? `Sau ${r.paybackMonth} tháng` : 'Chưa trong năm 1'} tone={r.paybackMonth ? 'slate' : 'rose'}
          note={r.beMonth ? `Bắt đầu có lãi từ ${months[r.beMonth - 1]}.` : 'Chưa có tháng nào có lãi.'} />
      </div>

      <Card title="Thử thay đổi" subtitle="Kéo thanh, các câu trả lời ở trên đổi ngay. Bấm “Về như cũ” để trở lại kế hoạch gốc.">
        <div className="grid gap-6 md:grid-cols-3">
          <SliderField label="Số khách so với kế hoạch" value={s.volMult == null ? 1 : num(s.volMult)} min={0.5} max={1.5} step={0.05} format={(v) => Math.round(v * 100) + '%'}
            onChange={(v) => upd((d) => { d.settings.volMult = v; })} hint="70% = chỉ đông bằng 7/10 kế hoạch." />
          <SliderField label="Giá bán so với hiện tại" value={s.priceMult == null ? 1 : num(s.priceMult)} min={0.8} max={1.3} step={0.05} format={(v) => Math.round(v * 100) + '%'}
            onChange={(v) => upd((d) => { d.settings.priceMult = v; })} hint="110% = tăng giá mọi món 10%." />
          {rent >= 0 && <div>
            <div className="text-sm font-medium text-slate-700 mb-2">Tiền thuê nhà mỗi tháng</div>
            <NumInput value={state.opex[rent].amount} min={0} suffix="đ" onChange={(v) => upd((d) => { d.opex[rent].amount = v; })} />
            <p className="mt-1.5 text-xs text-slate-500">Gõ giá thuê của mặt bằng bạn đang xem.</p>
          </div>}
        </div>
        <div className="mt-4"><button type="button" onClick={() => upd((d) => { d.settings.volMult = 1; d.settings.priceMult = 1; d.settings.scenario = 'base'; })}
          className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50">Về như cũ</button></div>
      </Card>

      <Card title="Tiền trong két từng tháng" subtitle="Thu vào trừ chi ra (gồm cả trả nợ). Cột cuối là tiền còn lại sau tháng đó." pad={false}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead><tr className="bg-slate-50 text-xs text-slate-500">
              <th className="px-4 py-2 text-left font-semibold">Tháng</th><th className="px-4 py-2 text-right font-semibold">Thu vào</th>
              <th className="px-4 py-2 text-right font-semibold">Chi ra</th><th className="px-4 py-2 text-right font-semibold">Trong tháng</th>
              <th className="px-4 py-2 text-right font-semibold">Tiền còn trong két</th><th className="px-4 py-2 text-left font-semibold" /></tr></thead>
            <tbody>
              <tr className="border-t border-slate-100 text-slate-500"><td className="px-4 py-2">Trước khai trương</td><td colSpan={3} className="px-4 py-2 text-right">Chi mở cửa {fmtM(r.cx.total + r.cx.setupRent)}</td><td className="px-4 py-2 text-right tabular-nums font-medium text-slate-800">{fmtM(r.cash0)}</td><td /></tr>
              {r.months.map((m, i) => (
                <tr key={i} className="border-t border-slate-100">
                  <td className="px-4 py-2 whitespace-nowrap">{months[i]}</td>
                  <td className="px-4 py-2 text-right tabular-nums">{fmtM(m.receipts)}</td>
                  <td className="px-4 py-2 text-right tabular-nums text-slate-500">{fmtM(m.outflow)}</td>
                  <td className={cx('px-4 py-2 text-right tabular-nums', m.netCash < 0 ? 'text-rose-600' : 'text-emerald-700')}>{m.netCash < 0 ? 'Hụt ' : 'Dư '}{fmtM(Math.abs(m.netCash))}</td>
                  <td className={cx('px-4 py-2 text-right tabular-nums font-semibold', m.cash < 0 ? 'text-rose-600' : m.cash < num(s.minCash) ? 'text-amber-700' : 'text-slate-900')}>{fmtM(m.cash)}</td>
                  <td className="px-4 py-2 text-xs">{m.cash < 0 ? <span className="text-rose-600">Hết tiền</span> : m.cash < num(s.minCash) ? <span className="text-amber-700">Dưới mức an toàn</span> : m.principal > 0 && i === 0 ? <span className="text-slate-400">Bắt đầu trả góp</span> : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <p className="text-[13px] text-slate-500">Muốn sửa chi tiết (giá từng món, lương, chi phí), vào các mục 3–5 ở menu bên trái.</p>
    </div>
  );
}
