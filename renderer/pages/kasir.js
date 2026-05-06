// ── kasir.js ──────────────────────────────────────────────────────────
(function () {

  let menus  = [];   // semua menu aktif
  let cart   = [];   // { menu_id, name, price, qty }
  let cashierName = '';

  // ── Render Shell ───────────────────────────────────────────────────
  function render() {
    document.getElementById('page-kasir').innerHTML = `
      <div class="page-header">
        <div>
          <div class="page-title">Kasir</div>
          <div class="page-subtitle" id="kasir-date"></div>
        </div>
        <div class="flex gap-2 items-center">
          <input class="form-input" id="input-cashier" placeholder="Nama kasir" style="width:160px">
          <input class="form-input" id="input-search" placeholder="Cari menu…" style="width:180px"
                 oninput="renderMenuGrid()">
        </div>
      </div>

      <div style="display:grid; grid-template-columns:1fr 360px; gap:20px; flex:1; min-height:0;">

        <!-- Kiri: Menu Grid -->
        <div class="flex-col gap-4" style="min-height:0;">
          <!-- Category tabs -->
          <div class="flex gap-2" id="cat-tabs" style="flex-wrap:wrap;"></div>

          <!-- Menu grid -->
          <div style="overflow-y:auto; flex:1;">
            <div id="menu-grid"
                 style="display:grid; grid-template-columns:repeat(auto-fill,minmax(150px,1fr)); gap:12px;">
            </div>
          </div>
        </div>

        <!-- Kanan: Cart -->
        <div class="card flex-col" style="min-height:0;">
          <div class="card-header">
            <span class="card-title">Pesanan</span>
            <button class="btn btn-sm btn-secondary" onclick="clearCart()">Kosongkan</button>
          </div>

          <div id="cart-list" style="overflow-y:auto; flex:1; padding:12px;"></div>

          <div style="padding:16px; border-top:1px solid var(--border);">
            <div class="flex justify-between items-center mb-4">
              <span class="text-sm text-2">Total</span>
              <span class="text-mono font-bold" id="cart-total"
                    style="font-size:20px; color:var(--accent);">Rp 0</span>
            </div>

            <div class="form-group mb-4">
              <label class="form-label">Metode Pembayaran</label>
              <select class="form-select" id="payment-method">
                <option value="cash">Cash</option>
                <option value="qris">QRIS</option>
                <option value="transfer">Transfer</option>
                <option value="debit">Debit</option>
                <option value="kredit">Kartu Kredit</option>
              </select>
            </div>

            <button class="btn btn-primary btn-lg w-full" id="btn-checkout" onclick="checkout()">
              <svg viewBox="0 0 24 24" fill="currentColor"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-7 3c1.93 0 3.5 1.57 3.5 3.5S13.93 13 12 13s-3.5-1.57-3.5-3.5S10.07 6 12 6zm7 13H5v-.23c0-.62.28-1.2.76-1.58C7.47 15.82 9.64 15 12 15s4.53.82 6.24 2.19c.48.38.76.97.76 1.58V19z"/></svg>
              Bayar
            </button>
          </div>
        </div>

      </div>
    `;

    // Set tanggal
    updateClock();
    setInterval(updateClock, 60000);

    // Sync cashier input
    document.getElementById('input-cashier').addEventListener('input', e => {
      cashierName = e.target.value;
    });
  }

  function updateClock() {
    const el = document.getElementById('kasir-date');
    if (!el) return;
    const now = new Date();
    el.textContent = now.toLocaleDateString('id-ID', {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
    });
  }

  // ── Load Menus ─────────────────────────────────────────────────────
  async function loadMenus() {
    const res = await window.api.menu.getAll();
    if (!res.ok) return toast('Gagal load menu', 'error');

    menus = res.data.filter(m => m.is_active);
    renderCategoryTabs();
    renderMenuGrid();
  }

  // ── Category Tabs ──────────────────────────────────────────────────
  let activeCategory = 'Semua';

  function renderCategoryTabs() {
    const cats = ['Semua', ...new Set(menus.map(m => m.category || 'Lainnya').filter(Boolean))];
    const el   = document.getElementById('cat-tabs');
    if (!el) return;

    el.innerHTML = cats.map(c => `
      <button onclick="setCategory('${c}')"
        style="
          padding:8px 16px; border-radius:99px; font-size:13px; font-weight:600;
          border:1.5px solid var(--border); cursor:pointer; min-height:36px;
          background:${c === activeCategory ? 'var(--accent)' : 'var(--bg-card)'};
          color:${c === activeCategory ? '#fff' : 'var(--text)'};
          transition:all .15s ease;
        ">
        ${c}
      </button>
    `).join('');
  }

  window.setCategory = function(cat) {
    activeCategory = cat;
    renderCategoryTabs();
    renderMenuGrid();
  };

  // ── Menu Grid ──────────────────────────────────────────────────────
  window.renderMenuGrid = function() {
    const search = (document.getElementById('input-search')?.value || '').toLowerCase();
    const grid   = document.getElementById('menu-grid');
    if (!grid) return;

    let filtered = menus;
    if (activeCategory !== 'Semua') filtered = filtered.filter(m => (m.category || 'Lainnya') === activeCategory);
    if (search) filtered = filtered.filter(m => m.name.toLowerCase().includes(search));

    if (!filtered.length) {
      grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1">
        <svg viewBox="0 0 24 24" fill="currentColor"><path d="M11 9H9V2H7v7H5V2H3v7c0 2.12 1.66 3.84 3.75 3.97V22h2.5v-9.03C11.34 12.84 13 11.12 13 9V2h-2v7zm5-3v8h2.5v8H21V2c-2.76 0-5 2.24-5 4z"/></svg>
        <p>Menu tidak ditemukan</p>
      </div>`;
      return;
    }

    grid.innerHTML = filtered.map(m => {
      const inCart = cart.find(c => c.menu_id === m.id);
      return `
        <button onclick="addToCart(${m.id})"
          style="
            background:var(--bg-card); border:1.5px solid ${inCart ? 'var(--accent)' : 'var(--border)'};
            border-radius:var(--r-lg); padding:16px 12px; cursor:pointer;
            text-align:center; transition:all .15s ease; min-height:100px;
            display:flex; flex-direction:column; align-items:center; justify-content:center; gap:6px;
            box-shadow:${inCart ? '0 0 0 3px var(--accent-bg)' : 'var(--shadow-sm)'};
          "
          onmouseover="this.style.borderColor='var(--accent)'"
          onmouseout="this.style.borderColor='${inCart ? 'var(--accent)' : 'var(--border)'}'"
        >
          <div style="font-weight:600; font-size:14px; color:var(--text); line-height:1.3;">${m.name}</div>
          <div style="font-family:'DM Mono',monospace; font-size:13px; color:var(--accent);">
            Rp ${Number(m.sell_price).toLocaleString('id-ID')}
          </div>
          ${inCart ? `<div style="background:var(--accent); color:#fff; border-radius:99px; padding:2px 8px; font-size:11px; font-weight:700;">${inCart.qty}x</div>` : ''}
        </button>
      `;
    }).join('');
  };

  // ── Cart Logic ─────────────────────────────────────────────────────
  window.addToCart = function(menuId) {
    const menu  = menus.find(m => m.id === menuId);
    if (!menu) return;

    const existing = cart.find(c => c.menu_id === menuId);
    if (existing) {
      existing.qty++;
    } else {
      cart.push({ menu_id: menu.id, name: menu.name, price: menu.sell_price, qty: 1 });
    }

    renderCart();
    renderMenuGrid();
  };

  window.removeFromCart = function(menuId) {
    const idx = cart.findIndex(c => c.menu_id === menuId);
    if (idx === -1) return;

    if (cart[idx].qty > 1) {
      cart[idx].qty--;
    } else {
      cart.splice(idx, 1);
    }

    renderCart();
    renderMenuGrid();
  };

  window.clearCart = function() {
    cart = [];
    renderCart();
    renderMenuGrid();
  };

  function renderCart() {
    const el = document.getElementById('cart-list');
    if (!el) return;

    if (!cart.length) {
      el.innerHTML = `<div class="empty-state" style="padding:40px 16px;">
        <svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 18c-1.1 0-1.99.9-1.99 2S5.9 22 7 22s2-.9 2-2-.9-2-2-2zM1 2v2h2l3.6 7.59-1.35 2.45c-.16.28-.25.61-.25.96C5 16.1 5.9 17 7 17h12v-2H7.42c-.14 0-.25-.11-.25-.25l.03-.12.9-1.63H19c.75 0 1.41-.41 1.75-1.03l3.58-6.49A1 1 0 0023.46 4H5.21l-.94-2H1zm16 16c-1.1 0-1.99.9-1.99 2s.89 2 1.99 2 2-.9 2-2-.9-2-2-2z"/></svg>
        <p>Keranjang kosong</p>
      </div>`;
    } else {
      el.innerHTML = cart.map(item => `
        <div style="
          display:flex; align-items:center; gap:8px; padding:10px 4px;
          border-bottom:1px solid var(--border);
        ">
          <div style="flex:1; min-width:0;">
            <div style="font-size:13px; font-weight:600; truncate;">${item.name}</div>
            <div style="font-size:12px; color:var(--text-2); font-family:'DM Mono',monospace;">
              Rp ${Number(item.price).toLocaleString('id-ID')}
            </div>
          </div>
          <div style="display:flex; align-items:center; gap:6px; flex-shrink:0;">
            <button onclick="removeFromCart(${item.menu_id})"
              style="width:30px;height:30px;border-radius:8px;border:1.5px solid var(--border);
                     background:var(--bg-input);cursor:pointer;font-size:16px;font-weight:700;
                     color:var(--text-2); display:flex;align-items:center;justify-content:center;">
              −
            </button>
            <span style="font-weight:700;font-size:15px;min-width:20px;text-align:center;">
              ${item.qty}
            </span>
            <button onclick="addToCart(${item.menu_id})"
              style="width:30px;height:30px;border-radius:8px;border:none;
                     background:var(--accent);cursor:pointer;font-size:16px;font-weight:700;
                     color:#fff; display:flex;align-items:center;justify-content:center;">
              +
            </button>
          </div>
          <div style="font-family:'DM Mono',monospace;font-size:13px;font-weight:600;
                      min-width:70px;text-align:right;color:var(--text);">
            Rp ${(item.price * item.qty).toLocaleString('id-ID')}
          </div>
        </div>
      `).join('');
    }

    // Update total
    const total = cart.reduce((s, i) => s + i.price * i.qty, 0);
    const el2   = document.getElementById('cart-total');
    if (el2) el2.textContent = 'Rp ' + total.toLocaleString('id-ID');
  }

  // ── Checkout ───────────────────────────────────────────────────────
  window.checkout = async function() {
    if (!cart.length) return toast('Keranjang masih kosong', 'warn');

    const btn = document.getElementById('btn-checkout');
    btn.disabled = true;
    btn.innerHTML = `<div class="spinner"></div> Memproses…`;

    const items   = cart.map(c => ({ menu_id: c.menu_id, qty: c.qty }));
    const method  = document.getElementById('payment-method').value;
    const cashier = document.getElementById('input-cashier').value.trim();

    const res = await window.api.trx.commit(items, method, cashier);

    btn.disabled = false;
    btn.innerHTML = `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-7 3c1.93 0 3.5 1.57 3.5 3.5S13.93 13 12 13s-3.5-1.57-3.5-3.5S10.07 6 12 6zm7 13H5v-.23c0-.62.28-1.2.76-1.58C7.47 15.82 9.64 15 12 15s4.53.82 6.24 2.19c.48.38.76.97.76 1.58V19z"/></svg> Bayar`;

    if (!res.ok) return toast(res.error, 'error');

    toast(`✓ Transaksi ${res.data.trxCode} berhasil`, 'success');
    clearCart();
  };

  // ── Init ───────────────────────────────────────────────────────────
  window.init_kasir = async function() {
    render();
    await loadMenus();
    renderCart();
  };

})();