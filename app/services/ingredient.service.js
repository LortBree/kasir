const { getDB } = require('../db');

// ── GET ALL ──────────────────────────────────────────────────────────
function getAllIngredients() {
  const db = getDB();

  return db.prepare(`
    SELECT
      i.id,
      i.name,
      i.unit,
      i.stock,
      i.min_stock,
      CASE WHEN i.stock <= i.min_stock THEN 1 ELSE 0 END AS is_low,
      ip.price_per_unit,
      ip.effective_at AS last_price_at
    FROM ingredients i
    LEFT JOIN (
      SELECT ip2.ingredient_id, ip2.price_per_unit, ip2.effective_at
      FROM ingredient_prices ip2
      INNER JOIN (
        SELECT ingredient_id, MAX(effective_at) AS max_at
        FROM ingredient_prices
        GROUP BY ingredient_id
      ) latest
        ON ip2.ingredient_id = latest.ingredient_id
       AND ip2.effective_at  = latest.max_at
    ) ip ON ip.ingredient_id = i.id
    ORDER BY i.name ASC
  `).all();
}

// ── GET BY ID ────────────────────────────────────────────────────────
function getIngredientById(id) {
  const db  = getDB();
  const row = db.prepare(`SELECT * FROM ingredients WHERE id = ?`).get(id);

  if (!row) throw new Error(`Ingredient id ${id} tidak ditemukan`);

  return row;
}

// ── CREATE ───────────────────────────────────────────────────────────
function createIngredient({ name, unit, stock = 0, min_stock = 0 }) {
  if (!name?.trim())  throw new Error('Nama bahan tidak boleh kosong');
  if (!unit?.trim())  throw new Error('Satuan tidak boleh kosong');
  if (stock < 0)      throw new Error('Stok tidak boleh negatif');
  if (min_stock < 0)  throw new Error('Min stok tidak boleh negatif');

  const db     = getDB();
  const result = db.prepare(`
    INSERT INTO ingredients (name, unit, stock, min_stock)
    VALUES (?, ?, ?, ?)
  `).run(name.trim(), unit.trim(), stock, min_stock);

  return { success: true, id: result.lastInsertRowid };
}

// ── UPDATE ───────────────────────────────────────────────────────────
function updateIngredient(id, { name, unit, min_stock }) {
  const db  = getDB();
  const row = db.prepare(`SELECT id FROM ingredients WHERE id = ?`).get(id);

  if (!row)           throw new Error(`Ingredient id ${id} tidak ditemukan`);
  if (!name?.trim())  throw new Error('Nama bahan tidak boleh kosong');
  if (!unit?.trim())  throw new Error('Satuan tidak boleh kosong');
  if (min_stock < 0)  throw new Error('Min stok tidak boleh negatif');

  db.prepare(`
    UPDATE ingredients SET name = ?, unit = ?, min_stock = ? WHERE id = ?
  `).run(name.trim(), unit.trim(), min_stock ?? 0, id);

  return { success: true };
}

// ── DELETE ───────────────────────────────────────────────────────────
function deleteIngredient(id) {
  const db = getDB();

  const row = db.prepare(`SELECT id FROM ingredients WHERE id = ?`).get(id);
  if (!row) throw new Error(`Ingredient id ${id} tidak ditemukan`);

  const usedInRecipe = db.prepare(`
    SELECT COUNT(*) AS cnt FROM menu_recipes WHERE ingredient_id = ?
  `).get(id);

  if (usedInRecipe.cnt > 0) {
    throw new Error(
      `Bahan ini masih dipakai di ${usedInRecipe.cnt} resep. Hapus resepnya dulu.`
    );
  }

  db.prepare(`DELETE FROM ingredients WHERE id = ?`).run(id);

  return { success: true };
}

module.exports = {
  getAllIngredients,
  getIngredientById,
  createIngredient,
  updateIngredient,
  deleteIngredient,
};