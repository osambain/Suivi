import Database from 'better-sqlite3';
import path from 'node:path';
import fs from 'node:fs';

const dataDir = path.join(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const db = new Database(path.join(dataDir, 'suivi.db'));
db.pragma('journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS assets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    symbol TEXT NOT NULL DEFAULT '',
    type TEXT NOT NULL DEFAULT 'action',
    quantity REAL NOT NULL DEFAULT 0,
    buy_price REAL NOT NULL DEFAULT 0,
    current_price REAL NOT NULL DEFAULT 0,
    currency TEXT NOT NULL DEFAULT 'EUR',
    auto_quote INTEGER NOT NULL DEFAULT 0,
    quote_id TEXT NOT NULL DEFAULT '',
    last_quote_at TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS snapshots (
    date TEXT NOT NULL,
    currency TEXT NOT NULL,
    value REAL NOT NULL,
    PRIMARY KEY (date, currency)
  );
`);

export default db;
