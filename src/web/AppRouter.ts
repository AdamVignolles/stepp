import { z } from "alepha";
import { $page } from "alepha/react/router";
import { HttpError } from "alepha/server";
import { $client } from "alepha/server/links";

import type { ProductsController } from "../api/controllers/ProductsController.ts";
import type { CatalogueQuery } from "./pages/CataloguePage.tsx";
import type { ProductPageProps } from "./pages/ProductPage.tsx";

/**
 * Routes du site (cahier des charges §3).
 * J0 : accueil. J1 : /catalogue, /produit/:slug.
 * J2 : /panier, /commande/:id, /mes-commandes.
 * Connexion (/auth/login), inscription (/auth/register) et /admin sont
 * fournis par @alepha/ui.
 */
export class AppRouter {
  protected readonly products = $client<ProductsController>();

  layout = $page({
    lazy: () => import("./components/SiteLayout.tsx"),
    children: (): any[] => [this.home, this.catalogue, this.product],
  });

  home = $page({
    path: "/",
    head: { title: "stepp · chaussures" },
    lazy: () => import("./pages/HomePage.tsx"),
    loader: async () => {
      const list = await this.products.listProducts({ query: { limit: 8 } });
      return { newest: list.items, total: list.total };
    },
  });

  catalogue = $page({
    path: "/catalogue",
    head: { title: "Catalogue · stepp" },
    schema: {
      // Lus comme du texte : un champ laissé vide dans le formulaire arrive
      // en "" et doit valoir "pas de filtre", pas 0. Prix en euros et page à
      // partir de 1 dans l'URL ; convertis pour l'API dans le loader.
      query: z.object({
        q: z.text().optional(),
        brand: z.text().optional(),
        category: z.text().optional(),
        size: z.text().optional(),
        min: z.text().optional(),
        max: z.text().optional(),
        sort: z.text().optional(),
        page: z.text().optional(),
      }),
    },
    lazy: () => import("./pages/CataloguePage.tsx"),
    loader: async ({ query: raw }) => {
      const query = this.readCatalogueQuery(raw);
      const apiQuery: Record<string, unknown> = {
        page: (query.page ?? 1) - 1,
        limit: 12,
      };
      if (query.q) apiQuery.q = query.q;
      if (query.brand) apiQuery.brand = query.brand;
      if (query.category) apiQuery.category = query.category;
      if (query.size !== undefined) apiQuery.size = query.size;
      if (query.min !== undefined)
        apiQuery.minPrice = Math.round(query.min * 100);
      if (query.max !== undefined)
        apiQuery.maxPrice = Math.round(query.max * 100);
      if (query.sort) apiQuery.sort = query.sort;

      const [list, filters] = await Promise.all([
        this.products.listProducts({ query: apiQuery }),
        this.products.getCatalogueFilters(),
      ]);
      return { list, filters, query };
    },
  });

  /** Nettoie les paramètres d'URL du catalogue : vides et invalides ignorés. */
  protected readCatalogueQuery(raw: Record<string, string | undefined>) {
    const text = (v?: string) => (v?.trim() ? v.trim() : undefined);
    const num = (v?: string) => {
      const n = Number(text(v)?.replace(",", "."));
      return text(v) !== undefined && Number.isFinite(n) && n >= 0
        ? n
        : undefined;
    };
    const sorts = ["new", "price", "-price", "name"] as const;
    const sort = sorts.find((s) => s === raw.sort);
    const page = num(raw.page);
    const query: CatalogueQuery = {
      q: text(raw.q),
      brand: text(raw.brand),
      category: text(raw.category),
      size: num(raw.size),
      min: num(raw.min),
      max: num(raw.max),
      sort,
      page: page !== undefined && page >= 1 ? Math.floor(page) : undefined,
    };
    return query;
  }

  product = $page({
    path: "/produit/:slug",
    schema: { params: z.object({ slug: z.text() }) },
    head: (props: ProductPageProps) => ({
      title: props.product
        ? `${props.product.name} · ${props.product.brand.name} · stepp`
        : "Produit introuvable · stepp",
    }),
    lazy: () => import("./pages/ProductPage.tsx"),
    loader: async ({ params }): Promise<ProductPageProps> => {
      try {
        return {
          product: await this.products.getProduct({
            params: { id: params.slug },
          }),
        };
      } catch (error) {
        // Produit inconnu ou archivé : page « introuvable » plutôt que l'erreur brute.
        if (error instanceof HttpError && error.status === 404) {
          return { product: undefined };
        }
        throw error;
      }
    },
  });
}
