const { contextBridge, ipcRenderer } = require('electron');

// Expose API ke renderer — aman via contextBridge
contextBridge.exposeInMainWorld('api', {

  // ── Transaksi ────────────────────────────────────────────────────
  trx: {
    commit:        (items, method, cashier) => ipcRenderer.invoke('trx:commit', items, method, cashier),
    void:          (trxId, cashier)         => ipcRenderer.invoke('trx:void', trxId, cashier),
    reprint:       (trxId)                  => ipcRenderer.invoke('trx:reprint', trxId),
    reprintFailed: ()                        => ipcRenderer.invoke('trx:reprintFailed'),
  },

  // ── Menu ─────────────────────────────────────────────────────────
  menu: {
    getAll:    ()           => ipcRenderer.invoke('menu:getAll'),
    create:    (data)       => ipcRenderer.invoke('menu:create', data),
    update:    (id, data)   => ipcRenderer.invoke('menu:update', id, data),
    setActive: (id, active) => ipcRenderer.invoke('menu:setActive', id, active),
    delete:    (id)         => ipcRenderer.invoke('menu:delete', id),
  },

  // ── Resep ─────────────────────────────────────────────────────────
  recipe: {
    get: (menuId)        => ipcRenderer.invoke('recipe:get', menuId),
    set: (menuId, items) => ipcRenderer.invoke('recipe:set', menuId, items),
  },

  // ── Bahan ─────────────────────────────────────────────────────────
  ingredient: {
    getAll:      ()         => ipcRenderer.invoke('ingredient:getAll'),
    create:      (data)     => ipcRenderer.invoke('ingredient:create', data),
    update:      (id, data) => ipcRenderer.invoke('ingredient:update', id, data),
    delete:      (id)       => ipcRenderer.invoke('ingredient:delete', id),
    setMinStock: (id, val)  => ipcRenderer.invoke('ingredient:setMinStock', id, val),
  },

  // ── Harga Bahan ───────────────────────────────────────────────────
  price: {
    add:     (data) => ipcRenderer.invoke('price:add', data),
    history: (id)   => ipcRenderer.invoke('price:history', id),
  },

  // ── Stok ──────────────────────────────────────────────────────────
  stock: {
    summary:   ()      => ipcRenderer.invoke('stock:summary'),
    alerts:    ()      => ipcRenderer.invoke('stock:alerts'),
    movements: (opts)  => ipcRenderer.invoke('stock:movements', opts),
    adjust:    (data)  => ipcRenderer.invoke('stock:adjust', data),
  },

  // ── Laporan ───────────────────────────────────────────────────────
  report: {
    daily:   (date)        => ipcRenderer.invoke('report:daily', date),
    monthly: (year, month) => ipcRenderer.invoke('report:monthly', year, month),
    menu:    (opts)        => ipcRenderer.invoke('report:menu', opts),
  },

  // ── Export ────────────────────────────────────────────────────────
  export: {
    excel: (opts) => ipcRenderer.invoke('export:excel', opts),
  },

  // ── Config ────────────────────────────────────────────────────────
  config: {
    get:  ()          => ipcRenderer.invoke('config:get'),
    save: (newConfig) => ipcRenderer.invoke('config:save', newConfig),
  },
});