const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

function getDB() {
  const db = new Database('kasir.db');

  const schema = fs.readFileSync(
    path.join(__dirname, '../../schema.sql'),
    'utf-8'
  );

  db.exec(schema);   // idempotent kalau pakai IF NOT EXISTS

  return db;
}

module.exports = { getDB };