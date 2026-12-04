import { $module } from "alepha";
import { AlephaApiUsers } from "alepha/api/users";
import { AlephaOrm } from "alepha/orm";

import { ProductsController } from "./controllers/ProductsController.ts";
import { Realm } from "./Realm.ts";
import { CatalogService } from "./services/CatalogService.ts";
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
  services: [Realm, CatalogService, SeedService, ProductsController],
});
