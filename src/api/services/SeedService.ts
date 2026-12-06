import { $hook, $inject, $mode, Alepha, AlephaError } from "alepha";
import { $logger } from "alepha/logger";
import { $repository } from "alepha/orm";

import demoCatalogueCsv from "../../../seed/seed-sources.csv?raw";
import { brands } from "../entities/brands.ts";
import { categories } from "../entities/categories.ts";
import { orderItems } from "../entities/orderItems.ts";
import { productImages } from "../entities/productImages.ts";
import { products } from "../entities/products.ts";
import { productVariants } from "../entities/productVariants.ts";

export interface SeedRow {
  brand: string;
  productName: string;
  category: string;
  priceCents: number;
  sizes: number[];
  demoStock: number;
  /** Stock d'une pointure quand il diffère de demoStock (`42:0` dans le CSV). */
  sizeStock?: Record<string, number>;
  imageUrl: string;
  description?: string;
  sourceUrl?: string;
}

/**
 * Remplit le catalogue de démo depuis seed/seed-sources.csv.
 *
 * - Au démarrage, une base sans produit reçoit le catalogue : `bun run dev`
 *   suffit sur un poste neuf, et le premier déploiement est rempli aussi.
 * - `bun run seed` (SEED=true) recharge le CSV et sort ; à utiliser avec
 *   DATABASE_URL (Postgres local ou de démo) pour mettre à jour les produits.
 */
export class SeedService {
  protected readonly repos = {
    brands: $repository(brands),
    categories: $repository(categories),
    products: $repository(products),
    productImages: $repository(productImages),
    productVariants: $repository(productVariants),
    orderItems: $repository(orderItems),
  };
  protected readonly alepha = $inject(Alepha);
  protected readonly log = $logger();
  /** Le CSV est embarqué dans le build : il existe aussi sur le serveur. */
  protected readonly csv: string = demoCatalogueCsv;

  protected readonly mode = $mode({
    env: "SEED",
    ready: async () => {
      const count = await this.seedFromCsv();
      this.log.info(`Seed: ${count} produits dans le catalogue de démo.`);
    },
  });

  /** Marques fictives du premier catalogue, retirées par le relevé réel. */
  protected readonly legacyBrands = [
    "marque-exemple",
    "atelier-nord",
    "pas-de-cote",
    "ligne-claire",
  ];

  protected readonly autoSeed = $hook({
    on: "ready",
    handler: async () => {
      // Boutique de démo : une base vide (poste neuf, premier déploiement)
      // ou qui n'a pas encore le catalogue du CSV (moins de la moitié de ses
      // modèles) le reçoit. Sinon elle n'est jamais touchée : un produit
      // retiré par l'admin ne revient pas. Les tests partent d'une base vide.
      if (this.alepha.isTest()) return;
      if (this.alepha.isEnvEnabled("SEED")) return;
      const rows = this.parseCsv(this.csv);
      const slugs = rows.map((r) => this.slugOf(r));
      const present = await this.repos.products.count({
        slug: { inArray: slugs },
      });
      if (present * 2 >= slugs.length) {
        const refreshed = await this.refreshPhotos(rows);
        if (refreshed > 0) {
          this.log.info(`Catalogue de démo : ${refreshed} photos ajoutées.`);
        }
        return;
      }
      const count = await this.seedFromCsv();
      this.log.info(`Catalogue de démo chargé : ${count} produits.`);
    },
  });

  async seedFromCsv(): Promise<number> {
    const count = await this.seed(this.parseCsv(this.csv));
    await this.retireLegacy();
    return count;
  }

