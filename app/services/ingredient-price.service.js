const { getDB }          = require('../db');
const { formatDatetime } = require('../utils/date');

// ── GET HISTORY HARGA ────────────────────────────────────────────────
function getPriceHistory(ingredientId) {
  const db = getDB();

  const ingredient = db.prepare(`SELECT id, name FROM ingredients WHERE id = ?`)
    .get(ingredientId);

  if (!ingredient) throw new Error(`Ingredient id ${ingredientId} tidak ditemukan`);

  const prices = db.prepare(`
    SELECT id, price_per_unit, total_qty, total_cost, effective_at
    FROM ingredient_prices
    WHERE ingredient_id = ?
    ORDER BY effective_at DESC
  `).all(ingredientId);

  return { ingredient, prices };
}

// ── GET HARGA TERBARU ────────────────────────────────────────────────
function getLatestPrice(ingredientId) {
  const db = getDB();

  return db.prepare(`
    SELECT price_per_unit, total_qty, total_cost, effective_at
    FROM ingredient_prices
    WHERE ingredient_id = ?
    ORDER BY effective_at DESC
    LIMIT 1
  `).get(ingredientId) || null;
}

// ── INPUT HARGA BARU (restok) ────────────────────────────────────────
// Setiap input harga baru = restok masuk
// price_per_unit dihitung otomatis dari total_cost / total_qty
function addIngredientPrice({ ingredient_id, total_qty, total_cost }) {
  if (!ingredient_id)  throw new Error('ingredient_id wajib diisi');
  if (total_qty <= 0)  throw new Error('Jumlah beli harus lebih dari 0');
  if (total_cost <= 0) throw new Error('Total harga harus lebih dari 0');

  const db = getDB();

  const ingredient = db.prepare(`SELECT id, name FROM ingredients WHERE id = ?`)
    .get(ingredient_id);

  if (!ingredient) throw new Error(`Ingredient id ${ingredient_id} tidak ditemukan`);

  const price_per_unit = total_cost / total_qty;
  const effective_at   = formatDatetime();

  // Insert harga baru + stock-in dalam satu transaction
  const run = db.transaction(() => {
    // 1. Catat harga baru
    const result = db.prepare(`
      INSERT INTO ingredient_prices
        (ingredient_id, price_per_unit, total_qty, total_cost, effective_at)
      VALUES (?, ?, ?, ?, ?)
    `).run(ingredient_id, price_per_unit, total_qty, total_cost, effective_at);

    const priceId = result.lastInsertRowid;

    // 2. Tambah stok
    db.prepare(`
      UPDATE ingredients SET stock = stock + ? WHERE id = ?
    `).run(total_qty, ingredient_id);

    // 3. Catat stock movement
    db.prepare(`
      INSERT INTO stock_movements
        (ingredient_id, type, qty, reference_id, note)
      VALUES (?, 'in', ?, ?, ?)
    `).run(
      ingredient_id,
      total_qty,
      priceId,
      `Restok: ${ingredient.name} (Rp ${total_cost.toLocaleString('id-ID')})`
    );

    return { priceId, price_per_unit };
  });

  const { priceId, price_per_unit: hpp } = run();

  return {
    success: true,
    priceId,
    ingredient_id,
    total_qty,
    total_cost,
    price_per_unit: hpp,
  };
}

module.exports = {
  getPriceHistory,
  getLatestPrice,
  addIngredientPrice,
};