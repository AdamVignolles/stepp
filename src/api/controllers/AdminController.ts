import { $inject, z } from "alepha";
import { $secure } from "alepha/security";
import { $action } from "alepha/server";

import {
  adminAccountListSchema,
  adminAccountPatchSchema,
  adminDashboardSchema,
  adminOrderListQuerySchema,
  adminOrderListSchema,
  adminOrderSchema,
  adminOrderStatusBodySchema,
  adminProductBodySchema,
  adminProductDetailSchema,
  adminProductListQuerySchema,
  adminProductListSchema,
  adminProductPatchSchema,
  adminRefsSchema,
  adminStatsSchema,
  adminVariantBodySchema,
  adminVariantPatchSchema,
} from "../schemas/adminSchemas.ts";
import { AdminService } from "../services/AdminService.ts";

/**
 * API d'administration. Toutes les actions portent `$secure({ roles:
 * ["admin"] })` : un client connecté reçoit 403, un visiteur 401, quelle que
 * soit l'interface qui appelle.
 */
export class AdminController {
  protected readonly service = $inject(AdminService);

  /** Garde commune : rôle admin exigé par le serveur. */
  protected readonly admin = () => $secure({ roles: ["admin"] });
  protected readonly idParams = z.object({ id: z.uuid() });

  adminStats = $action({
    method: "GET",
    path: "/admin/stats",
    use: [this.admin()],
    schema: { response: adminStatsSchema },
    handler: () => this.service.stats(),
  });

  adminDashboard = $action({
    method: "GET",
    path: "/admin/dashboard",
    use: [this.admin()],
    schema: { response: adminDashboardSchema },
    handler: () => this.service.dashboard(),
  });

  adminRefs = $action({
    method: "GET",
    path: "/admin/refs",
    use: [this.admin()],
    schema: { response: adminRefsSchema },
    handler: () => this.service.refs(),
  });

  adminListProducts = $action({
    method: "GET",
    path: "/admin/products",
    use: [this.admin()],
    schema: {
      query: adminProductListQuerySchema,
      response: adminProductListSchema,
    },
    handler: ({ query }) => this.service.listProducts(query),
  });

  adminGetProduct = $action({
    method: "GET",
    path: "/admin/products/:id",
    use: [this.admin()],
    schema: { params: this.idParams, response: adminProductDetailSchema },
    handler: ({ params }) => this.service.getProduct(params.id),
  });

  adminCreateProduct = $action({
    method: "POST",
    path: "/admin/products",
    use: [this.admin()],
    schema: {
      body: adminProductBodySchema,
      response: adminProductDetailSchema,
    },
    handler: ({ body }) => this.service.createProduct(body),
  });

  adminUpdateProduct = $action({
    method: "PATCH",
    path: "/admin/products/:id",
    use: [this.admin()],
    schema: {
      params: this.idParams,
      body: adminProductPatchSchema,
      response: adminProductDetailSchema,
    },
    handler: ({ params, body }) => this.service.updateProduct(params.id, body),
  });

  adminRemoveProduct = $action({
    method: "DELETE",
    path: "/admin/products/:id",
    use: [this.admin()],
    schema: {
      params: this.idParams,
      response: z.object({ archived: z.boolean() }),
    },
    handler: ({ params }) => this.service.removeProduct(params.id),
  });

  adminAddVariant = $action({
    method: "POST",
    path: "/admin/products/:id/variants",
    use: [this.admin()],
    schema: {
      params: this.idParams,
      body: adminVariantBodySchema,
      response: adminProductDetailSchema,
    },
    handler: ({ params, body }) => this.service.addVariant(params.id, body),
  });

  adminUpdateVariant = $action({
    method: "PATCH",
    path: "/admin/variants/:id",
    use: [this.admin()],
    schema: {
      params: this.idParams,
      body: adminVariantPatchSchema,
      response: adminProductDetailSchema,
    },
    handler: ({ params, body }) => this.service.updateVariant(params.id, body),
  });

  adminRemoveVariant = $action({
    method: "DELETE",
    path: "/admin/variants/:id",
    use: [this.admin()],
    schema: { params: this.idParams, response: adminProductDetailSchema },
    handler: ({ params }) => this.service.removeVariant(params.id),
  });

  adminListOrders = $action({
    method: "GET",
    path: "/admin/orders",
    use: [this.admin()],
    schema: {
      query: adminOrderListQuerySchema,
      response: adminOrderListSchema,
    },
    handler: ({ query }) => this.service.listOrders(query),
  });

  adminSetOrderStatus = $action({
    method: "PATCH",
    path: "/admin/orders/:id/status",
    use: [this.admin()],
    schema: {
      params: this.idParams,
      body: adminOrderStatusBodySchema,
      response: adminOrderSchema,
    },
    handler: ({ params, body }) =>
      this.service.setOrderStatus(params.id, body.status),
  });

  adminListAccounts = $action({
    method: "GET",
    path: "/admin/accounts",
    use: [this.admin()],
    schema: { response: adminAccountListSchema },
    handler: ({ user }) => this.service.listAccounts(user.id),
  });

  adminSetAccountEnabled = $action({
    method: "PATCH",
    path: "/admin/accounts/:id",
    use: [this.admin()],
    schema: {
      params: this.idParams,
      body: adminAccountPatchSchema,
      response: adminAccountListSchema,
    },
    handler: ({ user, params, body }) =>
      this.service.setAccountEnabled(user.id, params.id, body.enabled),
  });
}
