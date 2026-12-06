import { useState } from "react";

import type { OrderList } from "../../api/schemas/orderSchemas.ts";
import EmptyState from "../components/EmptyState.tsx";
import AccountSection from "./AccountSection.tsx";
import OrderRows from "./OrderRows.tsx";

export interface AccountOrdersPageProps {
  orders: OrderList;
}

const filters = [
  { id: "all", label: "Toutes", statuses: [] as string[] },
  {
    id: "open",
    label: "En cours",
    statuses: ["pending", "confirmed", "preparing"],
  },
  { id: "shipped", label: "Expédiées", statuses: ["shipped"] },
  { id: "cancelled", label: "Annulées", statuses: ["cancelled"] },
];

/** Historique des commandes du client connecté, filtrable par statut. */
const AccountOrdersPage = ({ orders }: AccountOrdersPageProps) => {
  const [filter, setFilter] = useState("all");
  const current = filters.find((f) => f.id === filter) ?? filters[0];
  const shown =
    current.statuses.length === 0
      ? orders.items
      : orders.items.filter((o) => current.statuses.includes(o.status));

  return (
    <AccountSection
      title="Mes commandes"
      text={`${orders.items.length} commande${orders.items.length > 1 ? "s" : ""} au total`}
    >
      {orders.items.length === 0 ? (
        <EmptyState
          title="Aucune commande pour l'instant"
          resetHref="/catalogue"
          resetLabel="Voir le catalogue"
        />
      ) : (
        <>
          <div className="mb-6 flex flex-wrap gap-2">
            {filters.map((f) => (
              <button
                key={f.id}
                type="button"
                className="chip"
                aria-pressed={f.id === filter}
                onClick={() => setFilter(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>
          {shown.length === 0 ? (
            <p style={{ color: "var(--muted)" }}>
              Aucune commande dans cette catégorie.
            </p>
          ) : (
            <OrderRows orders={shown} />
          )}
        </>
      )}
    </AccountSection>
  );
};

export default AccountOrdersPage;
