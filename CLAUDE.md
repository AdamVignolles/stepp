# stepp — conventions du projet

Lire aussi `AGENTS.md` (conventions Alepha générées par `alepha init`) et
`docs/cahier-des-charges-v1.pdf`.

## Règles métier non négociables

- Le serveur décide : prix, total, rôle et stock sont recalculés ou vérifiés
  dans l'API. Ne jamais faire confiance à une valeur envoyée par React.
- Toute route sensible porte `$secure(...)` ; masquer un bouton ne suffit pas.
- Un client ne lit et ne modifie que son panier et ses commandes.
- Créer une commande et décrémenter le stock : une seule transaction
  (`$transactional()`), 409 si le stock ne suffit plus.
- Un produit déjà commandé est archivé (`status: "archived"`), jamais supprimé.
- Les lignes de commande copient nom, SKU, pointure et prix.

## Choix techniques

- Montants en **centimes entiers** (`...Cents`), affichés en euros par
  `PriceTag`. Jamais de nombre à virgule pour de l'argent.
- Comptes : ceux d'Alepha (`alepha/api/users`, table `users`). Rôle `admin`
  pour l'administrateur, rôle `user` pour un client ; `enabled` sert au
  statut actif/désactivé. Pas de second système de mots de passe.
- Statuts produit : `draft`, `active`, `archived`. Statuts commande :
  `pending`, `confirmed`, `preparing`, `shipped`, `cancelled`.
- Alepha est figé en 0.41 jusqu'au rendu.

## Git

- `main` doit toujours démarrer. Une branche par tâche
  (`feat/catalogue-filtres`, `fix/panier-quantite`), une PR relue par l'autre,
  fusion en squash. La CI lance `bun run verify`.
- `.env` n'est jamais commité ; `.env.example` liste les variables.

## Style

Langage visuel de Promontres (`src/main.css`) : blanc, noir d'encre, filets
`--line`, photos sur `--shade`, coins carrés, pas de couleur d'accent. Le vert
(`--drop`) est réservé à « en stock » / « commande confirmée », l'orangé
(`--warn`) au stock faible ou épuisé. Utiliser les classes `.btn`,
`.btn-quiet`, `.field`, `.chip`, `.tab`, `.eyebrow`, `.price`, `.card`.
