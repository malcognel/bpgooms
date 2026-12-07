// Demo data: GOOMS studio (workshop + cafe + shop), Bình Thạnh – base case of GOOMS_Mo_hinh_tai_chinh_v3.xlsx (07/12/2026)
export const DATA_VERSION = 'GOOMS v3 FINAL sau phỏng vấn audit + mùa vụ + trả góp vay 24 kỳ (07/12/2026, bản 12:18: DT T12 = T10; ma trận 16 đối thủ đã nghiên cứu)';
let _id = 0;
export const uid = () => Date.now().toString(36) + (++_id).toString(36) + Math.random().toString(36).slice(2, 6);

const capacity = 18 * 5 * 52 / 12; // 390 pax/tháng
const util = [0.15, 0.2, 0.25, 0.3, 0.35, 0.35, 0.4, 0.45, 0.5, 0.55, 0.45, 0.3];
const xlRound = (x) => Math.sign(x) * Math.round(Math.abs(x) + 1e-9);
const pax = util.map((u) => xlRound(capacity * u));
const made = [30, 40, 50, 55, 60, 60, 65, 70, 80, 80, 80, 40];
const sold = made.map((x) => xlRound(x * 0.85));
const cups = [10, 12, 15, 18, 20, 20, 22, 24, 26, 28, 26, 18].map((x) => x * 30);
const courses = [0, 0, 1, 1, 1, 1, 2, 2, 2, 1, 1, 1];
const events = [0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 1, 0];
const wholesale = [0, 0, 0, 0, 0, 0, 0, 10, 40, 30, 0, 0];

export const BMC_KEYS = [
  ['partners', 'Đối tác chính'], ['activities', 'Hoạt động chính'], ['resources', 'Nguồn lực chính'],
  ['value', 'Giải pháp giá trị'], ['relations', 'Quan hệ khách hàng'], ['channels', 'Kênh'],
  ['segments', 'Phân khúc khách hàng'], ['costs', 'Cơ cấu chi phí'], ['revenue', 'Dòng doanh thu'],
];

export const emptyState = () => ({
  version: 1,
  meta: { name: 'Dự án mới', industry: '', usp: '', icp: '', location: '', openMonth: '' },
  settings: {
    capital: 0, loanAmount: 0, loanRate: 0.1, loanStart: 12, loanMonths: 12, minCash: 0, depMonths: 36, setupRentMonths: 0, openDays: 30,
    taxMode: 'revenue', revTaxPct: 0.045, citPct: 0.2, adsPct: 0.05, cardFeePct: 0,
    scenario: 'base', momGrowth: 0, cogsAdj: 0, contingencyPct: 0.15, targetBE: 3, targetPayback: 12,
  },
  products: [], seasons: [], capex: [], hr: [], opex: [], extraLines: [],
  bmc: Object.fromEntries(BMC_KEYS.map(([k]) => [k, []])),
  competitors: [], tasks: [], risks: [], owners: ['Founder'],
});

