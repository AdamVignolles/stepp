import { $pageAdmin, adminRouterOptionsAtom } from "@alepha/ui/admin";
import { $hook, $inject, Alepha, z } from "alepha";
import { HttpError } from "alepha/server";
import { $client } from "alepha/server/links";
import { Package, ShoppingBag, Users } from "lucide-react";
import { createElement } from "react";

import type { AdminController } from "../../api/controllers/AdminController.ts";
import type { AdminProductEditPageProps } from "./AdminProductEditPage.tsx";
import ShopDashboardCard from "./ShopDashboardCard.tsx";

/**
 * Pages de la boutique dans l'espace /admin d'Alepha (cahier des charges §3).
 * Le shell /admin n'est ouvert qu'aux administrateurs ; chaque appel d'API
 * est en plus vérifié côté serveur (AdminController : rôle admin).
 */
export class ShopAdminRouter {
  protected readonly alepha = $inject(Alepha);
  protected readonly api = $client<AdminController>();

  protected readonly configure = $hook({
    on: "configure",
    handler: () => {
      this.alepha.set(adminRouterOptionsAtom, {
        dashboardCards: [
          {
            id: "stepp-shop",
            title: "Boutique",
            order: 10,
            can: () => this.api.adminStats.can(),
            render: () => createElement(ShopDashboardCard),
          },
        ],
      });
    },
  });

  products = $pageAdmin({
    path: "/produits",
    head: { title: "Produits" },
    nav: {
      label: "Produits",
      icon: createElement(Package),
      group: "Boutique",
      order: 100,
    },
    can: () => this.api.adminListProducts.can(),
    lazy: () => import("./AdminProductsPage.tsx"),
    loader: async () => ({
      list: await this.api.adminListProducts({ query: {} }),
    }),
  });

  productEdit = $pageAdmin({
    path: "/produits/:id",
    head: { title: "Produit" },
    nav: { hidden: true, label: "Produit" },
    can: () => this.api.adminGetProduct.can(),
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

  orders = $pageAdmin({
    path: "/commandes",
    head: { title: "Commandes" },
    nav: {
      label: "Commandes",
      icon: createElement(ShoppingBag),
      group: "Boutique",
      order: 110,
    },
    can: () => this.api.adminListOrders.can(),
    lazy: () => import("./AdminOrdersPage.tsx"),
    loader: async () => ({
      list: await this.api.adminListOrders({ query: {} }),
    }),
  });

  accounts = $pageAdmin({
    path: "/utilisateurs",
    head: { title: "Utilisateurs" },
    nav: {
      label: "Utilisateurs",
      icon: createElement(Users),
      group: "Boutique",
      order: 120,
    },
    can: () => this.api.adminListAccounts.can(),
    lazy: () => import("./AdminAccountsPage.tsx"),
    loader: async () => ({ list: await this.api.adminListAccounts() }),
  });
}
