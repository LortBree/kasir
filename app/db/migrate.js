const { getDB } = require('./index');

function migrate() {
  const db = getDB();

  // ── Migration 1: print_status di transactions ──────────────────────
  const trxCols       = db.prepare(`PRAGMA table_info(transactions)`).all();
  const hasPrintStatus = trxCols.some(c => c.name === 'print_status');

  if (!hasPrintStatus) {
    console.log('[migrate] adding transactions.print_status...');
    db.prepare(`
      ALTER TABLE transactions ADD COLUMN print_status TEXT DEFAULT 'pending'
    `).run();
  }

  // ── Migration 2: min_stock di ingredients ──────────────────────────
  const ingCols      = db.prepare(`PRAGMA table_info(ingredients)`).all();
  const hasMinStock  = ingCols.some(c => c.name === 'min_stock');

  if (!hasMinStock) {
    console.log('[migrate] adding ingredients.min_stock...');
    db.prepare(`
      ALTER TABLE ingredients ADD COLUMN min_stock REAL DEFAULT 0
    `).run();
  }
}

module.exports = { migrate };