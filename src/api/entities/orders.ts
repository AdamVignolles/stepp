import { type Infer, z } from "alepha";
import { users } from "alepha/api/users";
import { $entity, db, sql } from "alepha/orm";

export const orderStatusSchema = z.enum([
  "pending",
  "confirmed",
  "preparing",
  "shipped",
  "cancelled",
]);

/** Commande simulée : aucun paiement, aucune expédition réelle. */
export const orders = $entity({
  name: "orders",
  schema: z.object({
    id: db.primaryKey(z.uuid()),
    userId: db.ref(z.uuid(), () => users.cols.id, { onDelete: "restrict" }),
    status: db.default(orderStatusSchema, "confirmed"),
    totalCents: z.integer(),
    createdAt: db.createdAt(),
  }),
  indexes: [{ columns: ["userId", "createdAt"] }],
  constraints: [{ columns: ["totalCents"], check: sql`total_cents >= 0` }],
});

export type Order = Infer<typeof orders.schema>;
export type OrderStatus = Infer<typeof orderStatusSchema>;
