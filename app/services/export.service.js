const ExcelJS = require('exceljs');
const path    = require('path');
const os      = require('os');

const { getDailyReport, getMonthlyReport, getMenuReport, getTransactionDetail } = require('./report.service');
const { getStockSummary } = require('./stock.service');

// ── HELPER STYLING ────────────────────────────────────────────────────
const COLOR = {
  header:    '1F3864',  // biru tua
  subheader: '2F75B6',  // biru
  accent:    'D6E4F0',  // biru muda
  warning:   'FFF2CC',  // kuning
  danger:    'FFE0E0',  // merah muda
  success:   'E2EFDA',  // hijau muda
  white:     'FFFFFF',
};

function headerStyle(color = COLOR.header) {
  return {
    font:      { bold: true, color: { argb: 'FF' + COLOR.white }, size: 11 },
    fill:      { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + color } },
    alignment: { horizontal: 'center', vertical: 'middle' },
    border: {
      top:    { style: 'thin' },
      bottom: { style: 'thin' },
      left:   { style: 'thin' },
      right:  { style: 'thin' },
    },
  };
}

function cellStyle(bgColor = null) {
  return {
    border: {
      top:    { style: 'thin', color: { argb: 'FFD0D0D0' } },
      bottom: { style: 'thin', color: { argb: 'FFD0D0D0' } },
      left:   { style: 'thin', color: { argb: 'FFD0D0D0' } },
      right:  { style: 'thin', color: { argb: 'FFD0D0D0' } },
    },
    ...(bgColor ? {
      fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + bgColor } },
    } : {}),
  };
}

function rupiah(val) {
  const n = Number(val) || 0;
  return n.toLocaleString('id-ID');
}

function setColWidths(sheet, widths) {
  widths.forEach((w, i) => {
    sheet.getColumn(i + 1).width = w;
  });
}

// ── SHEET 1: RINGKASAN ────────────────────────────────────────────────
function buildSheetRingkasan(wb, summary, title) {
  const sheet = wb.addWorksheet('Ringkasan');

  // Title
  sheet.mergeCells('A1:D1');
  const titleCell = sheet.getCell('A1');
  titleCell.value = title;
  titleCell.font  = { bold: true, size: 14, color: { argb: 'FF' + COLOR.header } };
  titleCell.alignment = { horizontal: 'center' };
  sheet.getRow(1).height = 30;

  sheet.addRow([]);

  // Summary box
  const dataRows = [
    ['Total Transaksi', summary.total_transaksi || 0,       '',  ''],
    ['Total Omzet',     'Rp ' + rupiah(summary.total_omzet),   '',  ''],
    ['Total HPP',       'Rp ' + rupiah(summary.total_hpp),     '',  ''],
    ['Total Profit',    'Rp ' + rupiah(summary.total_profit),  '',  ''],
  ];

  dataRows.forEach(([label, value]) => {
    const row = sheet.addRow([label, value]);
    row.getCell(1).font      = { bold: true };
    row.getCell(1).alignment = { horizontal: 'right' };
    row.getCell(2).alignment = { horizontal: 'left' };
    row.height = 20;
  });

  setColWidths(sheet, [25, 25, 20, 20]);
}

// ── SHEET 2: TRANSAKSI ────────────────────────────────────────────────
function buildSheetTransaksi(wb, transaksi) {
  const sheet = wb.addWorksheet('Transaksi');

  const headers = [
    'No', 'Kode Transaksi', 'Tanggal', 'Kasir',
    'Metode Bayar', 'Omzet', 'HPP', 'Profit', 'Status Print',
  ];

  const headerRow = sheet.addRow(headers);
  headers.forEach((_, i) => {
    Object.assign(headerRow.getCell(i + 1), headerStyle());
  });
  headerRow.height = 22;

  transaksi.forEach((trx, idx) => {
    const row = sheet.addRow([
      idx + 1,
      trx.trx_code,
      trx.created_at,
      trx.cashier_name  || '-',
      (trx.payment_method || '-').toUpperCase(),
      Number(trx.total_price),
      Number(trx.total_hpp),
      Number(trx.total_profit),
      trx.print_status  || '-',
    ]);

    const bg = idx % 2 === 0 ? null : COLOR.accent;

    row.eachCell((cell, colNum) => {
      Object.assign(cell, cellStyle(bg));

      // Format angka sebagai number supaya bisa di-SUM di Excel
      if ([6, 7, 8].includes(colNum)) {
        cell.numFmt = '#,##0';
        cell.alignment = { horizontal: 'right' };
      }

      if (colNum === 9) {
        if (cell.value === 'failed') {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + COLOR.danger } };
        } else if (cell.value === 'success') {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + COLOR.success } };
        }
      }
    });
  });

  // Total row
  const totalRow = sheet.addRow([
    '', 'TOTAL', '', '', '',
    { formula: `SUM(F2:F${transaksi.length + 1})` },
    { formula: `SUM(G2:G${transaksi.length + 1})` },
    { formula: `SUM(H2:H${transaksi.length + 1})` },
    '',
  ]);

  totalRow.eachCell((cell, colNum) => {
    cell.font = { bold: true };
    Object.assign(cell, cellStyle(COLOR.accent));
    if ([6, 7, 8].includes(colNum)) {
      cell.numFmt    = '#,##0';
      cell.alignment = { horizontal: 'right' };
    }
  });

  setColWidths(sheet, [5, 22, 20, 15, 14, 16, 16, 16, 14]);
  sheet.getRow(1).height = 22;

  // Freeze header
  sheet.views = [{ state: 'frozen', ySplit: 1 }];
}

