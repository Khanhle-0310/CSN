// ============================================================
// Sổ Ao - script.js
// Mọi chức năng của website nằm trong file này. Các trang trong
// thư mục html/ và index.html đều dùng chung file này.
//
// Thứ tự trong file:
//   1. Cài đặt chung, hàm tiện ích, dữ liệu lưu trong trình duyệt
//   2. Danh sách cố định (menu, loài nuôi, cẩm nang, loại nhật ký...)
//   3. Hàm vẽ thành phần nhỏ (ô thống kê, biểu đồ)
//   4. Nguồn giá và nguồn cảnh báo tự động (đọc file JSON)
//   5. Các hàm vẽ từng trang (renderHome, renderPond, renderLog...)
//   6. Xử lý bấm nút (actions), chuyển trang (goTo) và khởi động
// ============================================================
// Cài đặt chung. ROOT: đường dẫn về thư mục gốc ("../" khi trang nằm trong thư mục
// html/). THIS_PAGE: trang đang mở (lấy từ data-page ở thẻ <body>).
const ROOT = document.body.dataset.root || '';

const FILES = document.body.dataset.single ? {} : { pond: 'ao-nuoi', log: 'nhat-ky', cost: 'chi-phi', price: 'gia' };

const THIS_PAGE = document.body.dataset.page || 'home';

// Rút gọn document.querySelector.
const $ = s => document.querySelector(s);

// Làm sạch chữ trước khi chèn vào HTML (tránh lỗi hiển thị và chèn mã độc).
const escapeHtml = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Định dạng số kiểu Việt Nam: 1234567 -> 1.234.567.
const formatNumber = n => new Intl.NumberFormat('vi-VN').format(Math.round(n));

// Ngày hôm nay, dạng năm-tháng-ngày (2026-10-06).
const todayString = () => new Date().toISOString().slice(0, 10);

// Đổi 2026-10-06 thành 06/10/2026.
const formatDate = data => data.split('-').reverse().join('/');
// Điền thông tin liên hệ thật của nhóm bạn vào đây (để trống thì trang Liên hệ sẽ ẩn mục đó)
// Thông tin liên hệ của nhóm: điền email, số điện thoại, Zalo vào đây.
const CONTACT = { email: '', phone: '', zalo: '', place: 'Đồng bằng sông Cửu Long' };

// Toàn bộ dữ liệu người dùng (ao, nhật ký, chi phí...), lưu trong localStorage của
// trình duyệt.
let store = { d: null, msgs: [] };

try {
    const o = JSON.parse(localStorage.getItem('soao3') || '{}');
    Object.assign(store, o);
    if (!store.d) {
        const u = o.users && (o.users[o.cur] || o.users.khach);
        store.d = u && u.d ? u.d : null;
    }
}

catch (e) { }

store.d = Object.assign({ ponds: [], logs: [], costs: [], prices: [], watch: {}, alerts: [], tips: [] }, store.d || {});

// Lưu dữ liệu vào trình duyệt.
const saveStore = () => {
    try {
        localStorage.setItem('soao3', JSON.stringify({ d: store.d, msgs: store.msgs }));
    }
    catch (e) { }
};

// Lấy dữ liệu ao, nhật ký, chi phí, giá, cảnh báo.
const getData = () => store.d;

// Hiện thông báo nhỏ ở cuối màn hình.
function showToast(m) {
    const box = document.createElement('div');
    box.className = 'toast';
    box.setAttribute('role', 'status');
    box.textContent = m;
    document.body.append(box);
    setTimeout(() => box.remove(), 2200);
}

// Danh sách trang trên menu: [mã trang, biểu tượng, tên].
const PAGES = [
    ['home', '🏠', 'Trang chủ'],
    ['guide', '📖', 'Cẩm nang kỹ thuật'],
    ['pond', '🐟', 'Quản lý ao nuôi'],
    ['log', '📒', 'Nhật ký nuôi'],
    ['cost', '💰', 'Quản lý chi phí'],
    ['price', '📈', 'Giá thị trường'],
    ['alert', '🚨', 'Cảnh báo dịch bệnh'],
    ['contact', '📞', 'Liên hệ']
];

// Các trang hiện ở thanh menu dưới (điện thoại), kèm tên ngắn.
const BOTTOM_MENU = ['home', 'pond', 'log', 'cost', 'price'];

const SHORT_NAMES = { home: 'Trang chủ', pond: 'Ao nuôi', log: 'Nhật ký', cost: 'Chi phí', price: 'Giá' };

// Các loài nuôi chọn được khi thêm ao.
const SPECIES_LIST = ['Tôm thẻ chân trắng', 'Tôm sú', 'Cá tra', 'Cá lóc', 'Tôm - lúa', 'Khác'];

// Các loại ghi nhật ký: [biểu tượng, tên, đơn vị].
const LOG_TYPES = {
    feed: ['🍤', 'Cho ăn', 'kg'],
    sal: ['🧂', 'Độ mặn', '‰'],
    ph: ['🧪', 'pH', ''],
    temp: ['🌡️', 'Nhiệt độ', '°C'],
    level: ['🌊', 'Mực nước', 'cm'],
    water: ['💧', 'Thay nước', '%'],
    harvest: ['🧺', 'Thu hoạch', 'kg'],
    med: ['💊', 'Thuốc, chế phẩm', ''],
    sick: ['⚠️', 'Bất thường', '']
};

// Cẩm nang: các bước chung theo vụ nuôi (dùng cho mọi loài).
const COMMON_STEPS = [
    [
        'Chuẩn bị ao',
        'Cải tạo, phơi đáy, kiểm tra bờ và cống; lấy nước qua lắng lọc; đo độ mặn, pH trước khi thả.'
    ],
    [
        'Thả giống',
        'Chọn giống nguồn gốc rõ ràng, có kiểm dịch; thả lúc trời mát; cân bằng nhiệt độ và độ ' +
        'mặn giữa túi giống và ao.'
    ],
    [
        'Chăm sóc',
        'Ghi từng cữ ăn; đo mặn, pH, nhiệt độ mỗi ngày; theo dõi ăn, bơi lội, phân và vỏ.'
    ],
    [
        'Phòng bệnh',
        'Giữ nước ao ổn định, không xả nước ao bệnh ra kênh chung. Thấy bất thường thì ghi ' +
        'nhật ký và gọi kỹ thuật viên.'
    ],
    [
        'Thu hoạch',
        'Cân nhắc cỡ, thời tiết và giá hỏi được; thu sớm nếu có dấu hiệu bệnh hoặc nắng nóng kéo dài.'
    ]
];

