const { logPrint } = require('./print-log.service');

let queue = Promise.resolve();

function enqueue(task) {
  queue = queue
    .then(async () => { await task(); })
    .catch(err => { console.error('[QUEUE ERROR]', err.message); });
  return queue;
}

// Config dibaca fresh tiap kali print — biar perubahan dev_mode langsung berlaku
// tanpa perlu restart app
function getConfig() {
  try {
    delete require.cache[require.resolve('../../config.json')];
    return require('../../config.json');
  } catch {
    return { printer: { type: 'windows' }, dev_mode: false };
  }
}

async function printReceipt(text, trxCode) {
  return enqueue(async () => {
    const config = getConfig();

    console.log(`[QUEUE] printing ${trxCode}`);

    // ── Dev mode: skip print fisik ─────────────────────────────────
    if (config.dev_mode) {
      console.log(`[DEV] skip print ${trxCode}`);
      logPrint(trxCode, 'success');
      return;
    }

    try {
      if (config.printer?.type === 'windows') {
        const { print } = require('./windows.print');
        await print(text);
      } else if (config.printer?.type === 'escpos') {
        const { print } = require('./escpos.print');
        await print(text);
      } else {
        throw new Error('Unsupported printer type: ' + config.printer?.type);
      }

      logPrint(trxCode, 'success');

    } catch (err) {
      logPrint(trxCode, 'failed', err.message);
      throw err;
    }
  });
}

module.exports = { printReceipt };