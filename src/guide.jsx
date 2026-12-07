import React, { useEffect } from 'react';
import { ChevronLeft, ChevronRight, X, GraduationCap } from 'lucide-react';
import { fmtM, pct } from './engine.js';

// Hướng dẫn từng bước cho người không chuyên tài chính. Mỗi bước: mở tab, cuộn tới bảng, giải thích bằng lời thường.
export const guideSteps = (r, s) => {
  const fixed = r.fixedMonthly - r.depMonthly;
  const T = (i) => `T${i}`;
  return [
    { tab: 'tong-quan', at: '.kpi-grid', title: 'Bắt đầu: 4 con số quan trọng nhất',
      body: [`Vốn đầu tư ${fmtM(r.cx.total)}: tiền bỏ ra trước ngày mở cửa (sửa sang, máy móc, cọc nhà).`,
        `Doanh thu năm 1 ${fmtM(r.year.rev)}: tổng tiền khách trả trong 12 tháng.`,
        `Lợi nhuận ròng ${fmtM(r.year.net)}: tiền thật sự còn lại sau mọi chi phí và lãi vay.`,
        `Hòa vốn ${r.beMonth ? 'tháng ' + r.beMonth : 'chưa đạt'}: tháng đầu tiên thu đủ bù chi.`] },
    { tab: 'tong-quan', at: 'Cảnh báo CFO', title: 'Đọc cảnh báo',
      body: ['App tự soát kế hoạch như một kế toán trưởng.', 'Đỏ: phải xử lý trước khi xuống tiền.', 'Vàng: chấp nhận được nhưng cần theo dõi.', 'Xanh: ổn.'] },
    { tab: 'tong-quan', at: 'Dòng tiền tích lũy', title: 'Biểu đồ quan trọng nhất: tiền trong két',
      body: ['Đường này là số tiền mặt bạn còn cuối mỗi tháng.', 'Chạm dưới 0 nghĩa là hết tiền, dù trên giấy vẫn lãi.',
        `Hiện tại tiền thấp nhất là ${fmtM(r.minCash)} ở ${r.minIdx ? T(r.minIdx) : 'T0'}${r.minIdx && r.months[r.minIdx - 1]?.principal > 0 ? ' (do tháng này trả gốc vay)' : ''}. Vạch cam là mức an toàn tối thiểu ${fmtM(s.minCash)}.`] },
    { tab: 'san-pham', at: 'Danh mục sản phẩm', title: 'Bạn bán gì, mỗi món lời bao nhiêu',
      body: ['Mỗi dòng là một thứ bạn bán. Chỉ cần nhìn 3 cột: Giá bán, Giá vốn (đất, men, nung, nguyên liệu ly cafe), Biên gộp (% còn lại).',
        'Đồ thủ công nên giữ biên gộp từ 60% trở lên.', 'Thêm món mới: bấm "Thêm SKU". Bấm vào ô để sửa số.'] },
    { tab: 'san-pham', at: 'Sản lượng kế hoạch', title: 'Mỗi tháng bán được bao nhiêu',
      body: ['Đây là phần dễ đoán sai nhất của mọi kế hoạch.', 'Mỗi ô là số lượng bán dự kiến trong tháng đó (khách workshop, món gốm, ly cafe…).',
        'Sửa theo cảm nhận thực tế của bạn. Mọi bảng khác tự tính lại ngay.'] },
    { tab: 'von-nhan-su', at: 'Bảng 1', title: 'Tiền chi một lần trước khi mở',
      body: [`Tổng ${fmtM(r.cx.total)}, đã gồm ${pct(s.contingencyPct, 0)} dự phòng phát sinh.`, 'Cọc nhà và hàng tồn đầu kỳ là tiền "nằm đó", không phải chi phí mất đi.', 'Thiếu hạng mục nào thì bấm "Thêm hạng mục".'] },
    { tab: 'von-nhan-su', at: 'Bảng 2', title: 'Lương mỗi tháng',
      body: ['Mỗi dòng là một vị trí: số người, lương cơ bản, phụ cấp, tháng bắt đầu làm.', 'Lương founder tăng theo doanh thu nhưng có sàn và trần.', `Quỹ lương năm 1: ${fmtM(r.year.payroll)} (${pct(r.payrollPct)} doanh thu). Trên 25% là nặng.`] },
    { tab: 'von-nhan-su', at: 'Bảng 3', title: 'Chi phí cố định: phải trả dù không bán được gì',
      body: [`Thuê nhà, điện nước, phần mềm, kế toán… Cộng cả lương, mỗi tháng khoảng ${fmtM(fixed)}.`, 'Đây là con số bạn phải "kiếm lại" trước khi có lãi.'] },
    { tab: 'tai-chinh', at: 'Bộ điều khiển kịch bản', title: 'Thử nếu bán kém hơn dự tính',
      body: ['Bấm "Thận trọng": giả sử chỉ bán được 70% kế hoạch.', 'Nhìn ô Hòa vốn ở trên cùng và biểu đồ tiền ở Tổng quan. Nếu vẫn chưa âm tiền thì kế hoạch đủ an toàn.', 'Xem xong bấm lại "Khả thi".'] },
    { tab: 'tai-chinh', at: 'Báo cáo kết quả kinh doanh', title: 'Bảng lãi lỗ 12 tháng',
      body: ['Không cần đọc hết. Chỉ nhìn 3 dòng:', '1) Doanh thu thuần: tiền bán được.', '2) EBITDA: lãi từ việc kinh doanh, chưa trừ khấu hao và lãi vay.', '3) Số dư tiền mặt cuối tháng: tiền còn trong két.', 'Số trong ngoặc hoặc màu đỏ là số âm.'] },
    { tab: 'tai-chinh', at: 'Dòng thu/chi bổ sung', title: 'Thêm khoản theo kinh nghiệm của bạn',
      body: ['Bạn biết khoản nào mà bảng chưa có (sửa máy, quà Tết nhân viên, cho thuê không gian…)? Bấm "Thêm dòng".', 'Chọn Thu hoặc Chi, gõ số tiền vào tháng phát sinh. Lãi lỗ và dòng tiền đổi theo ngay.'] },
    { tab: 'lo-trinh', at: 'Checklist triển khai', title: 'Việc cần làm và rủi ro',
      body: ['Checklist: việc cần làm trước khai trương, tick khi xong.', 'Ma trận rủi ro bên dưới: mỗi rủi ro có "tín hiệu" để nhận biết sớm và "cách xử lý" làm ngay khi thấy tín hiệu.'] },
    { tab: 'tong-quan', at: null, title: 'Lưu và mang đi',
      body: ['App tự lưu trên trình duyệt này.', 'Bấm "JSON" để giữ một bản sao trong máy. Đổi máy thì bấm "Import" chọn file đó.', 'Bấm "Excel" để có file gửi kế toán, "In / PDF" để có bản in.', 'Mở lại hướng dẫn này bất cứ lúc nào bằng nút "Hướng dẫn".'] },
  ];
};