// Cẩm nang: nội dung riêng của từng loài (thông số tham khảo, lưu ý, nguồn).
const SPECIES_GUIDE = {
    'Tôm thẻ chân trắng': {
        up: '05/10/2026',
        ranges: { sal: [5, 35], temp: [26, 32] },
        params: [
            ['Độ mặn', '5–35‰, tối ưu khoảng 5–25‰'],
            ['Nhiệt độ', '26–32°C'],
            [
                'Thời gian một vụ',
                'khoảng 3–4 tháng (thâm canh); ngắn hơn ở một số mô hình bán thâm canh'
            ]
        ],
        extra: ['QCVN 02-19:2014/BNNPTNT quy định điều kiện cơ sở nuôi tôm nước lợ về thú y, môi ' +
        'trường và an toàn thực phẩm.'],
        risks: 'Chậm lớn do EHP, đốm trắng, sốc nắng nóng, mặn đổi nhanh.',
        src: [
            [
                'Tạp chí KH&CN: nuôi thâm canh quy mô hộ',
                'https://stdjsee.scienceandtechnology.com.vn/index.php/stdjsee/article/download/570/978'
            ],
            [
                'Tạp chí Nông nghiệp: nhiệt độ thích hợp',
                'https://tapchi.vaas.vn/sites/tapchi.vaas.vn/files/tapchi/2021-05/tapchi12-2012-34.pdf'
            ]
        ]
    },
    'Tôm sú': {
        up: '05/10/2026',
        ranges: { sal: [10, 30] },
        params: [
            ['Độ mặn', '10–30‰'],
            ['Nhiệt độ', 'hỏi kỹ thuật viên theo mô hình nuôi'],
            ['Mật độ, thời gian vụ', 'phụ thuộc quảng canh hay thâm canh; hỏi khuyến nông địa phương']
        ],
        extra: ['Ao tôm sú thường gần cửa sông nên độ mặn cao hơn; mùa khô cần theo dõi mặn sát hơn.'],
        risks: 'Mặn và nhiệt độ biến động, bệnh đốm trắng, chất lượng nước đáy ao.',
        src: [[
                'Tạp chí Công Thương: chỉ tiêu hóa lý ao tôm',
                'https://tapchicongthuong.vn/danh-gia-mot-so-chi-tieu-hoa-ly-co-ban-trong-ao-nuoc-nuoi-tom-o-huyen-can-gio-74961.htm'
            ]]
    },
    'Cá tra': {
        up: '05/10/2026',
        ranges: {},
        params: [
            ['Mật độ thả giống', '20–40 con/m² (quy định nuôi thâm canh đảm bảo an toàn thực phẩm)'],
            ['Nghỉ ao giữa các đợt', 'tối thiểu 1 tháng'],
            ['Theo dõi định kỳ', 'nhiệt độ, pH, oxy hòa tan']
        ],
        extra: [
            'Cơ sở cần có thiết bị đo nhiệt độ, pH, oxy hòa tan và thiết bị cấp oxy, hút bùn phù hợp mật độ nuôi.',
            'Thông tư 45/2012 là văn bản cũ; hãy hỏi chi cục thủy sản về quy định đang áp dụng.'
        ],
        risks: 'Thiếu oxy, nước ao xấu khi mật độ cao, xử lý nước và bùn thải.',
        src: [[
                'Thông tư 45/2012/TT-BNNPTNT',
                'https://vasep.com.vn/DATA/OLD/pic/files/TT45-BNN_(2-3-2012-1444).pdf'
            ]]
    },
    'Cá lóc': {
        up: '05/10/2026',
        ranges: {},
        params: [
            ['Mật độ hộ nuôi ao đất (khảo sát)', 'khoảng 51–55 con/m²'],
            ['Thời gian một vụ (khảo sát)', 'khoảng 5–6 tháng'],
            ['Lưu ý', 'số khảo sát thực tế, không phải khuyến cáo; hỏi kỹ thuật viên']
        ],
        extra: ['Thời tiết ảnh hưởng nhiều: hạn kéo dài, nóng mùa khô, nhiệt độ ngày đêm chênh lớn và đợt lạnh.'],
        risks: 'Hao hụt khi thời tiết thay đổi đột ngột, nước thải ao nuôi.',
        src: [
            [
                'Tạp chí KH Nông nghiệp: mô hình cá lóc ao đất',
                'https://tapchi.vaas.vn/sites/tapchi.vaas.vn/files/tapchi/2021-08/tcs22-2018_1.pdf'
            ],
            [
                'ĐH Cần Thơ: thời tiết và nuôi cá lóc',
                'https://ctujsvn.ctu.edu.vn/index.php/ctujsvn/article/download/1858/1961/1961'
            ]
        ]
    },
    'Tôm - lúa': {
        up: '05/10/2026',
        ranges: {},
        params: [
            ['Mô hình', 'luân canh hoặc xen canh tôm và lúa trên cùng ruộng'],
            ['Đầu tư', 'thấp hơn nuôi thâm canh'],
            ['Việc quan trọng nhất', 'theo dõi độ mặn khi lấy nước, vận hành cống']
        ],
        extra: ['Thời điểm lấy nước, thả giống và cấy lúa nên theo lịch mùa vụ của địa phương.'],
        risks: 'Mặn lên sớm hoặc xuống chậm, thiếu nước ngọt, thay đổi thời tiết.',
        src: [[
                'ĐH Cần Thơ: tôm càng xanh xen lúa',
                'https://ctujsvn.ctu.edu.vn/index.php/ctujsvn/article/download/3877/3868'
            ]]
    }
};

// Loài đang xem trong Cẩm nang.
let selectedSpecies = 'Tôm thẻ chân trắng';

// Vẽ khung Cẩm nang kỹ thuật theo loài đã chọn.
function guideCard() {
    const info = SPECIES_GUIDE[selectedSpecies];
    const data = getData();
    const myPonds = data ? data.ponds.filter(p => p.sp == selectedSpecies) : [];
    if (data)
        data.tips = data.tips || [];
    const tips = data ? data.tips.filter(t => t.sp == selectedSpecies) : [];
    const latestValue = (pid, t) => {
        const a = data.logs.filter(l => l.pond == pid && l.type == t && l.val !== '').sort((x, y) => x.date < y.date ? 1 : -1)[0];
        return a ? +a.val : null;
    };
    const rangeTag = (v, r) => v === null ? '<span class="tag warn">Chưa có số đo</span>' : (v >= r[0] && v <= r[1] ? `<span class="tag">${v} · trong khoảng</span>` : `<span class="tag bad">${v} · ngoài khoảng</span>`);
    const RANGE_LABELS = { sal: ['Độ mặn', 'sal'], temp: ['Nhiệt độ', 'temp'] };
    return `<div class="card">
      <h2>Kỹ thuật theo loài</h2>
      <div class="chips">${Object.keys(SPECIES_GUIDE).map(k => `<button class="chip ${k == selectedSpecies ? 'on' : ''}" data-gs="${escapeHtml(k)}">${escapeHtml(k)}</button>`).join('')}</div><span class="tag warn">Cập nhật ${info.up}</span>
 <h3>Thông số tham khảo</h3>${info.params.map(x => `<div class="li"><span>${x[0]}</span><b style="text-align:right">${x[1]}</b></div>`).join('')}
 ${myPonds.length && Object.keys(info.ranges).length ? `<h3>Ao của bạn so với khoảng tham khảo</h3>${myPonds.map(p => Object.keys(info.ranges).map(k => `<div class="li"><span>${escapeHtml(p.name)} · ${RANGE_LABELS[k][0]} gần nhất</span>${rangeTag(latestValue(p.id, RANGE_LABELS[k][1]), info.ranges[k])}</div>`).join('')).join('')}` : ''}
 <h3>Các bước theo vụ nuôi</h3>${COMMON_STEPS.map(x => `<details><summary>${x[0]}</summary>
      <p style="margin:0 0 8px">${x[1]}</p></details>`).join('')}
 <h3>Lưu ý riêng</h3>${info.extra.map(x => `<p style="margin:4px 0">• ${escapeHtml(x)}</p>`).join('')}
      <p style="margin:4px 0">• Rủi ro thường gặp: ${escapeHtml(info.risks)}</p>
 <h3>Nguồn</h3>${info.src.map(x => `<p style="margin:4px 0"><a class="lnk" href="${escapeHtml(x[1])}" target="_blank" rel="noopener noreferrer">${escapeHtml(x[0])}</a></p>`).join('')}
 <div class="note">Thông tin tham khảo từ tài liệu nghiên cứu và quy định, điều kiện mỗi vùng khác nhau. Không thay tư vấn của kỹ thuật viên; app không đưa liều thuốc hay hóa chất. Ô nào ghi "hỏi kỹ thuật viên" là chưa có số liệu đã kiểm chứng.</div>
 <h3>Ghi chú kỹ thuật của tôi</h3>${data ? `${tips.map(t => `<div class="li"><span>${escapeHtml(t.t)}<br><span class="mute">${formatDate(t.date)}</span></span><button class="btn alt sm" data-del="tips:${t.id}">Xóa</button></div>`).join('')}
      <label>Điều học được từ kỹ thuật viên hoặc vụ trước<textarea id="gt" rows="2"></textarea></label><button class="btn sm" data-act="addTip">Lưu ghi chú</button>` : '<p class="mute" style="margin:0">Đăng nhập để lưu ghi chú và so sánh với nhật ký của bạn.</p>'}</div>`;
}

