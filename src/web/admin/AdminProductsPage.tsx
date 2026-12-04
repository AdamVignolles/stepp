import { Link } from "alepha/react/router";
import { useState } from "react";

import type { ProductStatus } from "../../api/entities/products.ts";
import type { AdminProductList } from "../../api/schemas/adminSchemas.ts";
import PriceTag from "../components/PriceTag.tsx";
import { productStatusLabels } from "./adminLabels.ts";

export interface AdminProductsPageProps {
  list: AdminProductList;
}

const filters: { value?: ProductStatus; label: string }[] = [
  { label: "Tous" },
  { value: "active", label: "En ligne" },
  { value: "draft", label: "Brouillons" },
  { value: "archived", label: "Archivés" },
];

const StatusBadge = ({ status }: { status: ProductStatus }) => (
  <span
    className={
      status === "active"
        ? "badge-drop"
        : status === "archived"
          ? "badge-warn"
          : "eyebrow"
    }
  >
    {productStatusLabels[status]}
  </span>
);

/** /admin/produits : liste, recherche et filtre par statut. */
const AdminProductsPage = ({ list }: AdminProductsPageProps) => {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<ProductStatus | undefined>();
  const needle = q.trim().toLowerCase();
  const rows = list.items.filter(
    (p) =>
      (!status || p.status === status) &&
      (!needle ||
        p.name.toLowerCase().includes(needle) ||
        p.brand.name.toLowerCase().includes(needle)),
  );

  return (
    <div className="shop admin-page">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="eyebrow">Catalogue</div>
          <h1 className="mt-1 text-2xl">Produits</h1>
        </div>
        <Link href="/admin/produits/nouveau" className="btn">
          Nouveau produit
        </Link>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-4">
        <input
          className="field w-64"
          type="search"
          placeholder="Nom ou marque"
          aria-label="Rechercher un produit"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <div className="flex gap-4" role="group" aria-label="Statut">
          {filters.map((f) => (
            <button
              key={f.label}
              type="button"
              className="tab"
              aria-pressed={status === f.value}
              onClick={() => setStatus(f.value)}
            >
              {f.label} (
              {
                list.items.filter((p) => !f.value || p.status === f.value)
                  .length
              }
              )
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 overflow-x-auto">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Produit</th>
              <th>Catégorie</th>
              <th className="num">Prix</th>
              <th className="num">Pointures</th>
              <th className="num">Stock</th>
              <th>Statut</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id}>
                <td>
                  <Link
                    href={`/admin/produits/${p.id}`}
                    className="flex items-center gap-3"
                  >
                    <span className="product-shade h-12 w-12 shrink-0">
                      {p.image ? <img src={p.image} alt="" /> : null}
                    </span>
                    <span>
                      <span className="eyebrow block">{p.brand.name}</span>
                      <span className="underline-offset-4 hover:underline">
                        {p.name}
                      </span>
                    </span>
                  </Link>
                </td>
                <td>{p.category.name}</td>
                <td className="num">
                  <PriceTag cents={p.basePriceCents} />
                </td>
                <td className="num">{p.variantCount}</td>
                <td className="num">
                  {p.lowStock ? (
                    <span
                      className="badge-warn"
                      title="Au moins une pointure sous 3 paires"
                    >
                      {p.totalStock}
                    </span>
                  ) : (
                    p.totalStock
                  )}
                </td>
                <td>
                  <StatusBadge status={p.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 ? (
          <p className="py-10 text-center" style={{ color: "var(--muted)" }}>
            Aucun produit ne correspond.
          </p>
        ) : null}
      </div>
    </div>
  );
};

export default AdminProductsPage;
