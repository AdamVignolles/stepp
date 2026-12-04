import { $inject } from "alepha";
import { users } from "alepha/api/users";
import { $repository, DatabaseProvider, sql } from "alepha/orm";
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from "alepha/server";

import { brands } from "../entities/brands.ts";
import { categories } from "../entities/categories.ts";
import { orderItems } from "../entities/orderItems.ts";
import { type Order, type OrderStatus, orders } from "../entities/orders.ts";
import { productImages } from "../entities/productImages.ts";
import { type Product, products } from "../entities/products.ts";
import { productVariants } from "../entities/productVariants.ts";
import type {
  AdminAccountList,
  AdminDashboard,
  AdminOrder,
  AdminOrderList,
  AdminProductBody,
  AdminProductDetail,
  AdminProductList,
  AdminProductPatch,
  AdminRefs,
  AdminStats,
  AdminVariantBody,
  AdminVariantPatch,
} from "../schemas/adminSchemas.ts";
import { OrderService } from "./OrderService.ts";
import { SeedService } from "./SeedService.ts";

/**
 * Espace d'administration (cahier des charges §4.4). Chaque méthode est
 * appelée par AdminController, dont toutes les actions exigent le rôle
 * `admin` côté serveur.
 */
export class AdminService {
  protected readonly db = $inject(DatabaseProvider);
  protected readonly orderService = $inject(OrderService);
  protected readonly seed = $inject(SeedService);
  protected readonly products = $repository(products);
  protected readonly variants = $repository(productVariants);
  protected readonly images = $repository(productImages);
  protected readonly brands = $repository(brands);
  protected readonly categories = $repository(categories);
  protected readonly orders = $repository(orders);
  protected readonly orderItems = $repository(orderItems);
  protected readonly users = $repository(users);

  /** En dessous de ce stock, une pointure est signalée « stock faible ». */
  readonly lowStockThreshold = 3;

  /* ------------------------------------------------------------------ */
  /* Produits                                                            */
  /* ------------------------------------------------------------------ */

  async refs(): Promise<AdminRefs> {
    const [b, c] = await Promise.all([
      this.brands.findMany({ orderBy: { column: "name", direction: "asc" } }),
      this.categories.findMany({
        orderBy: { column: "name", direction: "asc" },
      }),
    ]);
    const ref = (r: { id: string; name: string; slug: string }) => ({
      id: r.id,
      name: r.name,
      slug: r.slug,
    });
    return { brands: b.map(ref), categories: c.map(ref) };
  }

  /** Tous les produits, brouillons et archivés compris. */
  async listProducts(query: {
    q?: string;
    status?: Product["status"];
  }): Promise<AdminProductList> {
    const [rows, refs, variants, images] = await Promise.all([
      this.products.findMany({
        where: query.status ? { status: { eq: query.status } } : {},
        orderBy: { column: "updatedAt", direction: "desc" },
      }),
      this.refs(),
      this.variants.findMany({}),
      this.images.findMany({
        orderBy: { column: "position", direction: "asc" },
      }),
    ]);
    const brandOf = new Map(refs.brands.map((b) => [b.id, b]));
    const categoryOf = new Map(refs.categories.map((c) => [c.id, c]));
    const q = query.q?.trim().toLowerCase();

    return {
      items: rows
        .map((p) => {
          const own = variants.filter((v) => v.productId === p.id);
          const brand = brandOf.get(p.brandId);
          const category = categoryOf.get(p.categoryId);
          if (!brand || !category) return undefined;
          return {
            id: p.id,
            slug: p.slug,
            name: p.name,
            brand,
            category,
            basePriceCents: p.basePriceCents,
            status: p.status,
            image: images.find((i) => i.productId === p.id)?.imageUrl,
            variantCount: own.length,
            totalStock: own.reduce((n, v) => n + v.stock, 0),
            lowStock: own.some((v) => v.stock < this.lowStockThreshold),
            updatedAt: p.updatedAt,
          };
        })
        .filter((p) => p !== undefined)
        .filter(
          (p) =>
            !q ||
            p.name.toLowerCase().includes(q) ||
            p.brand.name.toLowerCase().includes(q),
        ),
    };
  }

