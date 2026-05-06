// ── laporan.js ────────────────────────────────────────────────────────
(function () {

  let currentTab = 'harian';

  // ── Render Shell ───────────────────────────────────────────────────
  function render() {
    const today = new Date().toISOString().slice(0, 10);
    const year  = new Date().getFullYear();
    const month = new Date().getMonth() + 1;

    document.getElementById('page-laporan').innerHTML = `
      <div class="page-header">
        <div>
          <div class="page-title">Laporan</div>
          <div class="page-subtitle">Ringkasan penjualan dan performa menu</div>
        </div>
        <button class="btn btn-primary" id="btn-export" onclick="doExport()">
          <svg viewBox="0 0 24 24" fill="currentColor"><path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"/></svg>
          Export Excel
        </button>
      </div>

      <!-- Tabs -->
      <div class="flex gap-2 mb-6" style="border-bottom:1px solid var(--border); padding-bottom:0;">
        ${['harian','bulanan','menu'].map(t => `
          <button onclick="setTab('${t}')"
            id="tab-${t}"
            style="
              padding:10px 20px; border:none; background:none; cursor:pointer;
              font-family:'DM Sans',sans-serif; font-size:14px; font-weight:600;
              color:${t === currentTab ? 'var(--accent)' : 'var(--text-2)'};
              border-bottom:2px solid ${t === currentTab ? 'var(--accent)' : 'transparent'};
              margin-bottom:-1px; transition:all .15s ease;
            ">
            ${t === 'harian' ? 'Harian' : t === 'bulanan' ? 'Bulanan' : 'Per Menu'}
          </button>
        `).join('')}
      </div>

      <!-- Filter bar -->
      <div class="flex gap-3 items-center mb-6" id="filter-bar">

        <!-- Harian filter -->
        <div id="filter-harian" class="flex gap-3 items-center">
          <input class="form-input" type="date" id="filter-date" value="${today}" style="width:180px"
                 onchange="loadReport()">
        </div>

        <!-- Bulanan filter -->
        <div id="filter-bulanan" class="flex gap-3 items-center" style="display:none!important">
          <select class="form-select" id="filter-year" style="width:120px" onchange="loadReport()">
            ${[year-1, year, year+1].map(y => `<option value="${y}" ${y===year?'selected':''}>${y}</option>`).join('')}
          </select>
          <select class="form-select" id="filter-month" style="width:140px" onchange="loadReport()">
            ${['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des']
              .map((m,i) => `<option value="${i+1}" ${i+1===month?'selected':''}>${m}</option>`).join('')}
          </select>
        </div>

        <!-- Menu filter -->
        <div id="filter-menu" class="flex gap-3 items-center" style="display:none!important">
          <input class="form-input" type="date" id="filter-from" style="width:160px" placeholder="Dari">
          <span class="text-2 text-sm">s/d</span>
          <input class="form-input" type="date" id="filter-to" style="width:160px" placeholder="Sampai">
          <button class="btn btn-secondary" onclick="loadReport()">Tampilkan</button>
        </div>

      </div>

      <!-- Stat cards -->
      <div class="stat-grid" id="stat-cards"></div>

      <!-- Content area -->
      <div id="report-content"></div>
    `;
  }

  // ── Tab Switching ──────────────────────────────────────────────────
  window.setTab = function(tab) {
    currentTab = tab;

    // Update tab style
    ['harian', 'bulanan', 'menu'].forEach(t => {
      const el = document.getElementById(`tab-${t}`);
      if (!el) return;
      el.style.color       = t === tab ? 'var(--accent)' : 'var(--text-2)';
      el.style.borderBottom = t === tab ? '2px solid var(--accent)' : '2px solid transparent';
    });

    // Show/hide filters
    ['harian', 'bulanan', 'menu'].forEach(t => {
      const el = document.getElementById(`filter-${t}`);
      if (!el) return;
      el.style.setProperty('display', t === tab ? 'flex' : 'none', 'important');
    });

    loadReport();
  };

  // ── Load Report ────────────────────────────────────────────────────
  window.loadReport = async function() {
    document.getElementById('stat-cards').innerHTML  = `<div class="stat-card"><div class="spinner"></div></div>`;
    document.getElementById('report-content').innerHTML = '';

    if (currentTab === 'harian')  await loadHarian();
    if (currentTab === 'bulanan') await loadBulanan();
    if (currentTab === 'menu')    await loadMenu();
  };

  // ── Harian ─────────────────────────────────────────────────────────
  async function loadHarian() {
    const date = document.getElementById('filter-date')?.value;
    const res  = await window.api.report.daily(date);
    if (!res.ok) return toast('Gagal load laporan', 'error');

    const { summary, transaksi } = res.data;
    renderStats(summary);

    const content = document.getElementById('report-content');
    if (!transaksi.length) {
      content.innerHTML = `<div class="empty-state"><p>Tidak ada transaksi pada tanggal ini</p></div>`;
      return;
    }

    content.innerHTML = `
      <div class="table-wrap">
        <table>
          <thead><tr>
            <th>Kode</th><th>Waktu</th><th>Kasir</th><th>Bayar</th>
            <th style="text-align:right">Omzet</th>
            <th style="text-align:right">Profit</th>
            <th>Print</th>
            <th style="text-align:right">Aksi</th>
          </tr></thead>
          <tbody>
            ${transaksi.map(t => `
              <tr>
                <td class="td-mono">${t.trx_code}</td>
                <td class="text-sm text-2">${t.created_at}</td>
                <td class="text-sm">${t.cashier_name || '—'}</td>
                <td><span class="badge badge-neutral">${(t.payment_method||'').toUpperCase()}</span></td>
                <td class="td-mono" style="text-align:right;">Rp ${Number(t.total_price).toLocaleString('id-ID')}</td>
                <td class="td-mono" style="text-align:right; color:#10B981;">Rp ${Number(t.total_profit).toLocaleString('id-ID')}</td>
                <td>
                  <span class="badge ${t.print_status === 'success' ? 'badge-success' : t.print_status === 'failed' ? 'badge-danger' : 'badge-neutral'}">
                    ${t.print_status || '—'}
                  </span>
                </td>
                <td>
                  <div class="td-actions">
                    <button class="btn btn-sm btn-secondary" onclick="doReprint(${t.id})">Reprint</button>
                    <button class="btn btn-sm btn-danger" onclick="doVoid(${t.id})">Void</button>
                  </div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  // ── Bulanan ────────────────────────────────────────────────────────
  async function loadBulanan() {
    const year  = Number(document.getElementById('filter-year')?.value);
    const month = Number(document.getElementById('filter-month')?.value);
    const res   = await window.api.report.monthly(year, month);
    if (!res.ok) return toast('Gagal load laporan', 'error');

    const { summary, daily } = res.data;
    renderStats(summary);

    const content = document.getElementById('report-content');
    if (!daily.length) {
      content.innerHTML = `<div class="empty-state"><p>Tidak ada transaksi bulan ini</p></div>`;
      return;
    }

    content.innerHTML = `
      <div class="table-wrap">
        <table>
          <thead><tr>
            <th>Tanggal</th>
            <th style="text-align:right">Transaksi</th>
            <th style="text-align:right">Omzet</th>
            <th style="text-align:right">HPP</th>
            <th style="text-align:right">Profit</th>
          </tr></thead>
          <tbody>
            ${daily.map(d => `
              <tr>
                <td>${d.date}</td>
                <td class="td-mono" style="text-align:right;">${d.total_transaksi}</td>
                <td class="td-mono" style="text-align:right;">Rp ${Number(d.total_omzet).toLocaleString('id-ID')}</td>
                <td class="td-mono" style="text-align:right;">Rp ${Number(d.total_hpp).toLocaleString('id-ID')}</td>
                <td class="td-mono" style="text-align:right; color:#10B981;">Rp ${Number(d.total_profit).toLocaleString('id-ID')}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  // ── Per Menu ───────────────────────────────────────────────────────
  async function loadMenu() {
    const dateFrom = document.getElementById('filter-from')?.value || null;
    const dateTo   = document.getElementById('filter-to')?.value   || null;
    const res      = await window.api.report.menu({ dateFrom, dateTo });
    if (!res.ok) return toast('Gagal load laporan', 'error');

    const data = res.data;

    // Summary manual dari data menu
    const summary = {
      total_transaksi: null,
      total_omzet:     data.reduce((s, m) => s + m.total_omzet, 0),
      total_hpp:       data.reduce((s, m) => s + m.total_hpp, 0),
      total_profit:    data.reduce((s, m) => s + m.total_profit, 0),
    };
    renderStats(summary);

    const content = document.getElementById('report-content');
    if (!data.length) {
      content.innerHTML = `<div class="empty-state"><p>Belum ada data penjualan</p></div>`;
      return;
    }

    content.innerHTML = `
      <div class="table-wrap">
        <table>
          <thead><tr>
            <th>Menu</th>
            <th style="text-align:right">Terjual</th>
            <th style="text-align:right">Harga</th>
            <th style="text-align:right">Omzet</th>
            <th style="text-align:right">HPP</th>
            <th style="text-align:right">Profit</th>
          </tr></thead>
          <tbody>
            ${data.map(m => `
              <tr>
                <td style="font-weight:600;">${m.menu_name}</td>
                <td class="td-mono" style="text-align:right;">${m.total_qty}x</td>
                <td class="td-mono" style="text-align:right;">Rp ${Number(m.sell_price).toLocaleString('id-ID')}</td>
                <td class="td-mono" style="text-align:right;">Rp ${Number(m.total_omzet).toLocaleString('id-ID')}</td>
                <td class="td-mono" style="text-align:right;">Rp ${Number(m.total_hpp).toLocaleString('id-ID')}</td>
                <td class="td-mono" style="text-align:right; color:#10B981;">Rp ${Number(m.total_profit).toLocaleString('id-ID')}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  // ── Render Stat Cards ──────────────────────────────────────────────
  function renderStats(s) {
    document.getElementById('stat-cards').innerHTML = `
      ${s.total_transaksi != null ? `
        <div class="stat-card">
          <div class="stat-label">Transaksi</div>
          <div class="stat-value">${s.total_transaksi}</div>
        </div>
      ` : ''}
      <div class="stat-card">
        <div class="stat-label">Omzet</div>
        <div class="stat-value">Rp ${Number(s.total_omzet || 0).toLocaleString('id-ID')}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">HPP</div>
        <div class="stat-value">Rp ${Number(s.total_hpp || 0).toLocaleString('id-ID')}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Profit</div>
        <div class="stat-value accent">Rp ${Number(s.total_profit || 0).toLocaleString('id-ID')}</div>
      </div>
    `;
  }

  // ── Export ─────────────────────────────────────────────────────────
  window.doExport = async function() {
    const btn = document.getElementById('btn-export');
    btn.disabled = true;
    btn.innerHTML = `<div class="spinner"></div> Mengekspor…`;

    let opts = { type: currentTab === 'harian' ? 'daily' : currentTab === 'bulanan' ? 'monthly' : 'custom' };

    if (currentTab === 'harian') {
      opts.date = document.getElementById('filter-date')?.value;
    } else if (currentTab === 'bulanan') {
      opts.year  = Number(document.getElementById('filter-year')?.value);
      opts.month = Number(document.getElementById('filter-month')?.value);
    } else {
      opts.dateFrom = document.getElementById('filter-from')?.value || null;
      opts.dateTo   = document.getElementById('filter-to')?.value   || null;
    }

    const res = await window.api.export.excel(opts);

    btn.disabled = false;
    btn.innerHTML = `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"/></svg> Export Excel`;

    if (!res.ok) return toast(res.error, 'error');
    toast(`File disimpan di Desktop`, 'success');
  };

  // ── Reprint & Void dari laporan ────────────────────────────────────
  window.doReprint = async function(trxId) {
    const res = await window.api.trx.reprint(trxId);
    if (!res.ok) return toast(res.error, 'error');
    toast('Struk dikirim ke printer', 'success');
  };

  window.doVoid = async function(trxId) {
    if (!confirm('Void transaksi ini? Stok akan dikembalikan.')) return;
    const res = await window.api.trx.void(trxId, '');
    if (!res.ok) return toast(res.error, 'error');
    toast('Transaksi di-void', 'success');
    loadReport();
  };

  // ── Init ───────────────────────────────────────────────────────────
  window.init_laporan = async function() {
    render();
    await loadReport();
  };

})();