window.Utils = {
  /**
   * Sinh UUID v4. Dùng crypto.randomUUID nếu có, fallback Math.random.
   */
  generateUUID() {
    if (window.crypto && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
      const r = (Math.random() * 16) | 0;
      const v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  },

  /**
   * ISO datetime hiện tại (UTC). Google Sheets lưu dạng chuỗi.
   */
  nowISO() {
    return new Date().toISOString();
  },

  /**
   * Ngày hiện tại dạng yyyy-mm-dd (theo giờ máy người dùng).
   */
  todayVNDate() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  },

  /**
   * Format datetime ISO → dd/mm/yyyy HH:mm (giờ máy người dùng).
   */
  formatDateTime(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso);
    const pad = (n) => String(n).padStart(2, '0');
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  },

  /**
   * Format ngày (yyyy-mm-dd hoặc ISO) → dd/mm/yyyy.
   */
  formatDate(str) {
    if (!str) return '';
    // Tránh parse yyyy-mm-dd thành UTC midnight → lệch ngày
    if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
      const [y, m, d] = str.split('-');
      return `${d}/${m}/${y}`;
    }
    const d = new Date(str);
    if (isNaN(d.getTime())) return String(str);
    const pad = (n) => String(n).padStart(2, '0');
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
  },

  /**
   * Format tiền tệ VNĐ.
   */
  formatCurrency(num) {
    if (num === '' || num === null || num === undefined) return '';
    const n = Number(num);
    if (isNaN(n)) return '';
    return n.toLocaleString('vi-VN') + ' ₫';
  },

  /**
   * Chuẩn hóa tiếng Việt: bỏ dấu, lowercase, trim, gộp khoảng trắng.
   * Ví dụ: "Nguyễn  Văn   A" → "nguyen van a"
   */
  normalizeVietnamese(str) {
    if (!str) return '';
    return String(str)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .toLowerCase()
      .trim()
      .replace(/\s+/g, ' ');
  },

  /**
   * Chuẩn hóa số điện thoại: chỉ giữ chữ số.
   */
  normalizePhoneNumber(phone) {
    if (!phone) return '';
    return String(phone).replace(/\D/g, '');
  },

  /**
   * Debounce: trì hoãn thực thi hàm cho tới khi ngừng gọi trong `delay` ms.
   */
  debounce(fn, delay) {
    let timer;
    return function (...args) {
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(this, args), delay);
    };
  },

  /**
   * Escape HTML để chống XSS khi render template.
   */
  escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  },

  /**
   * Tạo chuỗi rút gọn cho ID hiển thị (8 ký tự đầu).
   */
  shortId(id) {
    if (!id) return '';
    return String(id).slice(0, 8) + '...';
  }
};
