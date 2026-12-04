import { $inject, z } from "alepha";
import { $secure } from "alepha/security";
import { $action } from "alepha/server";

import {
  addCartItemBodySchema,
  cartSchema,
  updateCartItemBodySchema,
} from "../schemas/cartSchemas.ts";
import { CartService } from "../services/CartService.ts";

/** API panier : réservée aux clients connectés, chacun sur son propre panier. */
export class CartController {
  protected readonly carts = $inject(CartService);

  getCart = $action({
    method: "GET",
    path: "/cart",
    use: [$secure()],
    schema: { response: cartSchema },
    handler: ({ user }) => this.carts.getCart(user.id),
  });

  addCartItem = $action({
    method: "POST",
    path: "/cart/items",
    use: [$secure()],
    schema: { body: addCartItemBodySchema, response: cartSchema },
    handler: ({ user, body }) =>
      this.carts.addItem(user.id, body.variantId, body.quantity),
  });

  updateCartItem = $action({
    method: "PATCH",
    path: "/cart/items/:id",
    use: [$secure()],
    schema: {
      params: z.object({ id: z.uuid() }),
      body: updateCartItemBodySchema,
      response: cartSchema,
    },
    handler: ({ user, params, body }) =>
      this.carts.updateItem(user.id, params.id, body.quantity),
  });

  removeCartItem = $action({
    method: "DELETE",
    path: "/cart/items/:id",
    use: [$secure()],
    schema: { params: z.object({ id: z.uuid() }), response: cartSchema },
    handler: ({ user, params }) => this.carts.removeItem(user.id, params.id),
  });
}
