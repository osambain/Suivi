import { NextResponse } from 'next/server';
import db from '../../../../lib/db';

const TYPES = ['action', 'etf', 'crypto', 'livret', 'autre'];

function num(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

export async function PUT(request, { params }) {
  const { id } = await params;
  const existing = db.prepare('SELECT * FROM assets WHERE id = ?').get(id);
  if (!existing) {
    return NextResponse.json({ error: 'Actif introuvable.' }, { status: 404 });
  }

  const body = await request.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ error: 'Requête invalide.' }, { status: 400 });
  }

  const name = body.name !== undefined ? String(body.name).trim() : existing.name;
  if (!name) {
    return NextResponse.json({ error: "Le nom de l'actif est obligatoire." }, { status: 400 });
  }

  const symbol = body.symbol !== undefined ? String(body.symbol).trim() : existing.symbol;
  const type = body.type !== undefined && TYPES.includes(body.type) ? body.type : existing.type;
  const quantity = body.quantity !== undefined ? num(body.quantity) : existing.quantity;
  const buyPrice = body.buy_price !== undefined ? num(body.buy_price) : existing.buy_price;
  const currentPrice = body.current_price !== undefined ? num(body.current_price) : existing.current_price;
  const currency =
    body.currency !== undefined
      ? String(body.currency).trim().toUpperCase().slice(0, 3) || existing.currency
      : existing.currency;
  const autoQuote = body.auto_quote !== undefined ? (body.auto_quote ? 1 : 0) : existing.auto_quote;
  const quoteId = body.quote_id !== undefined ? String(body.quote_id).trim() : existing.quote_id;

  db.prepare(
    `UPDATE assets
     SET name = ?, symbol = ?, type = ?, quantity = ?, buy_price = ?, current_price = ?, currency = ?, auto_quote = ?, quote_id = ?
     WHERE id = ?`
  ).run(name, symbol, type, quantity, buyPrice, currentPrice, currency, autoQuote, quoteId, id);

  const asset = db.prepare('SELECT * FROM assets WHERE id = ?').get(id);
  return NextResponse.json({ asset });
}

export async function DELETE(_request, { params }) {
  const { id } = await params;
  const info = db.prepare('DELETE FROM assets WHERE id = ?').run(id);
  if (info.changes === 0) {
    return NextResponse.json({ error: 'Actif introuvable.' }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
