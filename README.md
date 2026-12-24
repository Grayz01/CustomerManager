# Customer Manager

Ứng dụng web mobile-first quản lý khách hàng (lịch sử mua hàng điện máy) và danh mục điện thoại.

- **Frontend:** HTML5 + CSS3 + JavaScript ES6+ (thuần, không framework).
- **Hosting:** GitHub Pages (miễn phí).
- **Database:** Google Sheets (lưu trên tài khoản Google của bạn).
- **Xác thực:** Google Identity Services – OAuth 2.0 (implicit flow).
- **API:** Google Sheets API v4.

---

## 1. KIẾN TRÚC TỔNG QUAN
Người dùng (trình duyệt)
│
├─ Đăng nhập Google (OAuth 2.0) → access_token (trong bộ nhớ)
│
└─ Gọi Google Sheets API v4 (Bearer token)
│
└─ Spreadsheet của bạn (Customers + Phones)

text

- **Không có backend server riêng.**
- **Không có token cố định trong mã nguồn.**
- Access token chỉ lưu trong bộ nhớ phiên làm việc, không lưu localStorage.
- Token hết hạn (thường 1 giờ) → ứng dụng yêu cầu đăng nhập lại.

---

## 2. CHUẨN BỊ GOOGLE CLOUD (làm 1 lần)

### Bước 1 — Tạo Google Cloud Project

1. Truy cập https://console.cloud.google.com/
2. Nhấn **Select a project** → **New Project**.
3. Đặt tên (vd: `Customer Manager`), nhấn **Create**.
4. Chọn project vừa tạo.

### Bước 2 — Bật Google Sheets API

1. Menu → **APIs & Services** → **Library**.
2. Tìm `Google Sheets API` → nhấn **Enable**.

### Bước 3 — Cấu hình OAuth Consent Screen

1. **APIs & Services** → **OAuth consent screen**.
2. Chọn **External** → **Create**.
3. Điền:
   - **App name:** Customer Manager
   - **User support email:** email của bạn
   - **Developer contact information:** email của bạn
4. Nhấn **Save and Continue** qua các bước.
5. **Scopes:** nhấn **Add or remove scopes** → thêm:
https://www.googleapis.com/auth/spreadsheets

text
→ **Update** → **Save and Continue**.
6. **Test users** (nếu app ở trạng thái Testing):
- Nhấn **Add users** → thêm email Google của bạn (và email của người khác nếu muốn họ dùng thử).
- **Lưu ý:** Ở trạng thái Testing, chỉ các email trong danh sách Test users mới đăng nhập được.

### Bước 4 — Tạo OAuth Client ID

1. **APIs & Services** → **Credentials** → **+ CREATE CREDENTIALS** → **OAuth client ID**.
2. **Application type:** `Web application`.
3. **Name:** `Customer Manager Web`.
4. **Authorized JavaScript origins:**
- Thêm `https://<username>.github.io` (không có dấu `/` cuối).
- Nếu chạy local để test, thêm thêm `http://localhost:8080` (hoặc port bạn dùng).
5. **Authorized redirect URIs:** để trống (implicit flow không cần redirect URI).
6. Nhấn **Create**.
7. Copy **Client ID** (dạng `xxxxx.apps.googleusercontent.com`).
> **KHÔNG copy Client Secret.** Ứng dụng không dùng Client Secret.

---

## 3. CHUẨN BỊ GOOGLE SPREADSHEET

### Bước 1 — Tạo Spreadsheet

1. Truy cập https://sheets.new/ để tạo Spreadsheet mới.
2. Đặt tên (vd: `Customer Manager Data`).
3. **Không chia sẻ công khai** (không set "Anyone with the link").

### Bước 2 — Tạo Sheet `Customers`

1. Nhấn **+** ở cuối cửa sổ Sheets để tạo sheet mới, đặt tên chính xác: `Customers`.
2. Dòng 1 (header), điền đúng thứ tự 13 cột:

| A | B | C | D | E | F | G | H | I | J | K | L | M |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| id | fullName | phone | product | purchaseDate | paymentMethod | cashAmount | downPayment | monthlyPayment | installmentMonths | createdAt | updatedAt | isDeleted |

