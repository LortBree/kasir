// ── bahan.js ──────────────────────────────────────────────────────────
(function () {

  let ingredients = [];
  let editingId   = null;

  // ── Render Shell ───────────────────────────────────────────────────
  function render() {
    document.getElementById('page-bahan').innerHTML = `
      <div class="page-header">
        <div>
          <div class="page-title">Bahan &amp; Stok</div>
          <div class="page-subtitle">Kelola bahan baku, harga, dan stok</div>
        </div>
        <div class="flex gap-2">
          <button class="btn btn-secondary" onclick="openAdjustModal()">
            <svg viewBox="0 0 24 24" fill="currentColor"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-7 14l-5-5 1.41-1.41L12 14.17l7.59-7.59L21 8l-9 9z"/></svg>
            Koreksi Stok
          </button>
          <button class="btn btn-secondary" onclick="openRestokModal()">
            <svg viewBox="0 0 24 24" fill="currentColor"><path d="M20 6h-2.18c.07-.44.18-.88.18-1.35C18 2.53 15.47 0 12.35 0c-1.7 0-3.21.8-4.22 2.05L12 6H7.82C7.1 4.84 5.84 4 4.5 4 2.57 4 1 5.57 1 7.5S2.57 11 4.5 11c1.34 0 2.6-.84 3.32-2H11v2H4v9h16v-9h-2V9h2.68c.72 1.16 1.98 2 3.32 2 1.93 0 3.5-1.57 3.5-3.5S21.93 4 20 4z"/></svg>
            Restok / Input Harga
          </button>
          <button class="btn btn-primary" onclick="openIngModal()">
            <svg viewBox="0 0 24 24" fill="currentColor"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/></svg>
            Tambah Bahan
          </button>
        </div>
      </div>

      <!-- Alert stok tipis -->
      <div id="stok-alert" style="display:none;" class="mb-4"></div>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Nama Bahan</th>
              <th>Satuan</th>
              <th style="text-align:right">Stok</th>
              <th style="text-align:right">Min Stok</th>
              <th style="text-align:right">Harga/Unit</th>
              <th>Status</th>
              <th style="text-align:right">Aksi</th>
            </tr>
          </thead>
          <tbody id="bahan-tbody">
            <tr><td colspan="7"><div class="empty-state"><div class="spinner"></div></div></td></tr>
          </tbody>
        </table>
      </div>

      <!-- Modal: Tambah/Edit Bahan -->
      <div class="modal-overlay" id="modal-ing">
        <div class="modal">
          <div class="modal-header">
            <span class="modal-title" id="modal-ing-title">Tambah Bahan</span>
            <button class="btn-icon btn" onclick="closeModal('modal-ing')">
              <svg viewBox="0 0 24 24" fill="currentColor"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
            </button>
          </div>
          <div class="modal-body">
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Nama Bahan *</label>
                <input class="form-input" id="ing-name" placeholder="cth: Susu Full Cream">
              </div>
              <div class="form-group">
                <label class="form-label">Satuan *</label>
                <input class="form-input" id="ing-unit" placeholder="cth: ml, gram, pcs">
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">Stok Minimum (untuk alert)</label>
              <input class="form-input" id="ing-minstock" type="number" placeholder="cth: 500" min="0">
              <span class="form-hint">Notifikasi muncul kalau stok ≤ angka ini</span>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" onclick="closeModal('modal-ing')">Batal</button>
            <button class="btn btn-primary" onclick="saveIngredient()">Simpan</button>
          </div>
        </div>
      </div>

      <!-- Modal: Restok / Input Harga -->
      <div class="modal-overlay" id="modal-restok">
        <div class="modal">
          <div class="modal-header">
            <span class="modal-title">Restok / Input Harga Bahan</span>
            <button class="btn-icon btn" onclick="closeModal('modal-restok')">
              <svg viewBox="0 0 24 24" fill="currentColor"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
            </button>
          </div>
          <div class="modal-body">
            <div class="form-group">
              <label class="form-label">Bahan *</label>
              <select class="form-select" id="restok-ing">
                <option value="">Pilih bahan…</option>
              </select>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Jumlah Beli *</label>
                <input class="form-input" id="restok-qty" type="number" placeholder="cth: 5000" min="0" step="any">
              </div>
              <div class="form-group">
                <label class="form-label">Total Harga Beli *</label>
                <input class="form-input" id="restok-cost" type="number" placeholder="cth: 95000" min="0">
              </div>
            </div>
            <div id="restok-calc" style="
              background:var(--accent-bg); border-radius:var(--r-md);
              padding:12px 16px; font-size:13px; color:var(--accent-dark);
              display:none;
            "></div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" onclick="closeModal('modal-restok')">Batal</button>
            <button class="btn btn-primary" onclick="saveRestok()">Simpan &amp; Tambah Stok</button>
          </div>
        </div>
      </div>

      <!-- Modal: Koreksi Stok -->
      <div class="modal-overlay" id="modal-adjust">
        <div class="modal">
          <div class="modal-header">
            <span class="modal-title">Koreksi Stok Manual</span>
            <button class="btn-icon btn" onclick="closeModal('modal-adjust')">
              <svg viewBox="0 0 24 24" fill="currentColor"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
            </button>
          </div>
          <div class="modal-body">
            <div class="form-group">
              <label class="form-label">Bahan *</label>
              <select class="form-select" id="adj-ing">
                <option value="">Pilih bahan…</option>
              </select>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Tipe *</label>
                <select class="form-select" id="adj-type">
                  <option value="in">Masuk (+)</option>
                  <option value="out">Keluar (−)</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Qty *</label>
                <input class="form-input" id="adj-qty" type="number" placeholder="0" min="0" step="any">
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">Keterangan</label>
              <input class="form-input" id="adj-note" placeholder="cth: Stok opname, barang rusak…">
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" onclick="closeModal('modal-adjust')">Batal</button>
            <button class="btn btn-primary" onclick="saveAdjust()">Simpan</button>
          </div>
        </div>
      </div>
    `;

    // Live calc harga per unit
    ['restok-qty', 'restok-cost'].forEach(id => {
      document.getElementById(id)?.addEventListener('input', updateRestokCalc);
    });
  }

  // ── Load & Render ──────────────────────────────────────────────────
  async function loadIngredients() {
    const res = await window.api.ingredient.getAll();
    if (!res.ok) return toast('Gagal load bahan', 'error');

    ingredients = res.data;
    renderTable();
    renderAlerts();
    updateIngSelects();
  }

  function renderTable() {
    const tbody = document.getElementById('bahan-tbody');
    if (!tbody) return;

    if (!ingredients.length) {
      tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state">
        <svg viewBox="0 0 24 24" fill="currentColor"><path d="M17 8C8 10 5.9 16.17 3.82 21.34L5.71 22l1-2.3A4.49 4.49 0 008 20c4 0 4-2 8-2s4 2 8 2v-2c-4 0-4-2-8-2-1.17 0-1.92.1-2.54.22C14.15 12.55 16 9.4 21 9v-2c-1.91.2-3.47.69-4.74 1.25L17 8z"/></svg>
        <p>Belum ada bahan</p>
      </div></td></tr>`;
      return;
    }

    tbody.innerHTML = ingredients.map(i => {
      const status = i.stock === 0 ? 'habis' : i.stock <= i.min_stock ? 'menipis' : 'aman';
      const badgeClass = status === 'aman' ? 'badge-success' : status === 'menipis' ? 'badge-warn' : 'badge-danger';

      return `
        <tr>
          <td><span style="font-weight:600;">${i.name}</span></td>
          <td class="text-2 text-sm">${i.unit}</td>
          <td class="td-mono" style="text-align:right;font-weight:600;
              color:${status === 'habis' ? 'var(--badge-danger-text)' : status === 'menipis' ? 'var(--badge-warn-text)' : 'var(--text)'};">
            ${Number(i.stock).toLocaleString('id-ID')}
          </td>
          <td class="td-mono" style="text-align:right;color:var(--text-2);">${Number(i.min_stock).toLocaleString('id-ID')}</td>
          <td class="td-mono" style="text-align:right;">${i.price_per_unit ? 'Rp ' + Number(i.price_per_unit).toLocaleString('id-ID', {minimumFractionDigits:0, maximumFractionDigits:2}) : '—'}</td>
          <td><span class="badge ${badgeClass}">${status.charAt(0).toUpperCase() + status.slice(1)}</span></td>
          <td>
            <div class="td-actions">
              <button class="btn btn-sm btn-secondary" onclick="openHistoryModal(${i.id}, '${i.name.replace(/'/g, "\\'")}')">Histori</button>
              <button class="btn btn-sm btn-secondary" onclick="openIngModal(${i.id})">Edit</button>
              <button class="btn btn-sm btn-danger" onclick="deleteIng(${i.id})">Hapus</button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
  }

  function renderAlerts() {
    const low  = ingredients.filter(i => i.stock <= i.min_stock);
    const el   = document.getElementById('stok-alert');
    if (!el) return;

    if (!low.length) { el.style.display = 'none'; return; }

    el.style.display = 'block';
    el.innerHTML = `
      <div style="background:var(--badge-warn-bg); border:1.5px solid var(--badge-warn-text);
                  border-radius:var(--r-lg); padding:14px 18px; color:var(--badge-warn-text);">
        <div style="font-weight:700; margin-bottom:6px;">
          ⚠️ ${low.length} bahan membutuhkan perhatian
        </div>
        <div style="font-size:13px;">
          ${low.map(i => `${i.name} (${Number(i.stock).toLocaleString('id-ID')} ${i.unit})`).join(' &nbsp;·&nbsp; ')}
        </div>
      </div>
    `;
  }

  function updateIngSelects() {
    ['restok-ing', 'adj-ing'].forEach(id => {
      const sel = document.getElementById(id);
      if (!sel) return;
      sel.innerHTML = `<option value="">Pilih bahan…</option>` +
        ingredients.map(i => `<option value="${i.id}">${i.name} (${i.unit})</option>`).join('');
    });
  }

  // ── Modal Bahan ────────────────────────────────────────────────────
  window.openIngModal = function(id = null) {
    editingId = id;
    document.getElementById('modal-ing-title').textContent = id ? 'Edit Bahan' : 'Tambah Bahan';

    if (id) {
      const i = ingredients.find(x => x.id === id);
      if (i) {
        document.getElementById('ing-name').value     = i.name;
        document.getElementById('ing-unit').value     = i.unit;
        document.getElementById('ing-minstock').value = i.min_stock;
      }
    } else {
      document.getElementById('ing-name').value     = '';
      document.getElementById('ing-unit').value     = '';
      document.getElementById('ing-minstock').value = '0';
    }

    openModal('modal-ing');
  };

  window.saveIngredient = async function() {
    const name      = document.getElementById('ing-name').value.trim();
    const unit      = document.getElementById('ing-unit').value.trim();
    const min_stock = Number(document.getElementById('ing-minstock').value) || 0;

    if (!name) return toast('Nama bahan wajib diisi', 'warn');
    if (!unit) return toast('Satuan wajib diisi', 'warn');

    let res;
    if (editingId) {
      res = await window.api.ingredient.update(editingId, { name, unit, min_stock });
    } else {
      res = await window.api.ingredient.create({ name, unit, min_stock });
    }

    if (!res.ok) return toast(res.error, 'error');

    toast(editingId ? 'Bahan diperbarui' : 'Bahan ditambahkan', 'success');
    closeModal('modal-ing');
    loadIngredients();
  };

  window.deleteIng = async function(id) {
    if (!confirm('Hapus bahan ini?')) return;
    const res = await window.api.ingredient.delete(id);
    if (!res.ok) return toast(res.error, 'error');
    toast('Bahan dihapus', 'success');
    loadIngredients();
  };

  // ── Modal Restok ────────────────────────────────────────────────────
  window.openRestokModal = function(ingId = null) {
    document.getElementById('restok-qty').value  = '';
    document.getElementById('restok-cost').value = '';
    document.getElementById('restok-calc').style.display = 'none';

    if (ingId) document.getElementById('restok-ing').value = ingId;

    openModal('modal-restok');
  };

  window.updateRestokCalc = function() {
    const qty  = parseFloat(document.getElementById('restok-qty').value);
    const cost = parseFloat(document.getElementById('restok-cost').value);
    const calc = document.getElementById('restok-calc');

    if (qty > 0 && cost > 0) {
      const perUnit = cost / qty;
      calc.style.display = 'block';
      calc.innerHTML = `Harga per unit: <strong>Rp ${perUnit.toLocaleString('id-ID', {minimumFractionDigits:0, maximumFractionDigits:4})}</strong>`;
    } else {
      calc.style.display = 'none';
    }
  };

  window.saveRestok = async function() {
    const ingredient_id = Number(document.getElementById('restok-ing').value);
    const total_qty     = parseFloat(document.getElementById('restok-qty').value);
    const total_cost    = parseFloat(document.getElementById('restok-cost').value);

    if (!ingredient_id) return toast('Pilih bahan dulu', 'warn');
    if (!total_qty || total_qty <= 0)  return toast('Jumlah beli harus lebih dari 0', 'warn');
    if (!total_cost || total_cost <= 0) return toast('Total harga harus lebih dari 0', 'warn');

    const res = await window.api.price.add({ ingredient_id, total_qty, total_cost });
    if (!res.ok) return toast(res.error, 'error');

    toast('Restok berhasil, stok bertambah', 'success');
    closeModal('modal-restok');
    loadIngredients();
  };

  // ── Modal Koreksi ──────────────────────────────────────────────────
  window.openAdjustModal = function() {
    document.getElementById('adj-qty').value  = '';
    document.getElementById('adj-note').value = '';
    document.getElementById('adj-type').value = 'in';
    openModal('modal-adjust');
  };

  window.saveAdjust = async function() {
    const ingredient_id = Number(document.getElementById('adj-ing').value);
    const type          = document.getElementById('adj-type').value;
    const qty           = parseFloat(document.getElementById('adj-qty').value);
    const note          = document.getElementById('adj-note').value.trim();

    if (!ingredient_id) return toast('Pilih bahan dulu', 'warn');
    if (!qty || qty <= 0) return toast('Qty harus lebih dari 0', 'warn');

    const res = await window.api.stock.adjust({ ingredient_id, type, qty, note });
    if (!res.ok) return toast(res.error, 'error');

    toast(`Stok berhasil di-${type === 'in' ? 'tambah' : 'kurangi'}`, 'success');
    closeModal('modal-adjust');
    loadIngredients();
  };

  // ── Modal Histori ──────────────────────────────────────────────────
  window.openHistoryModal = async function(ingId, ingName) {
    const res = await window.api.stock.movements({ ingredientId: ingId, limit: 30 });
    if (!res.ok) return toast('Gagal load histori', 'error');

    const rows = res.data;

    // Inject temporary modal
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay open';
    overlay.id        = 'modal-history-temp';
    overlay.innerHTML = `
      <div class="modal" style="max-width:600px;">
        <div class="modal-header">
          <span class="modal-title">Histori Stok — ${ingName}</span>
          <button class="btn-icon btn" onclick="document.getElementById('modal-history-temp').remove()">
            <svg viewBox="0 0 24 24" fill="currentColor"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
          </button>
        </div>
        <div class="modal-body" style="padding:0; max-height:60vh; overflow-y:auto;">
          ${!rows.length ? `<div class="empty-state" style="padding:32px;">Belum ada riwayat</div>` : `
          <table style="width:100%; border-collapse:collapse; font-size:13px;">
            <thead>
              <tr style="background:var(--bg-input);">
                <th style="padding:10px 16px; text-align:left; font-size:11px; font-weight:600; text-transform:uppercase; letter-spacing:.4px; color:var(--text-2);">Tipe</th>
                <th style="padding:10px 16px; text-align:right; font-size:11px; font-weight:600; text-transform:uppercase; letter-spacing:.4px; color:var(--text-2);">Qty</th>
                <th style="padding:10px 16px; text-align:left; font-size:11px; font-weight:600; text-transform:uppercase; letter-spacing:.4px; color:var(--text-2);">Keterangan</th>
                <th style="padding:10px 16px; text-align:right; font-size:11px; font-weight:600; text-transform:uppercase; letter-spacing:.4px; color:var(--text-2);">Waktu</th>
              </tr>
            </thead>
            <tbody>
              ${rows.map((r, idx) => `
                <tr style="border-bottom:1px solid var(--border); background:${idx % 2 ? 'var(--bg-input)' : 'transparent'}">
                  <td style="padding:10px 16px;">
                    <span class="badge ${r.type === 'in' ? 'badge-success' : 'badge-danger'}">
                      ${r.type === 'in' ? '↑ Masuk' : '↓ Keluar'}
                    </span>
                  </td>
                  <td style="padding:10px 16px; text-align:right; font-family:'DM Mono',monospace; font-weight:600;">
                    ${Number(r.qty).toLocaleString('id-ID')} ${r.unit}
                  </td>
                  <td style="padding:10px 16px; color:var(--text-2); font-size:12px;">${r.note || '—'}</td>
                  <td style="padding:10px 16px; text-align:right; color:var(--text-3); font-size:12px;">${r.created_at}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
          `}
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" onclick="document.getElementById('modal-history-temp').remove()">Tutup</button>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);
  };

  // ── Init ───────────────────────────────────────────────────────────
  window.init_bahan = async function() {
    render();
    await loadIngredients();
  };

})();