import { Alepha } from "alepha";
import { users } from "alepha/api/users";
import { $repository } from "alepha/orm";
import type { UserAccountToken } from "alepha/security";
import { describe, expect, it } from "vitest";

import { AdminController } from "../src/api/controllers/AdminController.ts";
import { CartController } from "../src/api/controllers/CartController.ts";
import { OrdersController } from "../src/api/controllers/OrdersController.ts";
import { ProductsController } from "../src/api/controllers/ProductsController.ts";
import { products } from "../src/api/entities/products.ts";
import { productVariants } from "../src/api/entities/productVariants.ts";
import { ApiModule } from "../src/api/index.ts";
import { SeedService } from "../src/api/services/SeedService.ts";

class Repos {
  users = $repository(users);
  products = $repository(products);
  variants = $repository(productVariants);
}

const setup = async () => {
  const alepha = Alepha.create().with(ApiModule).with(Repos);
  const ctrl = alepha.inject(AdminController);
  const cart = alepha.inject(CartController);
  const orders = alepha.inject(OrdersController);
  const catalog = alepha.inject(ProductsController);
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
  ]);

  const makeUser = async (email: string, roles = ["user"]) => {
    const row = await repos.users.create({ email, roles });
    const token: UserAccountToken = { id: row.id, name: email, roles };
    return { user: token };
  };
  const refs = await ctrl.adminRefs.run(
    {},
    { user: { id: crypto.randomUUID(), name: "x", roles: ["admin"] } },
  );
  const runner = (await repos.products.findOne({
    where: { slug: { eq: "marque-exemple-runner-urbain" } },
  }))!;

  return {
    ctrl,
    cart,
    orders,
    catalog,
    repos,
    refs,
    runner,
    admin: await makeUser("admin@exemple.fr", ["admin"]),
    alice: await makeUser("alice@exemple.fr"),
  };
};

describe("administration : sécurité", () => {
  it("refuse un visiteur (401) et un client connecté (403)", async () => {
    const { ctrl, alice } = await setup();

    await expect(ctrl.adminListProducts.fetch({})).rejects.toMatchObject({
      status: 401,
    });
    await expect(ctrl.adminListProducts.run({}, alice)).rejects.toMatchObject({
      status: 403,
    });
    await expect(
      ctrl.adminSetAccountEnabled.run(
        { params: { id: alice.user.id }, body: { enabled: false } },
        alice,
      ),
    ).rejects.toMatchObject({ status: 403 });
  });
});

