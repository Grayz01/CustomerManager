window.GoogleAPI = {
  _token: null,

  setToken(token) {
    this._token = token;
  },

  getToken() {
    return this._token;
  },

  /**
   * Gọi Google Sheets API với Bearer token.
   * Xử lý lỗi 401 / 403 và trả về JSON.
   */
  async request(url, options) {
    options = options || {};
    if (!this._token) {
      throw new Error('Chưa xác thực. Vui lòng đăng nhập.');
    }

    const headers = Object.assign({
      'Authorization': 'Bearer ' + this._token,
      'Content-Type': 'application/json'
    }, options.headers || {});

    let res;
    try {
      res = await fetch(url, Object.assign({}, options, { headers: headers }));
    } catch (netErr) {
      throw new Error('Lỗi kết nối mạng: ' + netErr.message);
    }

    if (res.status === 401) {
      if (window.Auth && typeof Auth.handleUnauthorized === 'function') {
        Auth.handleUnauthorized();
      }
      throw new Error('Phiên đăng nhập hết hạn. Vui lòng đăng nhập lại.');
    }

    if (res.status === 403) {
      throw new Error('Không có quyền truy cập dữ liệu. Vui lòng kiểm tra quyền trên Google Sheet.');
    }

    if (res.status === 404) {
      throw new Error('Không tìm thấy tài nguyên. Kiểm tra Spreadsheet ID hoặc tên Sheet.');
    }

    if (!res.ok) {
      let msg = 'Lỗi API (' + res.status + ')';
      try {
        const err = await res.json();
        if (err && err.error && err.error.message) {
          msg += ': ' + err.error.message;
        }
      } catch (e) { /* ignore */ }
      throw new Error(msg);
    }

    if (res.status === 204) return null;
    try {
      return await res.json();
    } catch (e) {
      return null;
    }
  }
};
