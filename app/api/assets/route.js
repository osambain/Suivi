import { NextResponse } from 'next/server';
import db from '../../../lib/db';

const TYPES = ['action', 'etf', 'crypto', 'livret', 'autre'];

function num(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

export async function GET() {
  const assets = db.prepare('SELECT * FROM assets ORDER BY created_at DESC, id DESC').all();
  return NextResponse.json({ assets });
}

export async function POST(request) {
  const body = await request.json().catch(() => null);
  if (!body || !body.name || !String(body.name).trim()) {
    return NextResponse.json({ error: "Le nom de l'actif est obligatoire." }, { status: 400 });
  }

  const type = TYPES.includes(body.type) ? body.type : 'autre';
  const currency = String(body.currency || 'EUR').trim().toUpperCase().slice(0, 3) || 'EUR';
  const autoQuote = body.auto_quote ? 1 : 0;

  const info = db
    .prepare(
      `INSERT INTO assets (name, symbol, type, quantity, buy_price, current_price, currency, auto_quote, quote_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      String(body.name).trim(),
      String(body.symbol || '').trim(),
      type,
      num(body.quantity),
      num(body.buy_price),
      num(body.current_price),
      currency,
      autoQuote,
      String(body.quote_id || '').trim()
    );

  const asset = db.prepare('SELECT * FROM assets WHERE id = ?').get(info.lastInsertRowid);
  return NextResponse.json({ asset }, { status: 201 });
}