describe("administration : produits et pointures", () => {
  it("crée un brouillon, ajoute des pointures puis le publie", async () => {
    const { ctrl, catalog, refs, admin } = await setup();
    const brand = refs.brands[0]!;
    const category = refs.categories[0]!;

    const draft = await ctrl.adminCreateProduct.run(
      {
        body: {
          name: "Derby Cuir",
          brandId: brand.id,
          categoryId: category.id,
          basePriceCents: 12900,
          status: "draft",
          imageUrl: "/demo/shoe-city.svg",
        },
      },
      admin,
    );
    expect(draft.slug).toBe("marque-exemple-derby-cuir");

    // Un brouillon n'apparaît pas au catalogue public.
    await expect(
      catalog.getProduct.run({ params: { id: draft.slug } }),
    ).rejects.toMatchObject({ status: 404 });

    // Pas de mise en ligne sans pointure.
    await expect(
      ctrl.adminUpdateProduct.run(
        { params: { id: draft.id }, body: { status: "active" } },
        admin,
      ),
    ).rejects.toMatchObject({ status: 409 });

    await ctrl.adminAddVariant.run(
      { params: { id: draft.id }, body: { size: 42, stock: 5 } },
      admin,
    );
    const withSizes = await ctrl.adminAddVariant.run(
      {
        params: { id: draft.id },
        body: { size: 42.5, stock: 1, priceOverrideCents: 13900 },
      },
      admin,
    );
    expect(withSizes.variants.map((v) => v.sku)).toEqual([
      "MARQUE-EXEMPLE-DERBY-CUIR-42",
      "MARQUE-EXEMPLE-DERBY-CUIR-42-5",
    ]);

    // Même pointure deux fois : refusé.
    await expect(
      ctrl.adminAddVariant.run(
        { params: { id: draft.id }, body: { size: 42, stock: 1 } },
        admin,
      ),
    ).rejects.toMatchObject({ status: 409 });

    await ctrl.adminUpdateProduct.run(
      { params: { id: draft.id }, body: { status: "active" } },
      admin,
    );
    const live = await catalog.getProduct.run({ params: { id: draft.slug } });
    expect(live.variants.map((v) => v.priceCents)).toEqual([12900, 13900]);
  });

  it("valide les champs côté serveur (§8)", async () => {
    const { ctrl, refs, runner, admin } = await setup();
    const base = {
      name: "Modèle",
      brandId: refs.brands[0]!.id,
      categoryId: refs.categories[0]!.id,
      basePriceCents: 1000,
      status: "draft" as const,
    };
    const create = (body: Record<string, unknown>) =>
      ctrl.adminCreateProduct.run(
        { body: { ...base, ...body } as never },
        admin,
      );

    await expect(create({ name: "" })).rejects.toMatchObject({ status: 400 });
    await expect(create({ basePriceCents: -1 })).rejects.toMatchObject({
      status: 400,
    });
    await expect(create({ basePriceCents: 12.5 })).rejects.toMatchObject({
      status: 400,
    });
    await expect(
      create({ brandId: crypto.randomUUID() }),
    ).rejects.toMatchObject({ status: 400 });
    await expect(
      ctrl.adminAddVariant.run(
        { params: { id: runner.id }, body: { size: 42.3, stock: 1 } },
        admin,
      ),
    ).rejects.toMatchObject({ status: 400 });
    await expect(
      ctrl.adminAddVariant.run(
        { params: { id: runner.id }, body: { size: 43, stock: 1.5 } },
        admin,
      ),
    ).rejects.toMatchObject({ status: 400 });
  });

  it("ajuste le stock d'une pointure et retire un prix spécifique", async () => {
    const { ctrl, runner, admin } = await setup();
    const product = await ctrl.adminGetProduct.run(
      { params: { id: runner.id } },
      admin,
    );
    const size41 = product.variants.find((v) => v.size === 41)!;

    await ctrl.adminUpdateVariant.run(
      {
        params: { id: size41.id },
        body: { stock: 12, priceOverrideCents: 5000 },
      },
      admin,
    );
    const after = await ctrl.adminUpdateVariant.run(
      { params: { id: size41.id }, body: { priceOverrideCents: null } },
      admin,
    );
    const updated = after.variants.find((v) => v.size === 41)!;
    expect(updated.stock).toBe(12);
    expect(updated.priceOverrideCents).toBeUndefined();

    // Stock négatif refusé par la validation.
    await expect(
      ctrl.adminUpdateVariant.run(
        { params: { id: size41.id }, body: { stock: -1 } },
        admin,
      ),
    ).rejects.toMatchObject({ status: 400 });
  });

  it("archive un produit déjà commandé au lieu de le supprimer", async () => {
    const { ctrl, cart, orders, catalog, repos, runner, admin, alice } =
      await setup();
    const variant = (await repos.variants.findOne({
      where: { productId: { eq: runner.id }, size: { eq: 42 } },
    }))!;
    await cart.addCartItem.run(
      { body: { variantId: variant.id, quantity: 1 } },
      alice,
    );
    await orders.createOrder.run({}, alice);

    await expect(
      ctrl.adminRemoveVariant.run({ params: { id: variant.id } }, admin),
    ).rejects.toMatchObject({ status: 409 });

    const res = await ctrl.adminRemoveProduct.run(
      { params: { id: runner.id } },
      admin,
    );
    expect(res.archived).toBe(true);
    expect((await repos.products.findById(runner.id))?.status).toBe("archived");
    await expect(
      catalog.getProduct.run({ params: { id: runner.slug } }),
    ).rejects.toMatchObject({ status: 404 });
    // L'historique du client est intact.
    expect((await orders.listMyOrders.run({}, alice)).items).toHaveLength(1);
  });

  it("supprime un produit jamais commandé", async () => {
    const { ctrl, repos, runner, admin } = await setup();

    const res = await ctrl.adminRemoveProduct.run(
      { params: { id: runner.id } },
      admin,
    );
    expect(res.archived).toBe(false);
    expect(
      await repos.products.findOne({ where: { id: { eq: runner.id } } }),
    ).toBeUndefined();
  });
});

