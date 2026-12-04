import { type Infer, z } from "alepha";
import { users } from "alepha/api/users";
import { $entity, db } from "alepha/orm";

/** Un panier par utilisateur connecté (version simple du cahier des charges). */
export const carts = $entity({
  name: "carts",
  schema: z.object({
    id: db.primaryKey(z.uuid()),
    userId: db.ref(z.uuid(), () => users.cols.id, { onDelete: "cascade" }),
    updatedAt: db.updatedAt(),
  }),
  indexes: [{ column: "userId", unique: true }],
});

export type Cart = Infer<typeof carts.schema>;
