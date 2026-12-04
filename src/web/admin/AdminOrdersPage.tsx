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
import { formatEuros } from "../components/PriceTag.tsx";
import {
  errorText,
  orderActionLabels,
  orderNumber,
  orderStatusLabels,
  orderStatusTone,
} from "./adminLabels.ts";
import {
  Badge,
  btn,
  FilterPills,
  PageHeader,
  Table,
  td,
  th,
  tr,
} from "./ui.tsx";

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
        `Commande ${orderNumber(order.id)} : ${orderStatusLabels[status]}`,
      );
    } catch (error) {
      toast.error(errorText(error));
    } finally {
      setBusy(undefined);
    }
  };

  const rows = orders.filter((o) => !filter || o.status === filter);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Commandes">
        Faites avancer chaque commande. Annuler remet les paires en stock.
      </PageHeader>

      <FilterPills
        label="Statut"
        value={filter}
        onChange={setFilter}
        options={[
          { label: "Toutes", count: orders.length },
          ...statuses.map((s) => ({
            value: s,
            label: orderStatusLabels[s],
            count: orders.filter((o) => o.status === s).length,
          })),
        ]}
      />

      <Table
        minWidth={880}
        head={
          <tr>
            <th className={th}>Commande</th>
            <th className={th}>Client</th>
            <th className={th}>Articles</th>
            <th className={`${th} text-right`}>Total</th>
            <th className={th}>Statut</th>
            <th className={th}>Actions</th>
          </tr>
        }
      >
        {rows.length === 0 ? (
          <tr>
            <td colSpan={6} className="px-3 py-6 text-center text-[#6b6b6b]">
              Aucune commande.
            </td>
          </tr>
        ) : (
          rows.map((o) => (
            <tr key={o.id} className={`${tr} align-top`}>
              <td className={td}>
                <div className="font-medium whitespace-nowrap">
                  N° {orderNumber(o.id)}
                </div>
                <div className="text-xs text-[#6b6b6b]">
                  <DateText iso={o.createdAt} />
                </div>
              </td>
              <td className={td}>
                <div>{o.customer.name}</div>
                {o.customer.email && o.customer.email !== o.customer.name ? (
                  <div className="text-xs text-[#6b6b6b]">
                    {o.customer.email}
                  </div>
                ) : null}
              </td>
              <td className={td}>
                {o.items.map((i) => (
                  <div key={i.id}>
                    {i.quantity} × {i.productName}{" "}
                    <span className="text-[#6b6b6b]">
                      ({String(i.size).replace(".", ",")})
                    </span>
                  </div>
                ))}
              </td>
              <td className={`${td} text-right tabular-nums`}>
                {formatEuros(o.totalCents)}
              </td>
              <td className={td}>
                <Badge tone={orderStatusTone(o.status)}>
                  {orderStatusLabels[o.status]}
                </Badge>
              </td>
              <td className={td}>
                <div className="flex items-center gap-2 whitespace-nowrap">
                  {o.next.length === 0 ? (
                    <span className="text-xs text-[#767676]">Terminée</span>
                  ) : (
                    o.next.map((s) => (
                      <button
                        key={s}
                        type="button"
                        className={btn(
                          s === "cancelled" ? "danger" : "primary",
                        )}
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
          ))
        )}
      </Table>
    </div>
  );
};

export default AdminOrdersPage;
