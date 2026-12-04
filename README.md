# stepp

Boutique e-commerce de chaussures, projet en binôme (rendu le 11 février 2027).
Catalogue → fiche produit avec pointure → panier → commande simulée, et un
espace d'administration. Aucun paiement ni livraison réels.

Cahier des charges : [`docs/cahier-des-charges-v1.pdf`](docs/cahier-des-charges-v1.pdf).

## Stack

- [Alepha](https://alepha.dev) 0.41 : API (`$action`), pages React SSR
  (`$page`), ORM (`$entity`, `$repository`), comptes et rôles (`$realm`).
- React 19, TypeScript, Tailwind 4, `@alepha/ui`.
- PostgreSQL 16 (ou SQLite intégré sans configuration en local).
- Déploiement avec [Lore](https://lore.alepha.app) sur l'hôte OVH
  (projet `minpricing`, app `stepp`).

## Installer et lancer

Prérequis : [Bun](https://bun.sh) ≥ 1.3 (ou Node ≥ 26), Git. Docker seulement
pour utiliser Postgres en local.

```bash
git clone https://github.com/AdamVignolles/stepp.git && cd stepp
bun install
bun run dev
```

Le site s'ouvre sur http://localhost:5173. Au premier lancement, `.env` est
créé depuis `.env.example`, la base SQLite locale est créée et le catalogue de
démo (`seed/seed-sources.csv`) est chargé automatiquement.

### Avec PostgreSQL (comme en démo)

```bash
bun run db:up                     # Postgres 16 dans Docker
```

Puis dans `.env` :

```
DATABASE_URL=postgres://stepp:stepp@localhost:5432/stepp
```

et `bun run dev`. Pour recharger le catalogue après une modification du CSV :
`bun run seed`.

### Compte administrateur

Le premier compte inscrit avec l'adresse `ADMIN_EMAIL` de `.env` devient
administrateur. L'administration est sous `/admin`.

## Commandes

| Commande                           | Rôle                                                         |
| ---------------------------------- | ------------------------------------------------------------ |
| `bun run dev`                      | serveur de développement (rechargement à chaud)              |
| `bun run seed`                     | (re)charger le catalogue de démo depuis le CSV               |
| `bun run test`                     | tests Vitest                                                 |
| `bun run verify`                   | tout ce que la CI vérifie : lint, conventions, types, tests… |
| `bun run db:up`                    | démarrer Postgres en local                                   |
| `bunx alepha db migrations create` | figer le schéma en migration avant un déploiement            |

## Organisation du code

```
src/api/entities/     les 9 tables de la boutique (+ comptes Alepha)
src/api/services/     logique métier (catalogue, seed, puis panier et commandes)
src/api/controllers/  routes /api/*
src/api/schemas/      schémas des requêtes et réponses
src/web/              pages React, composants, routes
src/main.css          style repris de Promontres
seed/                 relevé des produits de démo
migrations/           migrations Postgres et SQLite
test/                 tests serveur
```

Conventions de travail : voir [`CLAUDE.md`](CLAUDE.md).

## Déploiement

```bash
bunx alepha deploy
```

Variables à définir pour la production (jamais dans Git) : `APP_SECRET`,
`DATABASE_URL`, `ADMIN_EMAIL`, `SIGIL_KEY` (télémétrie Lore).
