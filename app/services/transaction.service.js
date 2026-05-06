const { getDB }          = require('../db');
const { round, sum, calculateHPP } = require('../utils/math');
const { buildReceipt }   = require('./receipt.formatter');
const { printReceipt }   = require('./print.service');
const { formatDatetime } = require('../utils/date');

const config     = require('../../config.json');
const STORE_NAME = config.store?.name || 'KAFE';

function generateTrxCode() {
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const rand  = Math.random().toString(16).slice(2, 8).toUpperCase();
  return `TRX-${date}-${rand}`;
}

async function commitTransaction(cartItems, paymentMethod = 'cash', cashierName = '') {
  const db = getDB();

  // ── 1. Validasi & hitung semua item ──────────────────────────────
  const items = cartItems.map(item => {
    const menu = db.prepare(
      'SELECT id, name, sell_price FROM menus WHERE id = ? AND is_active = 1'
    ).get(item.menu_id);

    if (!menu) throw new Error(`Menu id ${item.menu_id} tidak ditemukan`);

    const hpp_snapshot    = calculateHPP(item.menu_id, item.qty, db);
    const profit_snapshot = round(menu.sell_price * item.qty - hpp_snapshot);

    return {
      menu_id: menu.id,
      menu_name: menu.name,
      sell_price: menu.sell_price,
      qty: item.qty,
      hpp_snapshot,
      profit_snapshot,
    };
  });

  const totalPrice  = sum(items, i => i.sell_price * i.qty);
  const totalHPP    = sum(items, i => i.hpp_snapshot);
  const totalProfit = sum(items, i => i.profit_snapshot);

  const trxCode   = generateTrxCode();
  const createdAt = formatDatetime();

  const receiptText = buildReceipt({
    storeName: STORE_NAME,
    trxCode,
    createdAt,
    cashierName,
    paymentMethod,
    totalPrice,
    items,
  });

  // ── 2. Semua DB write dalam satu transaction ──────────────────────
  const insertTrx = db.prepare(`
    INSERT INTO transactions
      (trx_code, total_price, total_hpp, total_profit,
       payment_method, cashier_name, receipt_text, print_status)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')
  `);

  // FIX: insert transaction_items (sebelumnya tidak pernah diisi)
  const insertItem = db.prepare(`
    INSERT INTO transaction_items
      (transaction_id, menu_id, menu_name, qty,
       sell_price, hpp_snapshot, profit_snapshot)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  // FIX: stock-out otomatis saat transaksi (sebelumnya stok tidak berkurang)
  const insertStockOut = db.prepare(`
    INSERT INTO stock_movements
      (ingredient_id, type, qty, reference_id, note)
    VALUES (?, 'out', ?, ?, ?)
  `);

  const updateStock = db.prepare(`
    UPDATE ingredients SET stock = stock - ? WHERE id = ?
  `);

  const getRecipe = db.prepare(`
    SELECT ingredient_id, qty FROM menu_recipes WHERE menu_id = ?
  `);

  // Jalankan semua dalam satu atomic transaction
  const run = db.transaction(() => {
    // Insert header transaksi
    const trx   = insertTrx.run(
      trxCode, totalPrice, totalHPP, totalProfit,
      paymentMethod, cashierName, receiptText
    );
    const trxId = trx.lastInsertRowid;

    for (const item of items) {
      // Insert detail item
      insertItem.run(
        trxId,
        item.menu_id,
        item.menu_name,
        item.qty,
        item.sell_price,
        item.hpp_snapshot,
        item.profit_snapshot
      );

      // Kurangi stok bahan berdasarkan resep × qty jual
      const recipe = getRecipe.all(item.menu_id);

      for (const r of recipe) {
        const totalUsed = r.qty * item.qty;

        updateStock.run(totalUsed, r.ingredient_id);

        insertStockOut.run(
          r.ingredient_id,
          totalUsed,
          trxId,
          `Terjual: ${item.menu_name} x${item.qty}`
        );
      }
    }

    return trxId;
  });

  let trxId;

  try {
    trxId = run();
  } catch (err) {
    throw err;
  }

  // ── 3. Print async setelah commit ─────────────────────────────────
  handlePrintAsync(trxCode, receiptText);

  return {
    success: true,
    trxId,
    trxCode,
    totalPrice,
    totalProfit,
    printStatus: 'pending',
  };
}

function handlePrintAsync(trxCode, receiptText) {
  printReceipt(receiptText, trxCode)
    .then(() => console.log(`[PRINT OK] ${trxCode}`))
    .catch(err => console.error(`[PRINT FAILED] ${trxCode}:`, err.message));
}

module.exports = { commitTransaction };