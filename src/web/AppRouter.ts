import { $page } from "alepha/react/router";
import { $client } from "alepha/server/links";

import type { ProductsController } from "../api/controllers/ProductsController.ts";

/**
 * Routes du site (cahier des charges §3). J0 : accueil. Viendront en J1 :
 * /catalogue, /produit/:id ; en J2 : /panier, /commande/:id, /mes-commandes.
 * Connexion, inscription et /admin sont fournis par @alepha/ui.
 */
export class AppRouter {
  protected readonly products = $client<ProductsController>();

  layout = $page({
    lazy: () => import("./components/SiteLayout.tsx"),
    children: (): any[] => [this.home],
  });

  home = $page({
    path: "/",
    head: { title: "stepp · chaussures" },
    lazy: () => import("./pages/HomePage.tsx"),
    loader: async () => {
      const list = await this.products.listProducts({
        query: { limit: 8 },
      });
      return { newest: list.items, total: list.total };
    },
  });
}
