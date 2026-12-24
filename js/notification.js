window.Notification = {
  show(message, type, duration) {
    type = type || 'info';
    duration = duration || 3000;
    const container = document.getElementById('notification-container');
    if (!container) return;
    const el = document.createElement('div');
    el.className = 'notification notification-' + type;
    el.textContent = message;
    container.appendChild(el);
    requestAnimationFrame(function () {
      el.classList.add('show');
    });
    setTimeout(function () {
      el.classList.remove('show');
      setTimeout(function () {
        if (el.parentNode) el.parentNode.removeChild(el);
      }, 300);
    }, duration);
  },

  success(msg) {
    this.show(msg, 'success', 2500);
  },

  error(msg) {
    this.show(msg, 'error', 4500);
  },

  info(msg) {
    this.show(msg, 'info', 3000);
  }
};
