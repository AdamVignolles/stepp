import { Link } from "alepha/react/router";

import type { OrderList } from "../../api/schemas/orderSchemas.ts";
import DateText from "../components/DateText.tsx";
import OrderStatusBadge from "../components/OrderStatusBadge.tsx";
import PriceTag from "../components/PriceTag.tsx";
import ShoeImage from "../components/ShoeImage.tsx";

/** Lignes de commande cliquables, partagées par la vue d'ensemble et l'historique. */
const OrderRows = ({ orders }: { orders: OrderList["items"] }) => (
  <ul className="border-t" style={{ borderColor: "var(--line)" }}>
    {orders.map((order) => (
      <li
        key={order.id}
        className="border-b"
        style={{ borderColor: "var(--line)" }}
      >
        <Link
          href={`/commande/${order.id}`}
          className="flex flex-wrap items-center justify-between gap-4 py-5"
        >
          <div className="flex min-w-0 items-center gap-4">
            <div className="product-shade w-14 shrink-0">
              <ShoeImage src={order.items[0]?.image} />
            </div>
            <div className="min-w-0">
              <div>
                N° {order.id.slice(-8).toUpperCase()} ·{" "}
                <DateText iso={order.createdAt} />
              </div>
              <div
                className="truncate text-sm"
                style={{ color: "var(--muted)" }}
              >
                {order.itemCount} paire{order.itemCount > 1 ? "s" : ""} ·{" "}
                {order.items.map((i) => i.productName).join(", ")}
              </div>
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
);

export default OrderRows;
