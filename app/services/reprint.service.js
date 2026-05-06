const { getDB } = require('../db');
const { printReceipt } = require('./print.service');

async function reprintById(trxId) {
  const db = getDB();

  const trx = db.prepare(`
    SELECT trx_code, receipt_text
    FROM transactions
    WHERE id = ?
  `).get(trxId);

  if (!trx) throw new Error('Transaksi tidak ditemukan');

  await printReceipt(trx.receipt_text, trx.trx_code);

  return { success: true, trxCode: trx.trx_code };
}

async function reprintFailed() {
  const db = getDB();

  const failed = db.prepare(`
    SELECT id FROM transactions WHERE print_status = 'failed'
  `).all();

  for (const trx of failed) {
    await reprintById(trx.id);
  }

  return { success: true, count: failed.length };
}

module.exports = { reprintById, reprintFailed };