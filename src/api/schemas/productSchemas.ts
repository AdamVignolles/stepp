import { type Infer, z } from "alepha";

import { productStatusSchema } from "../entities/products.ts";

export const refSchema = z.object({
  id: z.uuid(),
  name: z.text(),
  slug: z.text(),
});

export const productImageSchema = z.object({
  url: z.text({ size: "rich" }),
  alt: z.text(),
});

export const productVariantSchema = z.object({
  id: z.uuid(),
  sku: z.text(),
  size: z.number(),
  priceCents: z.integer(),
  stock: z.integer(),
});

/** Carte produit du catalogue : image principale, nom, marque, prix "à partir de". */
export const productCardSchema = z.object({
  id: z.uuid(),
  slug: z.text(),
  name: z.text(),
  brand: refSchema,
  category: refSchema,
  priceCents: z.integer(),
  image: productImageSchema.optional(),
  sizes: z.array(z.number()),
  inStock: z.boolean(),
});

export const productDetailSchema = productCardSchema.extend({
  description: z.text({ size: "rich" }),
  status: productStatusSchema,
  images: z.array(productImageSchema),
  variants: z.array(productVariantSchema),
});

export const productListQuerySchema = z.object({
  q: z.text().optional(),
  brand: z.text().optional(),
  category: z.text().optional(),
  size: z.number().optional(),
  minPrice: z.integer().optional(),
  maxPrice: z.integer().optional(),
  sort: z.enum(["new", "price", "-price", "name"]).optional(),
  page: z.integer().min(0).optional(),
  limit: z.integer().min(1).max(48).optional(),
});

export const productListSchema = z.object({
  items: z.array(productCardSchema),
  page: z.integer(),
  limit: z.integer(),
  total: z.integer(),
  totalPages: z.integer(),
});

export type ProductCard = Infer<typeof productCardSchema>;
export type ProductDetail = Infer<typeof productDetailSchema>;
export type ProductListQuery = Infer<typeof productListQuerySchema>;
export type ProductList = Infer<typeof productListSchema>;

/** Valeurs proposées par les filtres du catalogue, tirées des produits actifs. */
export const catalogueFiltersSchema = z.object({
  brands: z.array(z.object({ slug: z.text(), name: z.text() })),
  categories: z.array(z.object({ slug: z.text(), name: z.text() })),
  sizes: z.array(z.number()),
  minPriceCents: z.integer(),
  maxPriceCents: z.integer(),
});

export type CatalogueFilters = Infer<typeof catalogueFiltersSchema>;
