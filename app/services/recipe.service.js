const { getDB }        = require('../db');
const { calculateHPP } = require('../utils/math');

// ── GET RESEP MENU ───────────────────────────────────────────────────
function getRecipeByMenuId(menuId) {
  const db   = getDB();
  const menu = db.prepare(`SELECT id, name, sell_price FROM menus WHERE id = ?`).get(menuId);

  if (!menu) throw new Error(`Menu id ${menuId} tidak ditemukan`);

  const recipe = db.prepare(`
    SELECT
      mr.id,
      mr.ingredient_id,
      i.name  AS ingredient_name,
      i.unit,
      mr.qty,
      ip.price_per_unit,
      ROUND(mr.qty * COALESCE(ip.price_per_unit, 0), 2) AS subtotal_hpp
    FROM menu_recipes mr
    JOIN ingredients i ON i.id = mr.ingredient_id
    LEFT JOIN (
      SELECT ip2.ingredient_id, ip2.price_per_unit
      FROM ingredient_prices ip2
      INNER JOIN (
        SELECT ingredient_id, MAX(effective_at) AS max_at
        FROM ingredient_prices GROUP BY ingredient_id
      ) latest
        ON ip2.ingredient_id = latest.ingredient_id
       AND ip2.effective_at  = latest.max_at
    ) ip ON ip.ingredient_id = mr.ingredient_id
    WHERE mr.menu_id = ?
    ORDER BY i.name ASC
  `).all(menuId);

  let totalHPP = null;
  try {
    totalHPP = calculateHPP(menuId, 1, db);
  } catch {
    // Belum ada harga bahan
  }

  return {
    menu,
    recipe,
    totalHPP,
    margin: totalHPP !== null ? menu.sell_price - totalHPP : null,
  };
}

// ── SET RESEP (replace semua) ────────────────────────────────────────
// Kirim array items: [{ ingredient_id, qty }]
// Akan replace seluruh resep sekaligus — simpel untuk UI
function setRecipe(menuId, items) {
  const db   = getDB();
  const menu = db.prepare(`SELECT id FROM menus WHERE id = ?`).get(menuId);

  if (!menu) throw new Error(`Menu id ${menuId} tidak ditemukan`);

  if (!Array.isArray(items) || items.length === 0) {
    throw new Error('Resep tidak boleh kosong');
  }

  // Validasi semua ingredient ada
  for (const item of items) {
    if (!item.ingredient_id) throw new Error('ingredient_id wajib diisi');
    if (!item.qty || item.qty <= 0) throw new Error('Qty harus lebih dari 0');

    const ing = db.prepare(`SELECT id FROM ingredients WHERE id = ?`)
      .get(item.ingredient_id);

    if (!ing) throw new Error(`Ingredient id ${item.ingredient_id} tidak ditemukan`);
  }

  // Replace resep dalam satu transaction
  const run = db.transaction(() => {
    db.prepare(`DELETE FROM menu_recipes WHERE menu_id = ?`).run(menuId);

    const insert = db.prepare(`
      INSERT INTO menu_recipes (menu_id, ingredient_id, qty)
      VALUES (?, ?, ?)
    `);

    for (const item of items) {
      insert.run(menuId, item.ingredient_id, item.qty);
    }
  });

  run();

  return { success: true, itemCount: items.length };
}

// ── ADD SATU BAHAN KE RESEP ──────────────────────────────────────────
function addRecipeItem(menuId, { ingredient_id, qty }) {
  const db   = getDB();
  const menu = db.prepare(`SELECT id FROM menus WHERE id = ?`).get(menuId);

  if (!menu) throw new Error(`Menu id ${menuId} tidak ditemukan`);
  if (!ingredient_id) throw new Error('ingredient_id wajib diisi');
  if (!qty || qty <= 0) throw new Error('Qty harus lebih dari 0');

  const ing = db.prepare(`SELECT id FROM ingredients WHERE id = ?`).get(ingredient_id);
  if (!ing) throw new Error(`Ingredient id ${ingredient_id} tidak ditemukan`);

  // Cek duplikat
  const exists = db.prepare(`
    SELECT id FROM menu_recipes WHERE menu_id = ? AND ingredient_id = ?
  `).get(menuId, ingredient_id);

  if (exists) throw new Error('Bahan ini sudah ada di resep. Gunakan update qty saja.');

  const result = db.prepare(`
    INSERT INTO menu_recipes (menu_id, ingredient_id, qty) VALUES (?, ?, ?)
  `).run(menuId, ingredient_id, qty);

  return { success: true, id: result.lastInsertRowid };
}

// ── UPDATE QTY SATU BAHAN ────────────────────────────────────────────
function updateRecipeItem(recipeItemId, qty) {
  if (!qty || qty <= 0) throw new Error('Qty harus lebih dari 0');

  const db  = getDB();
  const row = db.prepare(`SELECT id FROM menu_recipes WHERE id = ?`).get(recipeItemId);

  if (!row) throw new Error(`Recipe item id ${recipeItemId} tidak ditemukan`);

  db.prepare(`UPDATE menu_recipes SET qty = ? WHERE id = ?`).run(qty, recipeItemId);

  return { success: true };
}

// ── HAPUS SATU BAHAN DARI RESEP ──────────────────────────────────────
function deleteRecipeItem(recipeItemId) {
  const db  = getDB();
  const row = db.prepare(`SELECT id FROM menu_recipes WHERE id = ?`).get(recipeItemId);

  if (!row) throw new Error(`Recipe item id ${recipeItemId} tidak ditemukan`);

  db.prepare(`DELETE FROM menu_recipes WHERE id = ?`).run(recipeItemId);

  return { success: true };
}

module.exports = {
  getRecipeByMenuId,
  setRecipe,
  addRecipeItem,
  updateRecipeItem,
  deleteRecipeItem,
};