  async getProduct(id: string): Promise<AdminProductDetail> {
    const product = await this.products.findById(id).catch(() => undefined);
    if (!product) throw new NotFoundError("Produit introuvable");
    const [variants, images] = await Promise.all([
      this.variants.findMany({
        where: { productId: { eq: id } },
        orderBy: { column: "size", direction: "asc" },
      }),
      this.images.findMany({
        where: { productId: { eq: id } },
        orderBy: { column: "position", direction: "asc" },
      }),
    ]);
    const image = images[0];
    const ordered = await this.orderedVariantIds(variants.map((v) => v.id));
    return {
      id: product.id,
      slug: product.slug,
      name: product.name,
      description: product.description,
      brandId: product.brandId,
      categoryId: product.categoryId,
      basePriceCents: product.basePriceCents,
      status: product.status,
      imageUrl: image?.imageUrl,
      ordered: ordered.size > 0,
      variants: variants.map((v) => ({
        id: v.id,
        sku: v.sku,
        size: v.size,
        stock: v.stock,
        priceOverrideCents: v.priceOverrideCents ?? undefined,
        ordered: ordered.has(v.id),
      })),
    };
  }

  async createProduct(body: AdminProductBody): Promise<AdminProductDetail> {
    const brand = await this.requireBrand(body.brandId);
    await this.requireCategory(body.categoryId);
    const slug = this.seed.slugify(`${brand.name} ${body.name}`);
    await this.assertSlugFree(slug);

    return this.db.transactional(async () => {
      const product = await this.products.create({
        name: body.name.trim(),
        slug,
        brandId: body.brandId,
        categoryId: body.categoryId,
        description: body.description ?? "",
        basePriceCents: body.basePriceCents,
        status: body.status,
      });
      if (body.imageUrl?.trim()) {
        await this.images.create({
          productId: product.id,
          imageUrl: body.imageUrl.trim(),
          altText: `${brand.name} ${body.name}`,
          position: 0,
        });
      }
      return this.getProduct(product.id);
    });
  }

  async updateProduct(
    id: string,
    patch: AdminProductPatch,
  ): Promise<AdminProductDetail> {
    const current = await this.getProduct(id);
    if (patch.brandId) await this.requireBrand(patch.brandId);
    if (patch.categoryId) await this.requireCategory(patch.categoryId);
    if (patch.status === "active" && current.variants.length === 0) {
      throw new ConflictError(
        "Ajoutez au moins une pointure avant de mettre le produit en ligne",
      );
    }

    return this.db.transactional(async () => {
      await this.products.updateById(id, {
        ...(patch.name !== undefined && { name: patch.name.trim() }),
        ...(patch.brandId !== undefined && { brandId: patch.brandId }),
        ...(patch.categoryId !== undefined && { categoryId: patch.categoryId }),
        ...(patch.description !== undefined && {
          description: patch.description,
        }),
        ...(patch.basePriceCents !== undefined && {
          basePriceCents: patch.basePriceCents,
        }),
        ...(patch.status !== undefined && { status: patch.status }),
      });
      if (patch.imageUrl !== undefined) {
        await this.images.deleteMany({ productId: { eq: id } });
        if (patch.imageUrl.trim()) {
          await this.images.create({
            productId: id,
            imageUrl: patch.imageUrl.trim(),
            altText: patch.name ?? current.name,
            position: 0,
          });
        }
      }
      return this.getProduct(id);
    });
  }

  /**
   * Retire un produit du catalogue. Déjà commandé, il est archivé (les
   * commandes passées gardent leur historique) ; jamais commandé, il est
   * supprimé avec ses pointures et ses images.
   */
  async removeProduct(id: string): Promise<{ archived: boolean }> {
    const product = await this.getProduct(id);
    if (product.ordered) {
      await this.products.updateById(id, { status: "archived" });
      return { archived: true };
    }
    await this.products.deleteById(id);
    return { archived: false };
  }

