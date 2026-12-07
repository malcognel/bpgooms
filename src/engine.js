// Financial engine: pure functions, no React.
export const num = (v) => {
  const n = typeof v === 'number' ? v : parseFloat(String(v ?? '').replace(/[^\d.\-]/g, ''));
  return Number.isFinite(n) ? n : 0;
};
export const div = (a, b) => (num(b) === 0 ? 0 : num(a) / num(b));
export const sum = (arr) => arr.reduce((s, x) => s + num(x), 0);
export const MONTHS = 12;

export const SCENARIOS = {
  low: { label: 'Thận trọng', mult: 0.7 },
  base: { label: 'Khả thi', mult: 1 },
  high: { label: 'Lạc quan', mult: 1.3 },
};

export function monthLabels(openMonth) {
  const m = /^(\d{1,2})\/(\d{4})$/.exec(String(openMonth || '').trim());
  return Array.from({ length: MONTHS }, (_, i) => {
    if (!m) return `T${i + 1}`;
    const d = (num(m[1]) - 1 + i);
    const mm = (d % 12) + 1, yy = num(m[2]) + Math.floor(d / 12);
    return `T${i + 1} · ${String(mm).padStart(2, '0')}/${String(yy).slice(2)}`;
  });
}

// Lịch dương của từng tháng T1..T12 (0 = tháng 1). null nếu chưa nhập tháng khai trương.
export function calMonths(openMonth) {
  const m = /^(\d{1,2})\/(\d{4})$/.exec(String(openMonth || '').trim());
  return Array.from({ length: MONTHS }, (_, i) => (m ? (num(m[1]) - 1 + i) % 12 : null));
}
export const HOLIDAYS = ['Tết DL, sắm Tết', 'Tết/Valentine', '8/3, mùa khô', '30/4, nắng nóng', '1/5, đầu mùa mưa', '1/6, nghỉ hè', 'Nghỉ hè, mưa', 'Mưa nhiều, Vu Lan', '2/9, Trung thu', '20/10', '20/11, hết mưa', 'Noel, cuối năm'];
// Hệ số mùa vụ của sản phẩm p ở tháng thứ m (0..11). Mặc định 1.
export function seasonFactor(state, p, m, cal = calMonths(state.meta?.openMonth)) {
  if (!p.season) return 1;
  const g = (state.seasons || []).find((x) => x.id === p.season);
  if (!g) return 1;
  const v = g.vals?.[cal[m] ?? m];
  return v === undefined || v === null || v === '' ? 1 : num(v);
}

export function capexTotals(state) {
  const s = state.settings;
  const by = (t) => sum(state.capex.filter((c) => c.type === t).map((c) => c.amount));
  const dep = by('dep'), deposit = by('deposit'), inventory = by('inventory'), expense = by('expense');
  const base = dep + deposit + inventory + expense;
  // Dự phòng phát sinh = % trên hạng mục khấu hao (thi công, thiết bị, giấy phép), chi ở T0 và khấu hao cùng nhóm
  const contingency = dep * num(s.contingencyPct);
  const rentItems = state.opex.filter((o) => o.group === 'Mặt bằng');
  const setupRent = sum(rentItems.map((o) => o.amount)) * num(s.setupRentMonths);
  return { dep, deposit, inventory, expense, base, contingency, depBase: dep + contingency, total: base + contingency, setupRent };
}

// Lương/người/tháng = min(trần, max(lương sàn, % doanh thu tháng)) + phụ cấp. Không nhập % DT = lương cố định.
export function hrUnitCost(h, rev) {
  const variable = num(h.pctRev) * num(rev);
  let pay = Math.max(num(h.base), variable);
  if (num(h.cap) > 0 && num(h.pctRev) > 0) pay = Math.min(num(h.cap), pay);
  return pay + num(h.allow);
}

export function productUnitEconomics(p, s) {
  const price = num(p.price), cogs = num(p.cogs) * (1 + num(s?.cogsAdj));
  const fee = num(p.feeUnit) + price * num(p.feePct);
  const gm = price - cogs - fee;
  return { price, cogs, fee, gm, gmPct: div(gm, price) };
}

