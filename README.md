# Sổ Ao – Website hỗ trợ hộ nuôi thủy sản quy mô nhỏ ở ĐBSCL

Đồ án cơ sở ngành: thiết kế website giúp hộ nuôi thủy sản quy mô nhỏ tra cứu kỹ thuật, ghi nhật ký, theo dõi chi phí, giá và cảnh báo dịch bệnh. Ưu tiên điện thoại (mobile-first).

> Tác giả: _(điền họ tên, mã số sinh viên, giảng viên hướng dẫn)_

## Cấu trúc thư mục

```
so-ao/
├── index.html          Trang chủ, Cẩm nang kỹ thuật, Cảnh báo dịch bệnh, Liên hệ
├── html/
│   ├── ao-nuoi.html    Quản lý ao nuôi
│   ├── nhat-ky.html    Nhật ký nuôi (kèm biểu đồ)
│   ├── chi-phi.html    Quản lý chi phí
│   └── gia.html        Giá thị trường
├── css/
│   └── style.css       Giao diện, màu sắc, chế độ sáng/tối
├── js/
│   └── script.js       Toàn bộ chức năng
├── prices.json         Bảng giá chung (cán bộ cập nhật)
├── alerts.json         Cảnh báo dịch bệnh (cán bộ cập nhật)
└── README.md
```

Các trang dùng chung một `script.js` và một `style.css`. Trang nào được mở thì `script.js` đọc thuộc tính `data-page` ở thẻ `<body>` để vẽ đúng nội dung. Dữ liệu người dùng dùng chung giữa các trang vì cùng lưu trong trình duyệt.

## Cách đọc code

`js/script.js` được sắp từ trên xuống theo thứ tự sau, mỗi hàm đều có chú thích một dòng:

1. Cài đặt chung, hàm tiện ích, dữ liệu lưu trong trình duyệt (`store`, `saveStore`, `getData`)
2. Danh sách cố định: `PAGES` (menu), `SPECIES_LIST`, `LOG_TYPES`, `COST_CATEGORIES`, `PRICE_ITEMS`
3. Nội dung cẩm nang: `COMMON_STEPS`, `SPECIES_GUIDE`
4. Hàm vẽ thành phần nhỏ: `statBox`, `lineChart`, `barChart`
5. Nguồn giá và cảnh báo tự động: `loadPriceFeed`, `loadAlertFeed`
6. Hàm vẽ từng trang: `renderHome`, `renderGuide`, `renderPond`, `renderLog`, `renderCost`, `renderPrice`, `renderAlert`, `renderContact`
7. Xử lý bấm nút (`actions`), chuyển trang (`goTo`), vẽ lại (`renderPage`) và khởi động

Cách hoạt động, ví dụ khi bấm "Lưu ao": nút có `data-act="addPond"` gọi `actions.addPond()`, hàm này lưu vào `store` bằng `saveStore()`, rồi `renderPage()` vẽ lại trang. Mỗi hàm `renderXxx()` trả về một đoạn HTML, `renderPage()` đưa đoạn đó vào thẻ `<main id="app">`.

Dữ liệu người dùng nằm trong `store.d`, gồm `ponds` (ao), `logs` (nhật ký), `costs` (chi phí), `prices` (giá nhập tay), `watch` (mức báo giá), `alerts` (cảnh báo nhập tay), `tips` (ghi chú kỹ thuật).

Lưu ý: một số dòng HTML trong các hàm `renderXxx()` còn dài vì HTML được viết trong chuỗi mẫu của JavaScript. Bản gộp một file (`so-ao-web.html`, dùng cho đường link xem nhanh) được ghép từ đúng mã nguồn này, chỉ thêm thuộc tính `data-single` để mọi trang chạy trong một file.

## Chức năng

