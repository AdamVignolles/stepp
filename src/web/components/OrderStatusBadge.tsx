import type { OrderStatus } from "../../api/entities/orders.ts";

const labels: Record<OrderStatus, string> = {
  pending: "En attente",
  confirmed: "Confirmée",
  preparing: "En préparation",
  shipped: "Expédiée",
  cancelled: "Annulée",
};

/** Vert réservé à « confirmée » / « expédiée », comme chez Promontres. */
const OrderStatusBadge = ({ status }: { status: OrderStatus }) => {
  const tone =
    status === "confirmed" || status === "shipped"
      ? "badge-drop"
      : status === "cancelled"
        ? "badge-warn"
        : "eyebrow";
  return <span className={tone}>{labels[status]}</span>;
};

export default OrderStatusBadge;
