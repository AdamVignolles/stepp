import { $relations } from "alepha/orm";

import { brands } from "./brands.ts";
import { cartItems } from "./cartItems.ts";
import { carts } from "./carts.ts";
import { categories } from "./categories.ts";
import { orderItems } from "./orderItems.ts";
import { orders } from "./orders.ts";
import { productImages } from "./productImages.ts";
import { products } from "./products.ts";
import { productVariants } from "./productVariants.ts";

/** Les 9 tables de la boutique ; les comptes viennent de alepha/api/users. */
export const shopSchema = {
  brands,
  categories,
  products,
  productImages,
  productVariants,
  carts,
  cartItems,
  orders,
  orderItems,
};

export const shopRelations = $relations(shopSchema, (r) => ({
  brands: {
    products: r.many.products({ from: r.brands.id, to: r.products.brandId }),
  },
  categories: {
    products: r.many.products({
      from: r.categories.id,
      to: r.products.categoryId,
    }),
  },
  products: {
    brand: r.one.brands({ from: r.products.brandId, to: r.brands.id }),
    category: r.one.categories({
      from: r.products.categoryId,
      to: r.categories.id,
    }),
    images: r.many.productImages({
      from: r.products.id,
      to: r.productImages.productId,
    }),
    variants: r.many.productVariants({
      from: r.products.id,
      to: r.productVariants.productId,
    }),
  },
  productVariants: {
    product: r.one.products({
      from: r.productVariants.productId,
      to: r.products.id,
    }),
  },
  carts: {
    items: r.many.cartItems({ from: r.carts.id, to: r.cartItems.cartId }),
  },
  cartItems: {
    variant: r.one.productVariants({
      from: r.cartItems.variantId,
      to: r.productVariants.id,
    }),
  },
  orders: {
    items: r.many.orderItems({ from: r.orders.id, to: r.orderItems.orderId }),
  },
}));