const baseState = () => ({
  version: 1,
  meta: {
    name: 'GOOMS Studio – Bình Thạnh',
    industry: 'Gốm thủ công có gu: workshop trải nghiệm + cafe + shop (trung cấp)',
    usp: 'Gốm có gu cho người trẻ thành phố: tối giản, một chút Việt, giá vừa tay. Workshop kể chuyện theo chủ đề; founder là gương mặt thương hiệu.',
    icp: 'Gen Z + Millennials tại TP.HCM, thu nhập ≥ 10tr/tháng, thích workshop và trải nghiệm, xem TikTok/Threads (70% DT; workshop nữ ~70%, sản phẩm ~50/50 giới). Khách du lịch tại TP.HCM (30% DT).',
    location: 'Hẻm Ung Văn Khiêm, Bình Thạnh – ~40 m², thuê 12tr/tháng',
    openMonth: '03/2027',
  },
  settings: {
    capital: 377000000, loanAmount: 300000000, loanRate: 0.1, loanStart: 12, loanMonths: 1, minCash: 40000000, depMonths: 36, setupRentMonths: 1, openDays: 30,
    taxMode: 'revenue', revTaxPct: 0.045, citPct: 0.2, adsPct: 0.05, cardFeePct: 0.005,
    scenario: 'base', momGrowth: 0, cogsAdj: 0, contingencyPct: 0.15, targetBE: 3, targetPayback: 9,
  },
  products: [
    { id: uid(), name: 'Workshop gốm trải nghiệm 3h', cat: 'Phễu', unit: 'pax', price: 450000, cogs: 135000, feeUnit: 0, feePct: 0.04, lag: 0, vol: pax, note: 'NVL+men+nung Latacita ~55k+hộp+ship = 135k; 20% khách qua OTA hoa hồng 20%' },
    { id: uid(), name: 'Sản phẩm độc bản – tại studio', cat: 'Chủ lực', unit: 'sp', price: 420000, cogs: 138000, feeUnit: 0, feePct: 0, lag: 0, vol: sold.map((x) => x * 0.6) },
    { id: uid(), name: 'Sản phẩm độc bản – website/IG/Threads/FB/Zalo', cat: 'Chủ lực', unit: 'sp', price: 420000, cogs: 138000, feeUnit: 20000 / 1.5, feePct: 0.02, lag: 0, vol: sold.map((x) => x * 0.3), note: 'Cổng TT 2% + trợ ship 20k/đơn (1,5 sp/đơn)' },
    { id: uid(), name: 'Sản phẩm độc bản – Etsy (giá 1,5x)', cat: 'Chủ lực', unit: 'sp', price: 630000, cogs: 138000, feeUnit: 0, feePct: 0.15, lag: 0, vol: sold.map((x) => x * 0.1) },
    { id: uid(), name: 'Cafe – đồ uống', cat: 'Phễu', unit: 'ly', price: 55000, cogs: 16500, feeUnit: 0, feePct: 0, lag: 0, vol: cups, inAov: false, note: 'Không tính vào AOV khách trả tiền (như sheet 7_ChiSo_KPI)' },
    { id: uid(), name: 'Khóa bàn xoay cơ bản 8 buổi', cat: 'Upsell', unit: 'học viên', price: 3900000, cogs: 600000, feeUnit: 0, feePct: 0, lag: 0, vol: courses.map((c) => c * 3) },
    { id: uid(), name: 'B2B teambuilding/trường học (25 pax/event)', cat: 'Upsell', unit: 'pax', price: 380000, cogs: 235000, feeUnit: 0, feePct: 0, lag: 1, vol: events.map((e) => e * 25), note: 'NVL 135k/pax + trợ giảng/vận chuyển 2,5tr/event; thu tiền tháng sau' },
    { id: uid(), name: 'Wholesale quà tặng DN (gia công ngoài)', cat: 'Upsell', unit: 'lô 1tr', price: 1000000, cogs: 450000, feeUnit: 0, feePct: 0, lag: 1, vol: wholesale, inAov: false, note: 'Thu tiền tháng sau' },
  ],
  extraLines: [],
  capex: [
    { id: uid(), name: 'Đặt cọc mặt bằng (3 tháng)', amount: 36000000, type: 'deposit' },
    { id: uid(), name: 'Cải tạo nhẹ, điện nước, nội thất, biển hiệu', amount: 40000000, type: 'dep' },
    { id: uid(), name: 'Bàn xoay x3 (hàng VN)', amount: 24000000, type: 'dep' },
    { id: uid(), name: 'Quầy bar + máy pha nhỏ + tủ mát', amount: 18000000, type: 'dep' },
    { id: uid(), name: 'Bàn workshop, kệ, dụng cụ, khuôn', amount: 10000000, type: 'dep' },
    { id: uid(), name: 'Pháp lý (hộ KD, ATTP, PCCC), web, bao bì', amount: 7000000, type: 'dep' },
    { id: uid(), name: 'Hàng tồn kho đầu kỳ (đất, men, NL cafe)', amount: 15000000, type: 'inventory' },
  ],
  hr: [
    { id: uid(), title: 'Hướng dẫn workshop (PT 6h, 25k/h)', qty: 2, base: 4500000, allow: 375000, start: 1 },
    { id: uid(), title: 'Pha chế / bán hàng (PT 6h, 25k/h)', qty: 2, base: 4500000, allow: 375000, start: 1 },
    { id: uid(), title: 'Founder (Lâm) – lương theo DT', qty: 1, base: 10000000, pctRev: 0.08, cap: 15000000, allow: 0, start: 1 },
  ],
  opex: [
    { id: uid(), name: 'Thuê mặt bằng 40 m²', amount: 12000000, group: 'Mặt bằng' },
    { id: uid(), name: 'Điện (2 máy lạnh, máy pha; chưa có lò)', amount: 3500000, group: 'Điện nước' },
    { id: uid(), name: 'Nước, internet', amount: 800000, group: 'Điện nước' },
    { id: uid(), name: 'Phần mềm: POS + Shopify + kế toán', amount: 1300000, group: 'Phần mềm' },
    { id: uid(), name: 'Dịch vụ kế toán/thuế', amount: 1500000, group: 'Khác' },
    { id: uid(), name: 'KOC/booking cố định', amount: 3000000, group: 'Marketing' },
    { id: uid(), name: 'Bảo trì, vật tư tiêu hao, khác', amount: 1500000, group: 'Khác' },
  ],
  bmc: {
    partners: ['Latacita: nung thuê theo thể tích, thuê lò lớn 4,8tr', 'Người thân cho vay 300tr', 'Nhà cung cấp đất, men', 'Klook / KKday', 'KOC lifestyle HCM', 'Công ty, trường học (B2B)'],
    activities: ['Founder làm sản phẩm độc bản', 'Vận hành 18 slot workshop/tuần', 'Sản xuất 4 video/tuần', 'Mở khóa bàn xoay, bán B2B'],
    resources: ['Nhân hiệu founder Lê Ngọc Lâm', 'Studio 40 m² Bình Thạnh', '3 bàn xoay, quầy bar', 'Tay nghề và gu thẩm mỹ'],
    value: ['Gốm có gu, tối giản, một chút Việt', 'Handmade từng chiếc, có món nhỏ 180–250k để bắt đầu', 'Workshop kể chuyện theo chủ đề'],
    relations: ['Cộng đồng theo dõi founder', 'Waitlist + early bird', 'Học viên khóa học quay lại'],
    channels: ['Studio (workshop, cafe, shop)', 'Website Shopify', 'Instagram, Threads, Facebook', 'Google Maps', 'Etsy (quốc tế)'],
    segments: ['Người trẻ HCM 18–45, thu nhập ≥ 10tr', 'Khách du lịch tại HCM', 'Doanh nghiệp, trường học'],
    costs: ['Giá vốn trực tiếp ~32%', 'Định phí 58,5tr/tháng (thuê 12tr, PT 19,9tr, founder 15tr)', 'Nung Latacita: workshop ~55k, sp ~70k', 'Vay 300tr × 10%/năm, trả góp 24 kỳ từ T1 (12,5tr gốc + lãi giảm dần)', 'Ads 5% DT + KOC 3tr'],
    revenue: ['Workshop 450k/pax (~48%)', 'Cafe 55k/ly (~25%)', 'Sản phẩm 3 tầng, bình quân 420k (~17%)', 'Khóa học 3,9tr (~10%)', 'Upside chưa tính: B2B + quà Tết DN'],
  },
  competitors: [
    { id: uid(), name: "amaï", type: "Thương hiệu gốm", location: "83 Xuân Thủy, Thảo Điền + nhiều cửa hàng", production: "Đổ khuôn; dòng Indigo nhuộm tay giới hạn", workshopPrice: "Không có", price: "Bát 50–620k (M 420k); đĩa 120–1.600k; cốc 200k; set quà 80k–2,7tr", channel: "Cửa hàng, web", strength: "Pastel, hình dáng không đều; thương hiệu mạnh nhất (Tripadvisor 4,9/526)", weakness: "Đổ khuôn nên không có tay nghề thủ công; nhân viên Thảo Điền bị chê thiếu kiên nhẫn; không có workshop", scores: {"price": 3, "design": 4, "craft": 2, "brand": 5, "access": 4, "experience": 1}, evidence: "Đã kiểm qua nguồn công khai (web amaï, Tripadvisor). Chưa đọc được số follow IG/FB.", threat: "Trung bình", counter: "Không đấu giá ở món nhỏ (bát S 140k); đấu bằng làm tay và câu chuyện. Giữ 420k cho món M.", source: "đã kiểm (web amaï, Tripadvisor)", verified: true },
    { id: uid(), name: "Grade B", type: "Thương hiệu gốm", location: "58 Lê Lợi Q1; Thảo Điền 14 Trần Ngọc Diện; Đồng Khởi; Hoàn Kiếm", production: "Outlet/lỗi nhẹ + hàng xưởng Việt, gồm amaï giảm giá", workshopPrice: "Không có", price: "Không công bố; ly giảm 50%", channel: "Cửa hàng điểm khách du lịch", strength: "Google 5,0/742, đóng gói đi máy bay, giá outlet", weakness: "Bán amaï giảm giá kéo khách quen xuống; không workshop; không có câu chuyện thủ công riêng", scores: {"price": 4, "design": 3, "craft": 2, "brand": 4, "access": 4, "experience": 1}, evidence: "Đã kiểm đánh giá; chưa xác minh giá. Chưa đọc được số follow IG/FB.", threat: "Cao", counter: "Rủi ro giá lớn nhất. Khảo giá thật; cân nhắc ký gửi GOOMS sau khi ổn định.", source: "đã kiểm đánh giá; chưa xác minh giá", verified: false },
    { id: uid(), name: "MAY Kitchenware", type: "Thương hiệu gốm", location: "Gốc Hà Nội (80 Yên Phụ); trang Sài Gòn; 23-9 Nguyễn Quý Cảnh CHƯA kiểm", production: "Không rõ, có vẻ nhập hàng", workshopPrice: "Không có", price: "Không tìm thấy", channel: "Cửa hàng + cafe, Facebook", strength: "Cửa hàng + cafe chụp ảnh", weakness: "Chưa đủ dữ liệu; không thấy workshop", scores: {"price": 3, "design": 3, "craft": 2, "brand": 3, "access": 2, "experience": 1}, evidence: "Chưa xác minh. Chưa đọc được số follow IG/FB.", threat: "Thấp", counter: "Đi thực địa, chụp 10 món, ghi nguồn hàng.", source: "chưa xác minh", verified: false },
    { id: uid(), name: "Gốm Sài Gòn", type: "Thương hiệu + workshop", location: "26 Lý Tự Trọng, 42 Nguyễn Huệ (Q1); 6C Tú Xương (Q3)", production: "Chọn từ nghệ nhân Bát Tràng, Biên Hòa, Bình Dương", workshopPrice: "Workshop 250–500k; sản phẩm không có giá niêm yết", price: "Workshop 250–500k; sản phẩm không có giá niêm yết", channel: "Cửa hàng, chus.vn, Facebook", strength: "Mộc mạc, team-building, giảng viên tiếng Anh", weakness: "Không phải xưởng riêng, thiết kế đơn giản, ít thương hiệu", scores: {"price": 4, "design": 2, "craft": 3, "brand": 2, "access": 3, "experience": 3}, evidence: "Đã kiểm vị trí; chưa xác minh giá. Chưa đọc được số follow IG/FB.", threat: "Trung bình", counter: "Đối thủ khách du lịch/đoàn, không đấu giá; học cách bán team-building.", source: "đã kiểm vị trí; chưa xác minh giá", verified: false },
    { id: uid(), name: "Gốm Yên Lam", type: "Thương hiệu gốm", location: "Không tìm thấy", production: "Không rõ", workshopPrice: "Không có", price: "Chén 43–146k; đĩa 81–238k; tô 151–378k (v2, chưa kiểm)", channel: "Không rõ", strength: "Giá rẻ", weakness: "Không tìm thấy dấu vết online", scores: {"price": 5, "design": 2, "craft": 2, "brand": 1, "access": 1, "experience": 1}, evidence: "Chưa xác minh. Chưa đọc được số follow IG/FB.", threat: "Thấp", counter: "Chỉ dùng làm mốc giá sàn; xác minh còn hoạt động không.", source: "chưa xác minh", verified: false },
    { id: uid(), name: "ĐaKao Ceramic", type: "Thương hiệu gốm", location: "Chưa có link", production: "Không rõ", workshopPrice: "Không có", price: "Không rõ", channel: "Instagram (chưa xác nhận tài khoản)", strength: "Chưa xác minh", weakness: "Chưa xác minh", scores: {}, evidence: "Chưa có dữ liệu để chấm (không tìm thấy web/giá). Cần đến tận nơi.", threat: "Thấp", counter: "Lâm gửi link IG/FB để chấm điểm.", source: "chưa xác minh", verified: false },
    { id: uid(), name: "Hey Camel Ceramics", type: "Thương hiệu + workshop", location: "331/8A Lê Văn Sỹ, Q3 (Wanderlog ghi tạm đóng)", production: "Thủ công thật từ 2015, bàn xoay đạp chân, lò nhập", workshopPrice: "Workshop 290–550k; khóa 8 buổi 3,45tr; không có giá sản phẩm", price: "Workshop 290–550k; khóa 8 buổi 3,45tr; không có giá sản phẩm", channel: "Instagram, truyền miệng, đặt hàng ở Work Café, PEMA, Collective Memory, Cocobox", strength: "Thủ công thật, bao bì phân hủy, giảng viên kiên nhẫn (Google 4,4/25)", weakness: "Khách chê chủ vội, ly đóng túi giấy mỏng, chờ nung 2–3 tuần, ít mẫu, kênh nhỏ", scores: {"price": 3, "design": 3, "craft": 5, "brand": 3, "access": 2, "experience": 4}, evidence: "Đã kiểm qua nguồn công khai. Chưa đọc được số follow IG/FB.", threat: "Trung bình", counter: "Học tay nghề thật; tránh lỗi đóng gói và chờ nung không báo tin.", source: "X", verified: true },
    { id: uid(), name: "Nắng ceramics", type: "Thương hiệu gốm", location: "Gắn với lò Lái Thiêu (Bình Dương)", production: "Thủ công, vẽ tay, nung củi", workshopPrice: "Không có", price: "Không rõ", channel: "Facebook, Instagram, TikTok, triển lãm", strength: "Gốm Lái Thiêu kể chuyện, đội vẽ Gen Z", weakness: "Chưa có cửa hàng/workshop; giá chưa rõ", scores: {"price": 4, "design": 3, "craft": 5, "brand": 2, "access": 3, "experience": 1}, evidence: "Đã kiểm mô tả; chưa xác minh giá. Chưa đọc được số follow IG/FB.", threat: "Thấp", counter: "GOOMS cần nội dung TikTok/IG đều tay không kém.", source: "đã kiểm mô tả; chưa xác minh giá", verified: false },
    { id: uid(), name: "Haru Craft / Haru Cottage", type: "Studio workshop", location: "15/10 Nguyễn Huy Tưởng, Bình Thạnh (một nguồn thêm 19 Đường O, Q7)", production: "Nặn tay, sản phẩm nhỏ", workshopPrice: "5 ghim 350k; cốc 480k; tự do 580k; 2 sp 900k; trẻ em 580k; lớp tháng 3,6tr", price: "Chủ yếu bán workshop", channel: "Cafe kèm workshop, đặt trước", strength: "Phong cách Hàn tối giản, không khí hẻm yên tĩnh, cafe ngải cứu, bài Saigoneer", weakness: "Không thấy bàn xoay hay đồ bàn ăn, nhóm nhỏ 6–8, ít kênh online", scores: {"price": 3, "design": 4, "craft": 3, "brand": 3, "access": 2, "experience": 4}, evidence: "Đã kiểm qua nguồn công khai. Chưa đọc được số follow IG/FB.", threat: "Cao", counter: "Đối thủ trực tiếp ở Bình Thạnh. Đấu bằng bàn xoay và đồ bàn ăn dùng được.", source: "X", verified: true },
    { id: uid(), name: "Clover Pottery Studio & Cafe", type: "Studio workshop", location: "193 Lê Quang Định, Bình Thạnh", production: "Nặn tay", workshopPrice: "250–450k", price: "Chủ yếu bán workshop", channel: "Cafe + workshop", strength: "Giá mềm, cho người mới", weakness: "Không bàn xoay, ít thông tin thương hiệu", scores: {"price": 4, "design": 2, "craft": 2, "brand": 1, "access": 1, "experience": 3}, evidence: "Đã kiểm qua nguồn công khai (nguồn quảng bá). Chưa đọc được số follow IG/FB.", threat: "Trung bình", counter: "Theo dõi giá, không cần phản ứng.", source: "đã kiểm (nguồn quảng bá)", verified: true },
    { id: uid(), name: "Gốm Quy Chân", type: "Studio workshop", location: "81/12 Huỳnh Mẫn Đạt, Bình Thạnh", production: "Lớp kỹ thuật, open studio", workshopPrice: "202k–3tr tùy lớp", price: "Chủ yếu bán workshop", channel: "Đăng ký trực tiếp", strength: "Lớp kỹ thuật sâu, nhận trẻ dưới 6 tuổi", weakness: "Ít thông tin online, không thấy bán sản phẩm", scores: {"price": 4, "design": 2, "craft": 4, "brand": 2, "access": 1, "experience": 3}, evidence: "Đã kiểm qua nguồn công khai (Vietcetera). Chưa đọc được số follow IG/FB.", threat: "Trung bình", counter: "Đối thủ khóa bàn xoay cùng quận; GOOMS khác bằng gắn sản phẩm và cafe.", source: "đã kiểm (Vietcetera)", verified: true },
    { id: uid(), name: "Atelier de Zeynep", type: "Studio workshop", location: "Nguyễn Bá Huân, Thảo Điền", production: "Nặn tay, bàn xoay, vẽ gốm", workshopPrice: "Nặn tay 450k; bàn xoay 550k; vẽ gốm + đồ uống 420k (2 giờ)", price: "Chủ yếu bán workshop", channel: "Đặt online, cafe kèm", strength: "Nghệ nhân Pháp–Thổ Nhĩ Kỳ, khách ngoại quốc", weakness: "Chưa thấy bán đồ bàn ăn; ít thông tin đánh giá", scores: {"price": 3, "design": 3, "craft": 4, "brand": 2, "access": 2, "experience": 4}, evidence: "Đã kiểm qua nguồn công khai (website). Chưa đọc được số follow IG/FB.", threat: "Cao", counter: "Chuẩn giá bàn xoay 550k tại Thảo Điền. Đặt vé bàn xoay GOOMS 550k.", source: "đã kiểm (website)", verified: true },
    { id: uid(), name: "Ceramic4You", type: "Studio workshop", location: "4 Lê Văn Miên, Thảo Điền", production: "Tự vẽ phôi có sẵn (90+ phôi, 30+ men)", workshopPrice: "Không công bố", price: "Chủ yếu bán workshop", channel: "Instagram, Facebook", strength: "Thân thiện trẻ em, lấy hàng nhanh", weakness: "Không làm gốm từ đất, định vị khác", scores: {"price": 4, "design": 2, "craft": 1, "brand": 2, "access": 2, "experience": 2}, evidence: "Đã kiểm qua nguồn công khai. Chưa đọc được số follow IG/FB.", threat: "Trung bình", counter: "Học cách rút ngắn thời gian lấy hàng.", source: "X", verified: true },
    { id: uid(), name: "Bopbi House", type: "Studio workshop", location: "6C Tú Xương, Q3", production: "Nặn tay và bàn xoay", workshopPrice: "450k/3 giờ gồm nung, men, giao", price: "Chủ yếu bán workshop", channel: "Đặt trước", strength: "Giá trọn gói, có buổi tối cuối tuần", weakness: "Chờ 15–20 ngày", scores: {"price": 4, "design": 2, "craft": 3, "brand": 2, "access": 2, "experience": 3}, evidence: "Đã kiểm qua nguồn công khai (nguồn quảng bá). Chưa đọc được số follow IG/FB.", threat: "Trung bình", counter: "Mốc giá 450k trọn gói là chuẩn thị trường.", source: "đã kiểm (nguồn quảng bá)", verified: true },
    { id: uid(), name: "Meow Pottery Workshop", type: "Studio workshop", location: "100 Trần Quốc Toản, Q3", production: "Cơ bản", workshopPrice: "400k/3 giờ (hoặc 230–350k, nung tính riêng; hai nguồn mâu thuẫn)", price: "Chủ yếu bán workshop", channel: "Đặt trước", strength: "Nhóm nhỏ 4 người", weakness: "Phụ thu 50k quá giờ; nung/men có nguồn tính riêng", scores: {"price": 4, "design": 2, "craft": 3, "brand": 2, "access": 2, "experience": 3}, evidence: "Đã kiểm qua nguồn công khai (nguồn lệch). Chưa đọc được số follow IG/FB.", threat: "Trung bình", counter: "Kiểm lại giá khi đi thực địa.", source: "đã kiểm (nguồn lệch)", verified: true },
    { id: uid(), name: "Hiên Concept", type: "Studio workshop", location: "26 Nguyễn Bá Tòng, Tân Bình", production: "Bàn xoay", workshopPrice: "450k", price: "Chủ yếu bán workshop", channel: "Đặt trước", strength: "Nhiều khung giờ, có tối cuối tuần", weakness: "Ít thông tin đánh giá", scores: {"price": 4, "design": 2, "craft": 3, "brand": 2, "access": 2, "experience": 3}, evidence: "Đã kiểm qua nguồn công khai (nguồn quảng bá). Chưa đọc được số follow IG/FB.", threat: "Trung bình", counter: "Mốc giá 450k bàn xoay.", source: "đã kiểm (nguồn quảng bá)", verified: true },
  ],
  selfScore: { price: 3, craft: 4, design: 4, experience: 4, brand: 1, access: 3 },
  selfEvidence: 'Chưa mở cửa nên “Độ nổi tiếng” = 1. Workshop 450k = đúng mặt bằng nặn tay (400–450k; bàn xoay 550k). Sản phẩm TB 420k. Founder đứng lớp và làm sản phẩm.',
  owners: ['Lâm', 'Kế toán', 'Thầu thi công', 'PT workshop', 'PT cafe'],
  tasks: [
    [1, 'Khảo sát 100 mẫu (cầu workshop, giá 250–600k, kênh)', 'Lâm'],
    [1, 'Khảo ≥ 5 mặt bằng khu Ung Văn Khiêm, kiểm tra điện, nước, PCCC', 'Lâm'],
    [1, 'Khảo giá tại May, amaï, Grade B, ĐaKao, Gốm Sài Gòn', 'Lâm'],
    [1, 'Chốt đối tác nung thuê (giá, đền bù vỡ, lịch lấy hàng)', 'Lâm'],
    [1, 'Ký hợp đồng thuê (cọc 3 tháng 36tr)', 'Lâm'],
    [1, 'Đăng ký hộ kinh doanh đa ngành', 'Kế toán'],
    [1, 'Cam kết ATTP cafe; PCCC; xác nhận thuế suất từng ngành', 'Kế toán'],
    [2, 'Cải tạo, điện nước, nội thất (40tr)', 'Thầu thi công'],
    [2, 'Tuyển 4 part-time (2 workshop biết xoay, 2 cafe)', 'Lâm'],
    [2, 'Làm thử 20 sp, nung thử, tỷ lệ hỏng < 15%', 'Lâm'],
    [2, 'POS + Shopify đặt vé + hóa đơn điện tử', 'Lâm'],
    [1, 'Bán trước 100 vé early bird 390k (điều kiện ký mặt bằng)', 'Lâm'],
    [1, 'Gọi Latacita: nung 1 hay 2 lần, giá thuê nguyên lò, lịch lấy hàng', 'Lâm'],
    [1, 'Thống nhất với người cho vay: trả góp 24 kỳ từ 03/2027, mỗi tháng 12,5tr gốc + lãi', 'Lâm'],
    [3, 'Lắp 3 bàn xoay, quầy bar, bàn workshop', 'Lâm'],
    [3, 'Nhập đất, men, nguyên liệu cafe (tồn kho 15tr)', 'Lâm'],
    [3, 'Đào tạo SOP workshop + pha chế + POS (3 ngày)', 'Lâm'],
    [3, 'Google Maps, Klook/KKday; xin 30 review', 'Lâm'],
    [3, 'Mời 4 KOC + test ads Meta 5tr, đo CPA booking', 'Lâm'],
    [3, 'Soft open 3 ngày cho khách trả trước', 'Lâm'],
    [3, 'Grand opening', 'Lâm'],
  ].map(([phase, title, owner]) => ({ id: uid(), phase, title, owner, done: false })),
  risks: [
    { id: uid(), risk: 'T1–T2 lấp đầy workshop < 15%', impact: 'Cao', signal: 'Booking tuần < 15 pax; waitlist chuyển đổi < 20%', action: 'Bán trước 100 vé early bird; mở bán khóa học ngay T1; tăng KOC' },
    { id: uid(), risk: 'Nung thuê chậm 15–30 ngày, hỏng nung, giới hạn 4kg/thành 1,5cm', impact: 'Cao', signal: 'Khách chưa nhận hàng khi review đã lên; tỷ lệ vỡ > 15%', action: 'Báo lịch từ lúc bán vé; làm thử 20 sp; ký đối tác dự phòng; hoãn mua lò nếu EBITDA lũy kế T6 < 30tr' },
    { id: uid(), risk: 'Doanh thu thấp hơn kế hoạch', impact: 'Cao', signal: 'Lớp 1: DT T3 (05/2027) < 65,7tr. Lớp 2: DT 2 tháng liền < 80% KH. DỪNG: DT T6 (08/2027) < 67,9tr, lỗ EBITDA lũy kế > 100tr hoặc tiền < 60tr', action: 'Lớp 1: cắt ads còn 3%, founder giữ sàn. Lớp 2 (~14tr/tháng): mở 10:00–19:00 (PT −25%), bỏ KOC cố định, ads 2%, bỏ thưởng, tiết kiệm điện/bảo trì. Dừng: thu về workshop + online, trả lại mặt bằng' },
    { id: uid(), risk: 'Chưa có bằng chứng cầu workshop (chưa bán vé nào)', impact: 'Cao', signal: 'Số vé presale trước 31/01/2027', action: 'Bán trước 100 vé 390k trước 31/01/2027: ≥ 100 vé thì mở; 50–99 vé hoãn khai trương 1 tháng; < 50 vé dừng' },
    { id: uid(), risk: 'Giá cao hơn amaï ở món nhỏ', impact: 'Trung bình', signal: 'Món nhỏ bán < 40% số món; sell-through < 60%', action: 'Thang giá 3 tầng 180–250k / 380–480k / 550k+; kể chuyện handmade, không cạnh tranh giá' },
    { id: uid(), risk: 'Cạnh tranh 4+ studio cùng quận', impact: 'Trung bình', signal: 'Giá workshop khu vực giảm; CPA booking > 60k', action: 'Khác biệt bằng chủ đề kể chuyện + nhân hiệu founder; không giảm giá sâu' },
    { id: uid(), risk: 'Người dạy gốm đòi lương 35–50k/h', impact: 'Trung bình', signal: 'Tuyển > 3 tuần không được', action: 'Kịch bản thận trọng đã tính 35k/h (+3,6tr/tháng); 1 PT phải dạy được bàn xoay' },
  ],
});