describe("administration : commandes", () => {
  const order = async () => {
    const ctx = await setup();
    const variant = (await ctx.repos.variants.findOne({
      where: { productId: { eq: ctx.runner.id }, size: { eq: 41 } },
    }))!;
    await ctx.cart.addCartItem.run(
      { body: { variantId: variant.id, quantity: 2 } },
      ctx.alice,
    );
    const created = await ctx.orders.createOrder.run({}, ctx.alice);
    return { ...ctx, variant, created };
  };

  it("suit les transitions autorisées et refuse les autres", async () => {
    const { ctrl, created, admin } = await order();

    const list = await ctrl.adminListOrders.run({}, admin);
    expect(list.items[0]).toMatchObject({
      id: created.id,
      status: "confirmed",
      next: ["preparing", "cancelled"],
      customer: { email: "alice@exemple.fr" },
    });

    // confirmed → shipped saute une étape : refusé.
    await expect(
      ctrl.adminSetOrderStatus.run(
        { params: { id: created.id }, body: { status: "shipped" } },
        admin,
      ),
    ).rejects.toMatchObject({ status: 409 });

    await ctrl.adminSetOrderStatus.run(
      { params: { id: created.id }, body: { status: "preparing" } },
      admin,
    );
    const shipped = await ctrl.adminSetOrderStatus.run(
      { params: { id: created.id }, body: { status: "shipped" } },
      admin,
    );
    expect(shipped.status).toBe("shipped");
    expect(shipped.next).toEqual([]);

    // Une commande expédiée ne s'annule plus.
    await expect(
      ctrl.adminSetOrderStatus.run(
        { params: { id: created.id }, body: { status: "cancelled" } },
        admin,
      ),
    ).rejects.toMatchObject({ status: 409 });
  });

  it("remet le stock quand une commande est annulée", async () => {
    const { ctrl, repos, variant, created, admin } = await order();
    expect((await repos.variants.findById(variant.id))?.stock).toBe(0);

    await ctrl.adminSetOrderStatus.run(
      { params: { id: created.id }, body: { status: "cancelled" } },
      admin,
    );
    expect((await repos.variants.findById(variant.id))?.stock).toBe(2);
  });
});

describe("administration : comptes", () => {
  it("désactive puis réactive un compte client", async () => {
    const { ctrl, repos, admin, alice } = await setup();

    const list = await ctrl.adminSetAccountEnabled.run(
      { params: { id: alice.user.id }, body: { enabled: false } },
      admin,
    );
    expect(list.items.find((u) => u.id === alice.user.id)?.enabled).toBe(false);
    expect((await repos.users.findById(alice.user.id))?.enabled).toBe(false);

    await ctrl.adminSetAccountEnabled.run(
      { params: { id: alice.user.id }, body: { enabled: true } },
      admin,
    );
    expect((await repos.users.findById(alice.user.id))?.enabled).toBe(true);
  });

  it("empêche l'administrateur de se désactiver lui-même", async () => {
    const { ctrl, admin } = await setup();

    await expect(
      ctrl.adminSetAccountEnabled.run(
        { params: { id: admin.user.id }, body: { enabled: false } },
        admin,
      ),
    ).rejects.toMatchObject({ status: 403 });
    const list = await ctrl.adminListAccounts.run({}, admin);
    expect(list.items.find((u) => u.isSelf)?.enabled).toBe(true);
  });
});

describe("administration : tableau de bord", () => {
  it("compte produits, commandes et clients", async () => {
    const { ctrl, admin } = await setup();

    const stats = await ctrl.adminStats.run({}, admin);
    expect(stats).toMatchObject({
      activeProducts: 1,
      lowStockVariants: 2,
      ordersTotal: 0,
      customers: 1,
    });
  });

  it("rassemble ventes du jour, dernières commandes et stocks faibles", async () => {
    const { ctrl, cart, orders, repos, runner, admin, alice } = await setup();
    const variant = (await repos.variants.findOne({
      where: { productId: { eq: runner.id }, size: { eq: 41 } },
    }))!;
    await cart.addCartItem.run(
      { body: { variantId: variant.id, quantity: 1 } },
      alice,
    );
    await orders.createOrder.run({}, alice);

    const dash = await ctrl.adminDashboard.run({}, admin);
    expect(dash.days).toHaveLength(14);
    expect(dash.days.at(-1)).toMatchObject({ orders: 1, revenueCents: 7999 });
    expect(dash.recentOrders).toHaveLength(1);
    expect(dash.lowStock.map((l) => [l.size, l.stock])).toEqual([
      [41, 1],
      [42, 2],
    ]);
    await expect(ctrl.adminDashboard.run({}, alice)).rejects.toMatchObject({
      status: 403,
    });
  });
});
