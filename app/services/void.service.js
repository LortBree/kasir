const { getDB }        = require('../db');
const { printReceipt } = require('./print.service');
const { formatDatetime } = require('../utils/date');

const config     = require('../../config.json');
const STORE_NAME = config.store?.name || 'KAFE';
const COLS       = config.printer.cols || 32;

// ── Format struk void (plain text, sesuai lebar printer) ────────────
function buildVoidReceipt({ storeName, trxCode, cashierName, createdAt }) {
  const line  = '-'.repeat(COLS);
  const center = (txt) => {
    const s   = String(txt).slice(0, COLS);
    const pad = Math.floor((COLS - s.length) / 2);
    return ' '.repeat(Math.max(0, pad)) + s;
  };

  const rows = [
    center(storeName),
    center('*** VOID ***'),
    center(trxCode),
    center(createdAt),
    line,
    center('Transaksi ini dibatalkan'),
    center(`Kasir: ${cashierName || '-'}`),
    line,
    center('Terima kasih!'),
    '', '', '', '', '', '',   // paper feed
  ];

  return rows.join('\n');
}

// ── Main void function ───────────────────────────────────────────────
async function voidTransaction(trxId, cashierName = '') {
  const db = getDB();

  // Ambil transaksi
  const trx = db.prepare(`
    SELECT id, trx_code, is_void FROM transactions WHERE id = ?
  `).get(trxId);

  if (!trx)       throw new Error('Transaksi tidak ditemukan');
  if (trx.is_void) throw new Error(`Transaksi ${trx.trx_code} sudah pernah di-void`);

  // Ambil semua item transaksi untuk rollback stok
  const items = db.prepare(`
    SELECT menu_id, menu_name, qty FROM transaction_items WHERE transaction_id = ?
  `).all(trxId);

  const getRecipe     = db.prepare(`SELECT ingredient_id, qty FROM menu_recipes WHERE menu_id = ?`);
  const updateStock   = db.prepare(`UPDATE ingredients SET stock = stock + ? WHERE id = ?`);
  const insertStockIn = db.prepare(`
    INSERT INTO stock_movements (ingredient_id, type, qty, reference_id, note)
    VALUES (?, 'in', ?, ?, ?)
  `);
  const setVoid = db.prepare(`UPDATE transactions SET is_void = 1 WHERE id = ?`);

  // Semua dalam satu atomic transaction
  const run = db.transaction(() => {
    // 1. Tandai void
    setVoid.run(trxId);

    // 2. Rollback stok bahan
    for (const item of items) {
      const recipe = getRecipe.all(item.menu_id);

      for (const r of recipe) {
        const totalReturned = r.qty * item.qty;

        updateStock.run(totalReturned, r.ingredient_id);

        insertStockIn.run(
          r.ingredient_id,
          totalReturned,
          trxId,
          `VOID: ${item.menu_name} x${item.qty} (trx: ${trx.trx_code})`
        );
      }
    }
  });

  run();

  // 3. Print struk void (async, tidak blocking)
  const voidCode    = `VOID-${trx.trx_code}`;
  const createdAt   = formatDatetime();
  const voidReceipt = buildVoidReceipt({
    storeName: STORE_NAME,
    trxCode: trx.trx_code,
    cashierName,
    createdAt,
  });

  printReceipt(voidReceipt, voidCode)
    .then(() => console.log(`[VOID PRINT OK] ${trx.trx_code}`))
    .catch(err => console.error(`[VOID PRINT FAILED] ${trx.trx_code}:`, err.message));

  return {
    success: true,
    trxCode: trx.trx_code,
    itemsRolledBack: items.length,
  };
}

module.exports = { voidTransaction };