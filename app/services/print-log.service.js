const { getDB } = require('../db');

async function logPrint(trxCode, status, error = null) {
  const db = getDB();

  db.prepare(`
    INSERT INTO print_logs (trx_code, status, error)
    VALUES (?, ?, ?)
  `).run(trxCode, status, error);

  db.prepare(`
    UPDATE transactions SET print_status = ? WHERE trx_code = ?
  `).run(status, trxCode);
}

module.exports = { logPrint };