### Bước 3 — Tạo Sheet `Phones`

Tạo sheet mới, đặt tên chính xác: `Phones`.
Dòng 1 (header), điền đúng thứ tự 8 cột:

| A | B | C | D | E | F | G | H |
|---|---|---|---|---|---|---|---|
| id | name | brand | price | hasNFC | createdAt | updatedAt | isDeleted |

### Bước 4 — Lấy Spreadsheet ID

Nhìn URL trình duyệt khi đang mở Sheet:
https://docs.google.com/spreadsheets/d/1AbCdEfGh...XyZ/edit
└─ ID nằm giữa /d/ và /edit ─┘

text

Copy đoạn ID đó.

---

## 4. CẤU HÌNH ỨNG DỤNG

Mở file `js/config.js`, thay 2 giá trị:

```javascript
OAUTH_CLIENT_ID: 'YOUR_CLIENT_ID.apps.googleusercontent.com',
SPREADSHEET_ID: 'YOUR_SPREADSHEET_ID',
Bằng giá trị bạn đã có ở bước 2 và bước 3.

Bảo mật:

Không đưa Client Secret vào mã nguồn.

Không hardcode access token.

Không commit file chứa token tạm thời (nếu có) lên GitHub.

5. TRIỂN KHAI LÊN GITHUB PAGES
Bước 1 — Tạo Repository
Đăng nhập https://github.com/ → + → New repository.

Đặt tên (vd: customer-manager), chọn Public.

Create repository.

Bước 2 — Upload mã nguồn
Cách 1 (khuyên dùng): dùng Git

bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/<username>/customer-manager.git
git push -u origin main
Cách 2: kéo thả file trên giao diện GitHub (Add file → Upload files).

Nhớ tạo đủ các thư mục css/, js/, assets/icons/ đúng cấu trúc.

Bước 3 — Bật GitHub Pages
Vào repository → Settings → Pages.

Source: Deploy from a branch.

Branch: main → / (root) → Save.

Chờ ~1 phút. URL sẽ hiển thị:

text
https://<username>.github.io/customer-manager/
Bước 4 — Cập nhật Authorized JavaScript Origins
Quay lại Google Cloud Console → Credentials → chọn OAuth Client ID vừa tạo → Edit:

Thêm origin chính xác của GitHub Pages (không có dấu / cuối):

text
https://<username>.github.io
Nếu trang chạy ở dạng <username>.github.io/<repo>/, origin vẫn chỉ là https://<username>.github.io. Không thêm subpath.

Nhấn Save.

6. KIỂM THỬ
Mở URL GitHub Pages trên trình duyệt.

Nhấn Đăng nhập bằng Google → chọn tài khoản đã thêm vào Test users.

Cấp quyền truy cập Google Sheets khi được hỏi.

Nếu thành công, giao diện chính xuất hiện với 2 tab (Khách hàng / Điện thoại).

Kịch bản kiểm thử
Module Khách hàng

□ Vừa vào: khu vực kết quả trống (hiển thị hướng dẫn).
□ Gõ tên → có kết quả / không có kết quả.
□ Gõ SĐT → tìm được.
□ Xóa hết ô tìm kiếm → về trạng thái trống.
□ Thêm khách hàng mới → xuất hiện trong Sheet Customers.
□ Thêm giao dịch mới cho SĐT đã tồn tại:
Họ tên tự động điền.

Bản ghi cũ không bị ghi đè.

Sinh UUID mới.

□ Nhấn "Xem lịch sử mua hàng" → hiển thị tất cả giao dịch của SĐT đó.
□ Sửa giao dịch → updatedAt đổi, createdAt không đổi.
□ Xóa → isDeleted chuyển thành true, không hiển thị trong tìm kiếm.
Module Điện thoại

□ Vừa vào module: danh sách trống.
□ Tìm theo tên chính xác / một phần / không dấu.
□ Tìm "A56" → ra "Samsung Galaxy A56 5G".
□ Lọc giá từ–đến.
□ Lọc NFC.
□ Kết hợp cả 3 điều kiện.
□ Kiểm tra giá min > max → hiển thị lỗi.
□ Xóa toàn bộ điều kiện → về trạng thái trống.
□ CRUD đầy đủ.
Xác thực & bảo mật

□ Đăng xuất → trở về màn hình đăng nhập.
□ Token hết hạn → thông báo yêu cầu đăng nhập lại.
□ Tài khoản Google không có quyền trên Spreadsheet → thông báo 403.
□ Spreadsheet không được chia sẻ công khai.
7. XỬ LÝ SỰ CỐ
Hiện tượng	Nguyên nhân	Cách khắc phục
"Chưa cấu hình OAuth Client ID"	Chưa sửa config.js	Điền OAUTH_CLIENT_ID
"Chưa cấu hình Spreadsheet ID"	Chưa sửa config.js	Điền SPREADSHEET_ID
redirect_uri_mismatch hoặc origin_mismatch	Chưa thêm origin GitHub Pages	Thêm https://<username>.github.io vào Authorized JavaScript origins
access_denied	Email chưa nằm trong Test users (khi app ở Testing)	Thêm email vào Test users hoặc Publish app
403 từ Sheets API	Tài khoản Google không có quyền trên Spreadsheet	Chia sẻ Spreadsheet cho chính tài khoản đó (quyền Editor)
404 từ Sheets API	Sai SPREADSHEET_ID hoặc sai tên Sheet	Kiểm tra lại ID và tên Customers / Phones (phân biệt hoa thường)
Dữ liệu không hiển thị	Chưa gõ từ khóa tìm kiếm (đây là yêu cầu INITIAL STATE)	Gõ từ khóa hoặc chọn bộ lọc
Số 0 đầu SĐT bị mất	—	Không xảy ra: SĐT lưu dạng chuỗi; kiểm tra định dạng cột trong Sheets (đặt Plain text)
Nút đăng nhập không hoạt động	Google Identity Services chưa tải	Kiểm tra kết nối mạng; reload trang
8. GHI CHÚ KỸ THUẬT
8.1. Google Sheets API không phải database transaction
Không có transaction ACID.

Các thao tác ghi có thể xung đột nếu nhiều người dùng cùng lúc.

UUID được dùng làm khóa chính để tránh trùng.

Trước khi update/delete, ứng dụng luôn đọc lại Sheet để tìm _rowIndex hiện tại của bản ghi (không lưu index lâu dài trong frontend).

8.2. Phân quyền
Ứng dụng không có hệ thống phân quyền riêng ở frontend.

Quyền truy cập dữ liệu phụ thuộc hoàn toàn vào quyền của tài khoản Google trên Spreadsheet.

Nếu cần phân vai trò hoặc bảo vệ logic bí mật → phải dùng backend có xác thực thực sự. Không thể bảo vệ logic bí mật bằng frontend tĩnh.

8.3. Cache & hiệu năng
Debounce 350ms cho ô tìm kiếm.

Request sequence chống kết quả trả về sai thứ tự.

Service Worker cache tài nguyên tĩnh (HTML/CSS/JS), không cache Google API.

Mỗi lần tìm kiếm đều đọc toàn bộ Sheet (đơn giản, chấp nhận được với dữ liệu vừa phải). Nếu dữ liệu lớn, có thể bổ sung cache cục bộ.

8.4. Soft delete
Xóa = đặt isDeleted = true, không xóa dòng.

Các truy vấn mặc định lọc isDeleted = true.

Có thể bổ sung chức năng Restore trong tương lai bằng cách đặt lại isDeleted = false.

9. CẬP NHẬT PHIÊN BẢN
Khi sửa code và push lên GitHub, tăng CACHE_NAME trong sw.js (vd cm-v1 → cm-v2) để buộc trình duyệt tải bản mới. Người dùng có thể cần hard reload (Ctrl+Shift+R) hoặc xóa cache trang.

10. GIẤY PHÉP
Dự án phục vụ mục đích nội bộ. Không có bảo hành. Tự chịu trách nhiệm về dữ liệu và cấu hình Google Cloud.
