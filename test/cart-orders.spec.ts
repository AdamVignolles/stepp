import { Alepha } from "alepha";
import { users } from "alepha/api/users";
import { $repository } from "alepha/orm";
import type { UserAccountToken } from "alepha/security";
import { describe, expect, it } from "vitest";

import { CartController } from "../src/api/controllers/CartController.ts";
import { OrdersController } from "../src/api/controllers/OrdersController.ts";
import { ProductsController } from "../src/api/controllers/ProductsController.ts";
import { products } from "../src/api/entities/products.ts";
import { productVariants } from "../src/api/entities/productVariants.ts";
import { ApiModule } from "../src/api/index.ts";
import { OrderService } from "../src/api/services/OrderService.ts";
import { SeedService } from "../src/api/services/SeedService.ts";

class Repos {
  users = $repository(users);
  products = $repository(products);
  variants = $repository(productVariants);
}

const setup = async () => {
  const alepha = Alepha.create().with(ApiModule).with(Repos);
  const cart = alepha.inject(CartController);
  const orders = alepha.inject(OrdersController);
  const catalog = alepha.inject(ProductsController);
  const orderService = alepha.inject(OrderService);
  const repos = alepha.inject(Repos);
  await alepha.start();

  await alepha.inject(SeedService).seed([
    {
      brand: "Marque Exemple",
      productName: "Runner Urbain",
      category: "Running",
      priceCents: 7999,
      sizes: [41, 42],
      demoStock: 2,
      imageUrl: "/demo/shoe-running.svg",
    },
    {
      brand: "Atelier Nord",
      productName: "Trail Unique",
      category: "Trail",
      priceCents: 9999,
      sizes: [43],
      demoStock: 1,
      imageUrl: "/demo/shoe-trail.svg",
    },
  ]);

  const makeUser = async (email: string, roles = ["user"]) => {
    const row = await repos.users.create({ email, roles });
    const token: UserAccountToken = { id: row.id, name: email, roles };
    return { user: token };
  };
  const variantOf = async (sku: string) =>
    (await repos.variants.findOne({ where: { sku: { eq: sku } } }))!;

  return {
    cart,
    orders,
    catalog,
    orderService,
    repos,
    alice: await makeUser("alice@exemple.fr"),
    bob: await makeUser("bob@exemple.fr"),
    admin: await makeUser("admin@exemple.fr", ["admin"]),
    runner42: await variantOf("MARQUE-EXEMPLE-RUNNER-URBAIN-42"),
    trail43: await variantOf("ATELIER-NORD-TRAIL-UNIQUE-43"),
  };
};

describe("panier", () => {
  it("refuse un visiteur non connecté (401)", async () => {
    const { cart } = await setup();

    await expect(cart.getCart.fetch()).rejects.toMatchObject({ status: 401 });
  });

  it("cumule la même pointure et recalcule le total côté serveur", async () => {
    const { cart, alice, runner42 } = await setup();

    await cart.addCartItem.run(
      { body: { variantId: runner42.id, quantity: 1 } },
      alice,
    );
    const view = await cart.addCartItem.run(
      // Un prix envoyé par le navigateur est ignoré (retiré par le schéma).
      { body: { variantId: runner42.id, quantity: 1, priceCents: 1 } as never },
      alice,
    );

    expect(view.items).toHaveLength(1);
    expect(view.items[0].quantity).toBe(2);
    expect(view.totalCents).toBe(2 * 7999);
  });

  it("refuse une quantité au-delà du stock (409)", async () => {
    const { cart, alice, runner42 } = await setup();

    await expect(
      cart.addCartItem.run(
        { body: { variantId: runner42.id, quantity: 3 } },
        alice,
      ),
    ).rejects.toMatchObject({ status: 409 });
  });

  it("un client ne peut ni modifier ni supprimer la ligne d'un autre", async () => {
    const { cart, alice, bob, runner42 } = await setup();
    const view = await cart.addCartItem.run(
      { body: { variantId: runner42.id, quantity: 1 } },
      alice,
    );
    const lineId = view.items[0].id;

    await expect(
      cart.updateCartItem.run(
        { params: { id: lineId }, body: { quantity: 2 } },
        bob,
      ),
    ).rejects.toMatchObject({ status: 404 });
    await expect(
      cart.removeCartItem.run({ params: { id: lineId } }, bob),
    ).rejects.toMatchObject({ status: 404 });
    expect((await cart.getCart.run({}, bob)).items).toHaveLength(0);
    expect((await cart.getCart.run({}, alice)).items[0].quantity).toBe(1);
  });

  it("modifie la quantité puis retire une ligne", async () => {
    const { cart, alice, runner42 } = await setup();
    const view = await cart.addCartItem.run(
      { body: { variantId: runner42.id, quantity: 1 } },
      alice,
    );
    const lineId = view.items[0].id;

    const updated = await cart.updateCartItem.run(
      { params: { id: lineId }, body: { quantity: 2 } },
      alice,
    );
    const removed = await cart.removeCartItem.run(
      { params: { id: lineId } },
      alice,
    );

    expect(updated.totalCents).toBe(15998);
    expect(removed.items).toHaveLength(0);
  });

  it("refuse un produit archivé", async () => {
    const { cart, repos, alice, runner42 } = await setup();
    await repos.products.updateOne(
      { slug: { eq: "marque-exemple-runner-urbain" } },
      { status: "archived" },
    );

    await expect(
      cart.addCartItem.run(
        { body: { variantId: runner42.id, quantity: 1 } },
        alice,
      ),
    ).rejects.toMatchObject({ status: 404 });
  });
});

