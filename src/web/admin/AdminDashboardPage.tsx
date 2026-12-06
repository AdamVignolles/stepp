import { Link } from "alepha/react/router";

import type { AdminDashboard } from "../../api/schemas/adminSchemas.ts";
import DateText from "../components/DateText.tsx";
import { formatEuros } from "../components/PriceTag.tsx";
import {
  orderNumber,
  orderStatusLabels,
  orderStatusTone,
} from "./adminLabels.ts";
import { Badge, btn, PageHeader, Panel, StatTile, td, th, tr } from "./ui.tsx";

export interface AdminDashboardPageProps {
  data: AdminDashboard;
}

const dayLabel = (day: string) =>
  new Date(`${day}T12:00:00`).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "short",
  });

/** Ventes des 14 derniers jours : barres, et un tableau pour les lecteurs d'écran. */
const SalesChart = ({ days }: { days: AdminDashboard["days"] }) => {
  const max = Math.max(1, ...days.map((d) => d.revenueCents));
  const total = days.reduce((s, d) => s + d.revenueCents, 0);
  const orders = days.reduce((s, d) => s + d.orders, 0);
  return (
    <div className="flex flex-col gap-3 px-[18px] py-4">
      <div className="flex items-baseline gap-3">
        <span className="font-[Inter_Tight,Inter,sans-serif] text-[22px] font-medium tabular-nums">
          {formatEuros(total)}
        </span>
        <span className="text-xs text-[#6b6b6b]">
          {orders} commande{orders > 1 ? "s" : ""} sur 14 jours, hors annulées
        </span>
      </div>
      <div
        aria-hidden="true"
        className="flex h-36 items-end gap-[2px] border-b border-[#d9d9d6]"
      >
        {days.map((d) => (
          <div
            key={d.day}
            title={`${dayLabel(d.day)} : ${formatEuros(d.revenueCents)} (${d.orders})`}
            className="flex h-full flex-1 items-end"
          >
            <div
              className="w-full rounded-t-[4px] bg-[#3d3d3d]"
              style={{
                height: d.revenueCents
                  ? `${Math.max(3, (d.revenueCents / max) * 100)}%`
                  : 0,
              }}
            />
          </div>
        ))}
      </div>
      <div
        aria-hidden="true"
        className="flex justify-between text-[10px] text-[#6b6b6b]"
      >
        <span>{dayLabel(days[0]?.day ?? "")}</span>
        <span>{dayLabel(days[days.length - 1]?.day ?? "")}</span>
      </div>
      <table className="sr-only">
        <caption>Ventes par jour</caption>
        <thead>
          <tr>
            <th>Jour</th>
            <th>Commandes</th>
            <th>Chiffre d'affaires</th>
          </tr>
        </thead>
        <tbody>
          {days.map((d) => (
            <tr key={d.day}>
              <td>{dayLabel(d.day)}</td>
              <td>{d.orders}</td>
              <td>{formatEuros(d.revenueCents)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

/** /admin : vue d'ensemble de la boutique. */
const AdminDashboardPage = ({ data }: AdminDashboardPageProps) => {
  const { stats } = data;
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Tableau de bord"
        aside={
          <Link href="/admin/produits/nouveau" className={btn("primary")}>
            Nouveau produit
          </Link>
        }
      >
        Ce qui demande votre attention dans la boutique.
      </PageHeader>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <StatTile
          label="Produits en ligne"
          value={stats.activeProducts}
          detail={`${stats.draftProducts} brouillon${stats.draftProducts > 1 ? "s" : ""}`}
        />
        <StatTile
          label="Stocks faibles"
          value={stats.lowStockVariants}
          detail="pointures sous 3 paires"
          tone={stats.lowStockVariants ? "warn" : undefined}
        />
        <StatTile
          label="Commandes à traiter"
          value={stats.ordersToHandle}
          detail={`sur ${stats.ordersTotal} au total`}
        />
        <StatTile
          label="Chiffre d'affaires"
          value={formatEuros(stats.revenueCents)}
          detail="commandes non annulées"
        />
        <StatTile
          label="Clients"
          value={stats.customers}
          detail={
            stats.disabledCustomers
              ? `${stats.disabledCustomers} désactivé${stats.disabledCustomers > 1 ? "s" : ""}`
              : "tous actifs"
          }
        />
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Panel title="Ventes">
          <SalesChart days={data.days} />
        </Panel>

        <Panel
          title="Stocks faibles"
          aside={
            <Link
              href="/admin/produits"
              className="text-[13px] text-[#5c5c5c] no-underline hover:underline"
            >
              Produits
            </Link>
          }
        >
          {data.lowStock.length === 0 ? (
            <p className="m-0 px-[18px] py-6 text-center text-[#6b6b6b]">
              Aucune pointure en stock faible.
            </p>
          ) : (
            <ul className="m-0 list-none p-0">
              {data.lowStock.map((v) => (
                <li
                  key={`${v.productId}-${v.size}`}
                  className="border-b last:border-0"
                >
                  <Link
                    href={`/admin/produits/${v.productId}`}
                    className="flex items-center justify-between gap-3 px-[18px] py-2.5 text-[#111111] no-underline hover:bg-[#fafaf9]"
                  >
                    <span className="min-w-0">
                      <span className="block truncate">{v.productName}</span>
                      <span className="text-xs text-[#6b6b6b]">
                        {v.brandName} · pointure{" "}
                        {String(v.size).replace(".", ",")}
                      </span>
                    </span>
                    <Badge tone="warn">
                      {v.stock === 0
                        ? "Épuisé"
                        : `${v.stock} paire${v.stock > 1 ? "s" : ""}`}
                    </Badge>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <Panel
        title="Dernières commandes"
        aside={
          <Link
            href="/admin/commandes"
            className="text-[13px] text-[#5c5c5c] no-underline hover:underline"
          >
            Toutes les commandes
          </Link>
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-[13px]">
            <thead className="border-b bg-[#fafaf9] text-left text-xs text-[#5c5c5c]">
              <tr>
                <th className={th}>Commande</th>
                <th className={th}>Client</th>
                <th className={th}>Date</th>
                <th className={`${th} text-right`}>Total</th>
                <th className={th}>Statut</th>
              </tr>
            </thead>
            <tbody>
              {data.recentOrders.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-3 py-6 text-center text-[#6b6b6b]"
                  >
                    Aucune commande pour l'instant.
                  </td>
                </tr>
              ) : (
                data.recentOrders.map((o) => (
                  <tr key={o.id} className={tr}>
                    <td className={`${td} font-medium`}>
                      N° {orderNumber(o.id)}
                    </td>
                    <td className={td}>{o.customer.name}</td>
                    <td className={`${td} text-[#5c5c5c]`}>
                      <DateText iso={o.createdAt} />
                    </td>
                    <td className={`${td} text-right tabular-nums`}>
                      {formatEuros(o.totalCents)}
                    </td>
                    <td className={td}>
                      <Badge tone={orderStatusTone(o.status)}>
                        {orderStatusLabels[o.status]}
                      </Badge>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
};

export default AdminDashboardPage;
