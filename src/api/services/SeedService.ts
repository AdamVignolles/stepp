import { $hook, $inject, $mode, Alepha, AlephaError } from "alepha";
import { $logger } from "alepha/logger";
import { $repository } from "alepha/orm";
import { FileSystemProvider } from "alepha/system";

import { brands } from "../entities/brands.ts";
import { categories } from "../entities/categories.ts";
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
  imageUrl: string;
}

/**
 * Remplit le catalogue de démo depuis seed/seed-sources.csv.
 *
 * - En développement, le catalogue est rempli tout seul au démarrage
 *   quand il est vide : `bun run dev` suffit sur un poste neuf.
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
  };
  protected readonly fs = $inject(FileSystemProvider);
  protected readonly alepha = $inject(Alepha);
  protected readonly log = $logger();
  protected readonly csvPath = "seed/seed-sources.csv";

  protected readonly mode = $mode({
    env: "SEED",
    ready: async () => {
      const count = await this.seedFromCsv();
      this.log.info(`Seed: ${count} produits dans le catalogue de démo.`);
    },
  });

  protected readonly autoSeed = $hook({
    on: "ready",
    handler: async () => {
      if (this.alepha.isProduction() || this.alepha.isTest()) return;
      if (this.alepha.isEnvEnabled("SEED")) return;
      if ((await this.repos.products.count()) > 0) return;
      const count = await this.seedFromCsv();
      this.log.info(`Catalogue vide : ${count} produits de démo chargés.`);
    },
  });

  async seedFromCsv(): Promise<number> {
    const csv = await this.fs.readTextFile(this.csvPath);
    return this.seed(this.parseCsv(csv));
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
    };

    return lines.map((line, n) => {
      const cells = line.split(",");
      const price = Number(cells[idx.price]);
      const stock = Number(cells[idx.stock]);
      if (!Number.isFinite(price) || price < 0 || !Number.isInteger(stock)) {
        throw new AlephaError(`seed-sources.csv ligne ${n + 2} invalide`);
      }
      return {
        brand: cells[idx.brand].trim(),
        productName: cells[idx.name].trim(),
        category: cells[idx.category].trim(),
        priceCents: Math.round(price * 100),
        sizes: cells[idx.sizes].split(";").map((s) => Number(s.trim())),
        demoStock: stock,
        imageUrl: cells[idx.image].trim(),
      };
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
      const slug = this.slugify(`${row.brand} ${row.productName}`);
      const product = await this.repos.products.upsert(
        {
          slug,
          name: row.productName,
          brandId: brand.id,
          categoryId: category.id,
          basePriceCents: row.priceCents,
          description: `${row.productName} de ${row.brand}, modèle de démonstration.`,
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
            stock: row.demoStock,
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
