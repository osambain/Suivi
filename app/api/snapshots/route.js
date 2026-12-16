import { NextResponse } from 'next/server';
import { refreshAllQuotes } from '../../../lib/quotes';
import { hasSnapshotToday, recordDailySnapshot, getHistory } from '../../../lib/snapshots';

export async function GET() {
  return NextResponse.json({ history: getHistory() });
}

export async function POST() {
  let updated = [];
  let errors = [];
  if (!hasSnapshotToday()) {
    ({ updated, errors } = await refreshAllQuotes());
  }
  recordDailySnapshot();
  return NextResponse.json({ updated, errors, history: getHistory() });
}
