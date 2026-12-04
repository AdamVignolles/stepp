import { type Infer, z } from "alepha";
import { $entity, db, sql } from "alepha/orm";

import { brands } from "./brands.ts";
import { categories } from "./categories.ts";

export const productStatusSchema = z.enum(["draft", "active", "archived"]);

/**
 * Un produit est un modèle de chaussure, pas une paire : les pointures et
 * les stocks vivent dans productVariants.
 *
 * Les montants sont en centimes entiers (decision du plan) : pas d'arrondi
 * flottant, et le même comportement sous PostgreSQL et SQLite.
 */
export const products = $entity({
  name: "products",
  schema: z.object({
    id: db.primaryKey(z.uuid()),
    brandId: db.ref(z.uuid(), () => brands.cols.id, { onDelete: "restrict" }),
    categoryId: db.ref(z.uuid(), () => categories.cols.id, {
      onDelete: "restrict",
    }),
    name: z.shortText({ maxLength: 180 }),
    slug: z.shortText({ maxLength: 200 }),
    description: db.default(z.text({ size: "rich" }), ""),
    basePriceCents: z.integer(),
    status: db.default(productStatusSchema, "draft"),
    createdAt: db.createdAt(),
    updatedAt: db.updatedAt(),
  }),
  indexes: [
    { column: "slug", unique: true },
    "status",
    "brandId",
    "categoryId",
  ],
  constraints: [
    { columns: ["basePriceCents"], check: sql`base_price_cents >= 0` },
  ],
});

export type Product = Infer<typeof products.schema>;
export type ProductStatus = Infer<typeof productStatusSchema>;
