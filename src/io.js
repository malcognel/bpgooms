import * as XLSX from 'xlsx';
import { compute, monthLabels, num, mixStats, capexTotals, alerts } from './engine.js';
import { uid, emptyState, BMC_KEYS } from './demo.js';

const CAT = ['Phễu', 'Chủ lực', 'Upsell'];
const CAPEX_TYPES = { dep: 'Khấu hao', deposit: 'Cọc (hoàn lại)', inventory: 'Tồn kho đầu', expense: 'Chi phí 1 lần' };
const capexTypeFrom = (v) => {
  const s = String(v || '').toLowerCase();
  if (s.includes('cọc') || s.includes('coc') || s === 'deposit') return 'deposit';
  if (s.includes('tồn') || s.includes('ton') || s === 'inventory') return 'inventory';
  if (s.includes('1 lần') || s.includes('expense')) return 'expense';
  return 'dep';
};
const M = Array.from({ length: 12 }, (_, i) => 'T' + (i + 1));
const CAL = Array.from({ length: 12 }, (_, i) => 'Thang' + (i + 1));
const SETTINGS_KEYS = [
  ['capital', 'Tổng vốn chủ sở hữu (VNĐ)'], ['minCash', 'Ngưỡng tiền mặt tối thiểu (VNĐ)'], ['depMonths', 'Số tháng khấu hao'],
  ['setupRentMonths', 'Số tháng thuê trả trước khai trương (T0)'], ['openDays', 'Số ngày mở cửa/tháng'],
  ['revTaxPct', 'Thuế trên doanh thu (hộ KD, %)'], ['citPct', 'Thuế TNDN (%)'], ['taxMode', 'Cách tính thuế (revenue/profit)'],
  ['adsPct', 'Quảng cáo trả phí (% DT)'], ['cardFeePct', 'Phí thanh toán thẻ/ví (% DT)'], ['contingencyPct', 'Dự phòng phát sinh CAPEX (%)'],
  ['loanAmount', 'Khoản vay, nằm trong capital (VNĐ)'], ['loanRate', 'Lãi suất vay/năm (%)'], ['loanStart', 'Tháng bắt đầu trả gốc'], ['loanMonths', 'Số kỳ trả gốc (1 = trả 1 lần)'],
  ['targetBE', 'Mục tiêu tháng hòa vốn'], ['targetPayback', 'Mục tiêu hoàn vốn (tháng)'],
];

const aoa = (header, rows) => XLSX.utils.aoa_to_sheet([header, ...rows]);
const setCols = (ws, widths) => { ws['!cols'] = widths.map((w) => ({ wch: w })); return ws; };

