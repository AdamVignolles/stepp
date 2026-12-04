import { $repositories } from "alepha/orm";
import { NotFoundError } from "alepha/server";

import { shopRelations } from "../entities/schema.ts";
import type {
  CatalogueFilters,
  ProductCard,
  ProductDetail,
  ProductList,
  ProductListQuery,
} from "../schemas/productSchemas.ts";

/**
 * Lecture du catalogue public : seuls les produits `active` sont visibles.
 * Le prix affiché est "à partir de" : le plus bas des prix de variantes.
 */
export class CatalogService {
  protected readonly repos = $repositories(shopRelations);

  protected readonly include = {
    brand: true,
    category: true,
    images: { orderBy: { column: "position", direction: "asc" } },
    variants: { orderBy: { column: "size", direction: "asc" } },
  } as const;

  async list(query: ProductListQuery = {}): Promise<ProductList> {
    const page = query.page ?? 0;
    const limit = query.limit ?? 12;

    const rows = await this.repos.products.findMany({
      where: await this.buildWhere(query),
      include: this.include,
      orderBy: { column: "createdAt", direction: "desc" },
    });

    let cards = rows.map((row) => this.toDetail(row));

    // Filtres qui portent sur les variantes : prix effectif et pointure en stock.
    if (query.size !== undefined) {
      const size = query.size;
      cards = cards.filter((c) =>
        c.variants.some((v) => v.size === size && v.stock > 0),
      );
    }
    if (query.minPrice !== undefined) {
      const min = query.minPrice;
      cards = cards.filter((c) => c.priceCents >= min);
    }
    if (query.maxPrice !== undefined) {
      const max = query.maxPrice;
      cards = cards.filter((c) => c.priceCents <= max);
    }

    cards = this.sort(cards, query.sort);

    const total = cards.length;
    const items = cards
      .slice(page * limit, page * limit + limit)
      .map((detail) => this.toCard(detail));

    return {
      items,
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  /** Marques, catégories, pointures en stock et fourchette de prix du catalogue actif. */
  async filters(): Promise<CatalogueFilters> {
    const rows = await this.repos.products.findMany({
      where: { status: { eq: "active" } },
      include: this.include,
    });
    const details = rows.map((row) => this.toDetail(row));

    const brands = new Map<string, string>();
    const categories = new Map<string, string>();
    const sizes = new Set<number>();
    for (const d of details) {
      brands.set(d.brand.slug, d.brand.name);
      categories.set(d.category.slug, d.category.name);
      for (const v of d.variants) {
        if (v.stock > 0) sizes.add(v.size);
      }
    }
    const prices = details.map((d) => d.priceCents);
    const byName = (a: { name: string }, b: { name: string }) =>
      a.name.localeCompare(b.name, "fr");

    return {
      brands: [...brands].map(([slug, name]) => ({ slug, name })).sort(byName),
      categories: [...categories]
        .map(([slug, name]) => ({ slug, name }))
        .sort(byName),
      sizes: [...sizes].sort((a, b) => a - b),
      minPriceCents: prices.length > 0 ? Math.min(...prices) : 0,
      maxPriceCents: prices.length > 0 ? Math.max(...prices) : 0,
    };
  }

  async getBySlugOrId(idOrSlug: string): Promise<ProductDetail> {
    const isUuid = /^[0-9a-f-]{36}$/i.test(idOrSlug);
    const row = await this.repos.products.findOne({
      where: isUuid
        ? { id: { eq: idOrSlug }, status: { eq: "active" } }
        : { slug: { eq: idOrSlug }, status: { eq: "active" } },
      include: this.include,
    });
    if (!row) {
      throw new NotFoundError("Produit introuvable");
    }
    return this.toDetail(row);
  }

  protected async buildWhere(query: ProductListQuery) {
    const where: Record<string, unknown> = { status: { eq: "active" } };
    const and: Record<string, unknown>[] = [];

    if (query.brand) {
      const brand = await this.repos.brands.findOne({
        where: { slug: { eq: query.brand } },
      });
      // Marque inconnue : aucun résultat plutôt que tout le catalogue.
      and.push({
        brandId: { eq: brand?.id ?? "00000000-0000-0000-0000-000000000000" },
      });
    }
    if (query.category) {
      const category = await this.repos.categories.findOne({
        where: { slug: { eq: query.category } },
      });
      and.push({
        categoryId: {
          eq: category?.id ?? "00000000-0000-0000-0000-000000000000",
        },
      });
    }
    if (query.q?.trim()) {
      const q = query.q.trim();
      const matchingBrands = await this.repos.brands.findMany({
        where: { name: { contains: q } },
      });
      // Le texte cherché peut aussi être une catégorie (« trail », « boots »).
      const matchingCategories = await this.repos.categories.findMany({
        where: { name: { contains: q } },
      });
      const or: Record<string, unknown>[] = [{ name: { contains: q } }];
      if (matchingBrands.length > 0) {
        or.push({ brandId: { inArray: matchingBrands.map((b) => b.id) } });
      }
      if (matchingCategories.length > 0) {
        or.push({
          categoryId: { inArray: matchingCategories.map((c) => c.id) },
        });
      }
      and.push({ or });
    }

    return and.length > 0 ? { and: [where, ...and] } : where;
  }

  protected sort(cards: ProductDetail[], sort: ProductListQuery["sort"]) {
    const copy = [...cards];
    switch (sort) {
      case "price":
        return copy.sort((a, b) => a.priceCents - b.priceCents);
      case "-price":
        return copy.sort((a, b) => b.priceCents - a.priceCents);
      case "name":
        return copy.sort((a, b) => a.name.localeCompare(b.name, "fr"));
      default:
        return copy;
    }
  }

  protected toDetail(row: {
    id: string;
    slug: string;
    name: string;
    description: string;
    status: ProductDetail["status"];
    basePriceCents: number;
    brand?: { id: string; name: string; slug: string };
    category?: { id: string; name: string; slug: string };
    images: { imageUrl: string; altText: string }[];
    variants: {
      id: string;
      sku: string;
      size: number;
      stock: number;
      priceOverrideCents?: number;
    }[];
  }): ProductDetail {
    const variants = row.variants.map((v) => ({
      id: v.id,
      sku: v.sku,
      size: v.size,
      stock: v.stock,
      priceCents: v.priceOverrideCents ?? row.basePriceCents,
    }));
    const images = row.images.map((img) => ({
      url: img.imageUrl,
      alt: img.altText || row.name,
    }));
    const prices = variants.map((v) => v.priceCents);

    return {
      id: row.id,
      slug: row.slug,
      name: row.name,
      description: row.description,
      status: row.status,
      brand: row.brand ?? { id: "", name: "", slug: "" },
      category: row.category ?? { id: "", name: "", slug: "" },
      priceCents: prices.length > 0 ? Math.min(...prices) : row.basePriceCents,
      image: images[0],
      images,
      variants,
      sizes: variants.map((v) => v.size),
      inStock: variants.some((v) => v.stock > 0),
    };
  }

  protected toCard(detail: ProductDetail): ProductCard {
    return {
      id: detail.id,
      slug: detail.slug,
      name: detail.name,
      brand: detail.brand,
      category: detail.category,
      priceCents: detail.priceCents,
      image: detail.image,
      sizes: detail.sizes,
      inStock: detail.inStock,
    };
  }
}
