import { AccountDialog } from "@alepha/ui/account";
import { AdminRouter } from "@alepha/ui/admin";
import { AuthRouter } from "@alepha/ui/auth";
import { $module } from "alepha";
import { AlephaReactAuth } from "alepha/react/auth";
import { AlephaReactI18n } from "alepha/react/i18n";
import { AlephaReactUi } from "alepha/react/ui";

import { ShopAdminRouter } from "./admin/ShopAdminRouter.ts";
import { AppRouter } from "./AppRouter.ts";

/**
 * The two routers mount their own pages (/auth/* and /admin/*), and
 * AccountDialog declares the account dialog the user menu opens, drawn by the
 * layout's DialogProvider: there is nothing to declare beyond listing them.
 *
 * Each page and section hides itself when the action behind it is missing
 * from /api/_links, so deleting a module from ApiModule removes its screens
 * too rather than leaving a link to a 404. Drop one from this list when you
 * want the whole surface gone.
 */
export const WebModule = $module({
  name: "stepp.web",
  imports: [AlephaReactAuth, AlephaReactI18n, AlephaReactUi],
  services: [
    AppRouter,
    AuthRouter,
    AccountDialog,
    AdminRouter,
    ShopAdminRouter,
  ],
});