export function templateWorkbook(state) {
  const wb = XLSX.utils.book_new();
  const guide = [
    ['HƯỚNG DẪN NHẬP LIỆU – Business Plan Studio'],
    ['1. Giữ nguyên tên sheet và dòng tiêu đề. Chỉ điền từ dòng 2.'],
    ['2. Tiền tệ nhập số nguyên VNĐ (vd 450000). Phần trăm nhập số thập phân (vd 0.28 = 28%).'],
    ['3. Sheet SanPham: T1..T12 = số đơn vị bán dự kiến mỗi tháng (kịch bản Khả thi). ThuSauThang = 0 (thu ngay) hoặc 1 (thu tháng sau). TinhAOV = 1/0.'],
    ['3b. Sheet NhanSu: lương/người = max(LuongCoBan, PhanTramDT × doanh thu tháng), không vượt TranLuong (0 = không trần).'],
    ['4. PhanLoai: Phễu / Chủ lực / Upsell. LoaiCapex: Khấu hao / Cọc / Tồn kho / Chi phí 1 lần.'],
    ['3c. Sheet MuaVu: hệ số mùa vụ theo tháng dương lịch (1 = bình thường, 1.2 = cao hơn 20%). Cột MuaVu ở SanPham ghi tên nhóm.'],
    ['4b. Sheet BoSung: khoản thu/chi tự thêm theo kinh nghiệm. Loai = Thu hoặc Chi; T1..T12 = số tiền mỗi tháng.'],
    ['5. Sheet nào không có sẽ giữ nguyên dữ liệu hiện tại trong app. File CSV được đọc như sheet SanPham.'],
  ];
  XLSX.utils.book_append_sheet(wb, setCols(XLSX.utils.aoa_to_sheet(guide), [110]), 'HuongDan');
  const ps = state?.products?.length ? state.products : [];
  XLSX.utils.book_append_sheet(wb, setCols(aoa(['TenSanPham', 'PhanLoai', 'DonVi', 'GiaBan', 'GiaVonDonVi', 'PhiDonVi', 'PhiPhanTram', 'ThuSauThang', 'TinhAOV', 'MuaVu', ...M],
    ps.map((p) => [p.name, p.cat, p.unit, num(p.price), num(p.cogs), num(p.feeUnit), num(p.feePct), num(p.lag), p.inAov === false ? 0 : 1, (state.seasons || []).find((g) => g.id === p.season)?.name || '', ...M.map((_, i) => num(p.vol?.[i]))])), [36, 10, 10, 12, 12, 10, 10, 10, 8, 24]), 'SanPham');
  XLSX.utils.book_append_sheet(wb, setCols(aoa(['NhomMuaVu', ...CAL], (state?.seasons || []).map((g) => [g.name, ...CAL.map((_, i) => num(g.vals?.[i] ?? 1))])), [34]), 'MuaVu');
  XLSX.utils.book_append_sheet(wb, setCols(aoa(['HangMuc', 'SoTien', 'LoaiCapex'], (state?.capex || []).map((c) => [c.name, num(c.amount), CAPEX_TYPES[c.type] || 'Khấu hao'])), [44, 14, 16]), 'CAPEX');
  XLSX.utils.book_append_sheet(wb, setCols(aoa(['ChucDanh', 'SoLuong', 'LuongCoBan', 'PhanTramDT', 'TranLuong', 'PhuCapBHXH', 'ThangBatDau'], (state?.hr || []).map((h) => [h.title, num(h.qty), num(h.base), num(h.pctRev), num(h.cap), num(h.allow), num(h.start)])), [44, 10, 14, 12, 14, 14, 12]), 'NhanSu');
  XLSX.utils.book_append_sheet(wb, setCols(aoa(['HangMuc', 'SoTienThang', 'Nhom'], (state?.opex || []).map((o) => [o.name, num(o.amount), o.group])), [44, 14, 14]), 'DinhPhi');
  const ex = state?.extraLines || [];
  XLSX.utils.book_append_sheet(wb, setCols(aoa(['HangMuc', 'Loai', ...M], ex.map((x) => [x.name, x.kind === 'income' ? 'Thu' : 'Chi', ...M.map((_, i) => num(x.vals?.[i]))])), [36, 8]), 'BoSung');
  XLSX.utils.book_append_sheet(wb, setCols(aoa(['ThongSo', 'GiaTri', 'MoTa'], [['tenDuAn', state?.meta?.name ?? '', 'Tên dự án'], ['openMonth', state?.meta?.openMonth ?? '', 'Tháng khai trương (MM/YYYY), dùng cho mùa vụ'], ...SETTINGS_KEYS.map(([k, d]) => [k, state?.settings?.[k] ?? '', d])]), [18, 16, 44]), 'ThietLap');
  return wb;
}

const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9]/g, '');
const pick = (row, ...names) => {
  const keys = Object.keys(row);
  for (const n of names) { const k = keys.find((x) => norm(x) === norm(n)); if (k !== undefined) return row[k]; }
  return undefined;
};
const catFrom = (v) => CAT.find((c) => norm(c) === norm(v)) || (norm(v).includes('upsell') ? 'Upsell' : norm(v).includes('pheu') ? 'Phễu' : 'Chủ lực');

