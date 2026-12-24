window.App = {
  currentModule: 'customers',

  init() {
    this.initNavigation();
    CustomerUI.init();
    PhoneUI.init();
    Auth.init();
    this.registerServiceWorker();
  },

  initNavigation() {
    const self = this;
    document.querySelectorAll('.nav-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        self.switchModule(btn.dataset.module);
      });
    });
  },

  switchModule(module) {
    if (module === this.currentModule) return;
    this.currentModule = module;

    document.querySelectorAll('.nav-btn').forEach(function (b) {
      b.classList.toggle('active', b.dataset.module === module);
    });
    document.querySelectorAll('.module').forEach(function (m) {
      m.classList.toggle('active', m.id === module + '-module');
    });

    // Yêu cầu INITIAL STATE: khi chuyển module, reset về trạng thái trống
    if (module === 'customers') CustomerUI.reset();
    else PhoneUI.reset();
  },

  async onAuthenticated() {
    try {
      // Kiểm tra quyền truy cập Spreadsheet thực tế qua Google API
      await Database.checkAccess();
      Notification.success('Kết nối Google Sheets thành công');
    } catch (err) {
      Notification.error('Không thể truy cập Google Sheet: ' + err.message);
    }
  },

  registerServiceWorker() {
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('./sw.js').catch(function () {
          // Bỏ qua lỗi SW (không ảnh hưởng chức năng chính)
        });
      });
    }
  }
};

document.addEventListener('DOMContentLoaded', function () {
  App.init();
});
