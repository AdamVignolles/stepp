import { Alepha } from "alepha";
import { $repository } from "alepha/orm";
import { describe, expect, it } from "vitest";

import { ProductsController } from "../src/api/controllers/ProductsController.ts";
import { productImages } from "../src/api/entities/productImages.ts";
import { products } from "../src/api/entities/products.ts";
import { productVariants } from "../src/api/entities/productVariants.ts";
import { ApiModule } from "../src/api/index.ts";
import { addCartItemBodySchema } from "../src/api/schemas/cartSchemas.ts";
import { type SeedRow, SeedService } from "../src/api/services/SeedService.ts";

const rows: SeedRow[] = [
  {
    brand: "Marque Exemple",
    productName: "Runner Urbain",
    category: "Running",
    priceCents: 7999,
    sizes: [39, 40, 41, 42],
    demoStock: 2,
    imageUrl: "/demo/shoe-running.svg",
  },
  {
    brand: "Atelier Nord",
    productName: "Crête GTX",
    category: "Trail",
    priceCents: 13900,
    sizes: [42, 43],
    demoStock: 0,
    imageUrl: "/demo/shoe-trail.svg",
  },
  {
    brand: "Atelier Nord",
    productName: "Tempo Route",
    category: "Running",
    priceCents: 11900,
    sizes: [44],
    demoStock: 1,
    imageUrl: "/demo/shoe-running.svg",
  },
];

class Repos {
  products = $repository(products);
  variants = $repository(productVariants);
  images = $repository(productImages);
}

const setup = async () => {
  const alepha = Alepha.create().with(ApiModule).with(Repos);
  const ctrl = alepha.inject(ProductsController);
  const seed = alepha.inject(SeedService);
  const repos = alepha.inject(Repos);
  await alepha.start();
  await seed.seed(rows);
  return { ctrl, seed, repos };
};

describe("catalogue", () => {
  it("liste uniquement les produits actifs", async () => {
    const { ctrl, repos } = await setup();
    await repos.products.updateOne(
      { slug: { eq: "atelier-nord-tempo-route" } },
      { status: "archived" },
    );

    const list = await ctrl.listProducts.run({ query: {} });

    expect(list.total).toBe(2);
    expect(list.items.map((p) => p.name)).not.toContain("Tempo Route");
  });

  it("cherche par nom de produit, de marque ou de catégorie", async () => {
    const { ctrl } = await setup();

    const byName = await ctrl.listProducts.run({ query: { q: "runner" } });
    const byBrand = await ctrl.listProducts.run({ query: { q: "atelier" } });
    const byCategory = await ctrl.listProducts.run({ query: { q: "trail" } });

    expect(byName.items.map((p) => p.name)).toEqual(["Runner Urbain"]);
    expect(byBrand.total).toBe(2);
    expect(byCategory.items.map((p) => p.name)).toEqual(["Crête GTX"]);
  });

  it("filtre par catégorie, prix et pointure en stock", async () => {
    const { ctrl } = await setup();

    const running = await ctrl.listProducts.run({
      query: { category: "running" },
    });
    const cheap = await ctrl.listProducts.run({ query: { maxPrice: 10000 } });
    // Crête GTX existe en 42 mais sans stock : seul Runner Urbain reste.
    const size42 = await ctrl.listProducts.run({ query: { size: 42 } });

    expect(running.total).toBe(2);
    expect(cheap.items.map((p) => p.name)).toEqual(["Runner Urbain"]);
    expect(size42.items.map((p) => p.name)).toEqual(["Runner Urbain"]);
  });

  it("une marque inconnue ne renvoie rien", async () => {
    const { ctrl } = await setup();

    const list = await ctrl.listProducts.run({ query: { brand: "inconnue" } });

    expect(list.total).toBe(0);
  });

  it("pagine les résultats", async () => {
    const { ctrl } = await setup();

    const first = await ctrl.listProducts.run({
      query: { limit: 2, page: 0, sort: "price" },
    });
    const second = await ctrl.listProducts.run({
      query: { limit: 2, page: 1, sort: "price" },
    });

    expect(first.totalPages).toBe(2);
    expect(first.items.map((p) => p.priceCents)).toEqual([7999, 11900]);
    expect(second.items.map((p) => p.priceCents)).toEqual([13900]);
  });

  it("affiche le prix le plus bas des pointures", async () => {
    const { ctrl, repos } = await setup();
    await repos.variants.updateOne(
      { sku: { eq: "MARQUE-EXEMPLE-RUNNER-URBAIN-41" } },
      { priceOverrideCents: 6999 },
    );

    const detail = await ctrl.getProduct.run({
      params: { id: "marque-exemple-runner-urbain" },
    });

    expect(detail.priceCents).toBe(6999);
    expect(detail.variants).toHaveLength(4);
    expect(detail.variants.find((v) => v.size === 40)?.priceCents).toBe(7999);
  });

  it("répond 404 pour un produit archivé", async () => {
    const { ctrl, repos } = await setup();
    await repos.products.updateOne(
      { slug: { eq: "marque-exemple-runner-urbain" } },
      { status: "archived" },
    );

    await expect(
      ctrl.getProduct.fetch({
        params: { id: "marque-exemple-runner-urbain" },
      }),
    ).rejects.toMatchObject({ status: 404 });
  });
});

