import { type Infer, z } from "alepha";
import { $entity, db, sql } from "alepha/orm";

import { orders } from "./orders.ts";
import { productVariants } from "./productVariants.ts";

/**
 * Ligne figée : nom, SKU, pointure et prix sont copiés au moment de la
 * commande, pour que l'historique ne dépende pas du produit actuel.
 */
export const orderItems = $entity({
  name: "order_items",
  schema: z.object({
    id: db.primaryKey(z.uuid()),
    orderId: db.ref(z.uuid(), () => orders.cols.id, { onDelete: "cascade" }),
    variantId: db.ref(z.uuid().optional(), () => productVariants.cols.id, {
      onDelete: "set null",
    }),
    productName: z.shortText({ maxLength: 180 }),
    sku: z.shortText({ maxLength: 80 }),
    size: z.number(),
    unitPriceCents: z.integer(),
    quantity: z.integer(),
    lineTotalCents: z.integer(),
  }),
  indexes: ["orderId"],
  constraints: [
    { columns: ["unitPriceCents"], check: sql`unit_price_cents >= 0` },
    { columns: ["quantity"], check: sql`quantity > 0` },
    { columns: ["lineTotalCents"], check: sql`line_total_cents >= 0` },
  ],
});

export type OrderItem = Infer<typeof orderItems.schema>;
