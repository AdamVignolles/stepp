import { type Infer, z } from "alepha";
import { $entity, db } from "alepha/orm";

import { products } from "./products.ts";

export const productImages = $entity({
  name: "product_images",
  schema: z.object({
    id: db.primaryKey(z.uuid()),
    productId: db.ref(z.uuid(), () => products.cols.id, {
      onDelete: "cascade",
    }),
    imageUrl: z.text({ size: "rich" }),
    altText: db.default(z.shortText({ maxLength: 200 }), ""),
    position: db.default(z.integer(), 0),
  }),
  indexes: ["productId"],
});

export type ProductImage = Infer<typeof productImages.schema>;
