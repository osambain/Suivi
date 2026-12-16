'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import HistoryChart from '../components/HistoryChart';

const EMPTY_FORM = {
  name: '',
  symbol: '',
  type: 'action',
  quantity: '',
  buy_price: '',
  current_price: '',
  currency: 'EUR',
  auto_quote: false,
  quote_id: ''
};

const TYPE_LABELS = {
  action: 'Action',
  etf: 'ETF',
  crypto: 'Crypto',
  livret: 'Livret',
  autre: 'Autre'
};

function formatMoney(value, currency) {
  try {
    return new Intl.NumberFormat('fr-FR', { style: 'currency', currency }).format(value);
  } catch {
    return `${value.toFixed(2)} ${currency}`;
  }
}

function formatPercent(value) {
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toFixed(2)} %`;
}

export default function HomePage() {
  const [assets, setAssets] = useState([]);
  const [history, setHistory] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshNote, setRefreshNote] = useState(null);

  const loadAssets = useCallback(async () => {
    const res = await fetch('/api/assets', { cache: 'no-store' });
    const data = await res.json();
    setAssets(data.assets || []);
    setLoaded(true);
  }, []);

  const loadHistory = useCallback(async () => {
    const res = await fetch('/api/snapshots', { cache: 'no-store' });
    const data = await res.json();
    setHistory(data.history || []);
  }, []);

  useEffect(() => {
    loadAssets();
    loadHistory();
  }, [loadAssets, loadHistory]);

  useEffect(() => {
    const syncDaily = async () => {
      try {
        const res = await fetch('/api/snapshots', { method: 'POST' });
        const data = await res.json();
        setHistory(data.history || []);
        if ((data.updated || []).length > 0 || (data.errors || []).length > 0) {
          await loadAssets();
        }
      } catch {
        /* l'instantané quotidien réessaiera à la prochaine ouverture */
      }
    };
    syncDaily();
  }, [loadAssets]);

  const totalsByCurrency = useMemo(() => {
    const totals = new Map();
    for (const asset of assets) {
      const currency = asset.currency || 'EUR';
      const current = totals.get(currency) || { invested: 0, value: 0 };
      current.invested += asset.quantity * asset.buy_price;
      current.value += asset.quantity * asset.current_price;
      totals.set(currency, current);
    }
    return totals;
  }, [assets]);

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
    setFormError('');
  };

  const startEdit = (asset) => {
    setEditingId(asset.id);
    setForm({
      name: asset.name,
      symbol: asset.symbol || '',
      type: asset.type,
      quantity: String(asset.quantity),
      buy_price: String(asset.buy_price),
      current_price: String(asset.current_price),
      currency: asset.currency,
      auto_quote: Boolean(asset.auto_quote),
      quote_id: asset.quote_id || ''
    });
    setFormError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const submitForm = async (event) => {
    event.preventDefault();
    setFormError('');

    if (!form.name.trim()) {
      setFormError("Le nom de l'actif est obligatoire.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...form,
        quantity: Number(form.quantity) || 0,
        buy_price: Number(form.buy_price) || 0,
        current_price: Number(form.current_price) || 0
      };
      const res = editingId
        ? await fetch(`/api/assets/${editingId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          })
        : await fetch('/api/assets', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || "Erreur lors de l'enregistrement.");
        return;
      }
      resetForm();
      await loadAssets();
    } catch {
      setFormError('Erreur réseau lors de la requête.');
    } finally {
      setSaving(false);
    }
  };

  const deleteAsset = async (asset) => {
    if (!window.confirm(`Supprimer « ${asset.name} » du portefeuille ?`)) return;
    await fetch(`/api/assets/${asset.id}`, { method: 'DELETE' });
    if (editingId === asset.id) resetForm();
    await loadAssets();
  };

  const refreshQuotes = async () => {
    setRefreshing(true);
    setRefreshNote(null);
    try {
      const res = await fetch('/api/quotes', { method: 'POST' });
      const data = await res.json();
      setAssets(data.assets || []);
      setHistory(data.history || []);
      const updatedCount = (data.updated || []).length;
      const errors = data.errors || [];
      setRefreshNote({
        ok: errors.length === 0,
        text:
          errors.length === 0
            ? `${updatedCount} cours mis à jour.`
            : `${updatedCount} cours mis à jour · ${errors.length} échec(s) : ${errors.map((e) => `${e.name} (${e.error})`).join(' ; ')}`
      });
    } catch {
      setRefreshNote({ ok: false, text: 'Erreur réseau lors de la mise à jour des cours.' });
    } finally {
      setRefreshing(false);
    }
  };

  const quoteIdPlaceholder = form.type === 'crypto' ? 'ex. bitcoin, ethereum (id CoinGecko)' : 'ex. AAPL, CW8.PA (symbole Yahoo)';

  return (
    <div className="container">
      <h1>Suivi des investissements</h1>
      <p className="subtitle">Actions, ETF, crypto-monnaies et épargne, au même endroit.</p>

      <section className="summary">
        {totalsByCurrency.size === 0 && (
          <div className="summary-card">
            <div className="label">Valeur totale</div>
            <div className="value">{loaded ? '—' : '…'}</div>
          </div>
        )}
        {[...totalsByCurrency.entries()].map(([currency, totals]) => {
          const pl = totals.value - totals.invested;
          const plPct = totals.invested > 0 ? (pl / totals.invested) * 100 : 0;
          const plClass = pl >= 0 ? 'positive' : 'negative';
          return (
            <div className="summary-card" key={currency}>
              <div className="label">Valeur totale ({currency})</div>
              <div className="value">{formatMoney(totals.value, currency)}</div>
              <div className="label" style={{ marginTop: 12 }}>
                Investi
              </div>
              <div className="value" style={{ fontSize: '1.05rem' }}>
                {formatMoney(totals.invested, currency)}
              </div>
              <div className="label" style={{ marginTop: 12 }}>
                Plus/moins-value
              </div>
              <div className={`value ${plClass}`} style={{ fontSize: '1.05rem' }}>
                {formatMoney(pl, currency)} <span style={{ fontSize: '0.85rem' }}>({formatPercent(plPct)})</span>
              </div>
            </div>
          );
        })}
      </section>

      <div className="toolbar">
        <button className="btn btn-secondary" onClick={refreshQuotes} disabled={refreshing}>
          {refreshing ? 'Mise à jour…' : 'Rafraîchir les cours'}
        </button>
        {refreshNote && (
          <span className={`refresh-note ${refreshNote.ok ? '' : 'error'}`}>{refreshNote.text}</span>
        )}
      </div>

      <section className="card">
        <h2>{editingId ? 'Modifier un actif' : 'Ajouter un actif'}</h2>
        <form className="form-grid" onSubmit={submitForm}>
          <div className="field">
            <label htmlFor="name">Nom</label>
            <input
              id="name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="ex. World ETF, Livret A"
              required
            />
          </div>
          <div className="field">
            <label htmlFor="symbol">Symbole</label>
            <input
              id="symbol"
              value={form.symbol}
              onChange={(e) => setForm({ ...form, symbol: e.target.value })}
              placeholder="ex. CW8.PA, BTC"
            />
          </div>
          <div className="field">
            <label htmlFor="type">Type</label>
            <select id="type" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              {Object.entries(TYPE_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="quantity">Quantité</label>
            <input
              id="quantity"
              type="number"
              step="any"
              min="0"
              value={form.quantity}
              onChange={(e) => setForm({ ...form, quantity: e.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="buy_price">Prix d&apos;achat unitaire</label>
            <input
              id="buy_price"
              type="number"
              step="any"
              min="0"
              value={form.buy_price}
              onChange={(e) => setForm({ ...form, buy_price: e.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="current_price">Prix actuel unitaire</label>
            <input
              id="current_price"
              type="number"
              step="any"
              min="0"
              value={form.current_price}
              onChange={(e) => setForm({ ...form, current_price: e.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="currency">Devise</label>
            <select id="currency" value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })}>
              {['EUR', 'USD', 'CHF', 'GBP'].map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="field checkbox-field">
            <input
              id="auto_quote"
              type="checkbox"
              checked={form.auto_quote}
              onChange={(e) => setForm({ ...form, auto_quote: e.target.checked })}
            />
            <label htmlFor="auto_quote">Cours automatiques</label>
          </div>
          {form.auto_quote && (
            <div className="field">
              <label htmlFor="quote_id">
                {form.type === 'crypto' ? 'Identifiant CoinGecko' : 'Symbole Yahoo Finance'}
              </label>
              <input
                id="quote_id"
                value={form.quote_id}
                onChange={(e) => setForm({ ...form, quote_id: e.target.value })}
                placeholder={quoteIdPlaceholder}
              />
            </div>
          )}
          <div className="form-actions" style={{ gridColumn: '1 / -1' }}>
            <button className="btn" type="submit" disabled={saving}>
              {saving ? 'Enregistrement…' : editingId ? 'Enregistrer' : 'Ajouter'}
            </button>
            {editingId && (
              <button className="btn btn-secondary" type="button" onClick={resetForm}>
                Annuler
              </button>
            )}
            {formError && <span className="form-error">{formError}</span>}
          </div>
        </form>
      </section>

      <section className="card">
        <h2>Évolution du portefeuille</h2>
        <HistoryChart history={history} />
      </section>

      <section className="card">
        <h2>Portefeuille</h2>
        {loaded && assets.length === 0 ? (
          <p className="empty">Aucun actif pour le moment. Ajoutez votre premier investissement ci-dessus.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Actif</th>
                  <th>Type</th>
                  <th className="num">Quantité</th>
                  <th className="num">PRU</th>
                  <th className="num">Prix actuel</th>
                  <th className="num">Investi</th>
                  <th className="num">Valeur</th>
                  <th className="num">P/L</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {assets.map((asset) => {
                  const invested = asset.quantity * asset.buy_price;
                  const value = asset.quantity * asset.current_price;
                  const pl = value - invested;
                  const plPct = invested > 0 ? (pl / invested) * 100 : 0;
                  const plClass = pl >= 0 ? 'positive' : 'negative';
                  return (
                    <tr key={asset.id}>
                      <td>
                        <div className="asset-name">{asset.name}</div>
                        {asset.symbol && <div className="asset-symbol">{asset.symbol}</div>}
                        {asset.auto_quote ? (
                          <div className="quote-date">
                            {asset.last_quote_at
                              ? `cours du ${new Date(asset.last_quote_at + 'Z').toLocaleString('fr-FR')}`
                              : 'cours jamais récupéré'}
                          </div>
                        ) : null}
                      </td>
                      <td>
                        <span className={`badge ${asset.type}`}>{TYPE_LABELS[asset.type] || asset.type}</span>
                      </td>
                      <td className="num">{asset.quantity}</td>
                      <td className="num">{formatMoney(asset.buy_price, asset.currency)}</td>
                      <td className="num">
                        {formatMoney(asset.current_price, asset.currency)}
                      </td>
                      <td className="num">{formatMoney(invested, asset.currency)}</td>
                      <td className="num">{formatMoney(value, asset.currency)}</td>
                      <td className={`num ${plClass}`}>
                        {formatMoney(pl, asset.currency)}
                        <br />
                        <span style={{ fontSize: '0.8rem' }}>{formatPercent(plPct)}</span>
                      </td>
                      <td>
                        <button className="btn-link" type="button" onClick={() => startEdit(asset)}>
                          Modifier
                        </button>
                        <button className="btn-danger" type="button" onClick={() => deleteAsset(asset)}>
                          Supprimer
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
