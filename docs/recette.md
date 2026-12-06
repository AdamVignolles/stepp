# Recette du MVP

Chaque critère du cahier des charges (§11), avec ce qui le prouve. « Test »
renvoie à un test serveur automatique (`bun run test`) ; « Démo » à une étape
de [`demo.md`](demo.md), à vérifier à la main avant le rendu.

Dernier passage : 4 décembre 2026, 45 tests verts sur SQLite et Postgres.

## Critères de validation (§11)

| #   | Critère                                                                                                       | Preuve                                                                                                                                                                                                  |
| --- | ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Un visiteur consulte le catalogue, cherche un produit et filtre par marque, catégorie, prix et pointure.      | Test : `catalogue.spec` « cherche par nom de produit ou de marque », « filtre par catégorie, prix et pointure en stock », « pagine les résultats ». Démo : étape 1.                                     |
| 2   | Une fiche affiche les variantes et le stock disponible.                                                       | Démo : étape 2 (pointures épuisées grisées, « Plus que N en stock »). API : `GET /api/products/:id` renvoie `variants[].stock`.                                                                         |
| 3   | Un client crée un compte, se connecte et se déconnecte.                                                       | Test : `accounts.spec` « se connecte avec le bon mot de passe et refuse le mauvais ». Démo : étape 3 (déconnexion depuis « Mon compte »).                                                               |
| 4   | Un client ajoute une pointure au panier, modifie la quantité et retire une ligne.                             | Test : `cart-orders.spec` « cumule la même pointure… », « modifie la quantité puis retire une ligne ». Démo : étape 4.                                                                                  |
| 5   | Une commande fictive est créée et apparaît dans l'historique.                                                 | Test : `cart-orders.spec` « crée la commande, décrémente le stock et vide le panier ». Démo : étape 5.                                                                                                  |
| 6   | Le stock est vérifié et mis à jour côté serveur lors de la commande.                                          | Test : « refuse une quantité au-delà du stock (409) », « deux clients sur la dernière paire : un seul passe, le stock reste à 0 ».                                                                      |
| 7   | Un client ne voit pas les commandes d'un autre en changeant l'identifiant dans l'URL.                         | Test : « un client ne lit pas la commande d'un autre ; l'admin si » (404). Démo : étape 6.                                                                                                              |
| 8   | Un non-administrateur n'accède pas aux opérations d'administration via l'API.                                 | Test : `admin.spec` « refuse un visiteur (401) et un client connecté (403) ». Démo : étape 6.                                                                                                           |
| 9   | Un administrateur crée, modifie, archive un produit, modifie le stock et met à jour le statut d'une commande. | Test : `admin.spec` « crée un brouillon, ajoute des pointures puis le publie », « ajuste le stock… », « archive un produit déjà commandé… », « suit les transitions autorisées… ». Démo : étapes 7 à 9. |
| 10  | Les pages principales restent utilisables sur mobile.                                                         | Contrôle automatique à 390 px (iPhone 13) : aucune page ne déborde ; navigation sur deux lignes, tableaux admin défilants. **À refaire sur un vrai téléphone** : étape 10.                              |
| 11  | Le projet se lance depuis le README avec un jeu de données de test.                                           | README « Installer et lancer » : `bun install`, `bun run dev`, catalogue de 198 modèles réels chargé tout seul.                                                                                         |

## Règles de validation et sécurité (§8)

| Règle                                                  | Où c'est tenu                                                                                                                                                  |
| ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Valider côté serveur nom, prix, pointure, stock.       | Schémas de `src/api/schemas/adminSchemas.ts` ; test « valide les champs côté serveur (§8) ». Contraintes CHECK en base (`stock >= 0`, prix `>= 0`).            |
| Ne jamais croire le prix, le total ou le rôle envoyés. | `CartService` / `OrderService` relisent les prix en base ; test « refuse un prix envoyé par le client ».                                                       |
| Rôle admin attribué par le serveur seulement.          | Compte `admin` créé par `AdminAccountService` (mot de passe `admin`, choix de démo) ; test « un client inscrit reçoit le rôle user, même s'il demande admin ». |
| Un client ne touche qu'à son panier et ses commandes.  | Requêtes filtrées par `userId` ; tests « …la ligne d'un autre », « …la commande d'un autre ».                                                                  |
| Mots de passe jamais en clair.                         | Comptes Alepha (`alepha/api/users`) : mots de passe hachés.                                                                                                    |
| Opérations admin protégées côté API.                   | `$secure({ roles: ["admin"] })` sur toutes les actions de `AdminController`.                                                                                   |
| Commande et stock dans une transaction.                | `OrderService.createFromCart` (`transactional`, décrément conditionnel).                                                                                       |
| Produit déjà commandé archivé, pas supprimé.           | `AdminService.removeProduct` ; test « archive un produit déjà commandé… ».                                                                                     |
| Pas de données bancaires.                              | Aucun champ de paiement ; mention « commande simulée » sur le panier et la confirmation.                                                                       |
| Secrets hors de Git.                                   | `.env` et `.env.production` ignorés ; `.env.example` liste les variables.                                                                                      |

## Décisions prises (§12)

- Base : PostgreSQL 16 (SQLite accepté en local et sur l'hôte Lore).
- Panier réservé aux clients connectés.
- Stock décrémenté à la création de la commande.
- Statut initial `confirmed` ; transitions `confirmed → preparing → shipped`,
  `cancelled` possible tant que la commande n'est pas expédiée ; l'annulation
  remet le stock.
- Photos : celles des marques et revendeurs, affichées depuis leurs serveurs ;
  illustration SVG de la catégorie (`public/demo/`) si une photo manque.
- Branches `feat/…` / `fix/…`, revue par l'autre, fusion en squash (`CLAUDE.md`).
