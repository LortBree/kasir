const { getDB }          = require('../db');
const { formatDatetime } = require('../utils/date');

// ── GET SEMUA STOK + STATUS ──────────────────────────────────────────
// Tampilkan stok semua bahan lengkap dengan status warning
function getStockSummary() {
  const db = getDB();

  return db.prepare(`
    SELECT
      i.id,
      i.name,
      i.unit,
      i.stock,
      i.min_stock,
      CASE
        WHEN i.stock = 0           THEN 'habis'
        WHEN i.stock <= i.min_stock THEN 'menipis'
        ELSE                            'aman'
      END AS status
    FROM ingredients i
    ORDER BY
      CASE
        WHEN i.stock = 0            THEN 0
        WHEN i.stock <= i.min_stock THEN 1
        ELSE                             2
      END ASC,
      i.name ASC
  `).all();
}

// ── GET WARNING STOK TIPIS ────────────────────────────────────────────
// Hanya return bahan yang stoknya = 0 atau <= min_stock
function getLowStockAlerts() {
  const db = getDB();

  const alerts = db.prepare(`
    SELECT
      i.id,
      i.name,
      i.unit,
      i.stock,
      i.min_stock,
      CASE WHEN i.stock = 0 THEN 'habis' ELSE 'menipis' END AS status
    FROM ingredients i
    WHERE i.stock <= i.min_stock
    ORDER BY i.stock ASC
  `).all();

  return {
    count: alerts.length,
    items: alerts,
  };
}

// ── GET HISTORY STOK ─────────────────────────────────────────────────
function getStockMovements({ ingredientId = null, limit = 50 } = {}) {
  const db = getDB();

  if (ingredientId) {
    return db.prepare(`
      SELECT
        sm.id,
        i.name  AS ingredient_name,
        i.unit,
        sm.type,
        sm.qty,
        sm.note,
        sm.created_at
      FROM stock_movements sm
      JOIN ingredients i ON i.id = sm.ingredient_id
      WHERE sm.ingredient_id = ?
      ORDER BY sm.id DESC
      LIMIT ?
    `).all(ingredientId, limit);
  }

  return db.prepare(`
    SELECT
      sm.id,
      i.name  AS ingredient_name,
      i.unit,
      sm.type,
      sm.qty,
      sm.note,
      sm.created_at
    FROM stock_movements sm
    JOIN ingredients i ON i.id = sm.ingredient_id
    ORDER BY sm.id DESC
    LIMIT ?
  `).all(limit);
}

// ── MANUAL ADJUSTMENT ────────────────────────────────────────────────
// Untuk koreksi stok (misal: stok opname, barang rusak, dll)
// type: 'in' atau 'out'
function adjustStock({ ingredient_id, type, qty, note = '' }) {
  if (!ingredient_id)           throw new Error('ingredient_id wajib diisi');
  if (!['in', 'out'].includes(type)) throw new Error('type harus in atau out');
  if (!qty || qty <= 0)         throw new Error('Qty harus lebih dari 0');

  const db = getDB();

  const ingredient = db.prepare(`SELECT id, name, stock FROM ingredients WHERE id = ?`)
    .get(ingredient_id);

  if (!ingredient) throw new Error(`Ingredient id ${ingredient_id} tidak ditemukan`);

  // Cegah stok minus
  if (type === 'out' && ingredient.stock < qty) {
    throw new Error(
      `Stok tidak cukup. Stok tersedia: ${ingredient.stock}, diminta: ${qty}`
    );
  }

  const run = db.transaction(() => {
    // Update stok
    if (type === 'in') {
      db.prepare(`UPDATE ingredients SET stock = stock + ? WHERE id = ?`)
        .run(qty, ingredient_id);
    } else {
      db.prepare(`UPDATE ingredients SET stock = stock - ? WHERE id = ?`)
        .run(qty, ingredient_id);
    }

    // Catat movement
    db.prepare(`
      INSERT INTO stock_movements (ingredient_id, type, qty, note)
      VALUES (?, ?, ?, ?)
    `).run(
      ingredient_id,
      type,
      qty,
      note || `Manual adjustment (${type === 'in' ? 'masuk' : 'keluar'})`
    );
  });

  run();

  // Ambil stok terbaru
  const updated = db.prepare(`SELECT stock FROM ingredients WHERE id = ?`)
    .get(ingredient_id);

  return {
    success: true,
    ingredient_id,
    type,
    qty,
    stock_after: updated.stock,
  };
}

// ── SET MIN STOCK ────────────────────────────────────────────────────
function setMinStock(ingredientId, minStock) {
  if (minStock < 0) throw new Error('Min stok tidak boleh negatif');

  const db  = getDB();
  const row = db.prepare(`SELECT id FROM ingredients WHERE id = ?`).get(ingredientId);

  if (!row) throw new Error(`Ingredient id ${ingredientId} tidak ditemukan`);

  db.prepare(`UPDATE ingredients SET min_stock = ? WHERE id = ?`)
    .run(minStock, ingredientId);

  return { success: true };
}

module.exports = {
  getStockSummary,
  getLowStockAlerts,
  getStockMovements,
  adjustStock,
  setMinStock,
};