describe("filtres du catalogue", () => {
  it("propose marques, catégories, pointures en stock et fourchette de prix", async () => {
    const { ctrl } = await setup();

    const filters = await ctrl.getCatalogueFilters.run();

    expect(filters.brands.map((b) => b.slug)).toEqual([
      "atelier-nord",
      "marque-exemple",
    ]);
    expect(filters.categories.map((c) => c.slug)).toEqual(["running", "trail"]);
    // Crête GTX (42, 43) n'a aucun stock : 43 n'apparaît pas.
    expect(filters.sizes).toEqual([39, 40, 41, 42, 44]);
    expect(filters.minPriceCents).toBe(7999);
    expect(filters.maxPriceCents).toBe(13900);
  });

  it("ignore les produits archivés", async () => {
    const { ctrl, repos } = await setup();
    await repos.products.updateOne(
      { slug: { eq: "atelier-nord-tempo-route" } },
      { status: "archived" },
    );

    const filters = await ctrl.getCatalogueFilters.run();

    expect(filters.sizes).not.toContain(44);
  });
});

describe("contrat panier", () => {
  it("refuse un prix envoyé par le client et une quantité nulle", () => {
    const variantId = "01a24128-5137-7268-9278-1c34ab7952ad";

    expect(
      addCartItemBodySchema.safeParse({ variantId, quantity: 1 }).success,
    ).toBe(true);
    expect(
      addCartItemBodySchema.safeParse({ variantId, quantity: 0 }).success,
    ).toBe(false);
    expect(
      addCartItemBodySchema.parse({ variantId, quantity: 1, priceCents: 1 }),
    ).not.toHaveProperty("priceCents");
  });
});

describe("seed", () => {
  it("lit le CSV de préparation", async () => {
    const { seed } = await setup();

    const parsed = seed.parseCsv(
      "brand,product_name,category,price_eur,sizes,demo_stock,image_url,source_url,checked_at\n" +
        "Marque Exemple,Court Low,Lifestyle,54.99,38;39;40.5,4,/demo/x.svg,,2026-10-19\n",
    );

    expect(parsed).toEqual([
      {
        brand: "Marque Exemple",
        productName: "Court Low",
        category: "Lifestyle",
        priceCents: 5499,
        sizes: [38, 39, 40.5],
        demoStock: 4,
        imageUrl: "/demo/x.svg",
      },
    ]);
  });

  it("lit le stock par pointure, la description et la source", async () => {
    const { seed } = await setup();

    const [row] = seed.parseCsv(
      "brand,product_name,category,price_eur,sizes,demo_stock,image_url,description,source_url,checked_at\n" +
        "Veja,Campo,Sneakers,140.00,40:0;41;42.5:1,5,/demo/x.svg,Sneaker en cuir,https://exemple.fr/campo,2026-12-04\n",
    );

    expect(row.sizes).toEqual([40, 41, 42.5]);
    expect(row.sizeStock).toEqual({ "40": 0, "42.5": 1 });
    expect(row.description).toBe("Sneaker en cuir");
    expect(row.sourceUrl).toBe("https://exemple.fr/campo");
  });

  it("donne à chaque pointure son propre stock", async () => {
    const { seed, repos } = await setup();

    await seed.seed([
      {
        brand: "Veja",
        productName: "Campo",
        category: "Sneakers",
        priceCents: 14000,
        sizes: [40, 41],
        demoStock: 5,
        sizeStock: { "40": 0 },
        imageUrl: "/demo/x.svg",
        description: "Sneaker en cuir",
      },
    ]);

    const variants = await repos.variants.findMany({
      where: { sku: { inArray: ["VEJA-CAMPO-40", "VEJA-CAMPO-41"] } },
    });
    expect(
      variants.map((v) => [v.size, v.stock]).sort((a, b) => a[0] - b[0]),
    ).toEqual([
      [40, 0],
      [41, 5],
    ]);
    const product = await repos.products.findOne({
      where: { slug: { eq: "veja-campo" } },
    });
    expect(product?.description).toBe("Sneaker en cuir");
  });

  it("remplace les illustrations par les photos du CSV, pas les images de l'admin", async () => {
    const { seed, repos } = await setup();
    const base = {
      category: "Sneakers",
      priceCents: 14000,
      sizes: [40],
      demoStock: 5,
    };
    await seed.seed([
      { ...base, brand: "Veja", productName: "Campo", imageUrl: "/demo/x.svg" },
      { ...base, brand: "Veja", productName: "Esplar", imageUrl: "/admin.jpg" },
    ]);

    const changed = await seed.refreshPhotos([
      {
        ...base,
        brand: "Veja",
        productName: "Campo",
        imageUrl: "https://cdn.exemple.fr/campo.jpg",
      },
      {
        ...base,
        brand: "Veja",
        productName: "Esplar",
        imageUrl: "https://cdn.exemple.fr/esplar.jpg",
      },
    ]);

    expect(changed).toBe(1);
    const urls = (await repos.images.findMany())
      .map((i) => i.imageUrl)
      .filter((u) => !u.startsWith("/demo/shoe"))
      .sort();
    expect(urls).toEqual(["/admin.jpg", "https://cdn.exemple.fr/campo.jpg"]);
  });

  it("retire les produits des marques fictives", async () => {
    const { seed, repos } = await setup();
    const before = await repos.products.count();

    await seed.retireLegacy();

    // Les lignes de test sont toutes de marques fictives jamais commandées.
    expect(before).toBeGreaterThan(0);
    expect(await repos.products.count()).toBe(0);
  });

  it("est idempotent", async () => {
    const { seed, repos } = await setup();

    await seed.seed(rows);

    expect(await repos.products.count()).toBe(3);
    expect(await repos.variants.count()).toBe(7);
  });
});
