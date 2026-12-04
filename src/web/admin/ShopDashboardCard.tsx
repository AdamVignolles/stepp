import { useClient } from "alepha/react";
import { Link } from "alepha/react/router";
import { useEffect, useState } from "react";

import type { AdminController } from "../../api/controllers/AdminController.ts";
import type { AdminStats } from "../../api/schemas/adminSchemas.ts";
import { formatEuros } from "../components/PriceTag.tsx";

const Row = (props: {
  href: string;
  label: string;
  value: string;
  hint?: string;
  warn?: boolean;
}) => (
  <Link
    href={props.href}
    className="flex items-baseline justify-between gap-4 border-b py-3 last:border-b-0"
    style={{ borderColor: "var(--line)" }}
  >
    <span>
      <span className="eyebrow block">{props.label}</span>
      {props.hint ? (
        <span
          className={`mt-1 inline-block text-xs ${props.warn ? "badge-warn" : ""}`}
          style={props.warn ? undefined : { color: "var(--muted)" }}
        >
          {props.hint}
        </span>
      ) : null}
    </span>
    <span className="text-2xl">{props.value}</span>
  </Link>
);

/** Carte « Boutique » du tableau de bord /admin : chiffres clés et accès directs. */
const ShopDashboardCard = () => {
  const api = useClient<AdminController>();
  const [stats, setStats] = useState<AdminStats>();

  useEffect(() => {
    void api.adminStats().then(setStats);
  }, [api]);

  return (
    <div
      className="shop admin-page h-full rounded-xl border p-5"
      style={{ borderColor: "var(--line)" }}
    >
      <div className="mb-1 text-base">Boutique</div>
      <Row
        href="/admin/produits"
        label="Produits en ligne"
        value={stats ? String(stats.activeProducts) : "…"}
        hint={stats ? `${stats.draftProducts} brouillon(s)` : undefined}
      />
      <Row
        href="/admin/produits"
        label="Stocks faibles"
        value={stats ? String(stats.lowStockVariants) : "…"}
        hint="pointures sous 3 paires"
        warn={!!stats && stats.lowStockVariants > 0}
      />
      <Row
        href="/admin/commandes"
        label="Commandes à traiter"
        value={stats ? String(stats.ordersToHandle) : "…"}
        hint={
          stats
            ? `${stats.ordersTotal} au total · ${formatEuros(stats.revenueCents)}`
            : undefined
        }
      />
      <Row
        href="/admin/utilisateurs"
        label="Clients"
        value={stats ? String(stats.customers) : "…"}
        hint={stats ? `${stats.disabledCustomers} désactivé(s)` : undefined}
      />
    </div>
  );
};

export default ShopDashboardCard;