// Trang đang hiện, chỉ số đang vẽ biểu đồ, ao đang lọc trong nhật ký.
let currentPage = THIS_PAGE;

let chartMetric = 'feed';

let logFilterPond = 'all';

// Ô thống kê nhỏ (nhãn và con số).
const statBox = (l, v, c = '') => `<div class="stat ${c}"><span>${l}</span><b>${v}</b></div>`;

// Các thẻ <option> để chọn ao.
const pondOptions = (data, sel) => data.ponds.map(p => `<option value="${p.id}" ${p.id == sel ? 'selected' : ''}>${escapeHtml(p.name)}</option>`).join('');

// Thông báo khi chưa có ao nào.
const noPondMessage = () => `<div class="wrap pgx">
      <section class="card c">
      <div class="big">🐟</div>
      <h2>Chưa có ao nào</h2>
      <p class="mute">Hãy thêm ao trước khi ghi nhật ký.</p><button class="btn" data-go="pond">Thêm ao</button></section></div>`;

// Vẽ biểu đồ đường (SVG) từ danh sách [ngày, giá trị].
function lineChart(a) {
    if (a.length < 2)
        return '<p class="mute">Cần ít nhất 2 ngày có số đo để vẽ biểu đồ.</p>';
    const W = 320;
    const H = 150;
    const px = 36;
    const py = 16;
    const v = a.map(x => x[1]);
    const mn = Math.min(...v);
    const mx = Math.max(...v);
    const r = mx - mn || 1;
    const X = i => px + i * (W - px - 8) / (a.length - 1);
    const Y = y => H - py - (y - mn) / r * (H - 2 * py);
    return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto" role="img" aria-label="Biểu đồ ${formatDate(a[0][0])} đến ${formatDate(a[a.length - 1][0])}, thấp nhất ${mn}, cao nhất ${mx}"><polyline fill="none" stroke="var(--pri)" stroke-width="2.5" points="${a.map((x, i) => X(i).toFixed(1) + ',' + Y(x[1]).toFixed(1)).join(' ')}"/>${a.map((x, i) => `<circle cx="${X(i).toFixed(1)}" cy="${Y(x[1]).toFixed(1)}" r="3.5" fill="var(--pri)"/>`).join('')}<g font-size="11" fill="var(--mute)"><text x="2" y="${py + 4}">${+mx.toFixed(1)}</text><text x="2" y="${H - py + 4}">${+mn.toFixed(1)}</text><text x="${px}" y="${H - 2}">${formatDate(a[0][0]).slice(0, 5)}</text><text x="${W - 8}" y="${H - 2}" text-anchor="end">${formatDate(a[a.length - 1][0]).slice(0, 5)}</text></g></svg>`;
}

// Vẽ biểu đồ cột ngang.
const barChart = a => {
    const mx = Math.max(...a.map(x => x[1]), 1);
    return a.map(x => `<div class="bar"><span>${escapeHtml(x[0])}</span><i style="width:${Math.max(2, x[1] / mx * 100)}%"></i><b>${formatNumber(x[1])}</b></div>`).join('');
};

// Các loại khoản chi và khoản thu.
const COST_CATEGORIES = [
    'Giống',
    'Thức ăn',
    'Thuốc, chế phẩm',
    'Điện, dầu',
    'Công lao động',
    'Sửa chữa, khác',
    'Bán thu hoạch'
];

// Tính tổng chi và tổng thu.
const calcTotals = data => {
    const spent = data.costs.filter(c => c.cat != 'Bán thu hoạch').reduce((a, c) => a + c.amt, 0);
    const income = data.costs.filter(c => c.cat == 'Bán thu hoạch').reduce((a, c) => a + c.amt, 0);
    return { spent: spent, income: income };
};

// Các loại giá theo dõi: [tên, đơn vị].
const PRICE_ITEMS = [
    ['Tôm thẻ', 'đ/kg'],
    ['Tôm sú', 'đ/kg'],
    ['Cá tra', 'đ/kg'],
    ['Cá lóc', 'đ/kg'],
    ['Thức ăn tôm', 'đ/bao'],
    ['Thức ăn cá', 'đ/bao']
];

// Vấn đề thường gặp: [tên, dấu hiệu, nên làm].
const DISEASES = [
    [
        '🦠 Đốm trắng',
        'Vỏ có đốm trắng, tôm bơi lờ đờ, bỏ ăn, chết nhanh.',
        'Báo ngay kỹ thuật viên hoặc cán bộ thú y thủy sản. Không xả nước ao bệnh ra kênh chung.'
    ],
    [
        '💩 Phân trắng, chậm lớn (thường liên quan EHP)',
        'Phân trắng nổi, tôm không đều cỡ, chậm lớn dù vẫn ăn.',
        'Ghi lượng ăn và cỡ tôm theo tuần; lấy mẫu xét nghiệm tại cơ sở uy tín.'
    ],
    [
        '☀️ Sốc nắng nóng, sốc môi trường',
        'Nổi đầu, giảm ăn, chết rải rác sau nắng gắt hoặc sau khi cấp nước.',
        'Đo nhiệt độ, mặn, pH trước và sau khi cấp nước; hỏi kỹ thuật viên cách xử lý.'
    ],
    [
        '🧂 Mặn lên nhanh (mùa khô)',
        'Độ mặn kênh tăng nhanh vào kỳ triều cường.',
        'Theo dõi bản tin mặn địa phương, tích nước sớm, đo mặn trước khi lấy nước.'
    ]
];

// So sánh hai mục để sắp xếp theo ngày.
const sortByDate = (x, y) => x.date < y.date ? -1 : x.date > y.date ? 1 : x.id - y.id;
// Nguồn giá tự động: đường dẫn tới file JSON do cán bộ, hợp tác xã hoặc máy chủ của bạn cập nhật.
// Cùng thư mục với trang web thì để nguyên 'prices.json'. Định dạng xem file prices.json đi kèm.
// Nguồn giá tự động: file JSON do cán bộ cập nhật (xem README). Nếu không đọc được
// thì app dùng bản đã lưu hoặc giá nhập tay.
const PRICE_FILE = 'prices.json';

// Trạng thái nguồn giá: items (danh sách giá), st (ok, cache, none), demo (đang
// xem dữ liệu minh họa).
let priceFeed = { items: [], src: '', upd: '', st: 'idle', demo: false };

// Dữ liệu minh họa, chỉ để xem giao diện.
const PRICE_DEMO = {
    src: 'MINH HỌA, không phải giá thật',
    items: [['Tôm thẻ', 90000], ['Tôm sú', 150000], ['Cá tra', 26000], ['Thức ăn tôm', 620000]]
};

