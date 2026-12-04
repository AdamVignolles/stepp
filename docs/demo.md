# Déroulé de la démo (≈ 10 minutes)

À répéter au moins une fois en entier avant le 11 février.

## Avant de commencer

- `bun run db:up`, `DATABASE_URL` Postgres dans `.env`, `bun run dev`.
- `bun run seed` pour repartir du stock de démo.
- Deux fenêtres : une normale (client), une privée (admin), déjà connectée
  avec `admin` / `admin`.
- Un téléphone sur le même réseau, ou le site en ligne ouvert dessus.

## Parcours client

1. **Catalogue** (`/catalogue`) : chercher « trail », filtrer Marque =
   Hoka, pointure 42, prix max 170 €. Montrer l'état vide
   (« zzz »), puis « Effacer les filtres ». Trier par prix croissant.
2. **Fiche produit** : ouvrir La Sportiva Ultra Raptor 3, toutes pointures
   épuisées ; puis Merrell Moab 3 Gore-Tex : choisir une pointure, « Plus que
   2 paires » s'affiche.
3. **Compte** : « Ajouter au panier » sans être connecté renvoie vers la
   connexion ; créer un compte client et revenir sur la fiche.
4. **Panier** : ajouter deux pointures, passer une ligne à 2, retirer
   l'autre. Le total suit.
5. **Commande** : « Valider la commande » → confirmation (statut Confirmée,
   numéro, lignes, suivi en trois étapes). Ouvrir « Mon compte » : vue
   d'ensemble (chiffres, dernières commandes, panier), puis Profil (changer
   prénom et nom), Commandes (filtre par statut), Sécurité (mot de passe,
   sessions ouvertes) et « Se déconnecter ».
6. **Sécurité** (dire plutôt que montrer, ou montrer dans l'onglet réseau) :
   l'URL d'une commande d'un autre compte répond « Commande introuvable » ;
   `/api/admin/products` répond 403 pour ce client.

## Parcours administrateur

7. **Tableau de bord** (`/admin`) : chiffres clés, ventes des 14 derniers
   jours, dernières commandes ; « Stocks faibles » liste entre autres Moab 3
   Gore-Tex, dont la pointure commandée vient de baisser.
8. **Produits** : « Nouveau produit » (brouillon), enregistrer, ajouter les
   pointures 42 et 42,5, passer en ligne, « Voir sur la boutique ». Puis
   archiver Moab 3 Gore-Tex, déjà commandée : elle sort du catalogue mais la
   commande du client reste lisible.
9. **Commandes** : passer la commande du client en préparation puis
   expédiée ; montrer qu'« Annuler » n'est plus proposé.
   **Utilisateurs** : désactiver le client, montrer qu'il ne peut plus se
   connecter, le réactiver. L'admin n'a pas de bouton pour lui-même.

## Mobile

10. Sur le téléphone : accueil, catalogue (bouton « Filtres »), fiche,
    panier, « Commandes » dans la seconde ligne de navigation.

## Si quelque chose casse

- Catalogue vide : `bun run seed`.
- Plus de stock pour la démo : `bun run seed` remet le stock du CSV.
- Compte admin absent : redémarrer `bun run dev`, il est recréé au
  démarrage (`admin` / `admin`).
