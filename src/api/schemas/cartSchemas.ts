import { type Infer, z } from "alepha";

/**
 * Contrat de POST /api/cart/items, figé en J1 pour que la fiche produit (A)
 * puisse brancher son bouton avant que l'API panier (B, J2) soit écrite.
 *
 * Le client n'envoie que la variante (la pointure) et la quantité : jamais de
 * prix. Le serveur vérifie le stock et recalcule tout.
 */
export const addCartItemBodySchema = z.object({
  variantId: z.uuid(),
  quantity: z.integer().min(1).max(10),
});

export type AddCartItemBody = Infer<typeof addCartItemBodySchema>;
