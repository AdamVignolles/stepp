import { $repositories, $repository } from "alepha/orm";
import { ConflictError, NotFoundError } from "alepha/server";

import { cartItems } from "../entities/cartItems.ts";
import { carts } from "../entities/carts.ts";
import { shopRelations } from "../entities/schema.ts";
import type { CartLine, CartView } from "../schemas/cartSchemas.ts";

/**
 * Panier d'un client connecté. Toutes les méthodes prennent l'id du
 * propriétaire : un client ne voit et ne modifie que son panier. Les prix et
 * le stock viennent toujours de la base, jamais du navigateur.
 */
export class CartService {
  protected readonly repos = $repositories(shopRelations);
  protected readonly carts = $repository(carts);
  protected readonly cartItems = $repository(cartItems);

  async getCart(userId: string): Promise<CartView> {
    const cart = await this.carts.findOne({
      where: { userId: { eq: userId } },
    });
    if (!cart) {
      return { items: [], itemCount: 0, totalCents: 0, canCheckout: false };
    }
    const rows = await this.repos.cartItems.findMany({
      where: { cartId: { eq: cart.id } },
      include: {
        variant: {
          include: {
            product: {
              include: {
                brand: true,
                images: { orderBy: { column: "position", direction: "asc" } },
              },
            },
          },
        },
      },
      orderBy: { column: "id", direction: "asc" },
    });

    const items: CartLine[] = [];
    for (const row of rows) {
      const variant = row.variant;
      const product = variant?.product;
      if (!variant || !product) continue;
      const unitPriceCents =
        variant.priceOverrideCents ?? product.basePriceCents;
      items.push({
        id: row.id,
        variantId: variant.id,
        productSlug: product.slug,
        productName: product.name,
        brandName: product.brand?.name ?? "",
        image: product.images[0]?.imageUrl,
        size: variant.size,
        sku: variant.sku,
        unitPriceCents,
        quantity: row.quantity,
        lineTotalCents: unitPriceCents * row.quantity,
        stock: variant.stock,
        available: product.status === "active" && variant.stock >= row.quantity,
      });
    }

    return {
      items,
      itemCount: items.reduce((n, i) => n + i.quantity, 0),
      totalCents: items.reduce((n, i) => n + i.lineTotalCents, 0),
      canCheckout: items.length > 0 && items.every((i) => i.available),
    };
  }

  /** Ajoute une pointure ; la même pointure ajoutée deux fois cumule la quantité. */
  async addItem(userId: string, variantId: string, quantity: number) {
    const variant = await this.repos.productVariants.findOne({
      where: { id: { eq: variantId } },
      include: { product: true },
    });
    if (!variant || variant.product?.status !== "active") {
      throw new NotFoundError("Cette pointure n'est pas disponible");
    }

    const cart = await this.getOrCreateCart(userId);
    const existing = await this.cartItems.findOne({
      where: { cartId: { eq: cart.id }, variantId: { eq: variantId } },
    });
    const wanted = (existing?.quantity ?? 0) + quantity;
    this.assertStock(variant.stock, wanted);

    if (existing) {
      await this.cartItems.updateById(existing.id, { quantity: wanted });
    } else {
      await this.cartItems.create({ cartId: cart.id, variantId, quantity });
    }
    await this.touch(cart);
    return this.getCart(userId);
  }

  async updateItem(userId: string, itemId: string, quantity: number) {
    const { cart, item } = await this.getOwnItem(userId, itemId);
    const variant = await this.repos.productVariants.findOne({
      where: { id: { eq: item.variantId } },
    });
    this.assertStock(variant?.stock ?? 0, quantity);
    await this.cartItems.updateById(item.id, { quantity });
    await this.touch(cart);
    return this.getCart(userId);
  }

  async removeItem(userId: string, itemId: string) {
    const { cart, item } = await this.getOwnItem(userId, itemId);
    await this.cartItems.deleteById(item.id);
    await this.touch(cart);
    return this.getCart(userId);
  }

  async clear(userId: string) {
    const cart = await this.carts.findOne({
      where: { userId: { eq: userId } },
    });
    if (cart) {
      await this.cartItems.deleteMany({ cartId: { eq: cart.id } });
    }
  }

  /**
   * Une ligne d'un autre client répond 404, comme une ligne inexistante :
   * on ne révèle pas qu'elle existe.
   */
  protected async getOwnItem(userId: string, itemId: string) {
    const cart = await this.carts.findOne({
      where: { userId: { eq: userId } },
    });
    const item = cart
      ? await this.cartItems.findOne({
          where: { id: { eq: itemId }, cartId: { eq: cart.id } },
        })
      : undefined;
    if (!cart || !item) {
      throw new NotFoundError("Ligne de panier introuvable");
    }
    return { cart, item };
  }

  protected async getOrCreateCart(userId: string) {
    const existing = await this.carts.findOne({
      where: { userId: { eq: userId } },
    });
    if (existing) return existing;
    return this.carts.upsert({ userId }, { target: ["userId"] });
  }

  protected assertStock(stock: number, wanted: number) {
    if (wanted > stock) {
      throw new ConflictError(
        stock <= 0
          ? "Cette pointure est épuisée"
          : `Stock insuffisant : ${stock} paire${stock > 1 ? "s" : ""} disponible${stock > 1 ? "s" : ""}`,
      );
    }
  }

  /** Met à jour carts.updated_at (le repository la tamponne à chaque écriture). */
  protected async touch(cart: { id: string; userId: string }) {
    await this.carts.updateById(cart.id, { userId: cart.userId });
  }
}