// Gộp giá nhập tay và giá tự động của một loại, xếp theo ngày.
const getPrices = (data, n) => [...data.prices.filter(x => x.item == n), ...priceFeed.items.filter(x => x.item == n)].sort(sortByDate);

// Kiểm tra nội dung file giá, chỉ nhận mục hợp lệ.
function readPriceFeed(j) {
    const validItems = (j && Array.isArray(j.items) ? j.items : []).filter(x => x && PRICE_ITEMS.some(i => i[0] == x.item) && +x.v > 0).map((x, i) => ({
        id: 'f' + i,
        item: x.item,
        v: +x.v,
        where: String(x.where || '').slice(0, 80),
        date: /^\d{4}-\d\d-\d\d$/.test(x.date) ? x.date : todayString(),
        auto: 1
    }));
    priceFeed.items = validItems;
    priceFeed.src = String(j && j.source || '').slice(0, 80);
    priceFeed.upd = String(j && j.updated || '').slice(0, 40);
    return validItems.length;
}

// Tải file giá (prices.json).
async function loadPriceFeed() {
    priceFeed.demo = false;
    try {
        const r = await fetch(ROOT + PRICE_FILE, { cache: 'no-store' });
        if (!r.ok)
            throw new Error('http');
        const j = await r.json();
        if (!readPriceFeed(j))
            throw new Error('rỗng');
        priceFeed.st = 'ok';
        try {
            localStorage.setItem('soao3feed', JSON.stringify(j));
        }
        catch (e) { }
    }
    catch (e) {
        priceFeed.items = [];
        priceFeed.st = 'none';
        try {
            const c = JSON.parse(localStorage.getItem('soao3feed') || 'null');
            if (c && readPriceFeed(c))
                priceFeed.st = 'cache';
        }
        catch (x) { }
    }
    if (currentPage == 'price' || currentPage == 'home')
        renderPage();
}
// Nguồn cảnh báo: file JSON do chi cục, cán bộ thú y hoặc khuyến nông cập nhật. App không xác minh được nội dung file.
// Nguồn cảnh báo: file JSON do chi cục hoặc cán bộ cập nhật. App không xác minh
// được nội dung file.
const ALERT_FILE = 'alerts.json';

// Trạng thái nguồn cảnh báo (giống priceFeed).
let alertFeed = { items: [], src: '', upd: '', st: 'idle', demo: false };

// Cảnh báo minh họa, không phải cảnh báo thật.
const ALERT_DEMO = [[
        'Ví dụ: cảnh báo mẫu',
        'Chú ý',
        'Khu vực minh họa',
        'Nội dung minh họa để xem giao diện, không phải cảnh báo thật.'
    ]];

// Kiểm tra nội dung file cảnh báo, chỉ nhận mục hợp lệ.
function readAlertFeed(j) {
    const validItems = (j && Array.isArray(j.items) ? j.items : []).filter(x => x && x.kind && x.where).map((x, i) => ({
        id: 'a' + i,
        kind: String(x.kind).slice(0, 60),
        lv: ['Thông tin', 'Chú ý', 'Khẩn'].includes(x.lv) ? x.lv : 'Thông tin',
        where: String(x.where).slice(0, 80),
        note: String(x.note || '').slice(0, 300),
        url: /^https:\/\//.test(x.url || '') ? String(x.url).slice(0, 300) : '',
        date: /^\d{4}-\d\d-\d\d$/.test(x.date) ? x.date : todayString(),
        auto: 1
    }));
    alertFeed.items = validItems;
    alertFeed.src = String(j && j.source || '').slice(0, 80);
    alertFeed.upd = String(j && j.updated || '').slice(0, 40);
    return validItems.length;
}

// Tải file cảnh báo (alerts.json).
async function loadAlertFeed() {
    alertFeed.demo = false;
    try {
        const r = await fetch(ROOT + ALERT_FILE, { cache: 'no-store' });
        if (!r.ok)
            throw new Error('http');
        const j = await r.json();
        if (!j || !Array.isArray(j.items))
            throw new Error('sai định dạng');
        readAlertFeed(j);
        alertFeed.st = 'ok';
        try {
            localStorage.setItem('soao3af', JSON.stringify(j));
        }
        catch (e) { }
    }
    catch (e) {
        alertFeed.items = [];
        alertFeed.st = 'none';
        try {
            const c = JSON.parse(localStorage.getItem('soao3af') || 'null');
            if (c && Array.isArray(c.items)) {
                readAlertFeed(c);
                alertFeed.st = 'cache';
            }
        }
        catch (x) { }
    }
    if (currentPage == 'alert' || currentPage == 'home')
        renderPage();
}

// Gộp cảnh báo nhập tay và cảnh báo từ file, mới nhất trước.
const getAlerts = data => [...data.alerts, ...alertFeed.items].sort(sortByDate).reverse();

// Biểu đồ đường nhỏ cho xu hướng giá.
function miniChart(a) {
    if (a.length < 2)
        return '';
    const mn = Math.min(...a);
    const mx = Math.max(...a);
    const w = 110;
    const h = 30;
    return `<svg width="${w}" height="${h}" role="img" aria-label="Xu hướng giá"><polyline fill="none" stroke="var(--pri)" stroke-width="2" points="${a.map((v, i) => (i * w / (a.length - 1)).toFixed(1) + ',' + (h - 3 - (mx == mn ? h / 2 - 1 : (v - mn) / (mx - mn) * (h - 6))).toFixed(1)).join(' ')}"/></svg>`;
}

// TRANG CHỦ
function renderHome() {
    const data = getData();
    const hasToday = data.logs.some(l => l.date == todayString());
    const latestAlert = getAlerts(data)[0];
    const reachedPrices = PRICE_ITEMS.map(x => x[0]).filter(n => {
        const w = data.watch[n];
        const a = getPrices(data, n);
        const l = a[a.length - 1];
        return w && l && l.v >= w;
    });
    return `<section class="hero">
      <div class="wrap"><span class="pill">🦐 Dành cho hộ nuôi thủy sản ĐBSCL</span>
      <h1>Sổ Ao</h1>
      <p>Cẩm nang kỹ thuật, nhật ký ao, chi phí, giá thị trường và cảnh báo dịch bệnh trong một trang web dùng được trên điện thoại.</p>
 <div class="row2"><button class="btn sun" data-go="log">Ghi nhật ký hôm nay</button><button class="btn ghost" data-go="guide">Xem cẩm nang</button></div></div>
 <svg class="wave" viewBox="0 0 1440 60" preserveAspectRatio="none" aria-hidden="true"><path d="M0 30C240 70 480 0 720 25s480 45 720 5V60H0z" fill="var(--bg)"/></svg></section>
 <div class="wrap">
      <div class="grid st">${statBox('Số ao', data.ponds.length)}${statBox('Lượt ghi nhật ký', data.logs.length)}${statBox('Ghi hôm nay', data.logs.filter(l => l.date == todayString()).length)}</div>
 ${hasToday ? '' : '<div class="card"><span class="tag warn">Nhắc việc</span><p style="margin:8px 0 0">Hôm nay bạn chưa ghi nhật ký.</p><button class="btn sm" data-go="log">Ghi ngay</button></div>'}
 ${latestAlert ? `<div class="card"><span class="tag ${latestAlert.lv == 'Khẩn' ? 'bad' : latestAlert.lv == 'Chú ý' ? 'warn' : ''}">${escapeHtml(latestAlert.lv)}</span> <b>${escapeHtml(latestAlert.kind)}</b> · ${escapeHtml(latestAlert.where)}<br><span class="mute">${formatDate(latestAlert.date)} ${escapeHtml(latestAlert.note)}</span><br><button class="btn alt sm" data-go="alert">Xem cảnh báo</button></div>` : ''}
 ${reachedPrices.length ? `<div class="card"><span class="tag warn">Giá đạt mức bạn đặt</span>
      <p style="margin:8px 0 0">${escapeHtml(reachedPrices.join(', '))}</p><button class="btn alt sm" data-go="price">Xem giá</button></div>` : ''}
 <h2 class="sec">Chức năng chính</h2>
      <div class="grid">${[
        ['guide', '📖', 'Cẩm nang kỹ thuật', 'Kỹ thuật theo từng loài'],
        ['pond', '🐟', 'Quản lý ao nuôi', 'Thêm ao, theo dõi ngày tuổi'],
        ['log', '📒', 'Nhật ký nuôi', 'Cho ăn, mặn, pH, nhiệt độ'],
        ['cost', '💰', 'Quản lý chi phí', 'Chi, thu và lãi lỗ'],
        ['price', '📈', 'Giá thị trường', 'Theo dõi giá tôm cá, thức ăn'],
        ['alert', '🚨', 'Cảnh báo dịch bệnh', 'Tin báo và cách nhận biết'],
        ['contact', '📞', 'Liên hệ', 'Gửi câu hỏi, góp ý']
    ].map(x => `<button class="card tile" data-go="${x[0]}"><span aria-hidden="true">${x[1]}</span><b>${x[2]}</b><span class="mute" style="font-size:15px">${x[3]}</span></button>`).join('')}</div></div>`;
}

