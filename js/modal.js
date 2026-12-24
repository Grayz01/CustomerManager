window.Modal = {
  open(contentHtml, options) {
    options = options || {};
    const container = document.getElementById('modal-container');
    container.innerHTML =
      '<div class="modal-overlay" data-close="true"></div>' +
      '<div class="modal-content" role="dialog" aria-modal="true">' +
        '<div class="modal-header">' +
          '<h2>' + Utils.escapeHtml(options.title || '') + '</h2>' +
          '<button class="modal-close" data-close="true" aria-label="Đóng">✕</button>' +
        '</div>' +
        '<div class="modal-body">' + contentHtml + '</div>' +
        (options.footer ? '<div class="modal-footer">' + options.footer + '</div>' : '') +
      '</div>';
    container.classList.remove('hidden');

    container.querySelectorAll('[data-close]').forEach(function (el) {
      el.addEventListener('click', function () {
        Modal.close();
      });
    });

    return container.querySelector('.modal-content');
  },

  close() {
    const container = document.getElementById('modal-container');
    container.classList.add('hidden');
    container.innerHTML = '';
  },

  confirm(message, onConfirm) {
    this.open(
      '<p>' + Utils.escapeHtml(message) + '</p>',
      {
        title: 'Xác nhận',
        footer:
          '<button class="btn-secondary" data-close="true">Hủy</button>' +
          '<button class="btn-danger" id="confirm-yes">Xác nhận</button>'
      }
    );
    const yes = document.getElementById('confirm-yes');
    if (yes) {
      yes.addEventListener('click', function () {
        Modal.close();
        onConfirm();
      });
    }
  }
};
