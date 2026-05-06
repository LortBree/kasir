// ── menu.js ───────────────────────────────────────────────────────────
(function () {

  let menus       = [];
  let ingredients = [];
  let recipeItems = [];   // untuk modal resep
  let editingMenuId = null;
  let editingRecipeMenuId = null;

  // ── Render Shell ───────────────────────────────────────────────────
  function render() {
    document.getElementById('page-menu').innerHTML = `
      <div class="page-header">
        <div>
          <div class="page-title">Menu</div>
          <div class="page-subtitle">Kelola menu dan resep bahan</div>
        </div>
        <button class="btn btn-primary" onclick="openMenuModal()">
          <svg viewBox="0 0 24 24" fill="currentColor"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/></svg>
          Tambah Menu
        </button>
      </div>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Nama Menu</th>
              <th>Kategori</th>
              <th style="text-align:right">Harga Jual</th>
              <th style="text-align:right">HPP</th>
              <th style="text-align:right">Margin</th>
              <th>Status</th>
              <th style="text-align:right">Aksi</th>
            </tr>
          </thead>
          <tbody id="menu-tbody">
            <tr><td colspan="7"><div class="empty-state"><div class="spinner"></div></div></td></tr>
          </tbody>
        </table>
      </div>

      <!-- Modal: Tambah/Edit Menu -->
      <div class="modal-overlay" id="modal-menu">
        <div class="modal">
          <div class="modal-header">
            <span class="modal-title" id="modal-menu-title">Tambah Menu</span>
            <button class="btn-icon btn" onclick="closeModal('modal-menu')">
              <svg viewBox="0 0 24 24" fill="currentColor"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
            </button>
          </div>
          <div class="modal-body">
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Nama Menu *</label>
                <input class="form-input" id="menu-name" placeholder="cth: Kopi Susu">
              </div>
              <div class="form-group">
                <label class="form-label">Kategori</label>
                <input class="form-input" id="menu-category" placeholder="cth: Minuman">
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">Harga Jual *</label>
              <input class="form-input" id="menu-price" type="number" placeholder="cth: 25000" min="0">
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" onclick="closeModal('modal-menu')">Batal</button>
            <button class="btn btn-primary" onclick="saveMenu()">Simpan</button>
          </div>
        </div>
      </div>

      <!-- Modal: Resep -->
      <div class="modal-overlay" id="modal-recipe">
        <div class="modal" style="max-width:600px;">
          <div class="modal-header">
            <span class="modal-title" id="modal-recipe-title">Resep Menu</span>
            <button class="btn-icon btn" onclick="closeModal('modal-recipe')">
              <svg viewBox="0 0 24 24" fill="currentColor"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
            </button>
          </div>
          <div class="modal-body">

            <!-- HPP info -->
            <div id="recipe-hpp-info" style="
              background:var(--accent-bg); border-radius:var(--r-md);
              padding:12px 16px; font-size:13px; color:var(--accent-dark);
            "></div>

            <!-- List resep -->
            <div id="recipe-list"></div>

            <!-- Tambah bahan -->
            <div style="background:var(--bg-input); border-radius:var(--r-md); padding:14px; display:flex; flex-direction:column; gap:10px;">
              <div class="form-label">Tambah Bahan</div>
              <div class="form-row" style="grid-template-columns:1fr 100px auto; align-items:end;">
                <div class="form-group">
                  <label class="form-label">Bahan</label>
                  <select class="form-select" id="recipe-ing-select">
                    <option value="">Pilih bahan…</option>
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label">Qty</label>
                  <input class="form-input" id="recipe-ing-qty" type="number" placeholder="0" min="0" step="any">
                </div>
                <button class="btn btn-primary" onclick="addRecipeRow()" style="margin-bottom:0;">
                  Tambah
                </button>
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" onclick="closeModal('modal-recipe')">Batal</button>
            <button class="btn btn-primary" onclick="saveRecipe()">Simpan Resep</button>
          </div>
        </div>
      </div>
    `;
  }

  // ── Load & Render Table ────────────────────────────────────────────
  async function loadMenus() {
    const res = await window.api.menu.getAll();
    if (!res.ok) return toast('Gagal load menu', 'error');

    menus = res.data;
    renderTable();
  }

  function renderTable() {
    const tbody = document.getElementById('menu-tbody');
    if (!tbody) return;

    if (!menus.length) {
      tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state">
        <svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z"/></svg>
        <p>Belum ada menu</p>
      </div></td></tr>`;
      return;
    }

    tbody.innerHTML = menus.map(m => `
      <tr>
        <td><span style="font-weight:600;">${m.name}</span></td>
        <td><span class="badge badge-neutral">${m.category || '—'}</span></td>
        <td class="td-mono" style="text-align:right;">Rp ${Number(m.sell_price).toLocaleString('id-ID')}</td>
        <td class="td-mono" style="text-align:right;">${m.hpp != null ? 'Rp ' + Number(m.hpp).toLocaleString('id-ID') : '<span style="color:var(--text-3)">—</span>'}</td>
        <td class="td-mono" style="text-align:right; color:${m.margin > 0 ? '#10B981' : '#EF4444'}">
          ${m.margin != null ? 'Rp ' + Number(m.margin).toLocaleString('id-ID') : '—'}
        </td>
        <td>
          <span class="badge ${m.is_active ? 'badge-success' : 'badge-neutral'}">
            ${m.is_active ? 'Aktif' : 'Nonaktif'}
          </span>
        </td>
        <td>
          <div class="td-actions">
            <button class="btn btn-sm btn-secondary" onclick="openRecipeModal(${m.id}, '${m.name.replace(/'/g, "\\'")}')">Resep</button>
            <button class="btn btn-sm btn-secondary" onclick="openMenuModal(${m.id})">Edit</button>
            <button class="btn btn-sm btn-secondary" onclick="toggleActive(${m.id}, ${m.is_active})">
              ${m.is_active ? 'Nonaktifkan' : 'Aktifkan'}
            </button>
            <button class="btn btn-sm btn-danger" onclick="deleteMenu(${m.id})">Hapus</button>
          </div>
        </td>
      </tr>
    `).join('');
  }

  // ── Modal Menu ─────────────────────────────────────────────────────
  window.openMenuModal = function(menuId = null) {
    editingMenuId = menuId;
    document.getElementById('modal-menu-title').textContent = menuId ? 'Edit Menu' : 'Tambah Menu';

    if (menuId) {
      const m = menus.find(x => x.id === menuId);
      if (m) {
        document.getElementById('menu-name').value     = m.name;
        document.getElementById('menu-category').value = m.category || '';
        document.getElementById('menu-price').value    = m.sell_price;
      }
    } else {
      document.getElementById('menu-name').value     = '';
      document.getElementById('menu-category').value = '';
      document.getElementById('menu-price').value    = '';
    }

    openModal('modal-menu');
  };

  window.saveMenu = async function() {
    const name       = document.getElementById('menu-name').value.trim();
    const category   = document.getElementById('menu-category').value.trim();
    const sell_price = Number(document.getElementById('menu-price').value);

    if (!name)        return toast('Nama menu wajib diisi', 'warn');
    if (!sell_price)  return toast('Harga jual wajib diisi', 'warn');

    let res;
    if (editingMenuId) {
      res = await window.api.menu.update(editingMenuId, { name, category, sell_price });
    } else {
      res = await window.api.menu.create({ name, category, sell_price });
    }

    if (!res.ok) return toast(res.error, 'error');

    toast(editingMenuId ? 'Menu diperbarui' : 'Menu ditambahkan', 'success');
    closeModal('modal-menu');
    loadMenus();
  };

  window.toggleActive = async function(id, current) {
    const res = await window.api.menu.setActive(id, !current);
    if (!res.ok) return toast(res.error, 'error');
    toast(current ? 'Menu dinonaktifkan' : 'Menu diaktifkan', 'info');
    loadMenus();
  };

  window.deleteMenu = async function(id) {
    if (!confirm('Hapus menu ini?')) return;
    const res = await window.api.menu.delete(id);
    if (!res.ok) return toast(res.error, 'error');
    toast('Menu dihapus', 'success');
    loadMenus();
  };

  // ── Modal Resep ────────────────────────────────────────────────────
  window.openRecipeModal = async function(menuId, menuName) {
    editingRecipeMenuId = menuId;
    document.getElementById('modal-recipe-title').textContent = `Resep — ${menuName}`;

    // Load ingredients untuk select
    const resIng = await window.api.ingredient.getAll();
    if (resIng.ok) {
      ingredients = resIng.data;
      const sel   = document.getElementById('recipe-ing-select');
      sel.innerHTML = `<option value="">Pilih bahan…</option>` +
        ingredients.map(i => `<option value="${i.id}">${i.name} (${i.unit})</option>`).join('');
    }

    // Load resep existing
    const resRecipe = await window.api.recipe.get(menuId);
    if (resRecipe.ok) {
      recipeItems = resRecipe.data.recipe.map(r => ({
        ingredient_id:   r.ingredient_id,
        ingredient_name: r.ingredient_name,
        unit:            r.unit,
        qty:             r.qty,
      }));
      renderRecipeList(resRecipe.data);
    }

    openModal('modal-recipe');
  };

  function renderRecipeList(data = null) {
    const el = document.getElementById('recipe-list');
    if (!el) return;

    // HPP info
    if (data) {
      const info = document.getElementById('recipe-hpp-info');
      if (info) {
        info.innerHTML = data.totalHPP != null
          ? `HPP: <strong>Rp ${Number(data.totalHPP).toLocaleString('id-ID')}</strong> &nbsp;|&nbsp;
             Margin: <strong>Rp ${Number(data.margin).toLocaleString('id-ID')}</strong>`
          : 'HPP belum bisa dihitung (harga bahan belum diisi)';
      }
    }

    if (!recipeItems.length) {
      el.innerHTML = `<div style="text-align:center;color:var(--text-3);padding:16px;font-size:13px;">
        Belum ada bahan di resep</div>`;
      return;
    }

    el.innerHTML = `
      <div class="table-wrap" style="margin:0;">
        <table>
          <thead><tr>
            <th>Bahan</th><th style="text-align:right">Qty</th><th>Satuan</th>
            <th style="text-align:right">Aksi</th>
          </tr></thead>
          <tbody>
            ${recipeItems.map((r, idx) => `
              <tr>
                <td>${r.ingredient_name}</td>
                <td style="text-align:right">
                  <input type="number" value="${r.qty}" min="0" step="any"
                    style="width:80px;text-align:right;padding:4px 8px;border-radius:6px;
                           border:1.5px solid var(--border);background:var(--bg-input);
                           color:var(--text);font-family:'DM Mono',monospace;font-size:13px;"
                    onchange="updateRecipeQty(${idx}, this.value)">
                </td>
                <td class="text-2 text-sm">${r.unit}</td>
                <td style="text-align:right">
                  <button class="btn btn-sm btn-danger" onclick="removeRecipeRow(${idx})">Hapus</button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  window.addRecipeRow = function() {
    const ingId  = document.getElementById('recipe-ing-select').value;
    const qty    = parseFloat(document.getElementById('recipe-ing-qty').value);
    const ing    = ingredients.find(i => i.id == ingId);

    if (!ing)         return toast('Pilih bahan dulu', 'warn');
    if (!qty || qty <= 0) return toast('Qty harus lebih dari 0', 'warn');

    const exists = recipeItems.find(r => r.ingredient_id == ingId);
    if (exists) return toast('Bahan sudah ada di resep', 'warn');

    recipeItems.push({ ingredient_id: ing.id, ingredient_name: ing.name, unit: ing.unit, qty });
    document.getElementById('recipe-ing-select').value = '';
    document.getElementById('recipe-ing-qty').value    = '';
    renderRecipeList();
  };

  window.removeRecipeRow = function(idx) {
    recipeItems.splice(idx, 1);
    renderRecipeList();
  };

  window.updateRecipeQty = function(idx, val) {
    recipeItems[idx].qty = parseFloat(val) || 0;
  };

  window.saveRecipe = async function() {
    if (!recipeItems.length) return toast('Resep tidak boleh kosong', 'warn');

    const res = await window.api.recipe.set(
      editingRecipeMenuId,
      recipeItems.map(r => ({ ingredient_id: r.ingredient_id, qty: r.qty }))
    );

    if (!res.ok) return toast(res.error, 'error');

    toast('Resep disimpan', 'success');
    closeModal('modal-recipe');
    loadMenus();
  };

  // ── Init ───────────────────────────────────────────────────────────
  window.init_menu = async function() {
    render();
    await loadMenus();
  };

})();