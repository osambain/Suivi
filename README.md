# Suivi des investissements

Application web de suivi de portefeuille : actions, ETF, crypto-monnaies, livrets et autres placements.

## Fonctionnalités

- Ajout, modification et suppression d'actifs (nom, symbole, type, quantité, prix d'achat, devise)
- Valeur actuelle, plus/moins-value (montant et %) par actif et totaux par devise
- Récupération automatique des cours :
  - **Crypto** via l'API publique [CoinGecko](https://www.coingecko.com/en/api) (sans clé)
  - **Actions et ETF** via l'API publique Yahoo Finance (symbole au format Yahoo, ex. `AAPL`, `CW8.PA`)
  - Repli en saisie manuelle pour les actifs non cotés (livrets, immobilier…)
- Données stockées localement dans une base SQLite (`data/suivi.db`)

## Lancement

```bash
npm install
npm run dev
```

L'application est disponible sur http://localhost:3000.

## Production

```bash
npm run build
npm start
```

## Stack

- [Next.js](https://nextjs.org) (App Router, React)
- [better-sqlite3](https://github.com/WiseLibs/better-sqlite3) pour la persistance
- Aucune dépendance CSS externe : styles maison dans `app/globals.css`
