import { Link } from "alepha/react/router";

import type { OrderView } from "../../api/schemas/orderSchemas.ts";
import DateText from "../components/DateText.tsx";
import EmptyState from "../components/EmptyState.tsx";
import OrderStatusBadge from "../components/OrderStatusBadge.tsx";
import PriceTag from "../components/PriceTag.tsx";

export interface OrderPageProps {
  /** Absente si la commande n'existe pas ou appartient à un autre client. */
  order?: OrderView;
}

const OrderPage = ({ order }: OrderPageProps) => {
  if (!order) {
    return (
      <div className="wrap pt-10">
        <EmptyState
          title="Commande introuvable"
          resetHref="/mes-commandes"
          resetLabel="Mes commandes"
        />
      </div>
    );
  }

  return (
    <div className="wrap max-w-3xl pt-10">
      <div className="eyebrow">Commande simulée</div>
      <h1 className="mt-2 text-3xl">Merci, votre commande est enregistrée.</h1>
      <p className="mt-3" style={{ color: "var(--muted)" }}>
        Commande n° {order.id.slice(-8).toUpperCase()} du{" "}
        <DateText iso={order.createdAt} />. Aucun paiement n'a été demandé : il
        s'agit d'une boutique de démonstration.
      </p>
      <div className="mt-4">
        <OrderStatusBadge status={order.status} />
      </div>

      <ul className="mt-8 border-t" style={{ borderColor: "var(--line)" }}>
        {order.items.map((item) => (
          <li
            key={item.id}
            className="flex justify-between gap-4 border-b py-4"
            style={{ borderColor: "var(--line)" }}
          >
            <div>
              <div>{item.productName}</div>
              <div className="text-sm" style={{ color: "var(--muted)" }}>
                Pointure {String(item.size).replace(".", ",")} · {item.quantity}{" "}
                × <PriceTag cents={item.unitPriceCents} /> · {item.sku}
              </div>
            </div>
            <PriceTag cents={item.lineTotalCents} />
          </li>
        ))}
      </ul>
      <div className="mt-4 flex justify-between text-lg">
        <span>Total</span>
        <PriceTag cents={order.totalCents} />
      </div>

      <div className="mt-10 flex flex-wrap gap-3">
        <Link href="/mes-commandes" className="btn">
          Mes commandes
        </Link>
        <Link href="/catalogue" className="btn-quiet">
          Continuer mes achats
        </Link>
      </div>
    </div>
  );
};

export default OrderPage;
