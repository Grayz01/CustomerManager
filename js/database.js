window.Database = {
  /**
   * Đọc toàn bộ giá trị của một Sheet (tối đa cột A–Z).
   */
  async getSheetValues(sheetName) {
    const range = sheetName + '!A:Z';
    const url =
      'https://sheets.googleapis.com/v4/spreadsheets/' +
      CONFIG.SPREADSHEET_ID +
      '/values/' + encodeURIComponent(range);
    const data = await GoogleAPI.request(url);
    return (data && data.values) ? data.values : [];
  },

  /**
   * Đọc Sheet → mảng object, mỗi object có `_rowIndex` (1-based, tính cả header).
   * Bỏ dòng 0 (header).
   */
  async getSheetRows(sheetName) {
    const values = await this.getSheetValues(sheetName);
    if (values.length <= 1) return [];
    const headers = values[0];
    const rows = [];
    for (let i = 1; i < values.length; i++) {
      const row = values[i] || [];
      const obj = { _rowIndex: i + 1 };
      for (let j = 0; j < headers.length; j++) {
        const h = headers[j];
        if (!h) continue;
        obj[h] = (row[j] !== undefined && row[j] !== null) ? row[j] : '';
      }
      rows.push(obj);
    }
    return rows;
  },

  /**
   * Append một dòng mới vào cuối Sheet.
   */
  async appendRow(sheetName, headers, values) {
    const range = sheetName + '!A:A';
    const url =
      'https://sheets.googleapis.com/v4/spreadsheets/' +
      CONFIG.SPREADSHEET_ID +
      '/values/' + encodeURIComponent(range) +
      ':append?valueInputOption=RAW&insertDataOption=INSERT_ROWS';
    return GoogleAPI.request(url, {
      method: 'POST',
      body: JSON.stringify({ values: [values] })
    });
  },

  /**
   * Ghi đè một dòng cụ thể theo rowIndex (1-based, tính cả header).
   */
  async updateRow(sheetName, rowIndex, headers, values) {
    const lastCol = this.colLetter(headers.length);
    const range = sheetName + '!A' + rowIndex + ':' + lastCol + rowIndex;
    const url =
      'https://sheets.googleapis.com/v4/spreadsheets/' +
      CONFIG.SPREADSHEET_ID +
      '/values/' + encodeURIComponent(range) +
      '?valueInputOption=RAW';
    return GoogleAPI.request(url, {
      method: 'PUT',
      body: JSON.stringify({ values: [values] })
    });
  },

  /**
   * Chuyển số cột (1-based) → chữ cái (A, B, ..., Z, AA, ...).
   */
  colLetter(n) {
    let s = '';
    while (n > 0) {
      n = n - 1;
      s = String.fromCharCode(65 + (n % 26)) + s;
      n = Math.floor(n / 26);
    }
    return s;
  },

  /**
   * Kiểm tra quyền truy cập Spreadsheet. Trả về metadata nếu thành công.
   */
  async checkAccess() {
    const url =
      'https://sheets.googleapis.com/v4/spreadsheets/' +
      CONFIG.SPREADSHEET_ID;
    return GoogleAPI.request(url);
  }
};
