import { NextResponse } from 'next/server';
import db from '../../../lib/db';

async function fetchCoinGeckoPrice(asset) {
  const id = asset.quote_id || asset.symbol;
  if (!id) throw new Error('Identifiant CoinGecko manquant.');
  const currency = asset.currency.toLowerCase();
  const url = `https://api.coingecko.com/api/v3/simple/price?ids=${encodeURIComponent(id)}&vs_currencies=${encodeURIComponent(currency)}`;
  const res = await fetch(url, { headers: { accept: 'application/json' }, cache: 'no-store' });
  if (!res.ok) throw new Error(`CoinGecko a répondu ${res.status}`);
  const data = await res.json();
  const price = data?.[id]?.[currency];
  if (typeof price !== 'number') throw new Error('Prix introuvable sur CoinGecko.');
  return price;
}

async function fetchYahooPrice(asset) {
  const symbol = asset.quote_id || asset.symbol;
  if (!symbol) throw new Error('Symbole boursier manquant.');
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=1d&range=1d`;
  const res = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; SuiviInvestissements/1.0)' },
    cache: 'no-store'
  });
  if (!res.ok) throw new Error(`Yahoo Finance a répondu ${res.status}`);
  const data = await res.json();
  const meta = data?.chart?.result?.[0]?.meta;
  const price = meta?.regularMarketPrice;
  if (typeof price !== 'number') throw new Error('Prix introuvable sur Yahoo Finance.');
  return { price, currency: meta.currency };
}

export async function POST() {
  const assets = db.prepare('SELECT * FROM assets WHERE auto_quote = 1').all();

  const results = await Promise.allSettled(
    assets.map(async (asset) => {
      let price;
      let currency = asset.currency;
      if (asset.type === 'crypto') {
        price = await fetchCoinGeckoPrice(asset);
      } else {
        const fetched = await fetchYahooPrice(asset);
        price = fetched.price;
        currency = fetched.currency || asset.currency;
      }
      db.prepare('UPDATE assets SET current_price = ?, currency = ?, last_quote_at = datetime(?) WHERE id = ?').run(
        price,
        currency,
        new Date().toISOString(),
        asset.id
      );
      return { id: asset.id, name: asset.name, ok: true, price };
    })
  );

  const updated = results
    .filter((r) => r.status === 'fulfilled')
    .map((r) => r.value);
  const errors = results
    .filter((r) => r.status === 'rejected')
    .map((r, i) => ({ id: assets[i]?.id, name: assets[i]?.name, ok: false, error: r.reason?.message || 'Erreur inconnue' }));

  const allAssets = db.prepare('SELECT * FROM assets ORDER BY created_at DESC, id DESC').all();
  return NextResponse.json({ updated, errors, assets: allAssets });
}
