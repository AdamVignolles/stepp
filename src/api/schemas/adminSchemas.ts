import { type Infer, z } from "alepha";

import { orderStatusSchema } from "../entities/orders.ts";
import { productStatusSchema } from "../entities/products.ts";
import { orderLineSchema } from "./orderSchemas.ts";
import { refSchema } from "./productSchemas.ts";

/* ---------- Produits ---------- */

export const adminProductListQuerySchema = z.object({
  q: z.text().optional(),
  status: productStatusSchema.optional(),
});

export const adminProductRowSchema = z.object({
  id: z.uuid(),
  slug: z.text(),
  name: z.text(),
  brand: refSchema,
  category: refSchema,
  basePriceCents: z.integer(),
  status: productStatusSchema,
  image: z.text().optional(),
  variantCount: z.integer(),
  totalStock: z.integer(),
  lowStock: z.boolean(),
  updatedAt: z.datetime(),
});

export const adminProductListSchema = z.object({
  items: z.array(adminProductRowSchema),
});

export const adminVariantSchema = z.object({
  id: z.uuid(),
  sku: z.text(),
  size: z.number(),
  stock: z.integer(),
  priceOverrideCents: z.integer().optional(),
  ordered: z.boolean(),
});

export const adminProductDetailSchema = z.object({
  id: z.uuid(),
  slug: z.text(),
  name: z.text(),
  description: z.text(),
  brandId: z.uuid(),
  categoryId: z.uuid(),
  basePriceCents: z.integer(),
  status: productStatusSchema,
  imageUrl: z.text().optional(),
  ordered: z.boolean(),
  variants: z.array(adminVariantSchema),
});

export const adminProductBodySchema = z.object({
  name: z.shortText({ minLength: 2, maxLength: 180 }),
  brandId: z.uuid(),
  categoryId: z.uuid(),
  description: z.text({ size: "rich" }).optional(),
  basePriceCents: z.integer().min(0).max(10_000_000),
  status: productStatusSchema,
  imageUrl: z.text().optional(),
});

export const adminProductPatchSchema = adminProductBodySchema.partial();

export const adminVariantBodySchema = z.object({
  size: z.number().min(15).max(55),
  stock: z.integer().min(0).max(100_000),
  sku: z.shortText({ maxLength: 80 }).optional(),
  priceOverrideCents: z.integer().min(0).max(10_000_000).optional(),
});

export const adminVariantPatchSchema = z.object({
  stock: z.integer().min(0).max(100_000).optional(),
  sku: z.shortText({ minLength: 1, maxLength: 80 }).optional(),
  /** `null` retire le prix spécifique : la pointure reprend le prix du modèle. */
  priceOverrideCents: z.integer().min(0).max(10_000_000).nullable().optional(),
});

export const adminRefsSchema = z.object({
  brands: z.array(refSchema),
  categories: z.array(refSchema),
});

/* ---------- Commandes ---------- */

export const adminOrderListQuerySchema = z.object({
  status: orderStatusSchema.optional(),
});

export const adminOrderSchema = z.object({
  id: z.uuid(),
  status: orderStatusSchema,
  totalCents: z.integer(),
  itemCount: z.integer(),
  createdAt: z.datetime(),
  customer: z.object({
    id: z.uuid(),
    email: z.text().optional(),
    name: z.text(),
  }),
  items: z.array(orderLineSchema),
  /** Statuts vers lesquels la commande peut encore passer. */
  next: z.array(orderStatusSchema),
});

export const adminOrderListSchema = z.object({
  items: z.array(adminOrderSchema),
});

export const adminOrderStatusBodySchema = z.object({
  status: orderStatusSchema,
});

/* ---------- Comptes ---------- */

export const adminAccountSchema = z.object({
  id: z.uuid(),
  email: z.text().optional(),
  name: z.text(),
  roles: z.array(z.text()),
  enabled: z.boolean(),
  createdAt: z.datetime(),
  orderCount: z.integer(),
  isSelf: z.boolean(),
});

export const adminAccountListSchema = z.object({
  items: z.array(adminAccountSchema),
});

export const adminAccountPatchSchema = z.object({ enabled: z.boolean() });

/* ---------- Tableau de bord ---------- */

export const adminStatsSchema = z.object({
  activeProducts: z.integer(),
  draftProducts: z.integer(),
  lowStockVariants: z.integer(),
  ordersToHandle: z.integer(),
  ordersTotal: z.integer(),
  revenueCents: z.integer(),
  customers: z.integer(),
  disabledCustomers: z.integer(),
});

export const adminLowStockSchema = z.object({
  productId: z.uuid(),
  productName: z.text(),
  brandName: z.text(),
  size: z.number(),
  stock: z.integer(),
});

export const adminDayPointSchema = z.object({
  /** AAAA-MM-JJ (UTC). */
  day: z.text(),
  orders: z.integer(),
  revenueCents: z.integer(),
});

export const adminDashboardSchema = z.object({
  stats: adminStatsSchema,
  /** Les 14 derniers jours, du plus ancien à aujourd'hui. */
  days: z.array(adminDayPointSchema),
  recentOrders: z.array(adminOrderSchema),
  lowStock: z.array(adminLowStockSchema),
});

export type AdminDashboard = Infer<typeof adminDashboardSchema>;
export type AdminProductRow = Infer<typeof adminProductRowSchema>;
export type AdminProductList = Infer<typeof adminProductListSchema>;
export type AdminProductDetail = Infer<typeof adminProductDetailSchema>;
export type AdminProductBody = Infer<typeof adminProductBodySchema>;
export type AdminProductPatch = Infer<typeof adminProductPatchSchema>;
export type AdminVariant = Infer<typeof adminVariantSchema>;
export type AdminVariantBody = Infer<typeof adminVariantBodySchema>;
export type AdminVariantPatch = Infer<typeof adminVariantPatchSchema>;
export type AdminRefs = Infer<typeof adminRefsSchema>;
export type AdminOrder = Infer<typeof adminOrderSchema>;
export type AdminOrderList = Infer<typeof adminOrderListSchema>;
export type AdminAccount = Infer<typeof adminAccountSchema>;
export type AdminAccountList = Infer<typeof adminAccountListSchema>;
export type AdminStats = Infer<typeof adminStatsSchema>;