| Chức năng | Nằm ở | Nội dung chính |
|---|---|---|
| Trang chủ | `index.html` | Tóm tắt, nhắc ghi nhật ký, cảnh báo mới nhất, lối tắt |
| Cẩm nang kỹ thuật | `index.html#guide` | Kỹ thuật theo loài, thông số tham khảo, so với nhật ký, ghi chú riêng |
| Quản lý ao nuôi | `html/ao-nuoi.html` | Thêm, xóa ao, loài nuôi, diện tích, ngày tuổi |
| Nhật ký nuôi | `html/nhat-ky.html` | Cho ăn, mặn, pH, nhiệt độ, mực nước, thu hoạch...; biểu đồ 14 ngày |
| Quản lý chi phí | `html/chi-phi.html` | Chi, thu, lãi lỗ, giá thành mỗi ký |
| Giá thị trường | `html/gia.html` | Giá tôm, cá, thức ăn; xu hướng; mức báo giá; nguồn tự động |
| Cảnh báo dịch bệnh | `index.html#alert` | Cảnh báo từ file, tin bà con nhập, cách nhận biết bệnh |
| Liên hệ | `index.html#contact` | Thông tin liên hệ, gửi góp ý |

## Cách chạy

1. Mở `index.html` bằng trình duyệt là xem được ngay. Ở cách này trình duyệt chặn đọc `prices.json` và `alerts.json`, nên phần giá và cảnh báo tự động báo "Chưa kết nối".
2. Để chạy đầy đủ, đưa cả thư mục lên một máy chủ web, ví dụ GitHub Pages (Settings → Pages → Deploy from a branch → main, thư mục root). Giữ nguyên cấu trúc thư mục.
3. Muốn xem thử giao diện giá và cảnh báo khi chưa có file, bấm "Xem thử với dữ liệu minh họa" ở trang Giá thị trường hoặc Cảnh báo. Dữ liệu này có nhãn minh họa, không phải số thật.

## Cập nhật giá và cảnh báo

Người quản lý (cán bộ khuyến nông, hợp tác xã, chi cục) sửa hai file ở thư mục gốc, mọi người mở lại trang là thấy.

`prices.json`: tên loại phải đúng là `Tôm thẻ`, `Tôm sú`, `Cá tra`, `Cá lóc`, `Thức ăn tôm` hoặc `Thức ăn cá`; giá là số thuần.

```json
{
  "source": "Tên đơn vị cập nhật",
  "updated": "2026-10-06T08:00:00+07:00",
  "items": [
    { "item": "Tôm thẻ", "v": 90000, "where": "Cà Mau, cỡ 50 con/kg", "date": "2026-10-06" }
  ]
}
```

`alerts.json`: mức độ là `Thông tin`, `Chú ý` hoặc `Khẩn`; `url` (không bắt buộc) phải bắt đầu bằng `https://`.

```json
{
  "source": "Tên đơn vị cập nhật",
  "updated": "2026-10-06T08:00:00+07:00",
  "items": [
    { "kind": "Bệnh đốm trắng", "lv": "Chú ý", "where": "Xã A", "note": "Nội dung do cán bộ ghi", "date": "2026-10-06", "url": "https://..." }
  ]
}
```

(Các số và nội dung trong ví dụ chỉ để minh họa định dạng. Hãy thay bằng thông tin thật từ nguồn đáng tin.)

## Giới hạn của bản thử nghiệm

- **Dữ liệu người dùng** (ao, nhật ký, chi phí, giá nhập tay) chỉ lưu trong trình duyệt của từng thiết bị, chưa đồng bộ giữa các máy và mất nếu xóa dữ liệu trình duyệt. Chưa có tài khoản đăng nhập.
- **Giá không phải thời gian thực.** Độ mới phụ thuộc vào người cập nhật `prices.json`.
- **Cảnh báo dịch bệnh** hiện hiện nội dung file `alerts.json` do người quản lý khai báo. App không tự xác minh nguồn và chưa nối trực tiếp với cơ quan thú y hay thủy sản.
- **Cẩm nang kỹ thuật** là thông tin tham khảo từ tài liệu nghiên cứu và quy định, mỗi vùng có điều kiện khác nhau. Không thay tư vấn của kỹ thuật viên, không đưa liều thuốc hay hóa chất.
- Thông tin liên hệ ở trang Liên hệ chưa điền; sửa đối tượng `CONTACT` ở đầu `js/script.js`.

## Hướng phát triển

- Máy chủ và cơ sở dữ liệu để đồng bộ dữ liệu giữa các thiết bị, thêm đăng nhập thật.
- Nối nguồn giá có bản quyền và bản tin chính thức của cơ quan thủy sản, thú y địa phương.
- Gửi cảnh báo qua SMS hoặc Zalo, hỏi đáp có chuyên gia trả lời.
- Khảo sát hộ nuôi thật để kiểm chứng và điều chỉnh các chức năng.
