import { Link } from "alepha/react/router";

import type { OrderList } from "../../api/schemas/orderSchemas.ts";
import DateText from "../components/DateText.tsx";
import EmptyState from "../components/EmptyState.tsx";
import OrderStatusBadge from "../components/OrderStatusBadge.tsx";
import PriceTag from "../components/PriceTag.tsx";

export interface MyOrdersPageProps {
  orders: OrderList;
}

const MyOrdersPage = ({ orders }: MyOrdersPageProps) => {
  return (
    <div className="wrap max-w-3xl pt-10">
      <h1 className="text-3xl">Mes commandes</h1>
      {orders.items.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            title="Aucune commande pour l'instant"
            resetHref="/catalogue"
            resetLabel="Voir le catalogue"
          />
        </div>
      ) : (
        <ul className="mt-8 border-t" style={{ borderColor: "var(--line)" }}>
          {orders.items.map((order) => (
            <li
              key={order.id}
              className="border-b"
              style={{ borderColor: "var(--line)" }}
            >
              <Link
                href={`/commande/${order.id}`}
                className="flex flex-wrap items-center justify-between gap-3 py-5"
              >
                <div>
                  <div>
                    N° {order.id.slice(-8).toUpperCase()} ·{" "}
                    <DateText iso={order.createdAt} />
                  </div>
                  <div className="text-sm" style={{ color: "var(--muted)" }}>
                    {order.itemCount} paire{order.itemCount > 1 ? "s" : ""} ·{" "}
                    {order.items.map((i) => i.productName).join(", ")}
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <OrderStatusBadge status={order.status} />
                  <PriceTag cents={order.totalCents} />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default MyOrdersPage;
