const { app, BrowserWindow, ipcMain, shell } = require('electron');
const path = require('path');
const { migrate } = require('./app/db/migrate');

// ── Services ──────────────────────────────────────────────────────────
const { commitTransaction }                        = require('./app/services/transaction.service');
const { voidTransaction }                          = require('./app/services/void.service');
const { reprintById, reprintFailed }               = require('./app/services/reprint.service');
const { getAllIngredients, createIngredient,
        updateIngredient, deleteIngredient }        = require('./app/services/ingredient.service');
const { addIngredientPrice, getPriceHistory }       = require('./app/services/ingredient-price.service');
const { getAllMenus, createMenu, updateMenu,
        setMenuActive, deleteMenu }                 = require('./app/services/menu.service');
const { getRecipeByMenuId, setRecipe }              = require('./app/services/recipe.service');
const { getStockSummary, getLowStockAlerts,
        getStockMovements, adjustStock,
        setMinStock }                               = require('./app/services/stock.service');
const { getDailyReport, getMonthlyReport,
        getMenuReport }                             = require('./app/services/report.service');
const { exportExcel }                               = require('./app/services/export.service');

const fs     = require('fs');
const CONFIG_PATH = path.join(__dirname, 'config.json');

// ── Window ────────────────────────────────────────────────────────────
let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width:          1280,
    height:         800,
    minWidth:       900,
    minHeight:      600,
    frame:          true,
    titleBarStyle:  'default',
    webPreferences: {
      preload:         path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration:  false,
    },
  });

  mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));

  // Uncomment untuk dev tools
  mainWindow.webContents.openDevTools();
}

app.whenReady().then(() => {
  migrate();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// ── Helper IPC wrapper ────────────────────────────────────────────────
// Semua handler pakai pattern yang sama: try/catch → { ok, data/error }
function handle(channel, fn) {
  ipcMain.handle(channel, async (_event, ...args) => {
    try {
      const data = await fn(...args);
      return { ok: true, data };
    } catch (err) {
      console.error(`[IPC ERROR] ${channel}:`, err.message);
      return { ok: false, error: err.message };
    }
  });
}

// ── IPC: Transaksi ────────────────────────────────────────────────────
handle('trx:commit',        (items, method, cashier) => commitTransaction(items, method, cashier));
handle('trx:void',          (trxId, cashier)         => voidTransaction(trxId, cashier));
handle('trx:reprint',       (trxId)                  => reprintById(trxId));
handle('trx:reprintFailed', ()                        => reprintFailed());

// ── IPC: Menu ─────────────────────────────────────────────────────────
handle('menu:getAll',       ()           => getAllMenus());
handle('menu:create',       (data)       => createMenu(data));
handle('menu:update',       (id, data)   => updateMenu(id, data));
handle('menu:setActive',    (id, active) => setMenuActive(id, active));
handle('menu:delete',       (id)         => deleteMenu(id));

// ── IPC: Resep ────────────────────────────────────────────────────────
handle('recipe:get',        (menuId)        => getRecipeByMenuId(menuId));
handle('recipe:set',        (menuId, items) => setRecipe(menuId, items));

// ── IPC: Bahan ────────────────────────────────────────────────────────
handle('ingredient:getAll',     ()         => getAllIngredients());
handle('ingredient:create',     (data)     => createIngredient(data));
handle('ingredient:update',     (id, data) => updateIngredient(id, data));
handle('ingredient:delete',     (id)       => deleteIngredient(id));
handle('ingredient:setMinStock',(id, val)  => setMinStock(id, val));

// ── IPC: Harga Bahan ──────────────────────────────────────────────────
handle('price:add',         (data) => addIngredientPrice(data));
handle('price:history',     (id)   => getPriceHistory(id));

// ── IPC: Stok ─────────────────────────────────────────────────────────
handle('stock:summary',     ()          => getStockSummary());
handle('stock:alerts',      ()          => getLowStockAlerts());
handle('stock:movements',   (opts)      => getStockMovements(opts));
handle('stock:adjust',      (data)      => adjustStock(data));

// ── IPC: Laporan ──────────────────────────────────────────────────────
handle('report:daily',      (date)          => getDailyReport(date));
handle('report:monthly',    (year, month)   => getMonthlyReport(year, month));
handle('report:menu',       (opts)          => getMenuReport(opts));

// ── IPC: Export Excel ─────────────────────────────────────────────────
handle('export:excel',      (opts) => exportExcel(opts));

// ── IPC: Config ───────────────────────────────────────────────────────
handle('config:get', () => {
  return JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf-8'));
});

handle('config:save', (newConfig) => {
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(newConfig, null, 2), 'utf-8');
  return { saved: true };
});