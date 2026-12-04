import { $inject, z } from "alepha";
import { $secure } from "alepha/security";
import { $action } from "alepha/server";

import { orderListSchema, orderSchema } from "../schemas/orderSchemas.ts";
import { OrderService } from "../services/OrderService.ts";

/** Commandes simulées du client connecté. */
export class OrdersController {
  protected readonly orders = $inject(OrderService);

  /** Crée la commande depuis le panier : aucun prix n'est lu dans la requête. */
  createOrder = $action({
    method: "POST",
    path: "/orders",
    use: [$secure()],
    schema: { response: orderSchema },
    handler: ({ user }) => this.orders.createFromCart(user.id),
  });

  listMyOrders = $action({
    method: "GET",
    path: "/orders",
    use: [$secure()],
    schema: { response: orderListSchema },
    handler: ({ user }) => this.orders.listForUser(user.id),
  });

  getOrder = $action({
    method: "GET",
    path: "/orders/:id",
    use: [$secure()],
    schema: { params: z.object({ id: z.uuid() }), response: orderSchema },
    handler: ({ user, params }) =>
      this.orders.getForUser(
        user.id,
        params.id,
        (user.roles ?? []).includes("admin"),
      ),
  });
}
