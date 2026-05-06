const config = require('../../config.json');
const COLS   = config.printer.cols || 32;

// ─── Width helpers ────────────────────────────────────────────────

function strWidth(str) {
  return [...String(str)].length;
}

function truncate(text, max) {
  const chars = [...String(text)];
  if (max <= 0) return '';
  if (chars.length <= max) return chars.join('');
  if (max <= 3) return chars.slice(0, max).join('');
  return chars.slice(0, max - 3).join('') + '...';
}

function padEnd(text, max) {
  const diff = max - strWidth(text);
  return diff > 0 ? text + ' '.repeat(diff) : text;
}

function wrapText(text, max) {
  const words = String(text).split(' ');
  const lines = [];
  let cur = '';

  for (const word of words) {
    const next = cur ? `${cur} ${word}` : word;

    if (strWidth(next) > max) {
      if (cur) lines.push(cur);

      cur = strWidth(word) > max
        ? truncate(word, max)
        : word;
    } else {
      cur = next;
    }
  }

  if (cur) lines.push(cur);
  return lines;
}

// ─── Layout ───────────────────────────────────────────────────────

function line(char = '-') {
  return char.repeat(COLS);
}

function center(text) {
  const str = truncate(text, COLS);
  const pad = Math.floor((COLS - strWidth(str)) / 2);
  return ' '.repeat(Math.max(0, pad)) + str;
}

function cols(left, right) {
  const rightStr = truncate(right, COLS);
  const gap = 1;
  const maxLeft = COLS - strWidth(rightStr) - gap;

  if (maxLeft <= 0) return rightStr;

  return padEnd(truncate(left, maxLeft), maxLeft) + ' ' + rightStr;
}

// ─── Formatters ───────────────────────────────────────────────────

function formatRp(val) {
  const n = Number(val);
  return isNaN(n) ? '0' : n.toLocaleString('id-ID');
}

function formatPayment(val) {
  return truncate(String(val || '-').toUpperCase(), Math.floor(COLS / 2));
}

function sanitize(val, fallback = '-') {
  if (val === null || val === undefined || val === '') return fallback;
  return String(val);
}

// ─── Builder ─────────────────────────────────────────────────────

function buildReceipt({
  storeName,
  items,
  totalPrice,
  paymentMethod,
  trxCode,
  cashierName,
  createdAt,
}) {
  const rows = [];

  // Header
  rows.push(center(sanitize(storeName, 'KAFE')));
  rows.push(center(sanitize(trxCode)));
  rows.push(center(sanitize(createdAt)));
  rows.push(line());

  // Items
  for (const item of items) {
    const name  = sanitize(item.menu_name);
    const price = Number(item.sell_price) || 0;
    const qty   = Number(item.qty) || 0;

    const subtotal = formatRp(price * qty);

    const nameLines = wrapText(name, COLS - strWidth(subtotal) - 1);

    rows.push(cols(nameLines[0], subtotal));

    for (let i = 1; i < nameLines.length; i++) {
      rows.push('  ' + nameLines[i]);
    }

    rows.push(`  ${qty} x ${formatRp(price)}`);
  }

  rows.push(line());

  rows.push(cols('TOTAL', formatRp(totalPrice)));
  rows.push(cols('Bayar', formatPayment(paymentMethod)));
  rows.push(cols('Kasir', truncate(sanitize(cashierName), Math.floor(COLS / 2))));

  // ── Footer ─────────────────────────────
  rows.push(line());
  rows.push(center('Terima kasih!'));

  // Tambah space bawah (paper feed)
  const FEED_LINES = 6;
  for (let i = 0; i < FEED_LINES; i++) {
    rows.push('');
  }

  // ✅ FIX: return string, bukan undefined
  return rows.join('\n');
}

module.exports = { buildReceipt };