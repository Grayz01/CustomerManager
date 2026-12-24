window.PhoneUI = {
  _searchSeq: 0,
  _currentResults: [],

  init() {
    const self = this;
    const debouncedSearch = Utils.debounce(function () {
      self.onSearch();
    }, CONFIG.SEARCH_DEBOUNCE);

    document.getElementById('phone-search').addEventListener('input', debouncedSearch);
    document.getElementById('price-min').addEventListener('input', debouncedSearch);
    document.getElementById('price-max').addEventListener('input', debouncedSearch);
    document.getElementById('nfc-filter').addEventListener('change', function () {
      self.onSearch();
    });

    document.getElementById('add-phone-btn').addEventListener('click', function () {
      self.openForm();
    });
  },

  reset() {
    document.getElementById('phone-search').value = '';
    document.getElementById('price-min').value = '';
    document.getElementById('price-max').value = '';
    document.getElementById('nfc-filter').value = 'all';
    this._currentResults = [];
    this.renderInitial();
  },

  renderInitial() {
    document.getElementById('phone-results').innerHTML =
      '<div class="initial-state"><p>Nhập tên điện thoại hoặc sử dụng bộ lọc để tìm kiếm.</p></div>';
  },

  async onSearch() {
    const query = document.getElementById('phone-search').value.trim();
    const priceMinRaw = document.getElementById('price-min').value;
    const priceMaxRaw = document.getElementById('price-max').value;
    const nfc = document.getElementById('nfc-filter').value;

    const hasMin = priceMinRaw !== '';
    const hasMax = priceMaxRaw !== '';
    const hasAnything = query || hasMin || hasMax || nfc !== 'all';

    if (!hasAnything) {
      this.renderInitial();
      return;
    }

    if (hasMin && hasMax && Number(priceMinRaw) > Number(priceMaxRaw)) {
      document.getElementById('phone-results').innerHTML =
        '<div class="error-state"><p>Giá thấp nhất không được lớn hơn giá cao nhất.</p></div>';
      return;
    }

    const seq = ++this._searchSeq;
    this.renderLoading();

    try {
      const results = await PhoneService.search({
        query: query,
        priceMin: hasMin ? Number(priceMinRaw) : null,
        priceMax: hasMax ? Number(priceMaxRaw) : null,
        nfc: nfc
      });
      if (seq !== this._searchSeq) return;
      this._currentResults = results;
      if (results.length === 0) {
        document.getElementById('phone-results').innerHTML =
          '<div class="empty-state"><p>Không tìm thấy điện thoại nào.</p></div>';
      } else {
        this.renderList(results);
      }
    } catch (err) {
      if (seq !== this._searchSeq) return;
      document.getElementById('phone-results').innerHTML =
        '<div class="error-state"><p>Lỗi: ' + Utils.escapeHtml(err.message) + '</p></div>';
    }
  },

  renderLoading() {
    document.getElementById('phone-results').innerHTML =
      '<div class="loading-state"><div class="spinner"></div><p>Đang tìm kiếm...</p></div>';
  },

  renderList(list) {
    const self = this;
    const html = list.map(function (p) {
      return self.renderCard(p);
    }).join('');
    document.getElementById('phone-results').innerHTML = html;
    this.bindCardEvents();
  },

  renderCard(p) {
    return (
      '<div class="card phone-card" data-id="' + Utils.escapeHtml(p.id) + '">' +
        '<div class="card-header">' +
          '<div>' +
            '<h3 class="card-title">' + Utils.escapeHtml(p.name) + '</h3>' +
            '<p class="card-subtitle">' + Utils.escapeHtml(p.brand) + '</p>' +
          '</div>' +
          '<div class="card-actions">' +
            '<button class="btn-icon" data-action="edit" title="Sửa" aria-label="Sửa">✎</button>' +
            '<button class="btn-icon btn-danger-text" data-action="delete" title="Xóa" aria-label="Xóa">🗑</button>' +
          '</div>' +
        '</div>' +
        '<div class="card-body">' +
          '<div class="card-row card-price">' + Utils.formatCurrency(p.price) + '</div>' +
          '<div class="card-row">' + (p.hasNFC ? '✅ Có NFC' : '❌ Không NFC') + '</div>' +
          '<div class="card-row card-meta">ID: ' + Utils.escapeHtml(Utils.shortId(p.id)) + '</div>' +
          '<div class="card-row card-meta">Cập nhật: ' + Utils.formatDateTime(p.updatedAt) + '</div>' +
        '</div>' +
      '</div>'
    );
  },

  bindCardEvents() {
    const self = this;
    document.querySelectorAll('.phone-card').forEach(function (card) {
      const id = card.dataset.id;
      card.querySelectorAll('[data-action]').forEach(function (btn) {
        btn.addEventListener('click', function (e) {
          e.stopPropagation();
          const phone = self._currentResults.find(function (p) { return p.id === id; });
          if (!phone) return;
          if (btn.dataset.action === 'edit') self.openForm(phone);
          else if (btn.dataset.action === 'delete') self.confirmDelete(phone);
        });
      });
    });
  },

  openForm(phone) {
    const self = this;
    const isEdit = !!phone;
    const p = phone || { name: '', brand: '', price: '', hasNFC: false };

    const html =
      '<form id="phone-form" class="form" novalidate>' +
        '<div class="form-group">' +
          '<label>Tên điện thoại *</label>' +
          '<input type="text" name="name" value="' + Utils.escapeHtml(p.name) + '" required>' +
          '<span class="form-error" data-error="name"></span>' +
        '</div>' +
        '<div class="form-group">' +
          '<label>Thương hiệu *</label>' +
          '<input type="text" name="brand" value="' + Utils.escapeHtml(p.brand) + '" required>' +
          '<span class="form-error" data-error="brand"></span>' +
        '</div>' +
        '<div class="form-group">' +
          '<label>Giá bán (VNĐ) *</label>' +
          '<input type="number" name="price" value="' + Utils.escapeHtml(p.price) + '" min="0" step="1000" inputmode="numeric">' +
          '<span class="form-error" data-error="price"></span>' +
        '</div>' +
        '<div class="form-group">' +
          '<label>NFC</label>' +
          '<div class="radio-group">' +
            '<label><input type="radio" name="hasNFC" value="true"' + (p.hasNFC ? ' checked' : '') + '> Có</label>' +
            '<label><input type="radio" name="hasNFC" value="false"' + (!p.hasNFC ? ' checked' : '') + '> Không</label>' +
          '</div>' +
          '<span class="form-error" data-error="hasNFC"></span>' +
        '</div>' +
      '</form>';

    const footer =
      '<button class="btn-secondary" data-close="true" type="button">Hủy</button>' +
      '<button class="btn-primary" id="save-phone" type="button">' +
        (isEdit ? 'Cập nhật' : 'Thêm mới') +
      '</button>';

    const modal = Modal.open(html, {
      title: isEdit ? 'Sửa điện thoại' : 'Thêm điện thoại',
      footer: footer
    });

    const form = modal.querySelector('#phone-form');
    const saveBtn = modal.querySelector('#save-phone');

    saveBtn.addEventListener('click', async function () {
      if (saveBtn.disabled) return;
      saveBtn.disabled = true;

      const nfcRadio = form.querySelector('input[name="hasNFC"]:checked');
      const data = {
        name: form.querySelector('[name="name"]').value,
        brand: form.querySelector('[name="brand"]').value,
        price: form.querySelector('[name="price"]').value,
        hasNFC: nfcRadio ? (nfcRadio.value === 'true') : null
      };

      form.querySelectorAll('.form-error').forEach(function (el) { el.textContent = ''; });

      const validation = Validation.validatePhone(data);
      if (!validation.valid) {
        Object.keys(validation.errors).forEach(function (field) {
          const el = form.querySelector('[data-error="' + field + '"]');
          if (el) el.textContent = validation.errors[field];
        });
        const firstField = Object.keys(validation.errors)[0];
        const firstInput = form.querySelector('[name="' + firstField + '"]');
        if (firstInput) firstInput.focus();
        saveBtn.disabled = false;
        return;
      }

      try {
        if (isEdit) {
          await PhoneService.update(phone.id, data);
          Notification.success('Đã cập nhật điện thoại');
        } else {
          await PhoneService.create(data);
          Notification.success('Đã thêm điện thoại');
        }
        Modal.close();
        self.onSearch();
      } catch (err) {
        Notification.error(err.message);
        saveBtn.disabled = false;
      }
    });
  },

  confirmDelete(phone) {
    const self = this;
    Modal.confirm(
      'Xóa điện thoại "' + phone.name + '"?',
      async function () {
        try {
          await PhoneService.softDelete(phone.id);
          Notification.success('Đã xóa điện thoại');
          self.onSearch();
        } catch (err) {
          Notification.error(err.message);
        }
      }
    );
  }
};
