/**
 * CẤU HÌNH ỨNG DỤNG
 * Đọc README.md để biết cách lấy các giá trị bên dưới.
 * KHÔNG đưa Client Secret hoặc access token cố định vào file này.
 */
window.CONFIG = {
  // OAuth 2.0 Client ID (Web application) — KHÔNG phải Client Secret
  OAUTH_CLIENT_ID: 'YOUR_CLIENT_ID.apps.googleusercontent.com',

  // Spreadsheet ID — phần giữa URL Google Sheets
  SPREADSHEET_ID: 'YOUR_SPREADSHEET_ID',

  // Scope tối thiểu để đọc/ghi Google Sheets
  SCOPES: 'https://www.googleapis.com/auth/spreadsheets',

  // Tên các Sheet trong Spreadsheet
  SHEETS: {
    CUSTOMERS: 'Customers',
    PHONES: 'Phones'
  },

  // Header (thứ tự cột bắt buộc, không đổi thứ tự)
  HEADERS: {
    CUSTOMERS: [
      'id', 'fullName', 'phone', 'product', 'purchaseDate',
      'paymentMethod', 'cashAmount', 'downPayment', 'monthlyPayment',
      'installmentMonths', 'createdAt', 'updatedAt', 'isDeleted'
    ],
    PHONES: [
      'id', 'name', 'brand', 'price', 'hasNFC',
      'createdAt', 'updatedAt', 'isDeleted'
    ]
  },

  TIMEZONE: 'Asia/Ho_Chi_Minh',

  // Debounce cho ô tìm kiếm (ms)
  SEARCH_DEBOUNCE: 350,

  // Giới hạn kết quả hiển thị tối đa (nếu muốn Load More sau này)
  PAGE_SIZE: 50
};
