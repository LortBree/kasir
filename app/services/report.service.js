const { getDB } = require('../db');

// ── LAPORAN HARIAN ────────────────────────────────────────────────────
// Summary: omzet, HPP, profit, jumlah transaksi dalam satu hari
function getDailyReport(date) {
  // date format: 'YYYY-MM-DD', default hari ini
  const targetDate = date || new Date().toISOString().slice(0, 10);
  const db         = getDB();

  const summary = db.prepare(`
    SELECT
      COUNT(*)                             AS total_transaksi,
      SUM(total_price)                     AS total_omzet,
      SUM(total_hpp)                       AS total_hpp,
      SUM(total_profit)                    AS total_profit
    FROM transactions
    WHERE DATE(created_at) = ?
      AND is_void = 0
  `).get(targetDate);

  const transaksi = db.prepare(`
    SELECT
      t.id,
      t.trx_code,
      t.total_price,
      t.total_hpp,
      t.total_profit,
      t.payment_method,
      t.cashier_name,
      t.print_status,
      t.created_at
    FROM transactions t
    WHERE DATE(t.created_at) = ?
      AND t.is_void = 0
    ORDER BY t.id DESC
  `).all(targetDate);

  return { date: targetDate, summary, transaksi };
}

// ── LAPORAN BULANAN ────────────────────────────────────────────────────
// Breakdown per hari dalam satu bulan
function getMonthlyReport(year, month) {
  const y  = year  || new Date().getFullYear();
  const m  = month || new Date().getMonth() + 1;
  const db = getDB();

  // Format: YYYY-MM
  const period = `${y}-${String(m).padStart(2, '0')}`;

  const daily = db.prepare(`
    SELECT
      DATE(created_at)      AS date,
      COUNT(*)              AS total_transaksi,
      SUM(total_price)      AS total_omzet,
      SUM(total_hpp)        AS total_hpp,
      SUM(total_profit)     AS total_profit
    FROM transactions
    WHERE strftime('%Y-%m', created_at) = ?
      AND is_void = 0
    GROUP BY DATE(created_at)
    ORDER BY DATE(created_at) ASC
  `).all(period);

  const summary = db.prepare(`
    SELECT
      COUNT(*)              AS total_transaksi,
      SUM(total_price)      AS total_omzet,
      SUM(total_hpp)        AS total_hpp,
      SUM(total_profit)     AS total_profit
    FROM transactions
    WHERE strftime('%Y-%m', created_at) = ?
      AND is_void = 0
  `).get(period);

  return { year: y, month: m, period, summary, daily };
}

// ── LAPORAN PER MENU ──────────────────────────────────────────────────
// Total terjual, omzet, HPP, profit per menu
// Bisa filter by date range
function getMenuReport({ dateFrom, dateTo } = {}) {
  const db = getDB();

  let where = 'WHERE t.is_void = 0';
  const params = [];

  if (dateFrom) {
    where += ' AND DATE(t.created_at) >= ?';
    params.push(dateFrom);
  }

  if (dateTo) {
    where += ' AND DATE(t.created_at) <= ?';
    params.push(dateTo);
  }

  return db.prepare(`
    SELECT
      ti.menu_name,
      SUM(ti.qty)             AS total_qty,
      ti.sell_price,
      SUM(ti.qty * ti.sell_price)   AS total_omzet,
      SUM(ti.hpp_snapshot)          AS total_hpp,
      SUM(ti.profit_snapshot)       AS total_profit
    FROM transaction_items ti
    JOIN transactions t ON t.id = ti.transaction_id
    ${where}
    GROUP BY ti.menu_name, ti.sell_price
    ORDER BY total_omzet DESC
  `).all(...params);
}

// ── LAPORAN TRANSAKSI LENGKAP ─────────────────────────────────────────
// Semua transaksi + detail item — untuk export Excel
function getTransactionDetail({ dateFrom, dateTo } = {}) {
  const db = getDB();

  let where = 'WHERE t.is_void = 0';
  const params = [];

  if (dateFrom) {
    where += ' AND DATE(t.created_at) >= ?';
    params.push(dateFrom);
  }

  if (dateTo) {
    where += ' AND DATE(t.created_at) <= ?';
    params.push(dateTo);
  }

  const transaksi = db.prepare(`
    SELECT
      t.id,
      t.trx_code,
      t.total_price,
      t.total_hpp,
      t.total_profit,
      t.payment_method,
      t.cashier_name,
      t.print_status,
      t.is_void,
      t.created_at
    FROM transactions t
    ${where}
    ORDER BY t.id DESC
  `).all(...params);

  // Ambil items untuk tiap transaksi
  const getItems = db.prepare(`
    SELECT menu_name, qty, sell_price, hpp_snapshot, profit_snapshot
    FROM transaction_items
    WHERE transaction_id = ?
  `);

  return transaksi.map(trx => ({
    ...trx,
    items: getItems.all(trx.id),
  }));
}

module.exports = {
  getDailyReport,
  getMonthlyReport,
  getMenuReport,
  getTransactionDetail,
};