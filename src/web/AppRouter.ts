import { z } from "alepha";
import type {
  MyProfileController,
  MySessionController,
} from "alepha/api/users";
import { $page } from "alepha/react/router";
import { $secure } from "alepha/security";
import { HttpError } from "alepha/server";
import { $client } from "alepha/server/links";

import type { CartController } from "../api/controllers/CartController.ts";
import type { OrdersController } from "../api/controllers/OrdersController.ts";
import type { ProductsController } from "../api/controllers/ProductsController.ts";
import type { CatalogueQuery } from "./pages/CataloguePage.tsx";
import type { OrderPageProps } from "./pages/OrderPage.tsx";
import type { ProductPageProps } from "./pages/ProductPage.tsx";

/**
 * Routes du site (cahier des charges §3).
 * J0 : accueil. J1 : /catalogue, /produit/:slug.
 * J2 : /panier, /commande/:id (connexion requise : un visiteur est
 *      renvoyé vers /auth/login puis ramené ici).
 * Espace client /compte : vue d'ensemble, profil, commandes, panier,
 * sécurité. /mes-commandes reste comme ancien lien vers l'historique.
 * Connexion (/auth/login), inscription (/auth/register) et /admin sont
 * fournis par @alepha/ui.
 */
export class AppRouter {
  protected readonly products = $client<ProductsController>();
  protected readonly carts = $client<CartController>();
  protected readonly orders = $client<OrdersController>();
  protected readonly me = $client<MyProfileController>();
  protected readonly mySessions = $client<MySessionController>();

  layout = $page({
    lazy: () => import("./components/SiteLayout.tsx"),
    children: (): any[] => [
      this.home,
      this.catalogue,
      this.product,
      this.cart,
      this.order,
      this.myOrders,
      this.account,
    ],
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

  cart = $page({
    path: "/panier",
    head: { title: "Panier · stepp" },
    use: [$secure()],
    lazy: () => import("./pages/CartPage.tsx"),
    loader: async () => ({ cart: await this.carts.getCart() }),
  });

  order = $page({
    path: "/commande/:id",
    head: { title: "Commande · stepp" },
    use: [$secure()],
    schema: { params: z.object({ id: z.text() }) },
    lazy: () => import("./pages/OrderPage.tsx"),
    loader: async ({ params }): Promise<OrderPageProps> => {
      try {
        return {
          order: await this.orders.getOrder({ params: { id: params.id } }),
        };
      } catch (error) {
        // Inconnue, mal formée ou à un autre client : même réponse.
        if (error instanceof HttpError && [400, 404].includes(error.status)) {
          return { order: undefined };
        }
        throw error;
      }
    },
  });

  /** Ancienne adresse de l'historique : même page que /compte/commandes. */
  myOrders = $page({
    path: "/mes-commandes",
    head: { title: "Mes commandes · stepp" },
    use: [$secure()],
    lazy: () => import("./pages/MyOrdersPage.tsx"),
    loader: async () => ({ orders: await this.orders.listMyOrders() }),
  });

  account = $page({
    path: "/compte",
    use: [$secure()],
    lazy: () => import("./account/AccountLayout.tsx"),
    loader: async () => ({ profile: await this.me.getMyProfile() }),
    children: (): any[] => [
      this.accountHome,
      this.accountProfile,
      this.accountOrders,
      this.accountCart,
      this.accountSecurity,
    ],
  });

  accountHome = $page({
    path: "/",
    head: { title: "Mon compte · stepp" },
    lazy: () => import("./account/AccountOverviewPage.tsx"),
    loader: async () => {
      const [profile, orders, cart] = await Promise.all([
        this.me.getMyProfile(),
        this.orders.listMyOrders(),
        this.carts.getCart(),
      ]);
      return { profile, orders, cart };
    },
  });

  accountProfile = $page({
    path: "/profil",
    head: { title: "Profil · Mon compte · stepp" },
    lazy: () => import("./account/AccountProfilePage.tsx"),
    loader: async () => ({ profile: await this.me.getMyProfile() }),
  });

  accountOrders = $page({
    path: "/commandes",
    head: { title: "Mes commandes · stepp" },
    lazy: () => import("./account/AccountOrdersPage.tsx"),
    loader: async () => ({ orders: await this.orders.listMyOrders() }),
  });

  accountCart = $page({
    path: "/panier",
    head: { title: "Panier · Mon compte · stepp" },
    lazy: () => import("./account/AccountCartPage.tsx"),
    loader: async () => ({ cart: await this.carts.getCart() }),
  });

  accountSecurity = $page({
    path: "/securite",
    head: { title: "Sécurité · Mon compte · stepp" },
    lazy: () => import("./account/AccountSecurityPage.tsx"),
    loader: async () => ({ sessions: await this.mySessions.listMySessions() }),
  });
}
