# Suivi des investissements

Site web statique de suivi de portefeuille : actions, ETF, crypto-monnaies, livrets et autres
placements, avec graphique d'évolution de la valeur dans le temps.

Même construction que le projet **Agenda 2027** : pages HTML simples, JavaScript vanilla dans
`assets/`, navigation unifiée, service worker « réseau d'abord », aucun framework ni installation.

## Pages

- **Portefeuille** (`index.html`) : totaux par devise (valeur, investi, plus/moins-value),
  tableau des actifs, formulaire d'ajout/modification/suppression
- **Évolution** (`evolution.html`) : graphique de la valeur totale du portefeuille, un point par jour

## Fonctionnement

- **Données** : stockées dans le navigateur (localStorage), rien n'est envoyé sur Internet
- **Cours automatiques** : crypto-monnaies via l'API publique
  [CoinGecko](https://www.coingecko.com/en/api) (sans clé, accessible depuis le navigateur).
  Les actions et ETF se saisissent à la main : les services de bourse bloquent les requêtes
  venant d'une page web (CORS)
- **Mise à jour quotidienne** : à la première ouverture du site chaque jour, les cours crypto
  sont rafraîchis puis la valeur totale du jour est enregistrée — un point de plus sur la
  courbe, sans rien faire
- **Service worker** (`sw.js`) : stratégie « réseau d'abord », la version publiée est toujours
  celle affichée ; la copie en cache ne sert que hors ligne

## Lancement

Aucun outil à installer : ouvrez simplement `index.html` dans un navigateur, ou publiez le
dossier tel quel sur GitHub Pages (c'est le fonctionnement du service worker qui garantit la
fraîcheur des versions publiées).

Pour tester en local avec le service worker actif :

```bash
python3 -m http.server 8000
```

puis ouvrez http://localhost:8000.
