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

export const updateCartItemBodySchema = z.object({
  quantity: z.integer().min(1).max(10),
});

/** Une ligne du panier, avec le prix recalculé par le serveur. */
export const cartLineSchema = z.object({
  id: z.uuid(),
  variantId: z.uuid(),
  productSlug: z.text(),
  productName: z.text(),
  brandName: z.text(),
  image: z.text({ size: "rich" }).optional(),
  size: z.number(),
  sku: z.text(),
  unitPriceCents: z.integer(),
  quantity: z.integer(),
  lineTotalCents: z.integer(),
  stock: z.integer(),
  /** Faux si le produit a été archivé ou si le stock ne couvre plus la quantité. */
  available: z.boolean(),
});

export const cartSchema = z.object({
  items: z.array(cartLineSchema),
  itemCount: z.integer(),
  totalCents: z.integer(),
  canCheckout: z.boolean(),
});

export type UpdateCartItemBody = Infer<typeof updateCartItemBodySchema>;
export type CartLine = Infer<typeof cartLineSchema>;
export type CartView = Infer<typeof cartSchema>;
