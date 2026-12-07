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

## GitHub + web app đăng nhập Google (07/12/2026, 13:20)
- Repo: https://github.com/malcognel/bpgooms (PUBLIC, Lâm chọn giữ public), nhánh `claude/project-thread-ei4ju2`, chưa có `main`.
- Web app: https://malcognel.github.io/bpgooms/ (Pages phục vụ thư mục gốc; `index.html` và `docs/index.html` là bản build).
- Cập nhật web: sửa `src/`, `node build.mjs`, chép `dist/index.html` sang `index.html` và `docs/index.html`, push.
- Đăng nhập: Google Sign-In (Client ID 55934168054-ov48…), chỉ bật trên *.github.io. Artifact và HTML offline không bị chặn.
- Quản trị người dùng: tab "8. Quản trị" (chỉ admin thấy) gọi Apps Script `app/apps-script/Code.gs`, gắn vào Google Sheet "BP GOOMS – Users" (tab Users, Audit). Chủ Sheet = chủ sở hữu, không xóa được. Đã chạy thật lúc 13:20.
- Apps Script URL: https://script.google.com/macros/s/AKfycbzmM67O2UEhjXm3rIq2ZW6zeQ78L9L57Tifa4iISMsDaj0DVia0_typ8T8shOsuhtuZ/exec. Sửa Code.gs thì Deploy > Manage deployments > Edit > New version để giữ link.
- Dự phòng: Gmail của Lâm (dạng hash) trong `ALLOWED_EMAIL_HASHES` vẫn vào được nếu Apps Script lỗi.
- Giới hạn: repo public nên số liệu vẫn đọc được trên GitHub; đăng nhập chỉ chặn người xem thường. Khóa thật: repo private + Cloudflare Pages/Access.