  /**
   * Remplace les illustrations (/demo/*.svg) par la photo du CSV quand il en
   * a une. Une image choisie dans l'admin n'est jamais touchée : seules les
   * illustrations d'origine sont mises à jour. Retourne le nombre de photos.
   */
  async refreshPhotos(rows: SeedRow[]): Promise<number> {
    let changed = 0;
    for (const row of rows) {
      if (!/^https?:\/\//.test(row.imageUrl)) continue;
      const product = await this.repos.products.findOne({
        where: { slug: { eq: this.slugOf(row) } },
      });
      if (!product) continue;
      const images = await this.repos.productImages.findMany({
        where: { productId: { eq: product.id } },
      });
      for (const image of images) {
        if (!image.imageUrl.startsWith("/demo/")) continue;
        await this.repos.productImages.updateById(image.id, {
          imageUrl: row.imageUrl,
        });
        changed++;
      }
    }
    return changed;
  }

  /**
   * Retire les produits des marques fictives : supprimés s'ils n'ont jamais
   * été commandés, archivés sinon (les commandes gardent leur copie).
   */
  async retireLegacy(): Promise<void> {
    const legacy = await this.repos.brands.findMany({
      where: { slug: { inArray: this.legacyBrands } },
    });
    if (legacy.length === 0) return;
    const rows = await this.repos.products.findMany({
      where: { brandId: { inArray: legacy.map((b) => b.id) } },
    });
    for (const product of rows) {
      const variants = await this.repos.productVariants.findMany({
        where: { productId: { eq: product.id } },
      });
      const ordered =
        variants.length > 0 &&
        (await this.repos.orderItems.count({
          variantId: { inArray: variants.map((v) => v.id) },
        })) > 0;
      if (ordered) {
        await this.repos.products.updateById(product.id, {
          status: "archived",
        });
      } else {
        await this.repos.products.deleteById(product.id);
      }
    }
  }

  slugOf(row: Pick<SeedRow, "brand" | "productName">): string {
    return this.slugify(`${row.brand} ${row.productName}`);
  }

  parseCsv(text: string): SeedRow[] {
    const lines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0);
    const header = (lines.shift() ?? "").split(",");
    const col = (name: string) => {
      const i = header.indexOf(name);
      if (i < 0) {
        throw new AlephaError(`seed-sources.csv : colonne "${name}" absente`);
      }
      return i;
    };
    const idx = {
      brand: col("brand"),
      name: col("product_name"),
      category: col("category"),
      price: col("price_eur"),
      sizes: col("sizes"),
      stock: col("demo_stock"),
      image: col("image_url"),
      description: header.indexOf("description"),
      source: header.indexOf("source_url"),
    };
    const optional = (cells: string[], i: number) =>
      i >= 0 && cells[i]?.trim() ? cells[i].trim() : undefined;

    return lines.map((line, n) => {
      const cells = line.split(",");
      const price = Number(cells[idx.price]);
      const stock = Number(cells[idx.stock]);
      if (!Number.isFinite(price) || price < 0 || !Number.isInteger(stock)) {
        throw new AlephaError(`seed-sources.csv ligne ${n + 2} invalide`);
      }
      const sizes: number[] = [];
      const sizeStock: Record<string, number> = {};
      for (const part of cells[idx.sizes].split(";")) {
        const [size, own] = part.split(":").map((s) => s.trim());
        sizes.push(Number(size));
        if (own !== undefined) sizeStock[String(Number(size))] = Number(own);
      }
      if (
        sizes.some((s) => !Number.isFinite(s)) ||
        Object.values(sizeStock).some((s) => !Number.isInteger(s) || s < 0)
      ) {
        throw new AlephaError(`seed-sources.csv ligne ${n + 2} : pointures`);
      }
      const row: SeedRow = {
        brand: cells[idx.brand].trim(),
        productName: cells[idx.name].trim(),
        category: cells[idx.category].trim(),
        priceCents: Math.round(price * 100),
        sizes,
        demoStock: stock,
        imageUrl: cells[idx.image].trim(),
      };
      if (Object.keys(sizeStock).length > 0) row.sizeStock = sizeStock;
      const description = optional(cells, idx.description);
      if (description) row.description = description;
      const sourceUrl = optional(cells, idx.source);
      if (sourceUrl) row.sourceUrl = sourceUrl;
      return row;
    });
  }

  /** Crée ou met à jour chaque produit (clé : slug). Retourne le nombre de produits. */
  async seed(rows: SeedRow[]): Promise<number> {
    for (const row of rows) {
      const brand = await this.repos.brands.upsert(
        { name: row.brand, slug: this.slugify(row.brand) },
        { target: ["slug"] },
      );
      const category = await this.repos.categories.upsert(
        { name: row.category, slug: this.slugify(row.category) },
        { target: ["slug"] },
      );
      const slug = this.slugOf(row);
      const product = await this.repos.products.upsert(
        {
          slug,
          name: row.productName,
          brandId: brand.id,
          categoryId: category.id,
          basePriceCents: row.priceCents,
          description:
            row.description ??
            `${row.productName} de ${row.brand}, modèle de démonstration.`,
          status: "active",
        },
        { target: ["slug"] },
      );

      await this.repos.productImages.deleteMany({
        productId: { eq: product.id },
      });
      await this.repos.productImages.create({
        productId: product.id,
        imageUrl: row.imageUrl,
        altText: `${row.brand} ${row.productName}`,
        position: 0,
      });

      for (const size of row.sizes) {
        await this.repos.productVariants.upsert(
          {
            productId: product.id,
            sku: `${slug}-${String(size).replace(".", "-")}`.toUpperCase(),
            size,
            stock: row.sizeStock?.[String(size)] ?? row.demoStock,
          },
          { target: ["sku"] },
        );
      }
    }
    return this.repos.products.count();
  }

  slugify(text: string): string {
    return text
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  }
}