function readProducts(rows, seasons = []) {
  return rows.filter((r) => pick(r, 'TenSanPham', 'Ten', 'Name')).map((r) => ({
    id: uid(), name: String(pick(r, 'TenSanPham', 'Ten', 'Name')), cat: catFrom(pick(r, 'PhanLoai')), unit: String(pick(r, 'DonVi') ?? 'đơn'),
    price: num(pick(r, 'GiaBan', 'Price')), cogs: num(pick(r, 'GiaVonDonVi', 'GiaVon', 'COGS')), feeUnit: num(pick(r, 'PhiDonVi')),
    feePct: num(pick(r, 'PhiPhanTram')), lag: num(pick(r, 'ThuSauThang')) ? 1 : 0, inAov: String(pick(r, 'TinhAOV') ?? '1').trim() !== '0', season: seasons.find((g) => norm(g.name) === norm(pick(r, 'MuaVu') || ''))?.id || '', vol: M.map((m) => num(pick(r, m))),
  }));
}

export function importWorkbook(buf, state) {
  const wb = XLSX.read(buf, { type: 'array' });
  const next = structuredClone(state);
  const done = [];
  const sheet = (name) => { const n = wb.SheetNames.find((x) => norm(x) === norm(name)); return n ? XLSX.utils.sheet_to_json(wb.Sheets[n], { defval: '' }) : null; };
  const mv = sheet('MuaVu');
  if (mv) { next.seasons = mv.filter((r) => pick(r, 'NhomMuaVu')).map((r, k) => ({ id: 'ss-' + k + '-' + uid(), name: String(pick(r, 'NhomMuaVu')), vals: CAL.map((c) => { const v = pick(r, c); return v === '' || v === undefined ? 1 : num(v); }) })); done.push(`${next.seasons.length} nhóm mùa vụ`); }
  let prod = sheet('SanPham');
  if (!prod && wb.SheetNames.length === 1) prod = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' });
  if (prod) { const p = readProducts(prod, next.seasons || []); if (p.length) { next.products = p; done.push(`${p.length} sản phẩm`); } }
  const cap = sheet('CAPEX');
  if (cap) { next.capex = cap.filter((r) => pick(r, 'HangMuc')).map((r) => ({ id: uid(), name: String(pick(r, 'HangMuc')), amount: num(pick(r, 'SoTien')), type: capexTypeFrom(pick(r, 'LoaiCapex')) })); done.push(`${next.capex.length} hạng mục CAPEX`); }
  const hr = sheet('NhanSu');
  if (hr) { next.hr = hr.filter((r) => pick(r, 'ChucDanh')).map((r) => ({ id: uid(), title: String(pick(r, 'ChucDanh')), qty: num(pick(r, 'SoLuong')), base: num(pick(r, 'LuongCoBan')), pctRev: num(pick(r, 'PhanTramDT')), cap: num(pick(r, 'TranLuong')), allow: num(pick(r, 'PhuCapBHXH', 'PhuCap')), start: num(pick(r, 'ThangBatDau')) || 1 })); done.push(`${next.hr.length} vị trí nhân sự`); }
  const op = sheet('DinhPhi');
  if (op) { next.opex = op.filter((r) => pick(r, 'HangMuc')).map((r) => ({ id: uid(), name: String(pick(r, 'HangMuc')), amount: num(pick(r, 'SoTienThang', 'SoTien')), group: String(pick(r, 'Nhom') || 'Khác') })); done.push(`${next.opex.length} định phí`); }
  const bs = sheet('BoSung');
  if (bs) { next.extraLines = bs.filter((r) => pick(r, 'HangMuc')).map((r) => ({ id: uid(), name: String(pick(r, 'HangMuc')), kind: /thu|income/i.test(String(pick(r, 'Loai'))) ? 'income' : 'expense', vals: M.map((m) => num(pick(r, m))) })); done.push(`${next.extraLines.length} dòng bổ sung`); }
  const st = sheet('ThietLap');
  if (st) {
    let n = 0;
    st.forEach((r) => { const k0 = String(pick(r, 'ThongSo') || '').trim(); const v0 = pick(r, 'GiaTri'); if (k0 === 'openMonth' && v0) { next.meta.openMonth = String(v0).trim(); n++; } if (k0 === 'tenDuAn' && v0) { next.meta.name = String(v0); n++; } });
    st.forEach((r) => { const k = String(pick(r, 'ThongSo') || '').trim(); if (SETTINGS_KEYS.some(([x]) => x === k)) { const v = pick(r, 'GiaTri'); next.settings[k] = k === 'taxMode' ? (String(v) === 'profit' ? 'profit' : 'revenue') : num(v); n++; } });
    if (n) done.push(`${n} thông số thiết lập`);
  }
  if (!done.length) throw new Error('Không tìm thấy sheet hợp lệ (SanPham, CAPEX, NhanSu, DinhPhi, BoSung, ThietLap). Hãy dùng file Excel mẫu.');
  return { next, done };
}