  /* ------------------------------------------------------------------ */
  /* Pointures et stock                                                  */
  /* ------------------------------------------------------------------ */

  async addVariant(
    productId: string,
    body: AdminVariantBody,
  ): Promise<AdminProductDetail> {
    const product = await this.getProduct(productId);
    this.assertHalfSize(body.size);
    if (product.variants.some((v) => v.size === body.size)) {
      throw new ConflictError(`La pointure ${body.size} existe déjà`);
    }
    const sku = (
      body.sku?.trim() ||
      `${product.slug}-${String(body.size).replace(".", "-")}`
    ).toUpperCase();
    await this.assertSkuFree(sku);
    await this.variants.create({
      productId,
      size: body.size,
      sku,
      stock: body.stock,
      priceOverrideCents: body.priceOverrideCents,
    });
    return this.getProduct(productId);
  }

  async updateVariant(
    variantId: string,
    patch: AdminVariantPatch,
  ): Promise<AdminProductDetail> {
    const variant = await this.requireVariant(variantId);
    const sku = patch.sku?.trim().toUpperCase();
    if (sku && sku !== variant.sku) await this.assertSkuFree(sku);
    await this.variants.updateById(variantId, {
      ...(patch.stock !== undefined && { stock: patch.stock }),
      ...(sku && { sku }),
      ...(patch.priceOverrideCents !== undefined && {
        priceOverrideCents: patch.priceOverrideCents as number | undefined,
      }),
    });
    return this.getProduct(variant.productId);
  }

  /** Une pointure déjà commandée se garde (stock à 0) : la commande la référence. */
  async removeVariant(variantId: string): Promise<AdminProductDetail> {
    const variant = await this.requireVariant(variantId);
    const ordered = await this.orderedVariantIds([variantId]);
    if (ordered.size > 0) {
      throw new ConflictError(
        "Cette pointure a déjà été commandée : mettez son stock à 0 plutôt que de la supprimer",
      );
    }
    await this.variants.deleteById(variantId);
    return this.getProduct(variant.productId);
  }

  /* ------------------------------------------------------------------ */
  /* Commandes                                                           */
  /* ------------------------------------------------------------------ */

  async listOrders(query: { status?: OrderStatus }): Promise<AdminOrderList> {
    const rows = await this.orders.findMany({
      where: query.status ? { status: { eq: query.status } } : {},
      orderBy: { column: "createdAt", direction: "desc" },
    });
    const owners = await this.usersById(rows.map((o) => o.userId));
    return {
      items: await Promise.all(rows.map((o) => this.toAdminOrder(o, owners))),
    };
  }

  /**
   * Change le statut si la transition est permise (OrderService.transitions).
   * Annuler une commande remet ses paires en stock, dans la même transaction.
   */
  async setOrderStatus(
    orderId: string,
    status: OrderStatus,
  ): Promise<AdminOrder> {
    return this.db.transactional(async () => {
      const order = await this.orders.findById(orderId).catch(() => undefined);
      if (!order) throw new NotFoundError("Commande introuvable");
      if (!this.orderService.canTransition(order.status, status)) {
        throw new ConflictError(
          `Passage de « ${order.status} » à « ${status} » non autorisé`,
        );
      }
      // Garde contre deux changements simultanés : seul le premier passe.
      const changed = await this.orders.updateMany(
        { id: { eq: orderId }, status: { eq: order.status } },
        { status },
      );
      if (changed.length === 0) {
        throw new ConflictError(
          "La commande vient d'être modifiée, rechargez la page",
        );
      }
      if (status === "cancelled") {
        const t = this.variants.table;
        const lines = await this.orderItems.findMany({
          where: { orderId: { eq: orderId } },
        });
        for (const line of lines) {
          if (!line.variantId) continue; // pointure supprimée depuis
          await this.variants.updateMany(
            { id: { eq: line.variantId } },
            { stock: sql`${t.stock} + ${line.quantity}` as never },
          );
        }
      }
      const updated = { ...order, status };
      return this.toAdminOrder(updated, await this.usersById([updated.userId]));
    });
  }

