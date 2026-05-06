function round(value) {
  return Math.round(value);
}

function sum(arr, fn) {
  return round(arr.reduce((acc, item) => acc + fn(item), 0));
}

// Ambil harga latest (FIX N+1)
function getLatestPrices(db) {
  const rows = db.prepare(`
    SELECT ip.ingredient_id, ip.price_per_unit
    FROM ingredient_prices ip
    INNER JOIN (
      SELECT ingredient_id, MAX(effective_at) AS max_at
      FROM ingredient_prices
      GROUP BY ingredient_id
    ) latest
      ON ip.ingredient_id = latest.ingredient_id
     AND ip.effective_at  = latest.max_at
  `).all();

  return Object.fromEntries(
    rows.map(r => [r.ingredient_id, r.price_per_unit])
  );
}

// Calculate HPP pakai price map
function calculateHPP(menuId, qtyJual, db) {
  const priceMap = getLatestPrices(db);

  const recipe = db.prepare(`
    SELECT ingredient_id, qty
    FROM menu_recipes
    WHERE menu_id = ?
  `).all(menuId);

  let hpp = 0;

  for (const row of recipe) {
    const price = priceMap[row.ingredient_id];

    if (price == null) {
      throw new Error(`Harga belum diset untuk ingredient_id ${row.ingredient_id}`);
    }

    hpp += row.qty * price;
  }

  return round(hpp * qtyJual);
}

module.exports = {
  round,
  sum,
  calculateHPP
};