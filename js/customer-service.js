window.CustomerService = {
  HEADERS: CONFIG.HEADERS.CUSTOMERS,

  async readAll() {
    return Database.getSheetRows(CONFIG.SHEETS.CUSTOMERS);
  },

  rowToObj(row) {
    return {
      id: row.id,
      fullName: row.fullName,
      phone: row.phone,
      product: row.product,
      purchaseDate: row.purchaseDate,
      paymentMethod: row.paymentMethod,
      cashAmount: row.cashAmount,
      downPayment: row.downPayment,
      monthlyPayment: row.monthlyPayment,
      installmentMonths: row.installmentMonths,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      isDeleted: row.isDeleted === 'true' || row.isDeleted === true,
      _rowIndex: row._rowIndex
    };
  },

  objToRow(obj) {
    const self = this;
    return this.HEADERS.map(function (h) {
      const v = obj[h];
      if (v === undefined || v === null) return '';
      if (typeof v === 'boolean') return v ? 'true' : 'false';
      return String(v);
    });
  },

  /**
   * Tìm kiếm khách hàng theo tên (có/không dấu) hoặc số điện thoại.
   * Bỏ qua bản ghi isDeleted = true.
   */
  async search(query) {
    const all = await this.readAll();
    const q = Utils.normalizeVietnamese(query);
    const qPhone = Utils.normalizePhoneNumber(query);

    if (!q && !qPhone) return [];

    return all
      .map((r) => this.rowToObj(r))
      .filter((c) => !c.isDeleted)
      .filter((c) => {
        const name = Utils.normalizeVietnamese(c.fullName);
        const phone = Utils.normalizePhoneNumber(c.phone);
        return (q && name.includes(q)) || (qPhone && phone.includes(qPhone));
      })
      .sort((a, b) => {
        const ca = a.createdAt || '';
        const cb = b.createdAt || '';
        return cb.localeCompare(ca);
      });
  },

  /**
   * Lấy tất cả giao dịch của một số điện thoại (lịch sử mua hàng).
   */
  async getByPhone(phone) {
    const all = await this.readAll();
    const p = Utils.normalizePhoneNumber(phone);
    if (!p) return [];
    return all
      .map((r) => this.rowToObj(r))
      .filter((c) => !c.isDeleted)
      .filter((c) => Utils.normalizePhoneNumber(c.phone) === p)
      .sort((a, b) => {
        const da = a.purchaseDate || '';
        const db = b.purchaseDate || '';
        return db.localeCompare(da);
      });
  },

  /**
   * Lấy bản ghi hợp lệ gần nhất của một số điện thoại.
   */
  async findLatestByPhone(phone) {
    const list = await this.getByPhone(phone);
    if (!list.length) return null;
    // Ưu tiên createdAt mới nhất
    return list.slice().sort((a, b) => {
      const ca = a.createdAt || '';
      const cb = b.createdAt || '';
      return cb.localeCompare(ca);
    })[0];
  },

  async getById(id) {
    const all = await this.readAll();
    const row = all.find((r) => r.id === id);
    return row ? this.rowToObj(row) : null;
  },

  /**
   * Tạo giao dịch mới. LUÔN sinh UUID mới, luôn tạo dòng mới.
   * Không cập nhật đè bản ghi trùng SĐT.
   */
  async create(data) {
    const now = Utils.nowISO();
    const isCash = data.paymentMethod === 'CASH';
    const isInstallment = data.paymentMethod === 'INSTALLMENT';
    const obj = {
      id: Utils.generateUUID(),
      fullName: String(data.fullName || '').trim(),
      phone: Utils.normalizePhoneNumber(data.phone),
      product: String(data.product || '').trim(),
      purchaseDate: data.purchaseDate,
      paymentMethod: data.paymentMethod,
      cashAmount: isCash ? Number(data.cashAmount) : '',
      downPayment: isInstallment ? Number(data.downPayment) : '',
      monthlyPayment: isInstallment ? Number(data.monthlyPayment) : '',
      installmentMonths: isInstallment ? Number(data.installmentMonths) : '',
      createdAt: now,
      updatedAt: now,
      isDeleted: 'false'
    };
    await Database.appendRow(CONFIG.SHEETS.CUSTOMERS, this.HEADERS, this.objToRow(obj));
    return obj;
  },

  /**
   * Cập nhật một giao dịch theo ID. Không cho sửa bản ghi đã xóa.
   */
  async update(id, data) {
    const all = await this.readAll();
    const row = all.find((r) => r.id === id);
    if (!row) throw new Error('Không tìm thấy bản ghi');
    const existing = this.rowToObj(row);
    if (existing.isDeleted) {
      throw new Error('Bản ghi đã bị xóa, không thể chỉnh sửa');
    }

    const isCash = data.paymentMethod === 'CASH';
    const isInstallment = data.paymentMethod === 'INSTALLMENT';

    const obj = Object.assign({}, existing, {
      fullName: String(data.fullName || '').trim(),
      phone: Utils.normalizePhoneNumber(data.phone),
      product: String(data.product || '').trim(),
      purchaseDate: data.purchaseDate,
      paymentMethod: data.paymentMethod,
      cashAmount: isCash ? Number(data.cashAmount) : '',
      downPayment: isInstallment ? Number(data.downPayment) : '',
      monthlyPayment: isInstallment ? Number(data.monthlyPayment) : '',
      installmentMonths: isInstallment ? Number(data.installmentMonths) : '',
      updatedAt: Utils.nowISO(),
      isDeleted: 'false'
    });

    await Database.updateRow(CONFIG.SHEETS.CUSTOMERS, row._rowIndex, this.HEADERS, this.objToRow(obj));
    return obj;
  },

  /**
   * Xóa mềm: đặt isDeleted = true, giữ nguyên dữ liệu.
   */
  async softDelete(id) {
    const all = await this.readAll();
    const row = all.find((r) => r.id === id);
    if (!row) throw new Error('Không tìm thấy bản ghi');
    const existing = this.rowToObj(row);
    if (existing.isDeleted) return existing;

    const obj = Object.assign({}, existing, {
      updatedAt: Utils.nowISO(),
      isDeleted: 'true'
    });
    await Database.updateRow(CONFIG.SHEETS.CUSTOMERS, row._rowIndex, this.HEADERS, this.objToRow(obj));
    return obj;
  }
};
