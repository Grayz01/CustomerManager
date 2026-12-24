window.Auth = {
  _tokenClient: null,
  _isAuthenticated: false,
  _polling: false,

  init() {
    const self = this;

    // Xử lý click nút đăng nhập
    const loginBtn = document.getElementById('btn-google-login');
    if (loginBtn) {
      loginBtn.addEventListener('click', function () {
        self.login();
      });
    }

    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', function () {
        self.logout();
      });
    }

    // Chờ Google Identity Services tải xong
    this._waitForGoogle();
  },

  _waitForGoogle() {
    const self = this;
    if (window.google && google.accounts && google.accounts.oauth2) {
      this._setupTokenClient();
      return;
    }
    if (this._polling) return;
    this._polling = true;

    let attempts = 0;
    const check = function () {
      attempts++;
      if (window.google && google.accounts && google.accounts.oauth2) {
        self._polling = false;
        self._setupTokenClient();
        return;
      }
      if (attempts >= 100) {
        // 10 giây
        self._polling = false;
        const status = document.getElementById('auth-status');
        if (status) {
          status.textContent = 'Không thể tải Google Identity Services. Kiểm tra kết nối mạng.';
        }
        return;
      }
      setTimeout(check, 100);
    };
    check();
  },

  _setupTokenClient() {
    const status = document.getElementById('auth-status');

    if (!CONFIG.OAUTH_CLIENT_ID ||
        CONFIG.OAUTH_CLIENT_ID.indexOf('YOUR_CLIENT_ID') === 0 ||
        CONFIG.OAUTH_CLIENT_ID === 'YOUR_CLIENT_ID.apps.googleusercontent.com') {
      if (status) {
        status.textContent = 'Chưa cấu hình OAuth Client ID trong js/config.js';
      }
      return;
    }

    if (!CONFIG.SPREADSHEET_ID ||
        CONFIG.SPREADSHEET_ID === 'YOUR_SPREADSHEET_ID') {
      if (status) {
        status.textContent = 'Chưa cấu hình Spreadsheet ID trong js/config.js';
      }
      return;
    }

    this._tokenClient = google.accounts.oauth2.initTokenClient({
      client_id: CONFIG.OAUTH_CLIENT_ID,
      scope: CONFIG.SCOPES,
      callback: (response) => {
        const st = document.getElementById('auth-status');
        if (response.error) {
          if (st) st.textContent = 'Đăng nhập thất bại: ' + response.error;
          return;
        }
        if (!response.access_token) {
          if (st) st.textContent = 'Không nhận được access token.';
          return;
        }
        GoogleAPI.setToken(response.access_token);
        this._isAuthenticated = true;
        if (st) st.textContent = '';
        this.onAuthenticated();
      }
    });
  },

  login() {
    const status = document.getElementById('auth-status');
    if (!this._tokenClient) {
      if (status) {
        status.textContent = 'Đang tải Google Identity Services... Vui lòng thử lại sau giây lát.';
      }
      this._waitForGoogle();
      return;
    }
    if (status) status.textContent = '';
    try {
      this._tokenClient.requestAccessToken({ prompt: '' });
    } catch (e) {
      if (status) status.textContent = 'Không thể mở cửa sổ đăng nhập: ' + e.message;
    }
  },

  onAuthenticated() {
    const authScreen = document.getElementById('auth-screen');
    const mainApp = document.getElementById('main-app');
    if (authScreen) authScreen.classList.add('hidden');
    if (mainApp) mainApp.classList.remove('hidden');
    if (window.App && typeof App.onAuthenticated === 'function') {
      App.onAuthenticated();
    }
  },

  handleUnauthorized() {
    this._isAuthenticated = false;
    GoogleAPI.setToken(null);
    const authScreen = document.getElementById('auth-screen');
    const mainApp = document.getElementById('main-app');
    if (authScreen) authScreen.classList.remove('hidden');
    if (mainApp) mainApp.classList.add('hidden');
    const status = document.getElementById('auth-status');
    if (status) {
      status.textContent = 'Phiên đăng nhập hết hạn. Vui lòng đăng nhập lại.';
    }
  },

  logout() {
    try {
      const token = GoogleAPI.getToken();
      if (token && window.google && google.accounts &&
          google.accounts.oauth2 && typeof google.accounts.oauth2.revoke === 'function') {
        google.accounts.oauth2.revoke(token, function () {});
      }
    } catch (e) { /* ignore */ }
    this.handleUnauthorized();
  }
};
