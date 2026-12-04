import { type Infer, z } from "alepha";
import { $entity, db, sql } from "alepha/orm";

import { products } from "./products.ts";

/**
 * Une pointure d'un modèle, avec son SKU et son propre stock.
 * `size` accepte les demi-pointures (42.5).
 */
export const productVariants = $entity({
  name: "product_variants",
  schema: z.object({
    id: db.primaryKey(z.uuid()),
    productId: db.ref(z.uuid(), () => products.cols.id, {
      onDelete: "cascade",
    }),
    sku: z.shortText({ maxLength: 80 }),
    size: z.number(),
    priceOverrideCents: z.integer().optional(),
    stock: db.default(z.integer(), 0),
  }),
  indexes: [
    { column: "sku", unique: true },
    { columns: ["productId", "size"], unique: true },
    "size",
  ],
  constraints: [
    { columns: ["stock"], check: sql`stock >= 0` },
    {
      columns: ["priceOverrideCents"],
      check: sql`price_override_cents IS NULL OR price_override_cents >= 0`,
    },
  ],
});

export type ProductVariant = Infer<typeof productVariants.schema>;
