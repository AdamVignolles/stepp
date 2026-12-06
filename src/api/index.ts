import { $module } from "alepha";
import { AlephaApiUsers } from "alepha/api/users";
import { AlephaOrm } from "alepha/orm";

import { AdminController } from "./controllers/AdminController.ts";
import { CartController } from "./controllers/CartController.ts";
import { OrdersController } from "./controllers/OrdersController.ts";
import { ProductsController } from "./controllers/ProductsController.ts";
import { Realm } from "./Realm.ts";
import { AdminAccountService } from "./services/AdminAccountService.ts";
import { AdminService } from "./services/AdminService.ts";
import { CartService } from "./services/CartService.ts";
import { CatalogService } from "./services/CatalogService.ts";
import { OrderService } from "./services/OrderService.ts";
import { SeedService } from "./services/SeedService.ts";

/**
 * API de la boutique. Les comptes, la connexion et les rôles viennent de
 * AlephaApiUsers (Realm.ts) ; les 9 tables de la boutique sont dans entities/.
 *
 * En développement, DATABASE_SYNC pousse le schéma tout seul. Avant un
 * déploiement : `alepha db migrations create`.
 */
export const ApiModule = $module({
  name: "stepp.api",
  imports: [AlephaOrm, AlephaApiUsers],
  services: [
    Realm,
    CatalogService,
    CartService,
    OrderService,
    SeedService,
    AdminService,
    AdminAccountService,
    ProductsController,
    CartController,
    OrdersController,
    AdminController,
  ],
});
