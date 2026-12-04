import { useState } from "react";

import type { CatalogueFilters } from "../../api/schemas/productSchemas.ts";
import type { CatalogueQuery } from "../pages/CataloguePage.tsx";

export interface FiltersProps {
  filters: CatalogueFilters;
  query: CatalogueQuery;
}

/**
 * Filtres du catalogue. Un simple formulaire GET : il fonctionne même sans
 * JavaScript, et l'URL garde les filtres (partageable, bouton retour).
 * Sur mobile, le panneau s'ouvre avec le bouton « Filtres ».
 */
const Filters = ({ filters, query }: FiltersProps) => {
  const [open, setOpen] = useState(false);
  const active = [
    query.brand,
    query.category,
    query.size,
    query.min,
    query.max,
  ].filter((v) => v !== undefined && v !== "").length;

  return (
    <>
      <button
        type="button"
        className="btn-quiet md:hidden"
        aria-expanded={open}
        aria-controls="catalogue-filters"
        onClick={() => setOpen(!open)}
      >
        Filtres{active > 0 ? ` (${active})` : ""}
      </button>

      <form
        id="catalogue-filters"
        method="get"
        action="/catalogue"
        className={`${open ? "block" : "hidden"} mt-4 space-y-6 md:mt-0 md:block`}
        onSubmit={(event) => {
          // URL propre : les champs laissés vides ne partent pas.
          for (const el of Array.from(event.currentTarget.elements)) {
            if (
              (el instanceof HTMLInputElement ||
                el instanceof HTMLSelectElement) &&
              el.name &&
              el.value === ""
            ) {
              el.disabled = true;
            }
          }
        }}
      >
        {query.q ? <input type="hidden" name="q" value={query.q} /> : null}
        {query.sort ? (
          <input type="hidden" name="sort" value={query.sort} />
        ) : null}

        <label className="block">
          <span className="eyebrow">Catégorie</span>
          <select
            name="category"
            className="field mt-2"
            defaultValue={query.category ?? ""}
          >
            <option value="">Toutes</option>
            {filters.categories.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="eyebrow">Marque</span>
          <select
            name="brand"
            className="field mt-2"
            defaultValue={query.brand ?? ""}
          >
            <option value="">Toutes</option>
            {filters.brands.map((b) => (
              <option key={b.slug} value={b.slug}>
                {b.name}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="eyebrow">Pointure disponible</span>
          <select
            name="size"
            className="field mt-2"
            defaultValue={query.size !== undefined ? String(query.size) : ""}
          >
            <option value="">Toutes</option>
            {filters.sizes.map((s) => (
              <option key={s} value={s}>
                {String(s).replace(".", ",")}
              </option>
            ))}
          </select>
        </label>

        <fieldset>
          <legend className="eyebrow">Prix (€)</legend>
          <div className="mt-2 flex items-center gap-2">
            <input
              type="number"
              name="min"
              min={0}
              step={1}
              inputMode="numeric"
              placeholder={String(Math.floor(filters.minPriceCents / 100))}
              defaultValue={query.min ?? ""}
              className="field"
              aria-label="Prix minimum en euros"
            />
            <span style={{ color: "var(--faint)" }}>à</span>
            <input
              type="number"
              name="max"
              min={0}
              step={1}
              inputMode="numeric"
              placeholder={String(Math.ceil(filters.maxPriceCents / 100))}
              defaultValue={query.max ?? ""}
              className="field"
              aria-label="Prix maximum en euros"
            />
          </div>
        </fieldset>

        <div className="flex gap-2">
          <button type="submit" className="btn flex-1">
            Appliquer
          </button>
          {active > 0 ? (
            <a
              href={
                query.q
                  ? `/catalogue?q=${encodeURIComponent(query.q)}`
                  : "/catalogue"
              }
              className="btn-quiet"
            >
              Effacer
            </a>
          ) : null}
        </div>
      </form>
    </>
  );
};

export default Filters;
