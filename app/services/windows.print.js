const { exec } = require('child_process');
const fs   = require('fs');
const os   = require('os');
const path = require('path');
const config = require('../../config.json');

function print(receiptText) {
  return new Promise((resolve, reject) => {
    const file = path.join(os.tmpdir(), `print-${Date.now()}.bin`);

    const INIT = Buffer.from([0x1B, 0x40]);                          // ESC @ (init printer)
    const FEED = Buffer.from([0x0A, 0x0A, 0x0A, 0x0A, 0x0A, 0x0A]); // ✅ FIX: pakai LF bytes, bukan string \n
    const CUT  = Buffer.from([0x1D, 0x56, 0x00]);                    // GS V 0 (full cut)

    const textBuffer = Buffer.from(receiptText || '', 'ascii');

    const finalBuffer = Buffer.concat([
      INIT,
      textBuffer,
      FEED,
      CUT,
    ]);

    fs.writeFileSync(file, finalBuffer);

    const printer = config.printer.name;
    const cmd = `cmd /c copy /b "${file}" "\\\\localhost\\${printer}"`;

    exec(cmd, (err) => {
      if (err) {
        // ✅ FIX: hapus file langsung kalau error (print gagal, file tidak dipakai lagi)
        try { fs.unlinkSync(file); } catch {}
        return reject(err);
      }

      resolve();

      // ✅ FIX: hapus file SETELAH resolve + delay,
      // biar Windows benar-benar selesai baca file sebelum dihapus
      setTimeout(() => {
        try { fs.unlinkSync(file); } catch {}
      }, 1500);
    });
  });
}

module.exports = { print };