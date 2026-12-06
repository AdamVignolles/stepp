import { Link } from "alepha/react/router";
import { useState } from "react";

import type { ProductStatus } from "../../api/entities/products.ts";
import type { AdminProductList } from "../../api/schemas/adminSchemas.ts";
import { formatEuros } from "../components/PriceTag.tsx";
import ShoeImage from "../components/ShoeImage.tsx";
import { productStatusLabels } from "./adminLabels.ts";
import {
  Badge,
  btn,
  FilterPills,
  inputClass,
  PageHeader,
  Table,
  td,
  th,
  tr,
} from "./ui.tsx";

export interface AdminProductsPageProps {
  list: AdminProductList;
  /** Recherche venue de l'en-tête (?q=). */
  q?: string;
}

const statusTone = (s: ProductStatus) =>
  s === "active" ? "good" : s === "archived" ? "warn" : "neutral";

/** /admin/produits : liste, recherche et filtre par statut. */
const AdminProductsPage = ({ list, q: initialQ }: AdminProductsPageProps) => {
  const [q, setQ] = useState(initialQ ?? "");
  const [status, setStatus] = useState<ProductStatus | undefined>();
  const needle = q.trim().toLowerCase();
  const rows = list.items.filter(
    (p) =>
      (!status || p.status === status) &&
      (!needle ||
        p.name.toLowerCase().includes(needle) ||
        p.brand.name.toLowerCase().includes(needle)),
  );
  const count = (s?: ProductStatus) =>
    list.items.filter((p) => !s || p.status === s).length;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Produits"
        aside={
          <Link href="/admin/produits/nouveau" className={btn("primary")}>
            Nouveau produit
          </Link>
        }
      >
        Catalogue, pointures et stock. Un produit déjà commandé s'archive.
      </PageHeader>

      <div className="flex flex-wrap items-center gap-3">
        <input
          className={`${inputClass} w-64 max-w-full`}
          type="search"
          placeholder="Nom ou marque"
          aria-label="Filtrer les produits"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <FilterPills
          label="Statut"
          value={status}
          onChange={setStatus}
          options={[
            { label: "Tous", count: count() },
            { value: "active", label: "En ligne", count: count("active") },
            { value: "draft", label: "Brouillons", count: count("draft") },
            { value: "archived", label: "Archivés", count: count("archived") },
          ]}
        />
      </div>

      <Table
        head={
          <tr>
            <th className={th}>Produit</th>
            <th className={th}>Catégorie</th>
            <th className={`${th} text-right`}>Prix</th>
            <th className={`${th} text-right`}>Pointures</th>
            <th className={`${th} text-right`}>Stock</th>
            <th className={th}>Statut</th>
          </tr>
        }
      >
        {rows.length === 0 ? (
          <tr>
            <td colSpan={6} className="px-3 py-6 text-center text-[#6b6b6b]">
              Aucun produit ne correspond.
            </td>
          </tr>
        ) : (
          rows.map((p) => (
            <tr key={p.id} className={`${tr} hover:bg-[#fafaf9]`}>
              <td className={td}>
                <Link
                  href={`/admin/produits/${p.id}`}
                  className="flex items-center gap-3 text-[#111111] no-underline"
                >
                  <span className="product-shade size-11 shrink-0 overflow-hidden rounded-md">
                    <ShoeImage src={p.image} lazy />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs text-[#6b6b6b]">
                      {p.brand.name}
                    </span>
                    <span className="font-medium hover:underline">
                      {p.name}
                    </span>
                  </span>
                </Link>
              </td>
              <td className={td}>{p.category.name}</td>
              <td className={`${td} text-right tabular-nums`}>
                {formatEuros(p.basePriceCents)}
              </td>
              <td className={`${td} text-right tabular-nums`}>
                {p.variantCount}
              </td>
              <td className={`${td} text-right tabular-nums`}>
                {p.lowStock ? (
                  <span title="Au moins une pointure sous 3 paires">
                    <Badge tone="warn">{p.totalStock}</Badge>
                  </span>
                ) : (
                  p.totalStock
                )}
              </td>
              <td className={td}>
                <Badge tone={statusTone(p.status)}>
                  {productStatusLabels[p.status]}
                </Badge>
              </td>
            </tr>
          ))
        )}
      </Table>
    </div>
  );
};

export default AdminProductsPage;
