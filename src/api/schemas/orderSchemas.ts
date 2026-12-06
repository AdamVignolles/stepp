import { type Infer, z } from "alepha";

import { orderStatusSchema } from "../entities/orders.ts";

export const orderLineSchema = z.object({
  id: z.uuid(),
  productName: z.text(),
  sku: z.text(),
  size: z.number(),
  unitPriceCents: z.integer(),
  quantity: z.integer(),
  lineTotalCents: z.integer(),
  /** Pour l'affichage : photo actuelle et lien du produit s'il est en ligne. */
  image: z.text({ size: "rich" }).optional(),
  productSlug: z.text().optional(),
});

export const orderSchema = z.object({
  id: z.uuid(),
  status: orderStatusSchema,
  totalCents: z.integer(),
  itemCount: z.integer(),
  createdAt: z.datetime(),
  items: z.array(orderLineSchema),
});

export const orderListSchema = z.object({
  items: z.array(orderSchema),
});

export type OrderView = Infer<typeof orderSchema>;
export type OrderList = Infer<typeof orderListSchema>;
