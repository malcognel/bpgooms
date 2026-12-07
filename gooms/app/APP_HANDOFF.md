# BP GOOMS web app – bàn giao (07/12/2026, 12:33)

## Phiên bản
- Link (giữ nguyên): https://claude.ai/artifact/H7mJm4s27opy6bqMgbcGK2
- Version: 1796621588-b2e4. Tên artifact: "BP GOOMS".
- Dữ liệu chuẩn: DATA_VERSION "GOOMS v3 FINAL sau phỏng vấn audit + mùa vụ + trả góp vay 24 kỳ (07/12/2026, bản 12:18: DT T12 = T10; ma trận 16 đối thủ đã nghiên cứu)".

## File (thư mục `gooms/app/`)
| File | Dùng để |
|---|---|
| Business_Plan_Studio.html | App bản offline, mở bằng trình duyệt |
| GOOMS_sau-audit_import.json | Nhập lại toàn bộ dữ liệu (đầy đủ nhất) |
| GOOMS_sau-audit_import.xlsx | Xem/sửa trong Excel rồi nhập lại |
| bp-studio-source.tgz, src/ | Mã nguồn. Build: `npm i` rồi `node build.mjs` → dist/index.html |
| backup/ | Bản trước wrap-up (HTML + source) để khôi phục |

## Cách nạp dữ liệu
1. Mở app, bấm **Import**, chọn file `.json` (hoặc `.xlsx`).
2. Hoặc bấm **Nạp bản GOOMS chuẩn** để về số liệu chuẩn.
3. Thấy dải vàng thì bấm **Cập nhật số liệu mới**. Trình duyệt giữ bản cũ cho tới khi bấm.

## Số liệu app so với Excel v3 (05:30)
| Chỉ số | Excel | App (không tính nhập tay T12) | App (đang dùng, T12 = T10) |
|---|---|---|---|
| Doanh thu năm | ~1.567,5tr | 1.568,8tr | 1.671,7tr |
| EBITDA | 216,2tr | 216,9tr | 276,1tr |
| Lãi vay | 23,1tr | 23,1tr | 23,1tr |
| Hòa vốn / hoàn vốn | T4 / T10 | T4 / T10 | T4 / T10 |
| Tiền thấp nhất | 96,9tr T6 | 97,4tr T6 | 97,4tr T6 |
- Lệch 0,7tr do Excel làm tròn số khách/sản phẩm theo tháng.
- Lệch lớn ở cột cuối là do Lâm nhập tay doanh thu T12 (02/2028) = T10. Excel chưa có thay đổi này.

## Lỗi đã có từ trước
- Doanh thu nhập tay (revOverride) chỉ đi theo file JSON, không đi theo file Excel.
- Ma trận đối thủ không nhập được từ Excel (chỉ xuất ra).
- Điểm đối thủ là bản nháp từ nguồn công khai. Grade B, MAY, Yên Lam, ĐaKao chưa có giá kiểm chứng; chưa có số follow IG/FB.
- Không ẩn tab hay đổi bố cục mặc định khi chưa hỏi Lâm.

## Việc tiếp theo
- Lâm đi thử Haru Craft, Atelier de Zeynep, Grade B; sửa điểm và tick "Đã kiểm".
- Chốt T12 = T10 có giữ không, rồi đồng bộ sang Excel.
- Đề xuất chưa duyệt: thuê nguyên lò Latacita, PT workshop thứ 2 từ T5.
