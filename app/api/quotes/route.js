import { NextResponse } from 'next/server';
import db from '../../../lib/db';
import { refreshAllQuotes } from '../../../lib/quotes';
import { recordDailySnapshot, getHistory } from '../../../lib/snapshots';

export async function POST() {
  const { updated, errors } = await refreshAllQuotes();
  recordDailySnapshot();

  const assets = db.prepare('SELECT * FROM assets ORDER BY created_at DESC, id DESC').all();
  return NextResponse.json({ updated, errors, assets, history: getHistory() });
}