export function Guide({ step, setStep, steps, go }) {
  const st = steps[step];
  useEffect(() => {
    if (!st) return undefined;
    go(st.tab);
    let el = null;
    const t = setTimeout(() => {
      if (st.at) {
        el = st.at.startsWith('.') ? document.querySelector(st.at)
          : [...document.querySelectorAll('h3')].find((h) => h.textContent.includes(st.at))?.closest('section');
      }
      if (el) { el.classList.add('guide-hl'); el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } else window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 250);
    return () => { clearTimeout(t); document.querySelectorAll('.guide-hl').forEach((x) => x.classList.remove('guide-hl')); };
  }, [step]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!st) return null;
  const last = step === steps.length - 1;
  return (
    <div role="dialog" aria-label="Hướng dẫn sử dụng" className="no-print fixed z-50 bottom-4 right-4 left-4 sm:left-auto sm:w-[400px] rounded-2xl border border-indigo-200 bg-white shadow-2xl">
      <div className="flex items-center justify-between gap-2 px-5 pt-4">
        <div className="flex items-center gap-2 text-xs font-medium text-indigo-600"><GraduationCap size={15} />Hướng dẫn · Bước {step + 1}/{steps.length}</div>
        <button type="button" aria-label="Đóng hướng dẫn" onClick={() => setStep(null)} className="h-7 w-7 inline-flex items-center justify-center rounded-md text-slate-400 hover:bg-slate-100"><X size={16} /></button>
      </div>
      <div className="mx-5 mt-2 h-1 rounded-full bg-slate-100"><div className="h-1 rounded-full bg-indigo-500 transition-all" style={{ width: `${((step + 1) / steps.length) * 100}%` }} /></div>
      <div className="px-5 pt-3 pb-2">
        <h4 className="text-[15px] font-semibold text-slate-900">{st.title}</h4>
        <ul className="mt-2 space-y-1.5 text-[13px] leading-relaxed text-slate-700">{st.body.map((b, i) => <li key={i}>{b}</li>)}</ul>
      </div>
      <div className="flex items-center justify-between gap-2 px-5 pb-4 pt-2">
        <button type="button" disabled={step === 0} onClick={() => setStep(step - 1)} className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-100 disabled:opacity-40"><ChevronLeft size={16} />Trước</button>
        <button type="button" onClick={() => setStep(last ? null : step + 1)} className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-indigo-700">{last ? 'Xong' : 'Tiếp'}{!last && <ChevronRight size={16} />}</button>
      </div>
    </div>
  );
}
