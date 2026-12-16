# Suivi des investissements

Application web de suivi de portefeuille : actions, ETF, crypto-monnaies, livrets et autres placements.

## Fonctionnalités

- Ajout, modification et suppression d'actifs (nom, symbole, type, quantité, prix d'achat, devise)
- Valeur actuelle, plus/moins-value (montant et %) par actif et totaux par devise
- Récupération automatique des cours :
  - **Crypto** via l'API publique [CoinGecko](https://www.coingecko.com/en/api) (sans clé)
  - **Actions et ETF** via l'API publique Yahoo Finance (symbole au format Yahoo, ex. `AAPL`, `CW8.PA`)
  - Repli en saisie manuelle pour les actifs non cotés (livrets, immobilier…)
- **Graphique d'évolution** de la valeur du portefeuille dans le temps
- Données stockées localement dans une base SQLite (`data/suivi.db`)

## Mise à jour quotidienne et historique

Chaque jour, la valeur totale du portefeuille est enregistrée dans la base (un instantané par
devise), et le graphique trace la courbe de ces valeurs.

L'instantané quotidien est créé automatiquement :

- **à la première ouverture de la journée** dans le navigateur (les cours sont rafraîchis puis la
  valeur du jour est enregistrée) ;
- ou via le script de mise à jour, à planifier avec un ordonnanceur (l'application doit tourner) :

```bash
npm run update          # utilise http://localhost:3000 par défaut
APP_URL=http://localhost:3100 npm run update
```

Exemple de planification quotidienne à 18 h avec cron (Linux/macOS) :

```cron
0 18 * * * cd /chemin/vers/Suivi && npm run update >> /tmp/suivi-update.log 2>&1
```

Sous Windows, créez une tâche dans le Planificateur de tâches qui exécute
`node scripts\update-daily.mjs` depuis le dossier de l'application.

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
