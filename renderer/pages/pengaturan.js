// ── pengaturan.js ─────────────────────────────────────────────────────
(function () {

  let config = {};

  // ── Render Shell ───────────────────────────────────────────────────
  function render() {
    document.getElementById('page-pengaturan').innerHTML = `
      <div class="page-header">
        <div>
          <div class="page-title">Pengaturan</div>
          <div class="page-subtitle">Konfigurasi toko, printer, dan laporan</div>
        </div>
        <button class="btn btn-primary" onclick="saveConfig()">
          <svg viewBox="0 0 24 24" fill="currentColor"><path d="M17 3H5c-1.11 0-2 .9-2 2v14c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V7l-4-4zm2 16H5V5h11.17L19 7.83V19zm-7-7c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3zM6 6h9v4H6z"/></svg>
          Simpan
        </button>
      </div>

      <div style="display:grid; grid-template-columns:1fr 1fr; gap:20px; max-width:900px;">

        <!-- Toko -->
        <div class="card">
          <div class="card-header">
            <span class="card-title">
              <svg viewBox="0 0 24 24" fill="currentColor" style="width:16px;height:16px;vertical-align:middle;margin-right:6px;"><path d="M20 4H4v2l8 5 8-5V4zM4 20h16V9l-8 5-8-5v11z"/></svg>
              Toko
            </span>
          </div>
          <div class="card-body flex-col gap-4">
            <div class="form-group">
              <label class="form-label">Nama Toko</label>
              <input class="form-input" id="cfg-store-name" placeholder="cth: Kafe Santai">
              <span class="form-hint">Tampil di header struk dan sidebar</span>
            </div>
          </div>
        </div>

        <!-- Printer -->
        <div class="card">
          <div class="card-header">
            <span class="card-title">
              <svg viewBox="0 0 24 24" fill="currentColor" style="width:16px;height:16px;vertical-align:middle;margin-right:6px;"><path d="M19 8H5c-1.66 0-3 1.34-3 3v6h4v4h12v-4h4v-6c0-1.66-1.34-3-3-3zm-3 11H8v-5h8v5zm3-7c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1zm-1-9H6v4h12V3z"/></svg>
              Printer
            </span>
          </div>
          <div class="card-body flex-col gap-4">
            <div class="form-group">
              <label class="form-label">Tipe Printer</label>
              <select class="form-select" id="cfg-printer-type" onchange="onPrinterTypeChange()">
                <option value="windows">Windows (Shared Printer)</option>
                <option value="escpos">ESC/POS USB</option>
              </select>
            </div>

            <div id="cfg-printer-name-wrap" class="form-group">
              <label class="form-label">Nama Printer (Windows)</label>
              <input class="form-input" id="cfg-printer-name" placeholder="cth: EPSON TM-T82">
              <span class="form-hint">Sesuaikan dengan nama printer di Windows &rarr; Devices and Printers</span>
            </div>

            <div class="form-group">
              <label class="form-label">Lebar Kertas (cols)</label>
              <select class="form-select" id="cfg-printer-cols">
                <option value="32">32 col &mdash; 58mm</option>
                <option value="42">42 col &mdash; 80mm</option>
                <option value="48">48 col &mdash; 80mm (wide)</option>
              </select>
              <span class="form-hint">Sesuaikan dengan lebar kertas printer thermal lo</span>
            </div>
          </div>
        </div>

        <!-- Laporan Excel -->
        <div class="card">
          <div class="card-header">
            <span class="card-title">
              <svg viewBox="0 0 24 24" fill="currentColor" style="width:16px;height:16px;vertical-align:middle;margin-right:6px;"><path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"/></svg>
              Laporan Excel
            </span>
          </div>
          <div class="card-body flex-col gap-4">
            <div class="form-group">
              <label class="form-label">Folder Simpan Excel</label>
              <input class="form-input" id="cfg-excel-path"
                     placeholder="cth: C:\Users\admin\Documents\Laporan">
              <span class="form-hint">
                Kosongkan = otomatis simpan ke Desktop.<br>
                Pastikan folder sudah ada sebelum export.
              </span>
            </div>
          </div>
        </div>

        <!-- Dev Mode -->
        <div class="card">
          <div class="card-header">
            <span class="card-title">
              <svg viewBox="0 0 24 24" fill="currentColor" style="width:16px;height:16px;vertical-align:middle;margin-right:6px;"><path d="M9.4 16.6L4.8 12l4.6-4.6L8 6l-6 6 6 6 1.4-1.4zm5.2 0l4.6-4.6-4.6-4.6L16 6l6 6-6 6-1.4-1.4z"/></svg>
              Mode Developer
            </span>
          </div>
          <div class="card-body flex-col gap-4">
            <div style="display:flex; align-items:center; justify-content:space-between; gap:12px;">
              <div>
                <div style="font-size:14px; font-weight:600;">Skip Print</div>
                <div class="form-hint" style="margin-top:2px;">
                  Aktifkan saat testing &mdash; print tidak dikirim ke printer fisik,
                  tapi dicatat sebagai sukses
                </div>
              </div>
              <label style="position:relative; display:inline-block; width:44px; height:24px; flex-shrink:0;">
                <input type="checkbox" id="cfg-dev-mode" style="opacity:0; width:0; height:0;">
                <span id="toggle-track" onclick="toggleDevMode()" style="
                  position:absolute; cursor:pointer; inset:0;
                  background:var(--border); border-radius:99px;
                  transition:.2s ease;
                ">
                  <span id="toggle-thumb" style="
                    position:absolute; height:18px; width:18px; left:3px; bottom:3px;
                    background:white; border-radius:50%;
                    transition:.2s ease; box-shadow:0 1px 4px rgba(0,0,0,.2);
                  "></span>
                </span>
              </label>
            </div>
          </div>
        </div>

        <!-- Info section -->
        <div class="card" style="grid-column:1/-1;">
          <div class="card-header">
            <span class="card-title">
              <svg viewBox="0 0 24 24" fill="currentColor" style="width:16px;height:16px;vertical-align:middle;margin-right:6px;"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>
              Cara Setup Printer Windows
            </span>
          </div>
          <div class="card-body flex-col gap-3" style="font-size:13px; color:var(--text-2); line-height:1.8;">
            <ol style="padding-left:18px; display:flex; flex-direction:column; gap:6px;">
              <li>Pastikan printer thermal sudah terinstall driver-nya di Windows</li>
              <li>Buka <strong style="color:var(--text);">Control Panel &rarr; Devices and Printers</strong></li>
              <li>Klik kanan printer &rarr; <strong style="color:var(--text);">Printer Properties &rarr; Sharing</strong></li>
              <li>Centang <strong style="color:var(--text);">"Share this printer"</strong> dan catat Share Name-nya</li>
              <li>Isi Share Name tadi di kolom "Nama Printer" di atas</li>
              <li>Klik <strong style="color:var(--text);">Simpan</strong></li>
            </ol>
          </div>
        </div>

      </div>
    `;
  }

  // ── Load Config ────────────────────────────────────────────────────
  async function loadConfig() {
    const res = await window.api.config.get();
    if (!res.ok) return toast('Gagal load config', 'error');

    config = res.data;

    document.getElementById('cfg-store-name').value    = config.store?.name        || '';
    document.getElementById('cfg-printer-type').value  = config.printer?.type      || 'windows';
    document.getElementById('cfg-printer-name').value  = config.printer?.name      || '';
    document.getElementById('cfg-printer-cols').value  = String(config.printer?.cols || 32);
    document.getElementById('cfg-excel-path').value    = config.excel_path         || '';

    const devMode = config.dev_mode || false;
    document.getElementById('cfg-dev-mode').checked = devMode;
    updateToggleUI(devMode);

    onPrinterTypeChange();
  }

  // ── Toggle dev mode UI ─────────────────────────────────────────────
  window.toggleDevMode = function() {
    const cb   = document.getElementById('cfg-dev-mode');
    cb.checked = !cb.checked;
    updateToggleUI(cb.checked);
  };

  function updateToggleUI(isOn) {
    const track = document.getElementById('toggle-track');
    const thumb = document.getElementById('toggle-thumb');
    if (!track || !thumb) return;
    track.style.background = isOn ? 'var(--accent)' : 'var(--border)';
    thumb.style.transform  = isOn ? 'translateX(20px)' : 'translateX(0)';
  }

  // ── Printer type change ────────────────────────────────────────────
  window.onPrinterTypeChange = function() {
    const type = document.getElementById('cfg-printer-type')?.value;
    const wrap = document.getElementById('cfg-printer-name-wrap');
    if (wrap) wrap.style.display = type === 'windows' ? 'flex' : 'none';
  };

  // ── Save Config ────────────────────────────────────────────────────
  window.saveConfig = async function() {
    const storeName   = document.getElementById('cfg-store-name').value.trim();
    const printerType = document.getElementById('cfg-printer-type').value;
    const printerName = document.getElementById('cfg-printer-name').value.trim();
    const printerCols = Number(document.getElementById('cfg-printer-cols').value);
    const excelPath   = document.getElementById('cfg-excel-path').value.trim();
    const devMode     = document.getElementById('cfg-dev-mode').checked;

    const newConfig = {
      ...config,
      store: {
        ...(config.store || {}),
        name: storeName,
      },
      printer: {
        type: printerType,
        name: printerName,
        cols: printerCols,
      },
      excel_path: excelPath,
      dev_mode:   devMode,
    };

    const res = await window.api.config.save(newConfig);
    if (!res.ok) return toast(res.error, 'error');

    config = newConfig;
    toast('Pengaturan disimpan', 'success');

    // Update nama toko di sidebar langsung
    const sidebarName = document.getElementById('sidebar-store-name');
    if (sidebarName && storeName) sidebarName.textContent = storeName;
  };

  // ── Init ───────────────────────────────────────────────────────────
  window.init_pengaturan = async function() {
    render();
    await loadConfig();
  };

})();