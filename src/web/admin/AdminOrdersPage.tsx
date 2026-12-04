import { useDialog, useToast } from "@alepha/ui";
import { useClient } from "alepha/react";
import { useState } from "react";

import type { AdminController } from "../../api/controllers/AdminController.ts";
import type { OrderStatus } from "../../api/entities/orders.ts";
import type {
  AdminOrder,
  AdminOrderList,
} from "../../api/schemas/adminSchemas.ts";
import DateText from "../components/DateText.tsx";
import OrderStatusBadge from "../components/OrderStatusBadge.tsx";
import PriceTag from "../components/PriceTag.tsx";
import {
  errorText,
  orderActionLabels,
  orderStatusLabels,
} from "./adminLabels.ts";

export interface AdminOrdersPageProps {
  list: AdminOrderList;
}

const statuses = Object.keys(orderStatusLabels) as OrderStatus[];

/** /admin/commandes : liste et changement de statut selon les transitions permises. */
const AdminOrdersPage = ({ list }: AdminOrdersPageProps) => {
  const api = useClient<AdminController>();
  const toast = useToast();
  const dialog = useDialog();
  const [orders, setOrders] = useState(list.items);
  const [filter, setFilter] = useState<OrderStatus | undefined>();
  const [busy, setBusy] = useState<string | undefined>();

  const move = async (order: AdminOrder, status: OrderStatus) => {
    if (
      status === "cancelled" &&
      !(await dialog.confirm({
        title: "Annuler cette commande ?",
        description:
          "Les paires seront remises en stock. Une commande annulée ne peut plus changer de statut.",
        confirmLabel: "Annuler la commande",
        cancelLabel: "Retour",
        destructive: true,
      }))
    ) {
      return;
    }
    setBusy(order.id);
    try {
      const updated = await api.adminSetOrderStatus({
        params: { id: order.id },
        body: { status },
      });
      setOrders((all) => all.map((o) => (o.id === updated.id ? updated : o)));
      toast.success(
        `Commande ${order.id.slice(-8).toUpperCase()} : ${orderStatusLabels[status]}`,
      );
    } catch (error) {
      toast.error(errorText(error));
    } finally {
      setBusy(undefined);
    }
  };

  const rows = orders.filter((o) => !filter || o.status === filter);

  return (
    <div className="shop admin-page">
      <div className="eyebrow">Ventes</div>
      <h1 className="mt-1 text-2xl">Commandes</h1>

      <div
        className="mt-6 flex flex-wrap gap-4"
        role="group"
        aria-label="Statut"
      >
        <button
          type="button"
          className="tab"
          aria-pressed={!filter}
          onClick={() => setFilter(undefined)}
        >
          Toutes ({orders.length})
        </button>
        {statuses.map((s) => (
          <button
            key={s}
            type="button"
            className="tab"
            aria-pressed={filter === s}
            onClick={() => setFilter(s)}
          >
            {orderStatusLabels[s]} (
            {orders.filter((o) => o.status === s).length})
          </button>
        ))}
      </div>

      <div className="mt-6 overflow-x-auto">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Commande</th>
              <th>Client</th>
              <th>Articles</th>
              <th className="num">Total</th>
              <th>Statut</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((o) => (
              <tr key={o.id}>
                <td>
                  <div className="whitespace-nowrap">
                    N° {o.id.slice(-8).toUpperCase()}
                  </div>
                  <div className="text-xs" style={{ color: "var(--muted)" }}>
                    <DateText iso={o.createdAt} />
                  </div>
                </td>
                <td>
                  <div>{o.customer.name}</div>
                  {o.customer.email && o.customer.email !== o.customer.name ? (
                    <div className="text-xs" style={{ color: "var(--muted)" }}>
                      {o.customer.email}
                    </div>
                  ) : null}
                </td>
                <td className="text-sm">
                  {o.items.map((i) => (
                    <div key={i.id}>
                      {i.quantity} × {i.productName} (
                      {String(i.size).replace(".", ",")})
                    </div>
                  ))}
                </td>
                <td className="num">
                  <PriceTag cents={o.totalCents} />
                </td>
                <td>
                  <OrderStatusBadge status={o.status} />
                </td>
                <td>
                  <div className="flex items-center gap-3 whitespace-nowrap">
                    {o.next.length === 0 ? (
                      <span
                        className="text-xs"
                        style={{ color: "var(--faint)" }}
                      >
                        Terminée
                      </span>
                    ) : (
                      o.next.map((s) => (
                        <button
                          key={s}
                          type="button"
                          className={s === "cancelled" ? "tab" : "btn"}
                          disabled={busy === o.id}
                          onClick={() => move(o, s)}
                        >
                          {orderActionLabels[s]}
                        </button>
                      ))
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 ? (
          <p className="py-10 text-center" style={{ color: "var(--muted)" }}>
            Aucune commande.
          </p>
        ) : null}
      </div>
    </div>
  );
};

export default AdminOrdersPage;
