// ── helpers.js ────────────────────────────────────────────────────────
// Diload PERTAMA sebelum semua page scripts

// ── Modal ─────────────────────────────────────────────────────────────
window.openModal = function(id) {
  document.getElementById(id)?.classList.add('open');
};

window.closeModal = function(id) {
  document.getElementById(id)?.classList.remove('open');
};

// Klik overlay tutup modal
document.addEventListener('click', e => {
  if (e.target.classList.contains('modal-overlay')) {
    e.target.classList.remove('open');
  }
});

// Escape tutup modal
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    document.querySelectorAll('.modal-overlay.open')
      .forEach(m => m.classList.remove('open'));
  }
});

// ── Toast ─────────────────────────────────────────────────────────────
const TOAST_ICONS = {
  success: `<svg viewBox="0 0 24 24" fill="#10B981"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z"/></svg>`,
  error:   `<svg viewBox="0 0 24 24" fill="#EF4444"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/></svg>`,
  warn:    `<svg viewBox="0 0 24 24" fill="#F59E0B"><path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z"/></svg>`,
  info:    `<svg viewBox="0 0 24 24" fill="#E8622A"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>`,
};

window.toast = function(message, type = 'info', duration = 3000) {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const el     = document.createElement('div');
  el.className = `toast toast-${type}`;
  el.innerHTML = `${TOAST_ICONS[type]}<span>${message}</span>`;

  // Klik untuk dismiss manual
  el.addEventListener('click', () => el.remove());

  container.appendChild(el);

  // Pakai double setTimeout — lebih reliable dari animationend
  setTimeout(() => {
    if (!el.parentNode) return; // sudah di-dismiss manual
    el.classList.add('removing');
    setTimeout(() => el.remove(), 250);
  }, duration);
};