// ── SHEET 3: DETAIL ITEM ──────────────────────────────────────────────
function buildSheetDetailItem(wb, transaksiWithItems) {
  const sheet = wb.addWorksheet('Detail Item');

  const headers = [
    'Kode Transaksi', 'Tanggal', 'Menu', 'Qty',
    'Harga Satuan', 'Subtotal', 'HPP', 'Profit',
  ];

  const headerRow = sheet.addRow(headers);
  headers.forEach((_, i) => Object.assign(headerRow.getCell(i + 1), headerStyle()));
  headerRow.height = 22;

  let rowIdx = 0;

  transaksiWithItems.forEach(trx => {
    trx.items.forEach(item => {
      const subtotal = item.qty * item.sell_price;
      const row      = sheet.addRow([
        trx.trx_code,
        trx.created_at,
        item.menu_name,
        item.qty,
        Number(item.sell_price),
        subtotal,
        Number(item.hpp_snapshot),
        Number(item.profit_snapshot),
      ]);

      const bg = rowIdx % 2 === 0 ? null : COLOR.accent;

      row.eachCell((cell, colNum) => {
        Object.assign(cell, cellStyle(bg));
        if ([4, 5, 6, 7, 8].includes(colNum)) {
          cell.numFmt    = '#,##0';
          cell.alignment = { horizontal: 'right' };
        }
      });

      rowIdx++;
    });
  });

  setColWidths(sheet, [22, 20, 22, 8, 16, 16, 16, 16]);
  sheet.views = [{ state: 'frozen', ySplit: 1 }];
}

// ── SHEET 4: REKAP PER MENU ───────────────────────────────────────────
function buildSheetRekapMenu(wb, menuReport) {
  const sheet = wb.addWorksheet('Rekap Menu');

  const headers = ['No', 'Nama Menu', 'Total Terjual', 'Harga Satuan', 'Total Omzet', 'Total HPP', 'Total Profit'];

  const headerRow = sheet.addRow(headers);
  headers.forEach((_, i) => Object.assign(headerRow.getCell(i + 1), headerStyle(COLOR.subheader)));
  headerRow.height = 22;

  menuReport.forEach((m, idx) => {
    const row = sheet.addRow([
      idx + 1,
      m.menu_name,
      m.total_qty,
      Number(m.sell_price),
      Number(m.total_omzet),
      Number(m.total_hpp),
      Number(m.total_profit),
    ]);

    const bg = idx % 2 === 0 ? null : COLOR.accent;

    row.eachCell((cell, colNum) => {
      Object.assign(cell, cellStyle(bg));
      if ([3, 4, 5, 6, 7].includes(colNum)) {
        cell.numFmt    = '#,##0';
        cell.alignment = { horizontal: 'right' };
      }
    });
  });

  setColWidths(sheet, [5, 25, 14, 16, 16, 16, 16]);
  sheet.views = [{ state: 'frozen', ySplit: 1 }];
}

