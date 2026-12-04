# stepp

Boutique e-commerce de chaussures, projet en binôme (rendu le 11 février 2027).
Catalogue → fiche produit avec pointure → panier → commande simulée, historique
des commandes et espace d'administration. **Aucun paiement ni livraison réels.**

- Cahier des charges : [`docs/cahier-des-charges-v1.pdf`](docs/cahier-des-charges-v1.pdf)
- Recette des critères du MVP : [`docs/recette.md`](docs/recette.md)
- Déroulé de la démo : [`docs/demo.md`](docs/demo.md)
- En ligne : https://minpricing-stepp.141.227.150.42.sslip.io

## Fonctionnalités

| Pour qui       | Pages                                    | Ce qu'on y fait                                                                                 |
| -------------- | ---------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Visiteur       | `/`, `/catalogue`, `/produit/:slug`      | parcourir, chercher, filtrer (marque, catégorie, prix, pointure), trier, paginer, voir le stock |
| Client         | `/auth/register`, `/auth/login`          | créer un compte, se connecter, se déconnecter                                                   |
| Client         | `/panier`                                | ajouter une pointure, changer la quantité, retirer une ligne                                    |
| Client         | `/commande/:id`                          | valider la commande simulée, suivre son statut (confirmée, en préparation, expédiée)            |
| Client         | `/compte`                                | espace client : vue d'ensemble, profil, commandes (filtrées par statut), panier, sécurité       |
| Administrateur | `/admin`                                 | tableau de bord : chiffres clés, ventes sur 14 jours, dernières commandes, stocks faibles       |
| Administrateur | `/admin/produits`, `/admin/produits/:id` | créer, modifier, mettre en ligne, archiver un produit ; pointures, SKU, stock, prix spécifique  |
| Administrateur | `/admin/commandes`                       | faire évoluer le statut selon les transitions autorisées                                        |
| Administrateur | `/admin/utilisateurs`                    | désactiver ou réactiver un compte client                                                        |

Règles tenues par le serveur, pas par l'interface :

- prix, total et rôle sont recalculés côté API, jamais lus dans la requête ;
- la commande et la baisse du stock se font dans **une transaction** ; si une
  pointure vient d'être épuisée, la réponse est 409 et rien n'est écrit ;
- un client ne lit et ne modifie que son panier et ses commandes (sinon 404) ;
- toutes les routes `/api/admin/*` exigent le rôle `admin` (401 visiteur,
  403 client) ;
- un produit déjà commandé est archivé, jamais supprimé ; les lignes de
  commande gardent une copie du nom, du SKU, de la pointure et du prix ;
- annuler une commande remet ses paires en stock.

## Stack

