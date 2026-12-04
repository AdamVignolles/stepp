# Données de démonstration

`seed-sources.csv` est le relevé qui alimente la base de démo (`bun run seed`).

Toutes les lignes actuelles sont **fictives** (marques et modèles inventés,
prix de démonstration), comme l'annexe du cahier des charges. Pour ajouter un
modèle relevé sur un site réel :

- remplir `source_url` avec l'URL consultée et `checked_at` avec la date ;
- relever seulement des faits (marque, modèle, catégorie, pointures, prix
  observé), pas les descriptions commerciales ni les photos du revendeur ;
- garder une image locale autorisée dans `public/demo/` ou un placeholder ;
- `demo_stock` est un stock fictif par pointure, choisi par l'équipe : il ne
  doit pas être déduit de la disponibilité du revendeur.

Colonnes : `brand, product_name, category, price_eur, sizes (séparées par ;),
demo_stock, image_url, source_url, checked_at`.

Le seed est idempotent : relancé, il met à jour les produits existants (par
slug) sans créer de doublons.