// CẨM NANG KỸ THUẬT
const renderGuide = () => `<div class="wrap pgx">
      <h1 class="ph">📖 Cẩm nang kỹ thuật</h1>${guideCard()}</div>`;

// QUẢN LÝ CHI PHÍ
function renderCost() {
    const data = getData();
    if (!data.ponds.length)
        return noPondMessage();
    const totals = calcTotals(data);
    const net = totals.income - totals.spent;
    const harvestKg = data.logs.filter(l => l.type == 'harvest').reduce((a, l) => a + (+l.val || 0), 0);
    const costByCategory = {};
    data.costs.filter(c => c.cat != 'Bán thu hoạch').forEach(c => costByCategory[c.cat] = (costByCategory[c.cat] || 0) + c.amt);
    const recentCosts = [...data.costs].sort(sortByDate).reverse().slice(0, 25);
    return `<div class="wrap pgx">
      <h1 class="ph">💰 Quản lý chi phí</h1>
      <div class="grid st">${statBox('Tổng chi', formatNumber(totals.spent) + ' đ')}${statBox('Tổng thu', formatNumber(totals.income) + ' đ')}${statBox(net >= 0 ? 'Lãi tạm tính' : 'Lỗ tạm tính', formatNumber(Math.abs(net)) + ' đ', net >= 0 ? 'ok' : 'bad')}${harvestKg && totals.spent ? statBox('Giá thành', formatNumber(totals.spent / harvestKg) + ' đ/kg') : ''}</div>
 <div class="card">
      <h2>Chi theo hạng mục</h2>${Object.keys(costByCategory).length ? barChart(Object.entries(costByCategory).sort((x, y) => y[1] - x[1])) : '<p class="mute">Chưa có chi phí.</p>'}
      <p class="mute">Giá thành = tổng chi chia cho sản lượng đã ghi ở mục Thu hoạch trong nhật ký.</p></div>
 <div class="card">
      <h2>Thêm khoản</h2>
      <label>Ao<select id="cp">${pondOptions(data, data.ponds[0].id)}</select></label>
      <label>Ngày<input id="cd" type="date" value="${todayString()}"></label>
 <label>Loại<select id="cc">${COST_CATEGORIES.map(c => `<option>${c}</option>`).join('')}</select></label>
      <label>Số tiền (đồng)<input id="ca" type="number" inputmode="numeric"></label>
      <label>Ghi chú<input id="cn"></label>
 <button class="btn" data-act="addCost">Lưu khoản</button></div>
 <div class="card">
      <h2>Danh sách</h2>${recentCosts.length ? recentCosts.map(c => {
        const p = data.ponds.find(x => x.id == c.pond);
        const inc = c.cat == 'Bán thu hoạch';
        return `<div class="li"><span><b>${escapeHtml(c.cat)}</b> · ${escapeHtml(p ? p.name : '')}<br><span class="mute">${formatDate(c.date)} ${escapeHtml(c.note)}</span></span><span><b style="color:var(--${inc ? 'ok' : 'bad'})">${inc ? '+' : '−'}${formatNumber(c.amt)} đ</b> <button class="btn alt sm" data-del="costs:${c.id}">Xóa</button></span></div>`;
    }).join('') : '<p class="mute">Chưa có khoản nào.</p>'}</div></div>`;
}

// GIÁ THỊ TRƯỜNG
function renderPrice() {
    const data = getData();
    const rows = PRICE_ITEMS.map(([n, u]) => {
        const a = getPrices(data, n);
        if (!a.length)
            return `<div class="li"><span><b>${n}</b><br><span class="mute">Chưa có giá</span></span></div>`;
        const l = a[a.length - 1];
        const p = a[a.length - 2];
        const df = p ? l.v - p.v : 0;
        const feed = n.startsWith('Thức ăn');
        const w = data.watch[n];
        const cls = df == 0 ? 'warn' : ((df > 0) !== feed ? '' : 'bad');
        return `<div class="li"><span><b>${n}</b><br><span class="mute">${formatDate(l.date)} · ${escapeHtml(l.where || '')}</span> ${l.auto ? '<span class="tag">Tự động</span>' : '<span class="tag warn">Nhập tay</span>'}${w ? `<br>${l.v >= w ? '<span class="tag warn">Đạt mức báo ' + formatNumber(w) + '</span>' : '<span class="mute">Báo khi từ ' + formatNumber(w) + ' trở lên</span>'}` : ''}</span><span style="text-align:right"><b>${formatNumber(l.v)} ${u}</b><br>${p ? `<span class="tag ${cls}">${df < 0 ? '▼' : df > 0 ? '▲' : '='} ${formatNumber(Math.abs(df))}</span>` : ''}<br>${miniChart(a.slice(-8).map(x => x.v))}</span></div>`;
    }).join('');
    const recentPrices = [...data.prices].sort(sortByDate).reverse().slice(0, 8);
    const feedStatus = priceFeed.demo ? `<span class="tag bad">Dữ liệu minh họa</span> ${escapeHtml(priceFeed.src)}` : priceFeed.st == 'ok' ? `<span class="tag">Đã kết nối</span> Nguồn: ${escapeHtml(priceFeed.src || 'chưa ghi')} · cập nhật ${escapeHtml(priceFeed.upd || 'chưa rõ')}` : priceFeed.st == 'cache' ? `<span class="tag warn">Đang dùng bản đã lưu</span> Không tải được nguồn mới. Nguồn: ${escapeHtml(priceFeed.src || 'chưa ghi')} · cập nhật ${escapeHtml(priceFeed.upd || 'chưa rõ')}` : `<span class="tag warn">Chưa kết nối</span> Chưa tìm thấy file bảng giá (${escapeHtml(PRICE_FILE)}).`;
    return `<div class="wrap pgx">
      <h1 class="ph">📈 Giá thị trường</h1>
 <div class="card">
      <h2>Nguồn giá tự động</h2>
      <p style="margin:0 0 8px">${feedStatus}</p><button class="btn alt sm" data-act="feed">Làm mới</button> <button class="btn alt sm" data-act="demo">${priceFeed.demo ? 'Tắt minh họa' : 'Xem thử với dữ liệu minh họa'}</button>
 <p class="mute">Giá chỉ mới bằng người cập nhật file bảng giá hoặc nguồn dữ liệu bạn nối. App tự đọc lại mỗi lần mở trang này.</p></div>
 <div class="card">
      <h2>Giá mới nhất</h2>${rows}
      <div class="note">Giá do bạn hoặc cán bộ nhập từ đại lý, thương lái, hợp tác xã. Chưa nối nguồn giá tự động nên không phải giá thời gian thực.</div></div>
 <div class="card">
      <h2>Nhập giá hỏi được</h2>
      <label>Loại<select id="pi">${PRICE_ITEMS.map(x => `<option>${x[0]}</option>`).join('')}</select></label>
      <label>Giá (đồng)<input id="pv" type="number" inputmode="numeric"></label>
 <label>Hỏi ở đâu, cỡ nào<input id="pl" placeholder="Đại lý, thương lái, cỡ 50 con/kg..."></label>
      <label>Báo khi giá đạt từ (không bắt buộc)<input id="pw" type="number" inputmode="numeric"></label><button class="btn" data-act="addPrice">Lưu giá</button></div>
 <div class="card">
      <h2>Lịch sử nhập</h2>${recentPrices.length ? recentPrices.map(x => `<div class="li"><span><b>${escapeHtml(x.item)}</b> ${formatNumber(x.v)}<br><span class="mute">${formatDate(x.date)} ${escapeHtml(x.where || '')}</span></span><button class="btn alt sm" data-del="prices:${x.id}">Xóa</button></div>`).join('') : '<p class="mute">Chưa có giá nào.</p>'}
 <h3>Xuất bảng giá cho cán bộ</h3>
      <p class="mute" style="margin-top:0">Tạo nội dung file prices.json từ giá mới nhất bạn đã nhập, rồi gửi cho người quản lý trang web đưa lên.</p><textarea id="px" rows="5" aria-label="Nội dung prices.json"></textarea><button class="btn alt sm" style="margin-top:8px" data-act="exportPrices">Tạo nội dung bảng giá</button></div></div>`;
}

