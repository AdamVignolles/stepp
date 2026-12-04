# Déroulé de la démo (≈ 10 minutes)

À répéter au moins une fois en entier avant le 11 février.

## Avant de commencer

- `bun run db:up`, `DATABASE_URL` Postgres dans `.env`, `bun run dev`.
- `bun run seed` pour repartir du stock de démo.
- Deux fenêtres : une normale (client), une privée (admin), déjà connectée
  avec le compte `ADMIN_EMAIL`.
- Un téléphone sur le même réseau, ou le site en ligne ouvert dessus.

## Parcours client

1. **Catalogue** (`/catalogue`) : chercher « trail », filtrer Marque =
   Atelier Nord, pointure 42, prix max 150 €. Montrer l'état vide
   (« zzz »), puis « Effacer les filtres ». Trier par prix croissant.
2. **Fiche produit** : ouvrir Approche Sentier, toutes pointures épuisées ;
   puis Crête GTX : choisir une pointure, « Plus que 2 paires » s'affiche.
3. **Compte** : « Ajouter au panier » sans être connecté renvoie vers la
   connexion ; créer un compte client et revenir sur la fiche.
4. **Panier** : ajouter deux pointures, passer une ligne à 2, retirer
   l'autre. Le total suit.
5. **Commande** : « Valider la commande » → confirmation (statut Confirmée,
   numéro, lignes). Ouvrir « Commandes » : elle est dans l'historique.
6. **Sécurité** (dire plutôt que montrer, ou montrer dans l'onglet réseau) :
   l'URL d'une commande d'un autre compte répond « Commande introuvable » ;
   `/api/admin/products` répond 403 pour ce client.

## Parcours administrateur

7. **Tableau de bord** (`/admin`) : carte « Boutique » ; le stock de Crête
   GTX a baissé du nombre de paires commandées.
8. **Produits** : « Nouveau produit » (brouillon), enregistrer, ajouter les
   pointures 42 et 42,5, passer en ligne, « Voir sur la boutique ». Puis
   archiver Crête GTX, déjà commandée : elle sort du catalogue mais la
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
- Compte admin sans lien « Admin » : vérifier `ADMIN_EMAIL` dans `.env`,
  se déconnecter puis se reconnecter.