export function validateJSON(obj) {
  if (!obj || typeof obj !== 'object' || !Array.isArray(obj.products) || !obj.settings) throw new Error('File JSON không đúng định dạng dự án.');
  const base = emptyState();
  const s = { ...base, ...obj, meta: { ...base.meta, ...obj.meta }, settings: { ...base.settings, ...obj.settings } };
  ['products', 'seasons', 'capex', 'hr', 'opex', 'extraLines', 'competitors', 'tasks', 'risks'].forEach((k) => { s[k] = Array.isArray(s[k]) ? s[k].map((x) => ({ id: x.id || uid(), ...x })) : []; });
  s.bmc = { ...base.bmc }; BMC_KEYS.forEach(([k]) => { s.bmc[k] = Array.isArray(obj.bmc?.[k]) ? obj.bmc[k].map(String) : []; });
  s.owners = Array.isArray(obj.owners) && obj.owners.length ? obj.owners.map(String) : base.owners;
  return s;
}

export function exportWorkbook(state) {
  const r = compute(state), mx = mixStats(state), cx = capexTotals(state);
  const labels = monthLabels(state.meta.openMonth);
  const wb = XLSX.utils.book_new();
  const R = (v) => Math.round(num(v));
  const sumRows = [
    ['BUSINESS PLAN – ' + state.meta.name], [],
    ['Chỉ tiêu', 'Giá trị'],
    ['Kịch bản', { low: 'Thận trọng (70%)', base: 'Khả thi (100%)', high: 'Lạc quan (130%)' }[state.settings.scenario]],
    ['Tổng vốn chủ sở hữu', R(state.settings.capital)], ['Tổng vốn đầu tư ban đầu (CAPEX + dự phòng)', R(cx.total)],
    ['Doanh thu năm 1', R(r.year.rev)], ['Lãi gộp năm 1', R(r.year.gross)], ['EBITDA năm 1', R(r.year.ebitda)],
    ['Lợi nhuận ròng năm 1', R(r.year.net)], ['Biên lợi nhuận ròng', r.netMargin], ['Giá vốn % DT', r.cogsPct],
    ['Tháng EBITDA dương đầu tiên', r.beMonth ? 'T' + r.beMonth : 'Chưa'], ['Tháng hoàn vốn', r.paybackMonth ? 'T' + r.paybackMonth : 'Sau T12'],
    ['Tiền mặt thấp nhất', R(r.minCash)], ['Tháng chạm đáy', r.minIdx === 0 ? 'T0' : 'T' + r.minIdx],
    ['Doanh thu hòa vốn/tháng', R(r.beRevenue)], ['Lượt khách quy đổi hòa vốn/ngày', Math.ceil(r.beOrdersDay)], ['Nguồn dữ liệu mẫu', 'GOOMS v3 (Excel v3, 07/12/2026)'], [],
    ['CẢNH BÁO CFO'], ...alerts(state, r).map((a) => [a.t, a.d]),
  ];
  XLSX.utils.book_append_sheet(wb, setCols(XLSX.utils.aoa_to_sheet(sumRows), [44, 60]), 'TongQuan');
  XLSX.utils.book_append_sheet(wb, setCols(XLSX.utils.aoa_to_sheet([
    ['Thông tin', 'Nội dung'], ['Tên dự án', state.meta.name], ['Ngành hàng', state.meta.industry], ['USP', state.meta.usp], ['Khách hàng mục tiêu', state.meta.icp], ['Địa điểm', state.meta.location], ['Tháng khai trương (T1)', state.meta.openMonth], [],
    ['BUSINESS MODEL CANVAS'], ...BMC_KEYS.map(([k, l]) => [l, (state.bmc[k] || []).join(' • ')]),
  ]), [26, 100]), 'ChienLuoc');
  XLSX.utils.book_append_sheet(wb, setCols(aoa(['Đối thủ', 'Loại', 'Vị trí', 'Cách sản xuất', 'Giá workshop', 'Giá sản phẩm', 'Kênh', 'Điểm mạnh', 'Điểm yếu/Lỗ hổng', 'Giá dễ mua', 'Thủ công', 'Thẩm mỹ', 'Trải nghiệm', 'Nổi tiếng', 'Vị trí & kênh', 'Tổng /30', 'Bằng chứng', 'Mức đe dọa', 'Kết luận: GOOMS làm gì', 'Nguồn', 'Đã kiểm'],
    state.competitors.map((c) => { const sc = c.scores || {}; const ks = ['price', 'craft', 'design', 'experience', 'brand', 'access']; return [c.name, c.type || '', c.location || '', c.production || '', c.workshopPrice || '', c.price, c.channel, c.strength, c.weakness, ...ks.map((k) => sc[k] || ''), ks.reduce((t, k) => t + num(sc[k]), 0) || '', c.evidence || '', c.threat || '', c.counter || '', c.source || '', c.verified ? 'Có' : '']; })), [26, 16, 22, 22, 18, 24, 26, 36, 36, 8, 8, 8, 8, 8, 8, 8, 36, 12, 40, 24, 8]), 'DoiThu');
  const tpl = templateWorkbook(state);
  ['SanPham', 'MuaVu', 'CAPEX', 'NhanSu', 'DinhPhi', 'BoSung', 'ThietLap'].forEach((n) => XLSX.utils.book_append_sheet(wb, tpl.Sheets[n], n));
  XLSX.utils.book_append_sheet(wb, setCols(aoa(['Sản phẩm', 'Phân loại', 'Giá bán', 'Giá vốn', 'Phí', 'Lãi gộp/đv', 'Biên gộp %', 'SL năm', 'Tỷ trọng DT'],
    mx.rows.map((x) => [x.p.name, x.p.cat, R(x.price), R(x.cogs), R(x.fee), R(x.gm), x.gmPct, R(x.vol), x.shareRev]).concat([[], ['AOV (DT/đơn vị bán)', '', R(mx.aov)], ['Biên gộp bình quân gia quyền', '', mx.gmPct]])), [40, 10, 12, 12, 10, 12, 10, 10, 10]), 'UnitEconomics');
  const L = (name, k) => [name, ...r.months.map((m) => R(m[k])), R(r.year[k])];
  const pl = [['Chỉ tiêu (VNĐ)', ...labels, 'Cả năm'],
    L('Số lượng đơn/đơn vị bán', 'orders'), L('Doanh thu thuần', 'rev'), L('Giá vốn (COGS)', 'cogs'), L('Lãi gộp', 'gross'),
    L('Phí bán hàng (sàn, cổng TT, ship, OTA)', 'fees'), L('Quảng cáo trả phí', 'ads'), L('Thuế trên doanh thu (hộ KD)', 'revTax'),
    L('Thu nhập khác (nhập tay)', 'extraIn'), L('Chi phí nhân sự', 'payroll'), L('Định phí khác (gồm KOC)', 'otherFixed'), L('EBITDA', 'ebitda'), L('Khấu hao', 'dep'), L('Lãi vay', 'interest'),
    L('Lợi nhuận trước thuế TNDN', 'ebt'), L('Thuế TNDN', 'cit'), L('Lợi nhuận ròng', 'net')];
  XLSX.utils.book_append_sheet(wb, setCols(XLSX.utils.aoa_to_sheet(pl), [38, ...labels.map(() => 14), 16]), 'PL_12T');
  const cf = [['Dòng tiền (VNĐ)', 'T0', ...labels, 'Cả năm'],
    ['Góp vốn (tự có + vay)', R(state.settings.capital), ...labels.map(() => 0), R(state.settings.capital)],
    ['Chi đầu tư ban đầu + cọc + tồn kho + dự phòng', -R(cx.total), ...labels.map(() => 0), -R(cx.total)],
    ['Thuê mặt bằng tháng setup', -R(cx.setupRent), ...labels.map(() => 0), -R(cx.setupRent)],
    ['Thu tiền khách hàng', 0, ...r.months.map((m) => R(m.receipts)), R(r.year.receipts)],
    ['Chi vận hành (COGS, phí, thuế, lương, định phí)', 0, ...r.months.map((m) => -R(m.outflow - m.interest - m.principal)), -R(r.year.outflow - r.year.interest - r.year.principal)],
    ['Trả lãi vay', 0, ...r.months.map((m) => -R(m.interest)), -R(r.year.interest)],
    ['Trả gốc vay', 0, ...r.months.map((m) => -R(m.principal)), -R(r.year.principal)],
    ['Dòng tiền thuần', R(r.cash0), ...r.months.map((m) => R(m.netCash)), R(r.cash0 + r.year.netCash)],
    ['Số dư tiền mặt cuối kỳ', R(r.cash0), ...r.months.map((m) => R(m.cash)), ''],
    ['Dư nợ vay cuối kỳ', R(r.loan), ...r.months.map((m) => R(m.debtEnd)), ''],
  ];
  XLSX.utils.book_append_sheet(wb, setCols(XLSX.utils.aoa_to_sheet(cf), [44, 14, ...labels.map(() => 14), 16]), 'DongTien_12T');
  XLSX.utils.book_append_sheet(wb, setCols(XLSX.utils.aoa_to_sheet([
    ['Phân tích hòa vốn', 'Giá trị'], ['Tỷ lệ đóng góp (sau COGS, phí, thuế DT, ads)', r.contribRatio],
    ['Định phí + lương + khấu hao bình quân/tháng', R(r.fixedMonthly)], ['Doanh thu hòa vốn/tháng', R(r.beRevenue)],
    ['AOV bình quân/khách trả tiền', R(r.aov)], ['Lượt khách quy đổi hòa vốn/tháng', Math.ceil(r.beOrdersMonth)], ['Lượt khách quy đổi hòa vốn/ngày', Math.ceil(r.beOrdersDay)],
  ]), [48, 18]), 'HoaVon');
  XLSX.utils.book_append_sheet(wb, setCols(aoa(['Giai đoạn', 'Việc', 'Phụ trách', 'Hoàn thành'], state.tasks.map((t) => [['', 'Tuần 1–4', 'Tuần 5–8', 'Tuần 9–12'][t.phase] || '', t.title, t.owner, t.done ? 'x' : ''])), [12, 60, 16, 10]), 'LoTrinh90Ngay');
  XLSX.utils.book_append_sheet(wb, setCols(aoa(['Rủi ro', 'Mức độ', 'Dấu hiệu sớm', 'Phương án'], state.risks.map((x) => [x.risk, x.impact, x.signal, x.action])), [40, 12, 40, 50]), 'RuiRo');
  return XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
}

export function workbookBytes(wb) { return XLSX.write(wb, { bookType: 'xlsx', type: 'array' }); }
export { CAPEX_TYPES };