// Bản sau audit 07/12/2026 = GOOMS_Mo_hinh_tai_chinh_v3.xlsx bản FINAL (04:35): áp các quyết định audit lên bản v3.1
export const demoState = () => {
  const s = baseState();
  s.dataVersion = DATA_VERSION;
  s.settings.revOverride = [null, null, null, null, null, null, null, null, null, null, null, 207765240]; // Lâm 07/12: DT T12 (02/2028) = DT T10 (12/2027)
  s.settings.loanStart = 1; s.settings.loanMonths = 24; // Lâm 07/12: trả góp gốc + lãi hằng tháng; 24 kỳ từ T1 [GĐ số kỳ]
  const pt = (t) => s.hr.find((h) => h.title.includes(t));
  const w = pt('workshop'); w.base = 25500 * 180; w.title = 'Hướng dẫn workshop (PT 6h, 25,5k/h)';
  const c = pt('Pha chế'); c.base = 25500 * 180; c.title = 'Pha chế / bán hàng (PT 6h, 25,5k/h)';
  const f = pt('Founder'); f.base = 15000000; f.cap = 18000000; f.pctRev = 0.08; f.title = 'Founder (Lâm) – sàn 15tr, 8% DT, trần 18tr';
  s.products.forEach((p) => {
    if (/B2B|Wholesale/.test(p.name)) { p.vol = p.vol.map(() => 0); p.note = 'UPSIDE (kịch bản U): chưa có khách, không tính vào bản gốc. ' + (p.note || ''); }
  });
  // Thang giá 3 tầng + set quà (studio + web gộp; phí web chia đều theo tỷ trọng 30/90). Bình quân 420k, giá vốn bình quân 138k = khớp Excel.
  const at = s.products.findIndex((p) => p.name.startsWith('Sản phẩm độc bản'));
  const etsy = s.products.find((p) => p.name.includes('Etsy'));
  etsy.name = 'Sản phẩm – Etsy quốc tế (giá 1,5x, bình quân 630k)';
  s.products = s.products.filter((p) => !p.name.startsWith('Sản phẩm độc bản') && p !== etsy);
  const tier = (name, price, cogs, share, note) => ({ id: uid(), name, cat: 'Chủ lực', unit: 'sp', price, cogs, feeUnit: 20000 / 1.5 / 3, feePct: 0.02 / 3, lag: 0,
    vol: sold.map((x) => +(x * 0.9 * share).toFixed(3)), note: note + ' 2/3 bán tại studio, 1/3 qua web (phí cổng TT + trợ ship đã chia đều).' });
  s.products.splice(at, 0,
    tier('Tầng 1 – món nhỏ: cốc, chén, đĩa S (180–250k)', 220000, 80000, 0.30, 'Đối chuẩn amaï: chén 120–220k, cốc quai 160–240k.'),
    tier('Tầng 2 – món chính: bát, đĩa M (380–480k)', 430000, 140000, 0.45, 'Đối chuẩn amaï: bát M 420k, đĩa tròn M 490k.'),
    tier('Tầng 3 – món lớn: bát/đĩa L, bình (550k+)', 600000, 190000, 0.18, 'amaï đĩa tròn L 590k, Indochine 660–880k.'),
    tier('Set quà tặng (700–800k)', 750000, 240000, 0.07, 'Set 2–3 món + hộp quà.'),
    etsy);
  // Hệ số mùa vụ theo tháng dương lịch (T1..T12 của lịch), bình quân năm = 100% nên tổng năm gần như giữ nguyên, chỉ dời doanh thu giữa các tháng.
  s.seasons = [
    { id: 'ss-ws', name: 'Workshop (trải nghiệm)', vals: [0.98, 0.98, 1.07, 1.02, 0.93, 1.02, 1.02, 0.88, 0.93, 1.07, 0.98, 1.12],
      note: 'Cao: 8/3, 30/4, nghỉ hè, 20/10, Noel. Thấp: mùa mưa T8–T9, mùa thi T5. Tết đã giảm sẵn trong sản lượng gốc.' },
    { id: 'ss-pd', name: 'Sản phẩm & quà tặng', vals: [1.28, 0.79, 1.14, 0.89, 0.84, 0.89, 0.84, 0.84, 0.99, 1.19, 1.09, 1.23],
      note: 'Mùa quà: 8/3, Trung thu, 20/10, 20/11, Noel, sắm Tết. Sau Tết và giữa hè thấp.' },
    { id: 'ss-cf', name: 'Cafe (thời tiết)', vals: [1.05, 1.00, 1.05, 1.10, 1.05, 0.95, 0.95, 0.90, 0.90, 0.95, 1.00, 1.10],
      note: 'Mùa khô nóng bán đồ lạnh tốt; mùa mưa chiều ít khách ghé.' },
  ];
  s.products.forEach((p) => {
    if (/Workshop/.test(p.name)) p.season = 'ss-ws';
    else if (/Cafe/.test(p.name)) p.season = 'ss-cf';
    else if (/Tầng|Set quà|Etsy/.test(p.name)) p.season = 'ss-pd';
  });
  s.meta.usp = 'Gốm nặn tay từng chiếc cho người trẻ thành phố: tối giản, một chút Việt. Có món nhỏ 180–250k để bắt đầu, workshop kể chuyện theo chủ đề; founder là gương mặt thương hiệu.';
  s.tasks.push(
    { id: uid(), phase: 1, title: 'Cổng presale: ≥ 100 vé thì mở; 50–99 vé lùi 1 tháng; < 50 vé dừng (hạn 31/01/2027)', owner: 'Lâm', done: false },
    { id: uid(), phase: 3, title: 'Cài ngưỡng dừng lỗ vào sổ quỹ: DT T3 (05/2027) < 65,7tr, DT T6 (08/2027) < 67,9tr, lỗ EBITDA lũy kế > 100tr, tiền < 60tr', owner: 'Kế toán', done: false });
  return s;
};
