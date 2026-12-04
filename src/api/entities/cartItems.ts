import { type Infer, z } from "alepha";
import { $entity, db, sql } from "alepha/orm";

import { carts } from "./carts.ts";
import { productVariants } from "./productVariants.ts";

export const cartItems = $entity({
  name: "cart_items",
  schema: z.object({
    id: db.primaryKey(z.uuid()),
    cartId: db.ref(z.uuid(), () => carts.cols.id, { onDelete: "cascade" }),
    variantId: db.ref(z.uuid(), () => productVariants.cols.id, {
      onDelete: "cascade",
    }),
    quantity: z.integer(),
  }),
  indexes: [{ columns: ["cartId", "variantId"], unique: true }],
  constraints: [{ columns: ["quantity"], check: sql`quantity > 0` }],
});

export type CartItem = Infer<typeof cartItems.schema>;