// CẢNH BÁO DỊCH BỆNH
function renderAlert() {
    const data = getData();
    const alerts = getAlerts(data);
    const feedStatus = alertFeed.demo ? '<span class="tag bad">Dữ liệu minh họa</span> Không phải cảnh báo thật.' : alertFeed.st == 'ok' ? `<span class="tag">Đã kết nối</span> Nguồn khai báo: ${escapeHtml(alertFeed.src || 'chưa ghi')} · cập nhật ${escapeHtml(alertFeed.upd || 'chưa rõ')}. ${alertFeed.items.length ? 'Có ' + alertFeed.items.length + ' cảnh báo.' : 'Hiện không có cảnh báo nào.'}` : alertFeed.st == 'cache' ? `<span class="tag warn">Đang dùng bản đã lưu</span> Không tải được nguồn mới. Nguồn khai báo: ${escapeHtml(alertFeed.src || 'chưa ghi')} · cập nhật ${escapeHtml(alertFeed.upd || 'chưa rõ')}.` : `<span class="tag warn">Chưa kết nối</span> Chưa tìm thấy file ${escapeHtml(ALERT_FILE)}.`;
    return `<div class="wrap pgx">
      <h1 class="ph">🚨 Cảnh báo dịch bệnh</h1>
 <div class="card">
      <h2>Nguồn cảnh báo từ cơ quan</h2>
      <p style="margin:0 0 8px">${feedStatus}</p><button class="btn alt sm" data-act="feedA">Làm mới</button> <button class="btn alt sm" data-act="demoA">${alertFeed.demo ? 'Tắt minh họa' : 'Xem thử với dữ liệu minh họa'}</button>
 <div class="note">App chỉ hiện nội dung file do đơn vị quản lý cập nhật và không tự xác minh được. Người quản lý file chịu trách nhiệm về độ chính xác. Khi có dịch, hãy báo cán bộ thú y hoặc chi cục địa phương.</div></div>
 <div class="card">
      <h2>Cảnh báo gần đây</h2>${alerts.length ? alerts.slice(0, 10).map(a => `<div class="li"><span><span class="tag ${a.lv == 'Khẩn' ? 'bad' : a.lv == 'Chú ý' ? 'warn' : ''}">${escapeHtml(a.lv)}</span> <b>${escapeHtml(a.kind)}</b> · ${escapeHtml(a.where)}<br><span class="mute">${formatDate(a.date)} ${escapeHtml(a.note)}</span><br>${a.auto ? `<span class="tag warn">Từ nguồn: ${escapeHtml(alertFeed.src || 'chưa ghi')}</span>${a.url ? ` <a class="lnk" href="${escapeHtml(a.url)}" target="_blank" rel="noopener noreferrer">Bản tin gốc</a>` : ''}` : '<span class="tag warn">Do bà con nhập</span>'}</span>${a.auto ? '' : `<button class="btn alt sm" data-del="alerts:${a.id}">Xóa</button>`}</div>`).join('') : '<p class="mute">Chưa có cảnh báo.</p>'}</div>
 <div class="card">
      <h2>Đăng cảnh báo</h2>
      <label>Loại<select id="ak"><option>Tôm cá bệnh</option><option>Nước kênh bẩn</option><option>Mặn lên</option><option>Nắng nóng</option><option>Khác</option></select></label>
 <label>Mức độ<select id="al"><option>Thông tin</option><option>Chú ý</option><option>Khẩn</option></select></label>
      <label>Ở đâu (ấp, xã)<input id="aw"></label>
      <label>Ghi chú<input id="an" placeholder="Dấu hiệu, số ao bị ảnh hưởng..."></label>
 <button class="btn" data-act="addAlert">Đăng cảnh báo</button>
      <div class="note">Bản thử nghiệm: cảnh báo do cán bộ hoặc bà con nhập, chỉ lưu trên máy này, chưa nối nguồn của cơ quan thú y.</div></div>
 <div class="card">
      <h2>Nhận biết vấn đề thường gặp</h2>${DISEASES.map(x => `<details><summary>${x[0]}</summary>
      <p style="margin:0 0 4px"><b>Dấu hiệu:</b> ${x[1]}</p>
      <p style="margin:0 0 8px"><b>Nên làm:</b> ${x[2]}</p></details>`).join('')}
      <p class="mute">Thông tin tham khảo, không đưa liều thuốc hay hóa chất.</p></div>
 <div class="card">
      <h2>Hỏi ai, lấy bản tin ở đâu</h2>
      <p style="margin:4px 0">• <b>Quan trắc môi trường nuôi:</b> Cục Thủy sản và Kiểm ngư ở trung ương, cùng cơ quan thủy sản của tỉnh.</p>
      <p style="margin:4px 0">• <b>Dịch bệnh thủy sản:</b> số liệu báo cáo qua Sở Nông nghiệp và Môi trường, chi cục thú y vùng và Cục Chăn nuôi và Thú y.</p>
 <p style="margin:4px 0">• <b>Cách nối nguồn:</b> hỏi chi cục hoặc cán bộ khuyến nông xã có bản tin quan trắc, cảnh báo định kỳ nào, rồi nhờ họ đưa nội dung vào file alerts.json.</p>
      <p style="margin:4px 0"><a class="lnk" href="https://nongnghiepmoitruong.vn/dich-benh-thuy-san-tag108216/" target="_blank" rel="noopener noreferrer">Tin tức dịch bệnh thủy sản (báo chuyên ngành, không phải bản tin chính thức)</a></p>
 <p class="mute">Tên đơn vị có thể thay đổi sau sắp xếp bộ máy, hãy hỏi địa phương.</p></div></div>`;
}

