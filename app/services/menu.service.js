const { getDB }        = require('../db');
const { calculateHPP } = require('../utils/math');

// ── GET ALL ──────────────────────────────────────────────────────────
// Sekalian tampilkan HPP & margin per menu
function getAllMenus() {
  const db    = getDB();
  const menus = db.prepare(`
    SELECT id, name, category, sell_price, is_active
    FROM menus
    ORDER BY category ASC, name ASC
  `).all();

  // Hitung HPP untuk tiap menu (qty = 1 sebagai referensi)
  return menus.map(menu => {
    let hpp    = null;
    let margin = null;

    try {
      hpp    = calculateHPP(menu.id, 1, db);
      margin = menu.sell_price - hpp;
    } catch {
      // Kalau belum ada harga bahan, biarkan null
    }

    return { ...menu, hpp, margin };
  });
}

// ── GET BY ID ────────────────────────────────────────────────────────
function getMenuById(id) {
  const db  = getDB();
  const row = db.prepare(`SELECT * FROM menus WHERE id = ?`).get(id);

  if (!row) throw new Error(`Menu id ${id} tidak ditemukan`);

  return row;
}

// ── CREATE ───────────────────────────────────────────────────────────
function createMenu({ name, category = '', sell_price }) {
  if (!name?.trim())        throw new Error('Nama menu tidak boleh kosong');
  if (!sell_price || sell_price <= 0) throw new Error('Harga jual harus lebih dari 0');

  const db     = getDB();
  const result = db.prepare(`
    INSERT INTO menus (name, category, sell_price, is_active)
    VALUES (?, ?, ?, 1)
  `).run(name.trim(), category?.trim() || '', sell_price);

  return { success: true, id: result.lastInsertRowid };
}

// ── UPDATE ───────────────────────────────────────────────────────────
function updateMenu(id, { name, category, sell_price }) {
  const db  = getDB();
  const row = db.prepare(`SELECT id FROM menus WHERE id = ?`).get(id);

  if (!row) throw new Error(`Menu id ${id} tidak ditemukan`);

  if (!name?.trim())        throw new Error('Nama menu tidak boleh kosong');
  if (!sell_price || sell_price <= 0) throw new Error('Harga jual harus lebih dari 0');

  db.prepare(`
    UPDATE menus SET name = ?, category = ?, sell_price = ? WHERE id = ?
  `).run(name.trim(), category?.trim() || '', sell_price, id);

  return { success: true };
}

// ── TOGGLE ACTIVE ─────────────────────────────────────────────────────
// Nonaktifkan menu tanpa hapus data historis
function setMenuActive(id, isActive) {
  const db  = getDB();
  const row = db.prepare(`SELECT id FROM menus WHERE id = ?`).get(id);

  if (!row) throw new Error(`Menu id ${id} tidak ditemukan`);

  db.prepare(`UPDATE menus SET is_active = ? WHERE id = ?`)
    .run(isActive ? 1 : 0, id);

  return { success: true };
}

// ── DELETE ───────────────────────────────────────────────────────────
// Hard delete — hanya kalau menu belum pernah ada di transaction_items
function deleteMenu(id) {
  const db  = getDB();
  const row = db.prepare(`SELECT id FROM menus WHERE id = ?`).get(id);

  if (!row) throw new Error(`Menu id ${id} tidak ditemukan`);

  const usedInTrx = db.prepare(`
    SELECT COUNT(*) AS cnt FROM transaction_items WHERE menu_id = ?
  `).get(id);

  if (usedInTrx.cnt > 0) {
    throw new Error(
      `Menu ini sudah pernah terjual (${usedInTrx.cnt} transaksi). ` +
      `Gunakan nonaktifkan saja.`
    );
  }

  // Hapus resep dulu, baru menu
  const run = db.transaction(() => {
    db.prepare(`DELETE FROM menu_recipes WHERE menu_id = ?`).run(id);
    db.prepare(`DELETE FROM menus WHERE id = ?`).run(id);
  });

  run();

  return { success: true };
}

module.exports = {
  getAllMenus,
  getMenuById,
  createMenu,
  updateMenu,
  setMenuActive,
  deleteMenu,
};