  /* ------------------------------------------------------------------ */
  /* Comptes                                                             */
  /* ------------------------------------------------------------------ */

  async listAccounts(selfId: string): Promise<AdminAccountList> {
    const [rows, allOrders] = await Promise.all([
      this.users.findMany({
        orderBy: { column: "createdAt", direction: "desc" },
      }),
      this.orders.findMany({}),
    ]);
    return {
      items: rows.map((u) => ({
        id: u.id,
        email: u.email ?? undefined,
        name: this.displayName(u),
        roles: u.roles,
        enabled: u.enabled,
        createdAt: u.createdAt,
        orderCount: allOrders.filter((o) => o.userId === u.id).length,
        isSelf: u.id === selfId,
      })),
    };
  }

  /**
   * Active ou désactive un compte client. Un compte désactivé ne peut plus
   * se connecter ni prolonger sa session. L'administrateur ne peut pas se
   * désactiver lui-même, ni désactiver un autre administrateur.
   */
  async setAccountEnabled(
    selfId: string,
    userId: string,
    enabled: boolean,
  ): Promise<AdminAccountList> {
    if (userId === selfId && !enabled) {
      throw new ForbiddenError(
        "Vous ne pouvez pas désactiver votre propre compte",
      );
    }
    const user = await this.users.findById(userId).catch(() => undefined);
    if (!user) throw new NotFoundError("Compte introuvable");
    if (!enabled && user.roles.includes("admin")) {
      throw new ForbiddenError(
        "Un compte administrateur ne se désactive pas ici",
      );
    }
    await this.users.updateById(userId, { enabled });
    return this.listAccounts(selfId);
  }

  /* ------------------------------------------------------------------ */
  /* Tableau de bord                                                     */
  /* ------------------------------------------------------------------ */

  async stats(): Promise<AdminStats> {
    const [productRows, variants, orderRows, accountRows] = await Promise.all([
      this.products.findMany({}),
      this.variants.findMany({}),
      this.orders.findMany({}),
      this.users.findMany({}),
    ]);
    const activeIds = new Set(
      productRows.filter((p) => p.status === "active").map((p) => p.id),
    );
    const customers = accountRows.filter((u) => !u.roles.includes("admin"));
    const kept = orderRows.filter((o) => o.status !== "cancelled");
    return {
      activeProducts: activeIds.size,
      draftProducts: productRows.filter((p) => p.status === "draft").length,
      lowStockVariants: variants.filter(
        (v) => activeIds.has(v.productId) && v.stock < this.lowStockThreshold,
      ).length,
      ordersToHandle: orderRows.filter((o) =>
        ["pending", "confirmed", "preparing"].includes(o.status),
      ).length,
      ordersTotal: orderRows.length,
      revenueCents: kept.reduce((n, o) => n + o.totalCents, 0),
      customers: customers.length,
      disabledCustomers: customers.filter((u) => !u.enabled).length,
    };
  }

