import { type Infer, z } from "alepha";
import { $entity, db } from "alepha/orm";

/** Catégories (Running, Lifestyle, Trail…). */
export const categories = $entity({
  name: "categories",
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

export type Category = Infer<typeof categories.schema>;
