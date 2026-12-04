import type { OrderStatus } from "../../api/entities/orders.ts";
import type { ProductStatus } from "../../api/entities/products.ts";

export const productStatusLabels: Record<ProductStatus, string> = {
  draft: "Brouillon",
  active: "En ligne",
  archived: "Archivé",
};

export const orderStatusLabels: Record<OrderStatus, string> = {
  pending: "En attente",
  confirmed: "Confirmée",
  preparing: "En préparation",
  shipped: "Expédiée",
  cancelled: "Annulée",
};

/** Libellé du bouton qui fait passer une commande vers ce statut. */
export const orderActionLabels: Record<OrderStatus, string> = {
  pending: "Remettre en attente",
  confirmed: "Confirmer",
  preparing: "Passer en préparation",
  shipped: "Marquer expédiée",
  cancelled: "Annuler",
};

export const errorText = (error: unknown): string =>
  error instanceof Error ? error.message : "Une erreur est survenue";
