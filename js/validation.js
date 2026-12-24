window.Validation = {
  /**
   * Kiểm tra dữ liệu giao dịch khách hàng.
   */
  validateCustomer(data) {
    const errors = {};

    if (!data.fullName || !data.fullName.trim()) {
      errors.fullName = 'Vui lòng nhập họ tên';
    }

    if (!data.phone || !data.phone.trim()) {
      errors.phone = 'Vui lòng nhập số điện thoại';
    } else {
      const p = Utils.normalizePhoneNumber(data.phone);
      if (!/^\d{9,11}$/.test(p)) {
        errors.phone = 'Số điện thoại không hợp lệ (9–11 chữ số)';
      }
    }

    if (!data.product || !data.product.trim()) {
      errors.product = 'Vui lòng nhập sản phẩm';
    }

    if (!data.purchaseDate) {
      errors.purchaseDate = 'Vui lòng chọn ngày mua';
    }

    if (!data.paymentMethod) {
      errors.paymentMethod = 'Vui lòng chọn phương thức';
    }

    if (data.paymentMethod === 'CASH') {
      if (data.cashAmount === '' || data.cashAmount === null || data.cashAmount === undefined) {
        errors.cashAmount = 'Vui lòng nhập số tiền';
      } else {
        const c = Number(data.cashAmount);
        if (isNaN(c) || c < 0) errors.cashAmount = 'Số tiền không hợp lệ';
      }
    } else if (data.paymentMethod === 'INSTALLMENT') {
      if (data.downPayment === '' || data.downPayment === null || data.downPayment === undefined) {
        errors.downPayment = 'Vui lòng nhập tiền trả trước';
      } else {
        const dp = Number(data.downPayment);
        if (isNaN(dp) || dp < 0) errors.downPayment = 'Tiền trả trước không hợp lệ';
      }

      if (data.monthlyPayment === '' || data.monthlyPayment === null || data.monthlyPayment === undefined) {
        errors.monthlyPayment = 'Vui lòng nhập tiền góp';
      } else {
        const mp = Number(data.monthlyPayment);
        if (isNaN(mp) || mp < 0) errors.monthlyPayment = 'Tiền góp không hợp lệ';
      }

      if (data.installmentMonths === '' || data.installmentMonths === null || data.installmentMonths === undefined) {
        errors.installmentMonths = 'Vui lòng nhập số tháng';
      } else {
        const im = Number(data.installmentMonths);
        if (isNaN(im) || im <= 0 || !Number.isInteger(im)) {
          errors.installmentMonths = 'Số tháng phải là số nguyên dương';
        }
      }
    }

    return {
      valid: Object.keys(errors).length === 0,
      errors
    };
  },

  /**
   * Kiểm tra dữ liệu điện thoại.
   */
  validatePhone(data) {
    const errors = {};

    if (!data.name || !data.name.trim()) {
      errors.name = 'Vui lòng nhập tên điện thoại';
    }

    if (!data.brand || !data.brand.trim()) {
      errors.brand = 'Vui lòng nhập thương hiệu';
    }

    if (data.price === '' || data.price === null || data.price === undefined) {
      errors.price = 'Vui lòng nhập giá bán';
    } else {
      const p = Number(data.price);
      if (isNaN(p) || p < 0) errors.price = 'Giá bán không hợp lệ';
    }

    if (data.hasNFC !== true && data.hasNFC !== false) {
      errors.hasNFC = 'Vui lòng chọn trạng thái NFC';
    }

    return {
      valid: Object.keys(errors).length === 0,
      errors
    };
  }
};
