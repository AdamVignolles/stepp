import { $inject } from "alepha";
import { $repository, DatabaseProvider, sql } from "alepha/orm";
import { ConflictError, NotFoundError } from "alepha/server";

import { orderItems } from "../entities/orderItems.ts";
import { type OrderStatus, orders } from "../entities/orders.ts";
import { productVariants } from "../entities/productVariants.ts";
import type { OrderList, OrderView } from "../schemas/orderSchemas.ts";
import { CartService } from "./CartService.ts";

/**
 * Commande simulée : aucun paiement. Le serveur relit le panier, recalcule
 * les prix, décrémente le stock et crée la commande dans une seule
 * transaction. Si une pointure n'a plus assez de stock, rien n'est écrit et
 * la réponse est 409.
 */
export class OrderService {
  protected readonly db = $inject(DatabaseProvider);
  protected readonly cart = $inject(CartService);
  protected readonly orders = $repository(orders);
  protected readonly orderItems = $repository(orderItems);
  protected readonly variants = $repository(productVariants);

  /** Statut d'une commande juste validée (décision du plan : pas d'étape de paiement). */
  readonly initialStatus: OrderStatus = "confirmed";

  /** Transitions autorisées (cahier des charges §5.2), utilisées par l'admin en J3. */
  readonly transitions: Record<OrderStatus, OrderStatus[]> = {
    pending: ["confirmed", "cancelled"],
    confirmed: ["preparing", "cancelled"],
    preparing: ["shipped", "cancelled"],
    shipped: [],
    cancelled: [],
  };

  canTransition(from: OrderStatus, to: OrderStatus): boolean {
    return this.transitions[from].includes(to);
  }

  async createFromCart(userId: string): Promise<OrderView> {
    return this.db.transactional(async () => {
      const cart = await this.cart.getCart(userId);
      if (cart.items.length === 0) {
        throw new ConflictError("Le panier est vide");
      }
      const unavailable = cart.items.find((i) => !i.available);
      if (unavailable) {
        throw new ConflictError(
          `${unavailable.productName} en ${unavailable.size} n'est plus disponible dans cette quantité`,
        );
      }

      // Décrément conditionnel : la ligne n'est modifiée que si le stock
      // couvre encore la quantité. Deux commandes simultanées sur la dernière
      // paire ne peuvent donc pas passer toutes les deux.
      const t = this.variants.table;
      for (const item of cart.items) {
        const updated = await this.variants.updateMany(
          { id: { eq: item.variantId }, stock: { gte: item.quantity } },
          { stock: sql`${t.stock} - ${item.quantity}` as never },
        );
        if (updated.length === 0) {
          throw new ConflictError(
            `${item.productName} en ${item.size} vient d'être épuisé`,
          );
        }
      }

      const order = await this.orders.create({
        userId,
        status: this.initialStatus,
        totalCents: cart.totalCents,
      });
      await this.orderItems.createMany(
        cart.items.map((item) => ({
          orderId: order.id,
          variantId: item.variantId,
          productName: `${item.brandName} ${item.productName}`,
          sku: item.sku,
          size: item.size,
          unitPriceCents: item.unitPriceCents,
          quantity: item.quantity,
          lineTotalCents: item.lineTotalCents,
        })),
      );
      await this.cart.clear(userId);

      return this.getForUser(userId, order.id);
    });
  }

  /** Historique du client : uniquement ses commandes, les plus récentes d'abord. */
  async listForUser(userId: string): Promise<OrderList> {
    const rows = await this.orders.findMany({
      where: { userId: { eq: userId } },
      orderBy: { column: "createdAt", direction: "desc" },
    });
    return { items: await Promise.all(rows.map((o) => this.toView(o))) };
  }

  /**
   * Détail d'une commande : son propriétaire, ou un admin. La commande d'un
   * autre client répond 404, comme une commande inexistante.
   */
  async getForUser(
    userId: string,
    orderId: string,
    isAdmin = false,
  ): Promise<OrderView> {
    const order = await this.orders.findOne({
      where: isAdmin
        ? { id: { eq: orderId } }
        : { id: { eq: orderId }, userId: { eq: userId } },
    });
    if (!order) {
      throw new NotFoundError("Commande introuvable");
    }
    return this.toView(order);
  }

  protected async toView(order: {
    id: string;
    status: OrderStatus;
    totalCents: number;
    createdAt: string;
  }): Promise<OrderView> {
    const items = await this.orderItems.findMany({
      where: { orderId: { eq: order.id } },
      orderBy: { column: "productName", direction: "asc" },
    });
    return {
      id: order.id,
      status: order.status,
      totalCents: order.totalCents,
      createdAt: order.createdAt,
      itemCount: items.reduce((n, i) => n + i.quantity, 0),
      items: items.map((i) => ({
        id: i.id,
        productName: i.productName,
        sku: i.sku,
        size: i.size,
        unitPriceCents: i.unitPriceCents,
        quantity: i.quantity,
        lineTotalCents: i.lineTotalCents,
      })),
    };
  }
}