// ── SHEET 5: STOK ─────────────────────────────────────────────────────
function buildSheetStok(wb, stokData) {
  const sheet = wb.addWorksheet('Stok Bahan');

  const headers = ['No', 'Nama Bahan', 'Satuan', 'Stok', 'Min Stok', 'Status'];

  const headerRow = sheet.addRow(headers);
  headers.forEach((_, i) => Object.assign(headerRow.getCell(i + 1), headerStyle(COLOR.subheader)));
  headerRow.height = 22;

  stokData.forEach((s, idx) => {
    const row = sheet.addRow([
      idx + 1,
      s.name,
      s.unit,
      s.stock,
      s.min_stock,
      s.status.toUpperCase(),
    ]);

    let bg = idx % 2 === 0 ? null : COLOR.accent;

    if (s.status === 'habis')   bg = COLOR.danger;
    if (s.status === 'menipis') bg = COLOR.warning;

    row.eachCell((cell, colNum) => {
      Object.assign(cell, cellStyle(bg));
      if ([4, 5].includes(colNum)) {
        cell.numFmt    = '#,##0.##';
        cell.alignment = { horizontal: 'right' };
      }
      if (colNum === 6) {
        cell.font      = { bold: s.status !== 'aman' };
        cell.alignment = { horizontal: 'center' };
      }
    });
  });

  setColWidths(sheet, [5, 25, 10, 12, 12, 12]);
  sheet.views = [{ state: 'frozen', ySplit: 1 }];
}

// ── MAIN EXPORT ───────────────────────────────────────────────────────
// type: 'daily' | 'monthly' | 'custom'
// options: { date, year, month, dateFrom, dateTo, outputPath }
async function exportExcel({ type = 'daily', date, year, month, dateFrom, dateTo, outputPath } = {}) {
  const wb = new ExcelJS.Workbook();

  wb.creator  = 'Sistem Kasir';
  wb.created  = new Date();
  wb.modified = new Date();

  let reportTitle = '';
  let summaryData = {};
  let transaksiData = [];
  let menuData = [];

  // ── Tentukan range & data berdasarkan type ─────────────────────────
  if (type === 'daily') {
    const targetDate = date || new Date().toISOString().slice(0, 10);
    const report     = getDailyReport(targetDate);

    reportTitle   = `Laporan Harian — ${targetDate}`;
    summaryData   = report.summary;
    transaksiData = getTransactionDetail({ dateFrom: targetDate, dateTo: targetDate });
    menuData      = getMenuReport({ dateFrom: targetDate, dateTo: targetDate });

  } else if (type === 'monthly') {
    const y      = year  || new Date().getFullYear();
    const m      = month || new Date().getMonth() + 1;
    const report = getMonthlyReport(y, m);

    reportTitle   = `Laporan Bulanan — ${report.period}`;
    summaryData   = report.summary;
    transaksiData = getTransactionDetail({
      dateFrom: `${report.period}-01`,
      dateTo:   `${report.period}-31`,
    });
    menuData = getMenuReport({
      dateFrom: `${report.period}-01`,
      dateTo:   `${report.period}-31`,
    });

  } else {
    // custom range
    reportTitle   = `Laporan ${dateFrom || ''} s/d ${dateTo || ''}`;
    summaryData   = getDailyReport(null).summary; // fallback
    transaksiData = getTransactionDetail({ dateFrom, dateTo });
    menuData      = getMenuReport({ dateFrom, dateTo });

    // Hitung summary manual dari transaksiData
    summaryData = {
      total_transaksi: transaksiData.length,
      total_omzet:     transaksiData.reduce((a, t) => a + t.total_price, 0),
      total_hpp:       transaksiData.reduce((a, t) => a + t.total_hpp, 0),
      total_profit:    transaksiData.reduce((a, t) => a + t.total_profit, 0),
    };
  }

  const stokData = getStockSummary();

  // ── Build semua sheet ──────────────────────────────────────────────
  buildSheetRingkasan(wb, summaryData, reportTitle);
  buildSheetTransaksi(wb, transaksiData);
  buildSheetDetailItem(wb, transaksiData);
  buildSheetRekapMenu(wb, menuData);
  buildSheetStok(wb, stokData);

  // ── Tentukan path output ───────────────────────────────────────────
  const timestamp = new Date().toISOString().slice(0, 10);

  // Prioritas: outputPath arg -> config.excel_path -> Desktop
  let savedConfig = {};
  try {
    const fs = require('fs');
    savedConfig = JSON.parse(
      fs.readFileSync(path.join(__dirname, '../../config.json'), 'utf-8')
    );
  } catch {}

  const baseDir = outputPath
    || (savedConfig.excel_path && savedConfig.excel_path.trim() ? savedConfig.excel_path.trim() : null)
    || path.join(os.homedir(), 'Desktop');

  const filename = path.join(baseDir, `laporan-kasir-${type}-${timestamp}.xlsx`);

  await wb.xlsx.writeFile(filename);

  return { success: true, filename };
}

module.exports = { exportExcel };