// Biểu đồ trong trang Nhật ký.
function logChartCard(data) {
    const valuesByDate = {};
    data.logs.filter(l => (logFilterPond == 'all' || l.pond == logFilterPond) && l.type == chartMetric && l.val !== '').forEach(l => {
        const v = +l.val;
        if (!isNaN(v))
            valuesByDate[l.date] = ['feed', 'harvest', 'water'].includes(chartMetric) ? (valuesByDate[l.date] || 0) + v : v;
    });
    const a = Object.entries(valuesByDate).sort((x, y) => x[0] < y[0] ? -1 : 1).slice(-14);
    return `<div class="card">
      <h2>Biểu đồ diễn biến</h2>
      <label>Chỉ số<select id="sm">${Object.entries(LOG_TYPES).filter(x => !['med', 'sick'].includes(x[0])).map(([k, v]) => `<option value="${k}" ${k == chartMetric ? 'selected' : ''}>${v[0]} ${v[1]}</option>`).join('')}</select></label>
      <div style="margin-top:8px">${lineChart(a)}</div>
      <p class="mute">Theo ao đang lọc, 14 ngày gần nhất có số đo.</p></div>`;
}

// QUẢN LÝ AO NUÔI
function renderPond() {
    const data = getData();
    return `<div class="wrap pgx">
      <h1 class="ph">🐟 Quản lý ao nuôi</h1>
 <div class="grid">${data.ponds.length ? data.ponds.map(p => {
        const age = p.stock ? Math.max(0, Math.floor((Date.now() - new Date(p.stock)) / 864e5)) : null;
        return `<article class="card">
      <h2>${escapeHtml(p.name)}</h2>
      <p class="mute" style="margin:0 0 8px">${escapeHtml(p.sp)}${p.area ? ' · ' + formatNumber(p.area) + ' m²' : ''}</p>${age !== null ? `<span class="tag">Ngày thứ ${age}</span>` : '<span class="tag warn">Chưa có ngày thả</span>'}${p.note ? `<p>${escapeHtml(p.note)}</p>` : ''}<br><button class="btn alt sm" data-del="ponds:${p.id}">Xóa ao</button></article>`;
    }).join('') : '<p class="mute">Chưa có ao nào. Thêm ao đầu tiên ở bên dưới.</p>'}</div>
 <div class="card">
      <h2>Thêm ao mới</h2>
      <label>Tên ao<input id="pn" placeholder="Ví dụ: Ao 1"></label>
      <label>Đối tượng nuôi<select id="ps">${SPECIES_LIST.map(s => `<option>${s}</option>`).join('')}</select></label>
 <label>Diện tích (m²)<input id="pa" type="number" inputmode="decimal"></label>
      <label>Ngày thả giống<input id="pd" type="date"></label>
      <label>Ghi chú<input id="pt"></label>
 <button class="btn" data-act="addPond">Lưu ao</button></div></div>`;
}

// NHẬT KÝ NUÔI
function renderLog() {
    const data = getData();
    if (!data.ponds.length)
        return noPondMessage();
    const visibleLogs = data.logs.filter(l => logFilterPond == 'all' || l.pond == logFilterPond).sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : b.id - a.id).slice(0, 25);
    return `<div class="wrap pgx">
      <h1 class="ph">📒 Nhật ký nuôi</h1>
      <div class="card">
      <h2>Ghi hôm nay</h2>
 <label>Ao<select id="lp">${pondOptions(data, data.ponds[0].id)}</select></label>
      <label>Ngày<input id="ld" type="date" value="${todayString()}"></label>
 <label>Loại<select id="lt">${Object.entries(LOG_TYPES).map(([k, v]) => `<option value="${k}">${v[0]} ${v[1]}</option>`).join('')}</select></label>
 <label>Giá trị <span id="lu" class="mute">kg</span><input id="lv" type="number" inputmode="decimal" step="any"></label>
      <label>Ghi chú<input id="ln" placeholder="Tên thuốc, dấu hiệu bất thường..."></label>
 <button class="btn" data-act="addLog">Lưu nhật ký</button></div>
 <div class="card">
      <h2>Lịch sử</h2>
      <label>Lọc theo ao<select id="lf"><option value="all">Tất cả ao</option>${pondOptions(data, logFilterPond)}</select></label>
 ${visibleLogs.length ? visibleLogs.map(l => {
        const t = LOG_TYPES[l.type];
        const p = data.ponds.find(x => x.id == l.pond);
        return `<div class="li"><span>${t[0]} <b>${t[1]}</b> ${l.val !== '' ? escapeHtml(l.val) + ' ' + t[2] : ''}<br><span class="mute">${formatDate(l.date)} · ${escapeHtml(p ? p.name : '')} ${escapeHtml(l.note)}</span></span><button class="btn alt sm" data-del="logs:${l.id}">Xóa</button></div>`;
    }).join('') : '<p class="mute">Chưa có nhật ký.</p>'}</div>${logChartCard(data)}</div>`;
}

// LIÊN HỆ
function renderContact() {
    const c = CONTACT;
    return `<div class="wrap pgx">
      <h1 class="ph">📞 Liên hệ</h1>
      <div class="grid">${[
        ['📍', 'Khu vực', c.place],
        ['📧', 'Email', c.email],
        ['☎️', 'Điện thoại', c.phone],
        ['💬', 'Zalo', c.zalo]
    ].filter(x => x[2]).map(x => `<div class="card"><span style="font-size:30px">${x[0]}</span>
      <h2>${x[1]}</h2>
      <p style="margin:0">${escapeHtml(x[2])}</p></div>`).join('')}</div>
 <div class="card">
      <h2>Gửi câu hỏi hoặc góp ý</h2>
      <label>Họ tên<input id="mn"></label>
      <label>Số điện thoại<input id="mp" type="tel" inputmode="tel"></label>
      <label>Nội dung<textarea id="mt" rows="4"></textarea></label>
 <button class="btn" data-act="sendMsg">Gửi</button>
      <p class="mute">${c.email ? 'Thư sẽ mở trong ứng dụng email của bạn.' : 'Chưa kết nối máy chủ, tin nhắn chỉ được lưu trên máy này.'}${store.msgs.length ? ` Đã lưu ${store.msgs.length} tin.` : ''}</p></div></div>`;
}