export function compute(state) {
  const s = state.settings;
  const mult = (SCENARIOS[s.scenario] || SCENARIOS.base).mult * (s.volMult == null || s.volMult === '' ? 1 : num(s.volMult));
  const pm = s.priceMult == null || s.priceMult === '' ? 1 : num(s.priceMult);
  const g = num(s.momGrowth);
  const cogsAdj = num(s.cogsAdj);
  const cx = capexTotals(state);
  const depMonthly = div(cx.depBase, num(s.depMonths) || 36);
  const months = [];
  const lagged = new Array(MONTHS + 2).fill(0);
  let cash = num(s.capital) - cx.total - cx.setupRent;
  const cash0 = cash;
  let cumE = 0;
  const lineRev = state.products.map(() => 0);
  const cal = calMonths(state.meta?.openMonth);
  for (let m = 0; m < MONTHS; m++) {
    const f = mult * Math.pow(1 + g, m);
    let orders = 0, rev = 0, cogs = 0, fees = 0, collectNow = 0, aovUnits = 0, aovRev = 0;
    const byCat = {};
    // Doanh thu nhập tay (Tab 5): giữ cơ cấu sản phẩm, co giãn toàn bộ sản lượng tháng cho khớp số nhập
    const autoRev = sum(state.products.map((p) => num(p.vol?.[m]) * f * seasonFactor(state, p, m, cal) * num(p.price) * pm));
    const ov = s.revOverride?.[m];
    const k = ov !== null && ov !== undefined && ov !== '' && autoRev > 0 ? num(ov) / autoRev : 1;
    state.products.forEach((p, i) => {
      const v = num(p.vol?.[m]) * f * seasonFactor(state, p, m, cal) * k;
      const r = v * num(p.price) * pm;
      orders += v; rev += r; lineRev[i] += r;
      if (p.inAov !== false) { aovUnits += v; aovRev += r; }
      cogs += v * num(p.cogs) * (1 + cogsAdj);
      fees += v * num(p.feeUnit) + r * num(p.feePct);
      const lag = Math.max(0, Math.round(num(p.lag)));
      if (lag === 0) collectNow += r; else lagged[m + lag] += r;
      byCat[p.cat || 'Khác'] = (byCat[p.cat || 'Khác'] || 0) + r;
    });
    fees += rev * num(s.cardFeePct);
    const ads = rev * num(s.adsPct);
    const revTax = s.taxMode === 'profit' ? 0 : rev * num(s.revTaxPct);
    const gross = rev - cogs;
    const contribution = gross - fees - ads - revTax;
    const payroll = sum(state.hr.map((h) => (m + 1 >= num(h.start || 1) ? num(h.qty) * hrUnitCost(h, rev) : 0)));
    const fixedByGroup = {};
    state.opex.forEach((o) => { fixedByGroup[o.group || 'Khác'] = (fixedByGroup[o.group || 'Khác'] || 0) + num(o.amount); });
    let extraIn = 0, extraOut = 0;
    (state.extraLines || []).forEach((x) => { const v = num(x.vals?.[m]); if (x.kind === 'income') extraIn += v; else extraOut += v; });
    if (extraOut) fixedByGroup['Bổ sung (nhập tay)'] = extraOut;
    const otherFixed = sum(Object.values(fixedByGroup));
    const ebitda = contribution + extraIn - payroll - otherFixed;
    // Vay: lãi tính trên dư nợ đầu tháng; gốc trả đều trong loanMonths tháng kể từ loanStart
    const L = num(s.loanAmount), n = Math.max(1, Math.round(num(s.loanMonths) || 1)), st = Math.max(1, Math.round(num(s.loanStart) || 12));
    const paidBefore = L / n * Math.max(0, Math.min(n, m - st + 1));
    const interest = Math.max(0, L - paidBefore) * num(s.loanRate) / 12;
    const principal = (m + 1 >= st && m + 1 < st + n) ? L / n : 0;
    const ebt = ebitda - depMonthly - interest;
    const cit = s.taxMode === 'profit' ? Math.max(0, ebt) * num(s.citPct) : 0;
    const net = ebt - cit;
    const receipts = collectNow + lagged[m] + extraIn;
    const outflow = cogs + fees + ads + revTax + payroll + otherFixed + cit + interest + principal;
    const netCash = receipts - outflow;
    cash += netCash; cumE += ebitda;
    months.push({ m: m + 1, orders, aovUnits, aovRev, rev, cogs, gross, fees, ads, revTax, marketing: ads + num(fixedByGroup['Marketing']),
      autoRev, revOverridden: k !== 1 || (ov !== null && ov !== undefined && ov !== ''), contribution, extraIn, payroll, otherFixed, fixedByGroup, ebitda, dep: depMonthly, interest, principal, debtEnd: L - paidBefore - principal, ebt, cit, net, receipts, outflow, netCash,
      cash, cumEbitda: cumE, byCat, totalCost: cogs + fees + ads + revTax + payroll + otherFixed + depMonthly + interest + cit });
  }
  const Y = (k) => sum(months.map((x) => x[k]));
  const year = {}; ['aovUnits', 'aovRev', 'orders', 'rev', 'cogs', 'gross', 'fees', 'ads', 'revTax', 'marketing', 'contribution', 'extraIn', 'payroll', 'otherFixed', 'ebitda', 'dep', 'interest', 'principal', 'ebt', 'cit', 'net', 'receipts', 'outflow', 'netCash'].forEach((k) => (year[k] = Y(k)));
  const fixedGroupsYear = {};
  months.forEach((x) => Object.entries(x.fixedByGroup).forEach(([k, v]) => (fixedGroupsYear[k] = (fixedGroupsYear[k] || 0) + v)));
  const cashSeries = [cash0, ...months.map((x) => x.cash)];
  let minCash = cashSeries[0], minIdx = 0;
  cashSeries.forEach((c, i) => { if (c < minCash) { minCash = c; minIdx = i; } });
  const beMonthIdx = months.findIndex((x) => x.ebitda > 0);
  const investBase = cx.total;
  const paybackIdx = months.findIndex((x) => x.cumEbitda >= investBase && investBase > 0);
  const contribRatio = div(year.contribution, year.rev);
  const fixedMonthly = (year.payroll + year.otherFixed + year.dep) / MONTHS;
  const aov = div(year.aovRev, year.aovUnits);
  const beRevenue = contribRatio > 0 ? fixedMonthly / contribRatio : Infinity;
  const openDays = num(s.openDays) || 30;
  const beOrdersMonth = aov > 0 ? beRevenue / aov : Infinity;
  const minM = minIdx > 0 ? months[minIdx - 1] : months[0];
  const runway = div(minCash, minM ? minM.payroll + minM.otherFixed + minM.interest : 0);
  return {
    months, year, cx, cash0, runway, loan: num(s.loanAmount), equity: num(s.capital) - num(s.loanAmount), cashSeries, minCash, minIdx, depMonthly,
    beMonth: beMonthIdx >= 0 ? beMonthIdx + 1 : null,
    paybackMonth: paybackIdx >= 0 ? paybackIdx + 1 : null,
    investBase, contribRatio, fixedMonthly, aov, beRevenue, beOrdersMonth, beOrdersDay: beOrdersMonth / openDays,
    cogsPct: div(year.cogs, year.rev), payrollPct: div(year.payroll, year.rev), marketingPct: div(year.marketing, year.rev),
    netMargin: div(year.net, year.rev), ebitdaMargin: div(year.ebitda, year.rev), lineRev, fixedGroupsYear,
    reserve: num(s.capital) - cx.total - cx.setupRent,
  };
}