- [Alepha](https://alepha.dev) 0.41 : API (`$action`), pages React SSR
  (`$page`), ORM (`$entity`, `$repository`), comptes et rôles (`$realm`).
- React 19, TypeScript, Tailwind 4, `@alepha/ui`.
- PostgreSQL 16, ou SQLite intégré sans configuration en local.
- Déploiement avec [Lore](https://lore.alepha.app) sur l'hôte OVH
  (projet `minpricing`, app `stepp`).

## Installer et lancer

Prérequis : [Bun](https://bun.sh) ≥ 1.3 (ou Node ≥ 26) et Git. Docker
seulement pour utiliser Postgres en local.

```bash
git clone https://github.com/AdamVignolles/stepp.git
cd stepp
bun install
bun run dev
```

Le site s'ouvre sur http://localhost:5173. Au premier lancement, `.env` est
créé depuis `.env.example`, la base SQLite locale est créée et le catalogue de
démo est chargé automatiquement.

### Catalogue de démo

`seed/seed-sources.csv` : **198 modèles réels** de 31 marques (Nike, adidas,
Hoka, Asics, New Balance, Salomon, Dr. Martens, Paraboot, Birkenstock…), en
8 catégories (Sneakers, Running, Trail, Randonnée, Basketball, Ville, Boots,
Sandales). Nom, catégorie et prix public ont été relevés le 4 décembre 2026
sur les sites des marques ou de revendeurs français (Foot Locker, i-Run,
Courir, Sportsshoes…) ; la colonne `source_url` donne la page de chaque prix.
Les descriptions sont rédigées par nous. Les photos (178 sur 198) sont
affichées depuis les serveurs d'images des marques et revendeurs (Foot Locker,
Dr. Martens, Sportsshoes, Veja…, vérifiées dans un navigateur), sans copie dans le dépôt : elles restent
leur propriété, utilisées ici pour une démo scolaire. Si une photo ne répond
plus, le site affiche l'illustration de la catégorie (`public/demo/`) ; 20
modèles n'ont pas de photo utilisable. Une base déjà remplie reçoit les photos au démarrage
(seules les illustrations d'origine sont remplacées, jamais une image choisie
dans l'admin). La CSP autorise donc les images `https:`. Le stock est fictif et varie par pointure (`42:0` = épuisée) : La
Sportiva Ultra Raptor 3 est épuisée et Merrell Moab 3 Gore-Tex en stock
faible, pour la démo.

Une base qui n'a pas encore ce catalogue le reçoit au démarrage ; les
produits des marques fictives du premier jeu de test sont alors retirés
(archivés s'ils ont déjà été commandés).

### Avec PostgreSQL (comme en démo)

```bash
bun run db:up
```

Cela démarre Postgres 16 dans Docker (utilisateur, mot de passe et base :
`stepp`). Puis, dans `.env` :

```
DATABASE_URL=postgres://stepp:stepp@localhost:5432/stepp
```

et `bun run dev`. Le catalogue est chargé tout seul si la base est vide.

### Recharger le catalogue de démo

```bash
bun run seed
```

Met à jour les produits du CSV (par slug) sans créer de doublons, dans la base
qu'utilise `bun run dev`. Attention : le stock de démo du CSV remplace le
stock courant des pointures concernées.

### Compte administrateur

Identifiant **`admin`**, mot de passe **`admin`**, en local comme en ligne.
Le compte est créé au démarrage s'il n'existe pas
(`src/api/services/AdminAccountService.ts`) ; le lien « Admin » apparaît
dans l'en-tête et l'administration est sous `/admin`.

⚠️ C'est un choix de démo : sur le site public, n'importe qui peut essayer
admin / admin. Les données sont fictives ; changez le mot de passe depuis le
compte si le site sert à autre chose. Les clients, eux, gardent la règle des
8 caractères minimum, et le rôle n'est jamais attribué par l'inscription.

## Commandes

| Commande                           | Rôle                                                         |
| ---------------------------------- | ------------------------------------------------------------ |
| `bun run dev`                      | serveur de développement (rechargement à chaud)              |
| `bun run seed`                     | (re)charger le catalogue de démo depuis le CSV               |
| `bun run test`                     | tests serveur (Vitest, SQLite en mémoire)                    |
| `bun run verify`                   | tout ce que la CI vérifie : lint, conventions, types, tests… |
| `bun run db:up`                    | démarrer Postgres en local                                   |
| `bunx alepha db migrations create` | figer le schéma en migration avant un déploiement            |

Les mêmes tests sur Postgres (base `stepp` de `bun run db:up`) :

```bash
DATABASE_TEST_DIALECT=postgres POSTGRES_TEST_URL=postgres://stepp:stepp@localhost:5432/stepp bun run test
```

## Tests

46 tests serveur, verts sur SQLite et sur Postgres :

| Fichier                    | Ce qui est vérifié                                                                |
| -------------------------- | --------------------------------------------------------------------------------- |
| `test/catalogue.spec.ts`   | produits actifs seulement, recherche, filtres, pagination, prix minimum, seed CSV |
| `test/cart-orders.spec.ts` | panier par client, stock, transaction de commande, dernière paire, accès à autrui |
| `test/admin.spec.ts`       | 401/403, validation, produits et pointures, archivage, statuts, comptes           |
| `test/accounts.spec.ts`    | inscription, rôle imposé par le serveur, connexion, compte désactivé              |
| `test/priceTag.spec.ts`    | affichage et saisie des prix en euros                                             |

Le détail critère par critère est dans [`docs/recette.md`](docs/recette.md).

## Organisation du code

```
src/api/entities/     les 9 tables de la boutique (+ comptes Alepha)
src/api/services/     logique métier : catalogue, panier, commandes, admin, seed
src/api/controllers/  routes /api/* (produits, panier, commandes, admin)
src/api/schemas/      schémas des requêtes et réponses
src/web/pages/        pages de la boutique
src/web/admin/        administration : coquille claire, tableau de bord et pages
src/web/components/   composants partagés (PriceTag, ProductCard, …)
src/main.css          style repris de Promontres
seed/                 relevé des produits de démo et script de seed
migrations/           migrations Postgres et SQLite
test/                 tests serveur
```

Conventions de travail : voir [`CLAUDE.md`](CLAUDE.md).

## Déploiement

```bash
bunx alepha deploy
```

Déploie sur Lore (hôte `ovh-adam`). Variables de production, jamais dans
Git : `SIGIL_KEY` (télémétrie Lore) dans `.env.production`.
`APP_SECRET` et `DATABASE_URL` sont fournis par l'hôte.
