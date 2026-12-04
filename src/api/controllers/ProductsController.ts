import { $inject, z } from "alepha";
import { $action } from "alepha/server";

import {
  catalogueFiltersSchema,
  productDetailSchema,
  productListQuerySchema,
  productListSchema,
} from "../schemas/productSchemas.ts";
import { CatalogService } from "../services/CatalogService.ts";

/** API publique du catalogue (cahier des charges §7). */
export class ProductsController {
  protected readonly catalog = $inject(CatalogService);

  listProducts = $action({
    method: "GET",
    path: "/products",
    schema: {
      query: productListQuerySchema,
      response: productListSchema,
    },
    handler: ({ query }) => this.catalog.list(query),
  });

  getCatalogueFilters = $action({
    method: "GET",
    path: "/catalogue/filters",
    schema: { response: catalogueFiltersSchema },
    handler: () => this.catalog.filters(),
  });

  getProduct = $action({
    method: "GET",
    path: "/products/:id",
    schema: {
      params: z.object({ id: z.text() }),
      response: productDetailSchema,
    },
    handler: ({ params }) => this.catalog.getBySlugOrId(params.id),
  });
}
