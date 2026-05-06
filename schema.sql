PRAGMA foreign_keys = ON;

-- ─────────────────────────────────────────────────────────────
-- INGREDIENTS (bahan baku)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS ingredients (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  unit TEXT NOT NULL,
  stock REAL DEFAULT 0
);

-- ─────────────────────────────────────────────────────────────
-- INGREDIENT PRICES (history harga bahan)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS ingredient_prices (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ingredient_id INTEGER NOT NULL,
  price_per_unit REAL NOT NULL,
  total_qty REAL NOT NULL,
  total_cost REAL NOT NULL,
  effective_at TEXT NOT NULL,

  FOREIGN KEY (ingredient_id) REFERENCES ingredients(id)
);

-- ─────────────────────────────────────────────────────────────
-- MENUS
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS menus (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  category TEXT,
  sell_price REAL NOT NULL,
  is_active INTEGER DEFAULT 1
);

-- ─────────────────────────────────────────────────────────────
-- MENU RECIPES (komposisi menu)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS menu_recipes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  menu_id INTEGER NOT NULL,
  ingredient_id INTEGER NOT NULL,
  qty REAL NOT NULL,

  FOREIGN KEY (menu_id) REFERENCES menus(id),
  FOREIGN KEY (ingredient_id) REFERENCES ingredients(id)
);

-- ─────────────────────────────────────────────────────────────
-- TRANSACTIONS
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS transactions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  trx_code TEXT UNIQUE NOT NULL,
  total_price REAL NOT NULL,
  total_hpp REAL NOT NULL,
  total_profit REAL NOT NULL,
  payment_method TEXT,
  cashier_name TEXT,

  receipt_text TEXT,
  receipt_version INTEGER DEFAULT 1,

  is_void INTEGER DEFAULT 0,

  created_at TEXT DEFAULT (datetime('now','localtime'))
);

-- ─────────────────────────────────────────────────────────────
-- TRANSACTION ITEMS
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS transaction_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  transaction_id INTEGER NOT NULL,
  menu_id INTEGER,
  menu_name TEXT,
  qty REAL NOT NULL,

  sell_price REAL NOT NULL,
  hpp_snapshot REAL NOT NULL,
  profit_snapshot REAL NOT NULL,

  FOREIGN KEY (transaction_id) REFERENCES transactions(id)
);

-- ─────────────────────────────────────────────────────────────
-- STOCK MOVEMENTS (audit stok)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS stock_movements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ingredient_id INTEGER NOT NULL,
  type TEXT CHECK(type IN ('in','out')) NOT NULL,
  qty REAL NOT NULL,
  reference_id INTEGER,
  note TEXT,
  created_at TEXT DEFAULT (datetime('now','localtime')),

  FOREIGN KEY (ingredient_id) REFERENCES ingredients(id)
);

-- ─────────────────────────────────────────────────────────────
-- PRINT LOGS (observability)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS print_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  trx_code TEXT,
  status TEXT CHECK(status IN ('success','failed')) NOT NULL,
  error TEXT,
  created_at TEXT DEFAULT (datetime('now','localtime'))
);

-- ─────────────────────────────────────────────────────────────
-- INDEXES (performance basic)
-- ─────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_transactions_code ON transactions(trx_code);
CREATE INDEX IF NOT EXISTS idx_transaction_items_trx ON transaction_items(transaction_id);
CREATE INDEX IF NOT EXISTS idx_stock_movements_ing ON stock_movements(ingredient_id);
CREATE INDEX IF NOT EXISTS idx_print_logs_trx ON print_logs(trx_code);