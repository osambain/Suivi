'use client';

import { useMemo, useState } from 'react';

const W = 640;
const H = 260;
const PAD_L = 70;
const PAD_R = 16;
const PAD_T = 16;
const PAD_B = 30;

function formatMoney(value, currency) {
  try {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency,
      maximumFractionDigits: value >= 10000 ? 0 : 2
    }).format(value);
  } catch {
    return `${value.toFixed(2)} ${currency}`;
  }
}

function formatDate(iso) {
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y.slice(2)}`;
}

export default function HistoryChart({ history }) {
  const currencies = useMemo(() => [...new Set(history.map((h) => h.currency))], [history]);
  const [selected, setSelected] = useState(null);
  const active = selected && currencies.includes(selected) ? selected : currencies[0];

  if (!history.length) {
    return (
      <p className="empty">
        L&apos;historique se construira au fil des jours : un point est enregistré chaque jour où l&apos;application est
        ouverte (ou via la mise à jour quotidienne).
      </p>
    );
  }

  const points = history
    .filter((h) => h.currency === active)
    .slice()
    .sort((a, b) => (a.date < b.date ? -1 : 1));

  if (points.length < 2) {
    return (
      <p className="empty">
        Un seul point pour l&apos;instant ({formatDate(points[0].date)} : {formatMoney(points[0].value, active)}).
        Revenez demain pour voir la courbe apparaître.
      </p>
    );
  }

  const values = points.map((p) => p.value);
  let min = Math.min(...values);
  let max = Math.max(...values);
  if (min === max) {
    const margin = Math.abs(min) * 0.05 || 1;
    min -= margin;
    max += margin;
  }

  const x = (i) => PAD_L + (i / (points.length - 1)) * (W - PAD_L - PAD_R);
  const y = (v) => PAD_T + (1 - (v - min) / (max - min)) * (H - PAD_T - PAD_B);

  const linePoints = points.map((p, i) => `${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(' ');
  const areaPath = `M ${x(0).toFixed(1)},${(H - PAD_B).toFixed(1)} L ${linePoints.split(' ').join(' L ')} L ${x(
    points.length - 1
  ).toFixed(1)},${(H - PAD_B).toFixed(1)} Z`;

  const last = points[points.length - 1];
  const first = points[0];
  const change = last.value - first.value;
  const changePct = first.value > 0 ? (change / first.value) * 100 : 0;
  const changeClass = change >= 0 ? 'positive' : 'negative';

  return (
    <div>
      {currencies.length > 1 && (
        <div className="chart-toolbar">
          <label htmlFor="chart-currency">Devise</label>
          <select id="chart-currency" value={active} onChange={(e) => setSelected(e.target.value)}>
            {currencies.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      )}
      <svg viewBox={`0 0 ${W} ${H}`} className="chart" role="img" aria-label="Évolution de la valeur du portefeuille">
        <line x1={PAD_L} y1={H - PAD_B} x2={W - PAD_R} y2={H - PAD_B} className="chart-axis" />
        <line x1={PAD_L} y1={PAD_T} x2={PAD_L} y2={H - PAD_B} className="chart-axis" />
        <text x={PAD_L - 8} y={y(max) + 4} textAnchor="end" className="chart-label">
          {formatMoney(max, active)}
        </text>
        <text x={PAD_L - 8} y={y(min) + 4} textAnchor="end" className="chart-label">
          {formatMoney(min, active)}
        </text>
        <path d={areaPath} className="chart-area" />
        <polyline points={linePoints} className="chart-line" />
        <circle cx={x(points.length - 1)} cy={y(last.value)} r="4" className="chart-dot" />
        <text x={PAD_L} y={H - 8} className="chart-label">
          {formatDate(first.date)}
        </text>
        <text x={W - PAD_R} y={H - 8} textAnchor="end" className="chart-label">
          {formatDate(last.date)}
        </text>
      </svg>
      <p className="chart-summary">
        {formatDate(first.date)} → {formatDate(last.date)} :{' '}
        <span className={changeClass}>
          {formatMoney(change, active)} ({change >= 0 ? '+' : ''}
          {changePct.toFixed(2)} %)
        </span>
      </p>
    </div>
  );
}
