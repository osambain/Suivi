import db from './db';

function today() {
  return new Date().toISOString().slice(0, 10);
}

export function hasSnapshotToday() {
  return !!db.prepare('SELECT 1 FROM snapshots WHERE date = ?').get(today());
}

export function recordDailySnapshot() {
  const assets = db.prepare('SELECT quantity, current_price, currency FROM assets').all();
  const totals = new Map();
  for (const asset of assets) {
    totals.set(asset.currency, (totals.get(asset.currency) || 0) + asset.quantity * asset.current_price);
  }

  const date = today();
  db.prepare('DELETE FROM snapshots WHERE date = ?').run(date);
  const insert = db.prepare('INSERT INTO snapshots (date, currency, value) VALUES (?, ?, ?)');
  for (const [currency, value] of totals) {
    insert.run(date, currency, value);
  }
  return date;
}

export function getHistory() {
  return db.prepare('SELECT date, currency, value FROM snapshots ORDER BY date').all();
}
