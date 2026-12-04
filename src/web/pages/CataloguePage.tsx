import { Link } from "alepha/react/router";

import type {
  CatalogueFilters,
  ProductList,
} from "../../api/schemas/productSchemas.ts";
import EmptyState from "../components/EmptyState.tsx";
import Filters from "../components/Filters.tsx";
import ProductCard from "../components/ProductCard.tsx";

/** Paramètres d'URL de /catalogue (prix en euros, page à partir de 1). */
export interface CatalogueQuery {
  q?: string;
  brand?: string;
  category?: string;
  size?: number;
  min?: number;
  max?: number;
  sort?: "new" | "price" | "-price" | "name";
  page?: number;
}

export interface CataloguePageProps {
  list: ProductList;
  filters: CatalogueFilters;
  query: CatalogueQuery;
}

const sorts: { value: NonNullable<CatalogueQuery["sort"]>; label: string }[] = [
  { value: "new", label: "Nouveautés" },
  { value: "price", label: "Prix croissant" },
  { value: "-price", label: "Prix décroissant" },
  { value: "name", label: "Nom" },
];

/** URL du catalogue avec la requête courante modifiée. */
const hrefWith = (query: CatalogueQuery, patch: Partial<CatalogueQuery>) => {
  const merged: Record<string, string | number | undefined> = {
    ...query,
    ...patch,
  };
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(merged)) {
    if (value === undefined || value === "" || value === null) continue;
    if (key === "page" && value === 1) continue;
    params.set(key, String(value));
  }
  const qs = params.toString();
  return qs ? `/catalogue?${qs}` : "/catalogue";
};

const CataloguePage = ({ list, filters, query }: CataloguePageProps) => {
  const page = list.page + 1;
  const title = query.category
    ? (filters.categories.find((c) => c.slug === query.category)?.name ??
      "Catalogue")
    : "Catalogue";

  return (
    <div className="wrap pt-10">
      <div className="eyebrow">Boutique</div>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-3xl">{title}</h1>
        <form
          method="get"
          action="/catalogue"
          className="flex w-full gap-2 sm:w-auto"
        >
          {query.category ? (
            <input type="hidden" name="category" value={query.category} />
          ) : null}
          <input
            type="search"
            name="q"
            defaultValue={query.q ?? ""}
            placeholder="Modèle ou marque"
            aria-label="Rechercher un modèle ou une marque"
            className="field sm:w-72"
          />
          <button type="submit" className="btn">
            Chercher
          </button>
        </form>
      </div>

      <div className="mt-8 grid gap-8 md:grid-cols-[15rem_1fr]">
        <aside>
          <Filters filters={filters} query={query} />
        </aside>

        <section>
          <div
            className="flex flex-wrap items-center justify-between gap-3 border-b pb-3"
            style={{ borderColor: "var(--line)" }}
          >
            <span className="eyebrow">
              {list.total} modèle{list.total > 1 ? "s" : ""}
              {query.q ? ` pour « ${query.q} »` : ""}
            </span>
            <nav className="flex gap-4" aria-label="Trier">
              {sorts.map((s) => (
                <Link
                  key={s.value}
                  href={hrefWith(query, {
                    sort: s.value === "new" ? undefined : s.value,
                    page: undefined,
                  })}
                  className="tab"
                  aria-current={
                    (query.sort ?? "new") === s.value ? "page" : undefined
                  }
                >
                  {s.label}
                </Link>
              ))}
            </nav>
          </div>

          {list.items.length === 0 ? (
            <div className="mt-8">
              <EmptyState
                title="Aucun modèle ne correspond"
                text="Essayez une autre pointure, une autre marque ou élargissez la fourchette de prix."
                resetHref="/catalogue"
              />
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-3">
              {list.items.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}

          {list.totalPages > 1 ? (
            <nav
              className="mt-12 flex items-center justify-center gap-2"
              aria-label="Pagination"
            >
              {page > 1 ? (
                <Link
                  href={hrefWith(query, { page: page - 1 })}
                  className="btn-quiet"
                >
                  Précédent
                </Link>
              ) : null}
              <span className="eyebrow px-4">
                Page {page} / {list.totalPages}
              </span>
              {page < list.totalPages ? (
                <Link
                  href={hrefWith(query, { page: page + 1 })}
                  className="btn-quiet"
                >
                  Suivant
                </Link>
              ) : null}
            </nav>
          ) : null}
        </section>
      </div>
    </div>
  );
};

export default CataloguePage;