describe("commande", () => {
  it("crée la commande, décrémente le stock et vide le panier", async () => {
    const { cart, orders, repos, alice, runner42 } = await setup();
    await cart.addCartItem.run(
      { body: { variantId: runner42.id, quantity: 2 } },
      alice,
    );

    const order = await orders.createOrder.run({}, alice);

    expect(order.status).toBe("confirmed");
    expect(order.totalCents).toBe(15998);
    expect(order.items[0]).toMatchObject({
      productName: "Marque Exemple Runner Urbain",
      size: 42,
      unitPriceCents: 7999,
      quantity: 2,
      // Pour l'espace client : photo et lien du produit en ligne.
      image: "/demo/shoe-running.svg",
      productSlug: "marque-exemple-runner-urbain",
    });
    expect((await repos.variants.findById(runner42.id))?.stock).toBe(0);
    expect((await cart.getCart.run({}, alice)).items).toHaveLength(0);
    expect((await orders.listMyOrders.run({}, alice)).items).toHaveLength(1);
  });

  it("refuse un panier vide (409)", async () => {
    const { orders, alice } = await setup();

    await expect(orders.createOrder.run({}, alice)).rejects.toMatchObject({
      status: 409,
    });
  });

  it("deux clients sur la dernière paire : un seul passe, le stock reste à 0", async () => {
    const { cart, orders, repos, alice, bob, trail43 } = await setup();
    await cart.addCartItem.run(
      { body: { variantId: trail43.id, quantity: 1 } },
      alice,
    );
    await cart.addCartItem.run(
      { body: { variantId: trail43.id, quantity: 1 } },
      bob,
    );

    const results = await Promise.allSettled([
      orders.createOrder.run({}, alice),
      orders.createOrder.run({}, bob),
    ]);

    const ok = results.filter((r) => r.status === "fulfilled");
    const refused = results.filter((r) => r.status === "rejected");
    expect(ok).toHaveLength(1);
    expect(refused).toHaveLength(1);
    expect((refused[0] as PromiseRejectedResult).reason).toMatchObject({
      status: 409,
    });
    expect((await repos.variants.findById(trail43.id))?.stock).toBe(0);
  });

  it("un client ne lit pas la commande d'un autre ; l'admin si", async () => {
    const { cart, orders, alice, bob, admin, runner42 } = await setup();
    await cart.addCartItem.run(
      { body: { variantId: runner42.id, quantity: 1 } },
      alice,
    );
    const order = await orders.createOrder.run({}, alice);

    await expect(
      orders.getOrder.run({ params: { id: order.id } }, bob),
    ).rejects.toMatchObject({ status: 404 });
    expect((await orders.listMyOrders.run({}, bob)).items).toHaveLength(0);
    expect(
      (await orders.getOrder.run({ params: { id: order.id } }, admin)).id,
    ).toBe(order.id);
  });

  it("garde la commande lisible après archivage du produit", async () => {
    const { cart, orders, repos, alice, runner42 } = await setup();
    await cart.addCartItem.run(
      { body: { variantId: runner42.id, quantity: 1 } },
      alice,
    );
    const order = await orders.createOrder.run({}, alice);
    await repos.products.updateOne(
      { slug: { eq: "marque-exemple-runner-urbain" } },
      { status: "archived" },
    );

    const again = await orders.getOrder.run(
      { params: { id: order.id } },
      alice,
    );

    expect(again.items[0].productName).toBe("Marque Exemple Runner Urbain");
    expect(again.items[0].unitPriceCents).toBe(7999);
    // Plus de lien vers une fiche archivée.
    expect(again.items[0].productSlug).toBeUndefined();
  });

  it("n'autorise que les transitions de statut prévues", async () => {
    const { orderService } = await setup();

    expect(orderService.canTransition("confirmed", "preparing")).toBe(true);
    expect(orderService.canTransition("preparing", "shipped")).toBe(true);
    expect(orderService.canTransition("shipped", "confirmed")).toBe(false);
    expect(orderService.canTransition("cancelled", "confirmed")).toBe(false);
  });
});
