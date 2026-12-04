import { z } from "alepha";
import { $page } from "alepha/react/router";
import { $secure } from "alepha/security";
import { HttpError } from "alepha/server";
import { $client } from "alepha/server/links";

import type { AdminController } from "../../api/controllers/AdminController.ts";
import type { AdminProductEditPageProps } from "./AdminProductEditPage.tsx";

/**
 * Espace d'administration de la boutique (cahier des charges §3), avec sa
 * propre coquille claire (AdminLayout) plutôt que celle d'Alepha.
 * La page entière exige le rôle admin ; chaque appel d'API est en plus
 * vérifié côté serveur (AdminController : rôle admin).
 */
export class ShopAdminRouter {
  protected readonly api = $client<AdminController>();

  layout = $page({
    path: "/admin",
    use: [$secure({ roles: ["admin"] })],
    lazy: () => import("./AdminLayout.tsx"),
    // Compteurs de la barre latérale (stocks faibles, commandes à traiter).
    loader: async () => ({ counts: await this.api.adminStats() }),
    children: (): any[] => [
      this.dashboard,
      this.products,
      this.productEdit,
      this.orders,
      this.accounts,
    ],
  });

  dashboard = $page({
    path: "/",
    head: { title: "Tableau de bord · Admin stepp" },
    lazy: () => import("./AdminDashboardPage.tsx"),
    loader: async () => ({ data: await this.api.adminDashboard() }),
  });

  products = $page({
    path: "/produits",
    head: { title: "Produits · Admin stepp" },
    schema: { query: z.object({ q: z.text().optional() }) },
    lazy: () => import("./AdminProductsPage.tsx"),
    loader: async ({ query }) => ({
      list: await this.api.adminListProducts({ query: {} }),
      q: query.q?.trim() ?? "",
    }),
  });

  productEdit = $page({
    path: "/produits/:id",
    head: { title: "Produit · Admin stepp" },
    schema: { params: z.object({ id: z.text() }) },
    lazy: () => import("./AdminProductEditPage.tsx"),
    loader: async ({ params }): Promise<AdminProductEditPageProps> => {
      const refs = await this.api.adminRefs();
      if (params.id === "nouveau") return { refs };
      try {
        return {
          refs,
          product: await this.api.adminGetProduct({
            params: { id: params.id },
          }),
        };
      } catch (error) {
        if (error instanceof HttpError && [400, 404].includes(error.status)) {
          return { refs, notFound: true };
        }
        throw error;
      }
    },
  });

  orders = $page({
    path: "/commandes",
    head: { title: "Commandes · Admin stepp" },
    lazy: () => import("./AdminOrdersPage.tsx"),
    loader: async () => ({
      list: await this.api.adminListOrders({ query: {} }),
    }),
  });

  accounts = $page({
    path: "/utilisateurs",
    head: { title: "Utilisateurs · Admin stepp" },
    lazy: () => import("./AdminAccountsPage.tsx"),
    loader: async () => ({ list: await this.api.adminListAccounts() }),
  });
}