  /**
   * Tableau de bord : chiffres clés, ventes des 14 derniers jours (hors
   * commandes annulées), 5 dernières commandes et pointures en stock faible
   * des produits en ligne.
   */
  async dashboard(): Promise<AdminDashboard> {
    const [stats, orderRows, productRows, variants, brandRows] =
      await Promise.all([
        this.stats(),
        this.orders.findMany({
          orderBy: { column: "createdAt", direction: "desc" },
        }),
        this.products.findMany({ where: { status: { eq: "active" } } }),
        this.variants.findMany({
          where: { stock: { lt: this.lowStockThreshold } },
          orderBy: { column: "stock", direction: "asc" },
        }),
        this.brands.findMany({}),
      ]);

    const today = new Date();
    const days = Array.from({ length: 14 }, (_, i) => {
      const d = new Date(
        Date.UTC(
          today.getUTCFullYear(),
          today.getUTCMonth(),
          today.getUTCDate() - 13 + i,
        ),
      );
      return { day: d.toISOString().slice(0, 10), orders: 0, revenueCents: 0 };
    });
    const byDay = new Map(days.map((d) => [d.day, d]));
    for (const o of orderRows) {
      const point = byDay.get(new Date(o.createdAt).toISOString().slice(0, 10));
      if (point && o.status !== "cancelled") {
        point.orders += 1;
        point.revenueCents += o.totalCents;
      }
    }

    const recent = orderRows.slice(0, 5);
    const owners = await this.usersById(recent.map((o) => o.userId));
    const productOf = new Map(productRows.map((p) => [p.id, p]));
    const brandOf = new Map(brandRows.map((b) => [b.id, b.name]));

    return {
      stats,
      days,
      recentOrders: await Promise.all(
        recent.map((o) => this.toAdminOrder(o, owners)),
      ),
      lowStock: variants
        .filter((v) => productOf.has(v.productId))
        .slice(0, 8)
        .map((v) => {
          const p = productOf.get(v.productId)!;
          return {
            productId: p.id,
            productName: p.name,
            brandName: brandOf.get(p.brandId) ?? "",
            size: v.size,
            stock: v.stock,
          };
        }),
    };
  }

  /* ------------------------------------------------------------------ */

  protected async toAdminOrder(
    order: Order,
    owners: Map<
      string,
      {
        email?: string | null;
        firstName?: string | null;
        lastName?: string | null;
        username?: string | null;
      }
    >,
  ): Promise<AdminOrder> {
    const view = await this.orderService.getForUser(
      order.userId,
      order.id,
      true,
    );
    const owner = owners.get(order.userId);
    return {
      ...view,
      customer: {
        id: order.userId,
        email: owner?.email ?? undefined,
        name: owner ? this.displayName(owner) : "Compte supprimé",
      },
      next: this.orderService.transitions[order.status],
    };
  }

  protected async usersById(ids: string[]) {
    const unique = [...new Set(ids)];
    if (unique.length === 0) return new Map();
    const rows = await this.users.findMany({
      where: { id: { inArray: unique } },
    });
    return new Map(rows.map((u) => [u.id, u]));
  }

  protected displayName(u: {
    firstName?: string | null;
    lastName?: string | null;
    username?: string | null;
    email?: string | null;
  }): string {
    const full = [u.firstName, u.lastName].filter(Boolean).join(" ");
    return full || u.username || u.email || "—";
  }

  protected async orderedVariantIds(ids: string[]): Promise<Set<string>> {
    if (ids.length === 0) return new Set();
    const rows = await this.orderItems.findMany({
      where: { variantId: { inArray: ids } },
    });
    return new Set(
      rows.map((r) => r.variantId).filter((v) => v !== undefined && v !== null),
    );
  }

  protected async requireVariant(id: string) {
    const variant = await this.variants.findById(id).catch(() => undefined);
    if (!variant) throw new NotFoundError("Pointure introuvable");
    return variant;
  }

  protected async requireBrand(id: string) {
    const brand = await this.brands.findById(id).catch(() => undefined);
    if (!brand) throw new BadRequestError("Marque inconnue");
    return brand;
  }

  protected async requireCategory(id: string) {
    const category = await this.categories.findById(id).catch(() => undefined);
    if (!category) throw new BadRequestError("Catégorie inconnue");
    return category;
  }

  protected async assertSlugFree(slug: string) {
    if (await this.products.findOne({ where: { slug: { eq: slug } } })) {
      throw new ConflictError("Un produit de cette marque porte déjà ce nom");
    }
  }

  protected async assertSkuFree(sku: string) {
    if (await this.variants.findOne({ where: { sku: { eq: sku } } })) {
      throw new ConflictError(`Le SKU ${sku} est déjà utilisé`);
    }
  }

  /** Pointures entières ou demi-pointures (42, 42.5). */
  protected assertHalfSize(size: number) {
    if (!Number.isInteger(size * 2)) {
      throw new BadRequestError("Pointure entière ou demi-pointure uniquement");
    }
  }
}
