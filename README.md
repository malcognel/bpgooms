# BP GOOMS – Business Plan Studio

Web app một trang (React) để lập và theo dõi kế hoạch kinh doanh GOOMS (sub-brand gốm của MALLEABO): giả định tài chính, P&L, dòng tiền 12 tháng, hòa vốn, kịch bản, ma trận đối thủ.

- Bản đang dùng (cập nhật tại chỗ): https://claude.ai/artifact/H7mJm4s27opy6bqMgbcGK2
- Dữ liệu chuẩn: GOOMS v3 FINAL sau phỏng vấn audit + mùa vụ + trả góp vay 24 kỳ (07/12/2026).

## Cấu trúc

| Đường dẫn | Nội dung |
|---|---|
| `src/App.jsx` | Điểm vào, khung app |
| `src/engine.js` | Engine tính P&L, dòng tiền, hòa vốn |
| `src/tabs.jsx`, `src/simple.jsx`, `src/ui.jsx`, `src/guide.jsx` | Các tab, chế độ đơn giản, UI, hướng dẫn |
| `src/io.js` | Import/Export JSON và Excel |
| `src/demo.js` | Bộ số liệu GOOMS chuẩn ("Nạp bản GOOMS chuẩn") |
| `data/GOOMS_sau-audit_import.json` | Dữ liệu đầy đủ nhất để nhập lại |
| `data/GOOMS_sau-audit_import.xlsx` | Bản Excel để xem/sửa rồi nhập lại |
| `build.mjs` | Build ra một file HTML duy nhất |

## Build

Cần Node.js 18+.

```bash
npm i
node build.mjs
```

Kết quả: `dist/index.html` (một file, mở trực tiếp bằng trình duyệt, chạy offline trừ font Inter).

## Nạp dữ liệu

1. Mở app, bấm **Import**, chọn `data/GOOMS_sau-audit_import.json` (hoặc `.xlsx`).
2. Hoặc bấm **Nạp bản GOOMS chuẩn** để về số liệu chuẩn trong `src/demo.js`.
3. Thấy dải vàng thì bấm **Cập nhật số liệu mới**. Trình duyệt giữ bản cũ cho tới khi bấm.

## Lỗi đã biết

- Doanh thu nhập tay (`revOverride`, ví dụ T12 = T10) chỉ đi theo file JSON, không đi theo file Excel.
- Ma trận đối thủ không nhập được từ Excel (chỉ xuất ra).
- Điểm đối thủ là bản nháp từ nguồn công khai; một số giá chưa được kiểm chứng tại cửa hàng.
