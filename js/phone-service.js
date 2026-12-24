window.PhoneService = {
  HEADERS: CONFIG.HEADERS.PHONES,

  async readAll() {
    return Database.getSheetRows(CONFIG.SHEETS.PHONES);
  },

  rowToObj(row) {
    return {
      id: row.id,
      name: row.name,
      brand: row.brand,
      price: row.price,
      hasNFC: row.hasNFC === 'true' || row.hasNFC === true,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      isDeleted: row.isDeleted === 'true' || row.isDeleted === true,
      _rowIndex: row._rowIndex
    };
  },

  objToRow(obj) {
    return this.HEADERS.map(function (h) {
      const v = obj[h];
      if (v === undefined || v === null) return '';
      if (typeof v === 'boolean') return v ? 'true' : 'false';
      return String(v);
    });
  },

  /**
   * Tính điểm tương đồng fuzzy giữa tên điện thoại và từ khóa.
   *  100: khớp chính xác
   *   80: chứa từ khóa (substring)
   * 40–70: khớp token
   *   0–40: Levenshtein similarity
   *    0: không liên quan
   */
  fuzzyScore(name, query) {
    const n = Utils.normalizeVietnamese(name);
    const q = Utils.normalizeVietnamese(query);
    if (!q) return 0;

    if (n === q) return 100;
    if (n.indexOf(q) !== -1) return 80;

    const nTokens = n.split(' ');
    const qTokens = q.split(' ');
    let matched = 0;
    for (let i = 0; i < qTokens.length; i++) {
      const qt = qTokens[i];
      if (!qt) continue;
      for (let j = 0; j < nTokens.length; j++) {
        const nt = nTokens[j];
        if (!nt) continue;
        if (nt.indexOf(qt) !== -1 || qt.indexOf(nt) !== -1) {
          matched++;
          break;
        }
      }
    }
    if (matched > 0) {
      return 40 + (matched / qTokens.length) * 30;
    }

    const dist = this.levenshtein(n, q);
    const maxLen = Math.max(n.length, q.length);
    if (maxLen === 0) return 0;
    const sim = 1 - dist / maxLen;
    if (sim >= 0.6) return sim * 40;
    return 0;
  },

  levenshtein(a, b) {
    const m = a.length;
    const n = b.length;
    if (m === 0) return n;
    if (n === 0) return m;
    const dp = new Array(n + 1);
    for (let i = 0; i <= n; i++) dp[i] = i;
    for (let i = 1; i <= m; i++) {
      let prev = dp[0];
      dp[0] = i;
      for (let j = 1; j <= n; j++) {
        const tmp = dp[j];
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
        prev = tmp;
      }
    }
    return dp[n];
  },

  /**
   * Tìm kiếm kết hợp:
   *  - query: từ khóa (tùy chọn)
   *  - priceMin: number | null
   *  - priceMax: number | null
   *  - nfc: 'all' | 'true' | 'false'
   */
  async search(params) {
    params = params || {};
    const query = params.query || '';
    const priceMin = (params.priceMin === undefined || params.priceMin === null) ? null : Number(params.priceMin);
    const priceMax = (params.priceMax === undefined || params.priceMax === null) ? null : Number(params.priceMax);
    const nfc = params.nfc || 'all';

    const hasQuery = query && query.trim().length > 0;
    const hasPrice = priceMin !== null || priceMax !== null;
    const hasNFC = nfc !== 'all';

    // Initial state: không có điều kiện nào → trả về rỗng
    if (!hasQuery && !hasPrice && !hasNFC) return [];

    const all = await this.readAll();
    const list = all.map((r) => this.rowToObj(r)).filter((p) => !p.isDeleted);

    const results = [];
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      const price = Number(p.price);
      if (priceMin !== null && !isNaN(priceMin) && price < priceMin) continue;
      if (priceMax !== null && !isNaN(priceMax) && price > priceMax) continue;
      if (nfc === 'true' && !p.hasNFC) continue;
      if (nfc === 'false' && p.hasNFC) continue;

      let score = 0;
      if (hasQuery) {
        score = this.fuzzyScore(p.name, query);
        if (score === 0) score = this.fuzzyScore(p.brand, query);
        if (score < 20) continue;
      }

      results.push(Object.assign({}, p, { _score: score }));
    }

    results.sort(function (a, b) {
      if (b._score !== a._score) return b._score - a._score;
      const ua = a.updatedAt || '';
      const ub = b.updatedAt || '';
      return ub.localeCompare(ua);
    });

    return results;
  },

  async getById(id) {
    const all = await this.readAll();
    const row = all.find((r) => r.id === id);
    return row ? this.rowToObj(row) : null;
  },

  async create(data) {
    const now = Utils.nowISO();
    const obj = {
      id: Utils.generateUUID(),
      name: String(data.name || '').trim(),
      brand: String(data.brand || '').trim(),
      price: Number(data.price),
      hasNFC: data.hasNFC === true,
      createdAt: now,
      updatedAt: now,
      isDeleted: false
    };
    await Database.appendRow(CONFIG.SHEETS.PHONES, this.HEADERS, this.objToRow(obj));
    return obj;
  },

  async update(id, data) {
    const all = await this.readAll();
    const row = all.find((r) => r.id === id);
    if (!row) throw new Error('Không tìm thấy bản ghi');
    const existing = this.rowToObj(row);
    if (existing.isDeleted) {
      throw new Error('Bản ghi đã bị xóa, không thể chỉnh sửa');
    }

    const obj = Object.assign({}, existing, {
      name: String(data.name || '').trim(),
      brand: String(data.brand || '').trim(),
      price: Number(data.price),
      hasNFC: data.hasNFC === true,
      updatedAt: Utils.nowISO(),
      isDeleted: false
    });

    await Database.updateRow(CONFIG.SHEETS.PHONES, row._rowIndex, this.HEADERS, this.objToRow(obj));
    return obj;
  },

  async softDelete(id) {
    const all = await this.readAll();
    const row = all.find((r) => r.id === id);
    if (!row) throw new Error('Không tìm thấy bản ghi');
    const existing = this.rowToObj(row);
    if (existing.isDeleted) return existing;

    const obj = Object.assign({}, existing, {
      updatedAt: Utils.nowISO(),
      isDeleted: true
    });
    await Database.updateRow(CONFIG.SHEETS.PHONES, row._rowIndex, this.HEADERS, this.objToRow(obj));
    return obj;
  }
};
