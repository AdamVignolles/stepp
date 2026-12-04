import { type Infer, z } from "alepha";
import { $entity, db } from "alepha/orm";

/** Marques de chaussures (cahier des charges §5 : brands). */
export const brands = $entity({
  name: "brands",
  schema: z.object({
    id: db.primaryKey(z.uuid()),
    name: z.shortText({ maxLength: 100 }),
    slug: z.shortText({ maxLength: 120 }),
  }),
  indexes: [
    { column: "name", unique: true },
    { column: "slug", unique: true },
  ],
});

export type Brand = Infer<typeof brands.schema>;