// Các thao tác khi bấm nút. Tên khớp với data-act trong HTML, ví dụ
// data-act="addPond" gọi actions.addPond().
const actions = {
    menu() {
        $('#dr').classList.toggle('open');
    },
    feedA() {
        showToast('Đang tải cảnh báo...');
        loadAlertFeed();
    },
    demoA() {
        if (alertFeed.demo) {
            loadAlertFeed();
            return;
        }
        alertFeed.demo = true;
        alertFeed.st = 'demo';
        alertFeed.src = 'MINH HỌA';
        alertFeed.upd = '';
        alertFeed.items = ALERT_DEMO.map((x, i) => ({ id: 'd' + i, kind: x[0], lv: x[1], where: x[2], note: x[3], url: '', date: todayString(), auto: 1 }));
        renderPage();
    },
    feed() {
        showToast('Đang tải bảng giá...');
        loadPriceFeed();
    },
    demo() {
        if (priceFeed.demo) {
            loadPriceFeed();
            return;
        }
        priceFeed.demo = true;
        priceFeed.st = 'demo';
        priceFeed.src = PRICE_DEMO.src;
        priceFeed.upd = '';
        priceFeed.items = PRICE_DEMO.items.map((x, i) => ({ id: 'd' + i, item: x[0], v: x[1], where: 'minh họa', date: todayString(), auto: 1 }));
        renderPage();
    },
    async exportPrices() {
        const data = getData();
        const items = PRICE_ITEMS.map(x => {
            const a = data.prices.filter(p => p.item == x[0]).sort(sortByDate);
            const l = a[a.length - 1];
            return l && { item: l.item, v: l.v, where: l.where, date: l.date };
        }).filter(Boolean);
        const t = JSON.stringify({ source: 'Tên đơn vị cập nhật', updated: new Date().toISOString(), items }, null, 1);
        $('#px').value = t;
        try {
            await navigator.clipboard.writeText(t);
            showToast('Đã sao chép bảng giá');
        }
        catch (e) {
            showToast('Hãy chép nội dung trong ô');
        }
    },
    addCost() {
        const a = +$('#ca').value;
        if (!(a > 0)) {
            showToast('Nhập số tiền');
            return;
        }
        getData().costs.push({
            id: Date.now(),
            pond: +$('#cp').value,
            date: $('#cd').value || todayString(),
            cat: $('#cc').value,
            amt: a,
            note: $('#cn').value.trim()
        });
        saveStore();
        showToast('Đã lưu khoản');
        renderPage();
    },
    addPrice() {
        const v = +$('#pv').value;
        if (!(v > 0)) {
            showToast('Nhập giá');
            return;
        }
        const data = getData();
        const n = $('#pi').value;
        data.prices.push({ id: Date.now(), item: n, v, where: $('#pl').value.trim(), date: todayString() });
        const w = +$('#pw').value;
        if (w > 0)
            data.watch[n] = w;
        saveStore();
        showToast('Đã lưu giá');
        renderPage();
    },
    addAlert() {
        const w = $('#aw').value.trim();
        if (!w) {
            showToast('Nhập nơi xảy ra');
            return;
        }
        getData().alerts.push({
            id: Date.now(),
            kind: $('#ak').value,
            lv: $('#al').value,
            where: w,
            note: $('#an').value.trim(),
            date: todayString()
        });
        saveStore();
        showToast('Đã đăng cảnh báo');
        renderPage();
    },
    addPond() {
        const n = $('#pn').value.trim();
        if (!n) {
            showToast('Nhập tên ao');
            return;
        }
        getData().ponds.push({
            id: Date.now(),
            name: n,
            sp: $('#ps').value,
            area: +$('#pa').value || 0,
            stock: $('#pd').value,
            note: $('#pt').value.trim()
        });
        saveStore();
        showToast('Đã lưu ao');
        renderPage();
    },
    addLog() {
        const v = $('#lv').value.trim();
        const n = $('#ln').value.trim();
        if (!v && !n) {
            showToast('Nhập giá trị hoặc ghi chú');
            return;
        }
        getData().logs.push({
            id: Date.now(),
            pond: +$('#lp').value,
            date: $('#ld').value || todayString(),
            type: $('#lt').value,
            val: v,
            note: n
        });
        saveStore();
        showToast('Đã lưu nhật ký');
        renderPage();
    },
    addTip() {
        const t = $('#gt').value.trim();
        if (!t) {
            showToast('Nhập nội dung ghi chú');
            return;
        }
        const data = getData();
        data.tips = data.tips || [];
        data.tips.push({ id: Date.now(), sp: selectedSpecies, t, date: todayString() });
        saveStore();
        showToast('Đã lưu ghi chú');
        renderPage();
    },
    sendMsg() {
        const n = $('#mn').value.trim();
        const p = $('#mp').value.trim();
        const t = $('#mt').value.trim();
        if (!t) {
            showToast('Nhập nội dung');
            return;
        }
        store.msgs.push({ n, p, t, d: todayString() });
        saveStore();
        showToast('Đã lưu tin nhắn');
        if (CONTACT.email)
            location.href = 'mailto:' + CONTACT.email + '?subject=' + encodeURIComponent('Liên hệ Sổ Ao') + '&body=' + encodeURIComponent(t + '\n\n' + n + ' ' + p);
        else
            renderPage();
    }
};

document.addEventListener('click', e => {
    const t = e.target.closest('[data-go],[data-act],[data-del],[data-gs]');
    if (e.target.id == 'dr') {
        actions.menu();
        return;
    }
    if (!t)
        return;
    if (t.dataset.go) {
        goTo(t.dataset.go);
        return;
    }
    if (t.dataset.gs) {
        selectedSpecies = t.dataset.gs;
        renderPage();
        return;
    }
    if (t.dataset.del) {
        if (!t.dataset.arm) {
            t.dataset.arm = 1;
            t.textContent = 'Chạm lại để xóa';
            return;
        }
        const [k, id] = t.dataset.del.split(':');
        const data = getData();
        data[k] = data[k].filter(x => x.id != id);
        if (k == 'ponds') {
            data.logs = data.logs.filter(l => l.pond != id);
            data.costs = data.costs.filter(c => c.pond != id);
        }
        saveStore();
        renderPage();
        return;
    }
    actions[t.dataset.act] && actions[t.dataset.act]();
});

document.addEventListener('change', e => {
    const t = e.target;
    if (t.id == 'lt')
        $('#lu').textContent = LOG_TYPES[t.value][2] || '';
    if (t.id == 'sm') {
        chartMetric = t.value;
        renderPage();
    }
    if (t.id == 'lf') {
        logFilterPond = t.value;
        renderPage();
    }
});

// Chuyển trang: khác file thì mở file mới, cùng file thì vẽ lại ngay.
function goTo(p) {
    const fileOf = q => FILES[q] ? q : 'index';
    const inHtml = THIS_PAGE in FILES;
    if (fileOf(p) != fileOf(THIS_PAGE)) {
        location.href = FILES[p] ? (inHtml ? '' : 'html/') + FILES[p] + '.html' : (inHtml ? '../index.html' : 'index.html') + (p == 'home' ? '' : '#' + p);
        return;
    }
    currentPage = p;
    if (p == 'price')
        loadPriceFeed();
    if (p == 'alert')
        loadAlertFeed();
    $('#dr').classList.remove('open');
    if (!inHtml) {
        try {
            history.replaceState(null, '', '#' + p);
        }
        catch (e) { }
    }
    renderPage();
    scrollTo(0, 0);
}

// Vẽ lại trang hiện tại và các menu.
function renderPage() {
    const pageFunction = {
        home: renderHome,
        guide: renderGuide,
        pond: renderPond,
        log: renderLog,
        cost: renderCost,
        price: renderPrice,
        alert: renderAlert,
        contact: renderContact
    }[currentPage] || renderHome;
    const menuButton = (x, cls) => `<button data-go="${x[0]}" class="${currentPage == x[0] ? 'on' : ''}" ${currentPage == x[0] ? 'aria-current="page"' : ''}>${cls == 'b' ? `<span aria-hidden="true">${x[1]}</span>${SHORT_NAMES[x[0]] || x[2]}` : `${x[1]} ${x[2]}`}</button>`;
    $('#app').innerHTML = `<div class="pg">${pageFunction()}</div>`;
    $('#hl').innerHTML = PAGES.map(x => menuButton(x)).join('');
    $('#dl').innerHTML = PAGES.map(x => menuButton(x)).join('');
    $('#bb').innerHTML = PAGES.filter(x => BOTTOM_MENU.includes(x[0])).map(x => menuButton(x, 'b')).join('');
}

try {
    const h = THIS_PAGE in FILES ? '' : location.hash.slice(1);
    if (!FILES[h] && PAGES.some(p => p[0] === h))
        currentPage = h;
}

catch (e) { }

renderPage();

loadPriceFeed();

loadAlertFeed();
