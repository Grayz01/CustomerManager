window.CustomerUI = {
  _searchSeq: 0,
  _currentResults: [],

  init() {
    const self = this;
    const input = document.getElementById('customer-search');
    const debouncedSearch = Utils.debounce(function () {
      self.onSearch();
    }, CONFIG.SEARCH_DEBOUNCE);
    input.addEventListener('input', debouncedSearch);

    const addBtn = document.getElementById('add-customer-btn');
    addBtn.addEventListener('click', function () {
      self.openForm();
    });
  },

  reset() {
    const input = document.getElementById('customer-search');
    if (input) input.value = '';
    this._currentResults = [];
    this.renderInitial();
  },

  renderInitial() {
    document.getElementById('customer-results').innerHTML =
      '<div class="initial-state"><p>Nhập tên hoặc số điện thoại để tìm kiếm khách hàng.</p></div>';
  },

  async onSearch() {
    const q = document.getElementById('customer-search').value.trim();
    if (!q) {
      this.renderInitial();
      return;
    }
    const seq = ++this._searchSeq;
    this.renderLoading();

    try {
      const results = await CustomerService.search(q);
      if (seq !== this._searchSeq) return;
      this._currentResults = results;
      if (results.length === 0) {
        document.getElementById('customer-results').innerHTML =
          '<div class="empty-state"><p>Không tìm thấy khách hàng nào.</p></div>';
      } else {
        this.renderList(results);
      }
    } catch (err) {
      if (seq !== this._searchSeq) return;
      document.getElementById('customer-results').innerHTML =
        '<div class="error-state"><p>Lỗi: ' + Utils.escapeHtml(err.message) + '</p></div>';
    }
  },

  renderLoading() {
    document.getElementById('customer-results').innerHTML =
      '<div class="loading-state"><div class="spinner"></div><p>Đang tìm kiếm...</p></div>';
  },

  renderList(list) {
    const self = this;
    const html = list.map(function (c) {
      return self.renderCard(c);
    }).join('');
    document.getElementById('customer-results').innerHTML = html;
    this.bindCardEvents();
  },

  renderCard(c) {
    let paymentText;
    if (c.paymentMethod === 'CASH') {
      paymentText = 'Tiền mặt: ' + Utils.formatCurrency(c.cashAmount);
    } else {
      paymentText = 'Trả góp: ' + Utils.formatCurrency(c.downPayment) +
        ' + ' + Utils.formatCurrency(c.monthlyPayment) +
        ' × ' + Utils.escapeHtml(c.installmentMonths) + ' tháng';
    }
    return (
      '<div class="card customer-card" data-id="' + Utils.escapeHtml(c.id) + '">' +
        '<div class="card-header">' +
          '<div>' +
            '<h3 class="card-title">' + Utils.escapeHtml(c.fullName) + '</h3>' +
            '<p class="card-subtitle">' + Utils.escapeHtml(c.product) + '</p>' +
          '</div>' +
          '<div class="card-actions">' +
            '<button class="btn-icon" data-action="edit" title="Sửa" aria-label="Sửa">✎</button>' +
            '<button class="btn-icon btn-danger-text" data-action="delete" title="Xóa" aria-label="Xóa">🗑</button>' +
          '</div>' +
        '</div>' +
        '<div class="card-body">' +
          '<div class="card-row">' +
            '<a href="tel:' + Utils.escapeHtml(c.phone) + '" class="phone-link">📞 ' + Utils.escapeHtml(c.phone) + '</a>' +
            '<button class="btn-icon" data-action="copy" title="Sao chép SĐT" aria-label="Sao chép SĐT">⧉</button>' +
          '</div>' +
          '<div class="card-row">📅 ' + Utils.formatDate(c.purchaseDate) + '</div>' +
          '<div class="card-row">💳 ' + paymentText + '</div>' +
          '<div class="card-row card-meta">ID: ' + Utils.escapeHtml(Utils.shortId(c.id)) + '</div>' +
          '<div class="card-row card-meta">Tạo: ' + Utils.formatDateTime(c.createdAt) + '</div>' +
          '<div class="card-row card-meta">Cập nhật: ' + Utils.formatDateTime(c.updatedAt) + '</div>' +
        '</div>' +
        '<div class="card-footer">' +
          '<button class="btn-link" data-action="history">Xem lịch sử mua hàng</button>' +
        '</div>' +
      '</div>'
    );
  },

  bindCardEvents() {
    const self = this;
    const container = document.getElementById('customer-results');
    container.querySelectorAll('.customer-card').forEach(function (card) {
      const id = card.dataset.id;
      card.querySelectorAll('[data-action]').forEach(function (btn) {
        btn.addEventListener('click', function (e) {
          e.stopPropagation();
          const action = btn.dataset.action;
          const customer = self._currentResults.find(function (c) { return c.id === id; });
          if (!customer) return;

          if (action === 'edit') self.openForm(customer);
          else if (action === 'delete') self.confirmDelete(customer);
          else if (action === 'copy') self.copyPhone(customer.phone);
          else if (action === 'history') self.showHistory(customer.phone);
        });
      });
    });
  },

  async copyPhone(phone) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(phone);
        Notification.success('Đã sao chép số điện thoại');
      } else {
        // Fallback
        const ta = document.createElement('textarea');
        ta.value = phone;
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); Notification.success('Đã sao chép số điện thoại'); }
        catch (e) { Notification.error('Không thể sao chép'); }
        document.body.removeChild(ta);
      }
    } catch (e) {
      Notification.error('Không thể sao chép');
    }
  },

  async showHistory(phone) {
    try {
      const list = await CustomerService.getByPhone(phone);
      if (!list.length) {
        Notification.info('Không có giao dịch nào');
        return;
      }
      const itemsHtml = list.map(function (c) {
        let payText;
        if (c.paymentMethod === 'CASH') {
          payText = 'Tiền mặt: ' + Utils.formatCurrency(c.cashAmount);
        } else {
          payText = 'Trả góp: ' + Utils.formatCurrency(c.downPayment) +
            ' + ' + Utils.formatCurrency(c.monthlyPayment) +
            '×' + Utils.escapeHtml(c.installmentMonths) + 'th';
        }
        return (
          '<div class="history-item">' +
            '<div class="history-date">' + Utils.formatDate(c.purchaseDate) + '</div>' +
            '<div class="history-product">' + Utils.escapeHtml(c.product) + '</div>' +
            '<div class="history-payment">' + payText + '</div>' +
            '<div class="history-id">ID: ' + Utils.escapeHtml(Utils.shortId(c.id)) + '</div>' +
          '</div>'
        );
      }).join('');

      const html =
        '<div class="history-list">' +
          '<p class="history-phone">SĐT: ' + Utils.escapeHtml(phone) +
          ' (' + list.length + ' giao dịch)</p>' +
          itemsHtml +
        '</div>';

      Modal.open(html, { title: 'Lịch sử mua hàng' });
    } catch (err) {
      Notification.error(err.message);
    }
  },

  openForm(customer) {
    const self = this;
    const isEdit = !!customer;
    const c = customer || {
      fullName: '', phone: '', product: '',
      purchaseDate: Utils.todayVNDate(),
      paymentMethod: 'CASH',
      cashAmount: '', downPayment: '', monthlyPayment: '', installmentMonths: ''
    };

    const html =
      '<form id="customer-form" class="form" novalidate>' +
        '<div class="form-group">' +
          '<label>Họ và tên *</label>' +
          '<input type="text" name="fullName" value="' + Utils.escapeHtml(c.fullName) + '" required>' +
          '<span class="form-error" data-error="fullName"></span>' +
        '</div>' +
        '<div class="form-group">' +
          '<label>Số điện thoại *</label>' +
          '<input type="tel" name="phone" value="' + Utils.escapeHtml(c.phone) + '" required>' +
          '<span class="form-error" data-error="phone"></span>' +
          '<span class="form-hint" id="phone-lookup-hint"></span>' +
        '</div>' +
        '<div class="form-group">' +
          '<label>Sản phẩm *</label>' +
          '<input type="text" name="product" value="' + Utils.escapeHtml(c.product) + '" required>' +
          '<span class="form-error" data-error="product"></span>' +
        '</div>' +
        '<div class="form-group">' +
          '<label>Ngày mua *</label>' +
          '<input type="date" name="purchaseDate" value="' + Utils.escapeHtml(c.purchaseDate) + '" required>' +
          '<span class="form-error" data-error="purchaseDate"></span>' +
        '</div>' +
        '<div class="form-group">' +
          '<label>Phương thức thanh toán *</label>' +
          '<select name="paymentMethod">' +
            '<option value="CASH"' + (c.paymentMethod === 'CASH' ? ' selected' : '') + '>Tiền mặt</option>' +
            '<option value="INSTALLMENT"' + (c.paymentMethod === 'INSTALLMENT' ? ' selected' : '') + '>Trả góp</option>' +
          '</select>' +
        '</div>' +
        '<div class="form-group" data-payment="CASH">' +
          '<label>Số tiền mặt *</label>' +
          '<input type="number" name="cashAmount" value="' + Utils.escapeHtml(c.cashAmount) + '" min="0" step="1000" inputmode="numeric">' +
          '<span class="form-error" data-error="cashAmount"></span>' +
        '</div>' +
        '<div class="form-group" data-payment="INSTALLMENT">' +
          '<label>Tiền trả trước *</label>' +
          '<input type="number" name="downPayment" value="' + Utils.escapeHtml(c.downPayment) + '" min="0" step="1000" inputmode="numeric">' +
          '<span class="form-error" data-error="downPayment"></span>' +
        '</div>' +
        '<div class="form-group" data-payment="INSTALLMENT">' +
          '<label>Tiền góp mỗi tháng *</label>' +
          '<input type="number" name="monthlyPayment" value="' + Utils.escapeHtml(c.monthlyPayment) + '" min="0" step="1000" inputmode="numeric">' +
          '<span class="form-error" data-error="monthlyPayment"></span>' +
        '</div>' +
        '<div class="form-group" data-payment="INSTALLMENT">' +
          '<label>Số tháng *</label>' +
          '<input type="number" name="installmentMonths" value="' + Utils.escapeHtml(c.installmentMonths) + '" min="1" step="1" inputmode="numeric">' +
          '<span class="form-error" data-error="installmentMonths"></span>' +
        '</div>' +
      '</form>';

    const footer =
      '<button class="btn-secondary" data-close="true" type="button">Hủy</button>' +
      '<button class="btn-primary" id="save-customer" type="button">' +
        (isEdit ? 'Cập nhật' : 'Thêm mới') +
      '</button>';

    const modal = Modal.open(html, {
      title: isEdit ? 'Sửa giao dịch' : 'Thêm giao dịch',
      footer: footer
    });

    const form = modal.querySelector('#customer-form');
    const paymentSelect = form.querySelector('[name="paymentMethod"]');

    function togglePaymentFields() {
      const val = paymentSelect.value;
      form.querySelectorAll('[data-payment]').forEach(function (el) {
        if (el.dataset.payment === val) {
          el.classList.remove('hidden');
        } else {
          el.classList.add('hidden');
        }
      });
      // Xóa giá trị các trường bị ẩn (theo yêu cầu)
      if (val === 'CASH') {
        form.querySelector('[name="downPayment"]').value = '';
        form.querySelector('[name="monthlyPayment"]').value = '';
        form.querySelector('[name="installmentMonths"]').value = '';
      } else {
        form.querySelector('[name="cashAmount"]').value = '';
      }
    }
    paymentSelect.addEventListener('change', togglePaymentFields);
    togglePaymentFields();

    // ============ PHONE LOOKUP ============
    const phoneInput = form.querySelector('[name="phone"]');
    const nameInput = form.querySelector('[name="fullName"]');
    const hint = form.querySelector('#phone-lookup-hint');
    let userEditedName = isEdit ? true : false;
    nameInput.addEventListener('input', function () {
      userEditedName = true;
    });

    let lookupSeq = 0;
    let lookupTimer = null;
    phoneInput.addEventListener('input', function () {
      clearTimeout(lookupTimer);
      const val = phoneInput.value.trim();
      hint.textContent = '';
      const normalized = Utils.normalizePhoneNumber(val);
      if (normalized.length < 9) return;

      hint.textContent = 'Đang kiểm tra...';
      lookupTimer = setTimeout(async function () {
        const seq = ++lookupSeq;
        try {
          const found = await CustomerService.findLatestByPhone(val);
          if (seq !== lookupSeq) return;
          if (found) {
            hint.textContent = 'Đã tìm thấy thông tin khách hàng cũ';
            if (!userEditedName || !nameInput.value.trim()) {
              nameInput.value = found.fullName;
            }
          } else {
            hint.textContent = '';
          }
        } catch (err) {
          if (seq !== lookupSeq) return;
          hint.textContent = '';
        }
      }, 400);
    });

    // ============ SAVE ============
    const saveBtn = modal.querySelector('#save-customer');
    saveBtn.addEventListener('click', async function () {
      if (saveBtn.disabled) return;
      saveBtn.disabled = true;

      const data = {
        fullName: form.querySelector('[name="fullName"]').value,
        phone: form.querySelector('[name="phone"]').value,
        product: form.querySelector('[name="product"]').value,
        purchaseDate: form.querySelector('[name="purchaseDate"]').value,
        paymentMethod: form.querySelector('[name="paymentMethod"]').value,
        cashAmount: form.querySelector('[name="cashAmount"]').value,
        downPayment: form.querySelector('[name="downPayment"]').value,
        monthlyPayment: form.querySelector('[name="monthlyPayment"]').value,
        installmentMonths: form.querySelector('[name="installmentMonths"]').value
      };

      // Clear previous errors
      form.querySelectorAll('.form-error').forEach(function (el) { el.textContent = ''; });

      const validation = Validation.validateCustomer(data);
      if (!validation.valid) {
        Object.keys(validation.errors).forEach(function (field) {
          const el = form.querySelector('[data-error="' + field + '"]');
          if (el) el.textContent = validation.errors[field];
        });
        // Focus first error field
        const firstField = Object.keys(validation.errors)[0];
        const firstInput = form.querySelector('[name="' + firstField + '"]');
        if (firstInput) firstInput.focus();
        saveBtn.disabled = false;
        return;
      }

      try {
        if (isEdit) {
          await CustomerService.update(customer.id, data);
          Notification.success('Đã cập nhật giao dịch');
        } else {
          await CustomerService.create(data);
          Notification.success('Đã thêm giao dịch');
        }
        Modal.close();
        self.onSearch();
      } catch (err) {
        Notification.error(err.message);
        saveBtn.disabled = false;
      }
    });
  },

  confirmDelete(customer) {
    const self = this;
    Modal.confirm(
      'Xóa giao dịch "' + customer.product + '" của ' + customer.fullName + '?',
      async function () {
        try {
          await CustomerService.softDelete(customer.id);
          Notification.success('Đã xóa giao dịch');
          self.onSearch();
        } catch (err) {
          Notification.error(err.message);
        }
      }
    );
  }
};