export function mixStats(state) {
  // Weighted by planned annual volume (base scenario)
  const rows = state.products.map((p) => {
    const cal = calMonths(state.meta?.openMonth);
    const vol = sum((p.vol || []).map((x, m) => num(x) * seasonFactor(state, p, m, cal)));
    const ue = productUnitEconomics(p, state.settings);
    return { p, vol, rev: vol * ue.price, gmTotal: vol * ue.gm, ...ue };
  });
  const tv = sum(rows.map((r) => r.vol)), tr = sum(rows.map((r) => r.rev));
  const av = rows.filter((r) => r.p.inAov !== false);
  rows.forEach((r) => { r.shareVol = div(r.vol, tv); r.shareRev = div(r.rev, tr); });
  return { rows, aov: div(sum(av.map((r) => r.rev)), sum(av.map((r) => r.vol))), aovVol: sum(av.map((r) => r.vol)), gmPct: div(sum(rows.map((r) => r.gmTotal)), tr), totalVol: tv, totalRev: tr };
}

export function alerts(state, r) {
  const s = state.settings, out = [];
  const firstLoss = r.months.slice(0, 6).filter((x) => x.netCash < 0).reduce((a, x) => a + x.netCash, 0);
  if (r.minCash < 0) out.push({ lvl: 'red', t: 'Đứt dòng tiền', d: `Tiền mặt âm ${fmtM(r.minCash)} tại ${r.minIdx === 0 ? 'T0' : 'T' + r.minIdx}. Quỹ dự phòng ${fmtM(r.reserve)} không đủ bù lỗ.` });
  else if (r.minCash < num(s.minCash)) out.push({ lvl: 'red', t: 'Quỹ dự phòng mỏng', d: `Đáy tiền mặt ${fmtM(r.minCash)} (${r.minIdx === 0 ? 'T0' : 'T' + r.minIdx}) thấp hơn ngưỡng an toàn ${fmtM(s.minCash)}.` });
  else out.push({ lvl: 'ok', t: 'Quỹ dự phòng đủ', d: `Quỹ OPEX sau T0 ${fmtM(r.reserve)}; lỗ tiền mặt 6 tháng đầu ${fmtM(-firstLoss)}; đáy ${fmtM(r.minCash)} vẫn ≥ ngưỡng ${fmtM(s.minCash)}.` });
  const endCash = r.months[r.months.length - 1]?.cash ?? 0;
  if (r.loan > 0) {
    const debtLeft = r.months[r.months.length - 1]?.debtEnd ?? 0;
    if (endCash < 0) out.push({ lvl: 'red', t: 'Không đủ tiền trả nợ vay', d: `Sau lịch trả gốc, tiền cuối T12 âm ${fmtM(endCash)}. Kéo dài kỳ hạn hoặc giảm vay.` });
    else out.push({ lvl: div(r.loan, s.capital) > 0.5 ? 'amber' : 'ok', t: `Vốn vay ${pct(div(r.loan, s.capital), 0)} tổng vốn`, d: `Vay ${fmtM(r.loan)}, lãi năm 1 ${fmtM(r.year.interest)}, đã trả gốc ${fmtM(r.year.principal)}, còn nợ ${fmtM(debtLeft)}. Tiền cuối T12 ${fmtM(endCash)}.` });
  }
  if (r.cogsPct > 0.4) out.push({ lvl: 'red', t: 'Giá vốn > 40%', d: `COGS năm 1 = ${pct(r.cogsPct)} doanh thu. Rà lại giá bán hoặc chi phí NVL.` });
  else if (r.cogsPct > 0.3) out.push({ lvl: 'amber', t: 'Giá vốn cao hơn mục tiêu', d: `COGS ${pct(r.cogsPct)}; mục tiêu ≤ 28–30%.` });
  const hiPay = r.months.filter((x) => div(x.payroll, x.rev) > 0.25).map((x) => 'T' + x.m);
  if (r.payrollPct > 0.25) out.push({ lvl: 'red', t: 'Quỹ lương > 25% doanh thu', d: `Cả năm ${pct(r.payrollPct)}. Tháng vượt: ${hiPay.join(', ')}.` });
  else if (hiPay.length) out.push({ lvl: 'amber', t: 'Quỹ lương vượt 25% ở tháng đầu', d: `Cả năm ${pct(r.payrollPct)} (đạt), nhưng ${hiPay.join(', ')} vượt 25%.` });
  if (r.marketingPct > 0.2) out.push({ lvl: 'red', t: 'Marketing > 20% doanh thu', d: `Ads + định phí marketing = ${pct(r.marketingPct)}.` });
  if (!r.beMonth) out.push({ lvl: 'red', t: 'Chưa hòa vốn trong 12 tháng', d: 'EBITDA chưa dương tháng nào.' });
  else if (r.beMonth > num(s.targetBE)) out.push({ lvl: 'amber', t: 'Hòa vốn trễ mục tiêu', d: `EBITDA dương từ T${r.beMonth}; mục tiêu T${s.targetBE}.` });
  if (!r.paybackMonth) out.push({ lvl: 'amber', t: 'Chưa hoàn vốn trong 12 tháng', d: `EBITDA lũy kế chưa bù được ${fmtM(r.investBase)} vốn đầu tư.` });
  else if (r.paybackMonth > num(s.targetPayback)) out.push({ lvl: 'amber', t: 'Hoàn vốn trễ mục tiêu', d: `Hoàn vốn T${r.paybackMonth}; mục tiêu ${s.targetPayback} tháng.` });
  if (r.netMargin < 0.2 && r.year.rev > 0) out.push({ lvl: 'amber', t: 'Biên ròng dưới 20%', d: `Biên lợi nhuận ròng năm 1 = ${pct(r.netMargin)}.` });
  return out;
}

export const fmt = (v) => (Number.isFinite(num(v)) ? Math.round(num(v)).toLocaleString('vi-VN') : '—');
export const fmtM = (v) => {
  const n = num(v);
  if (!Number.isFinite(v) && typeof v === 'number') return '—';
  const a = Math.abs(n);
  if (a >= 1e9) return (n / 1e9).toLocaleString('vi-VN', { maximumFractionDigits: 2 }) + ' tỷ';
  if (a >= 1e6) return (n / 1e6).toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + ' tr';
  if (a >= 1e3) return (n / 1e3).toLocaleString('vi-VN', { maximumFractionDigits: 0 }) + 'k';
  return Math.round(n).toLocaleString('vi-VN');
};
export const pct = (v, d = 1) => (Number.isFinite(num(v)) ? (num(v) * 100).toLocaleString('vi-VN', { maximumFractionDigits: d }) + '%' : '—');
