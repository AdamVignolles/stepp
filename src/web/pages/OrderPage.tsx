import { Link } from "alepha/react/router";

import type { OrderView } from "../../api/schemas/orderSchemas.ts";
import DateText from "../components/DateText.tsx";
import EmptyState from "../components/EmptyState.tsx";
import OrderStatusBadge from "../components/OrderStatusBadge.tsx";
import PriceTag from "../components/PriceTag.tsx";
import ShoeImage from "../components/ShoeImage.tsx";

export interface OrderPageProps {
  /** Absente si la commande n'existe pas ou appartient à un autre client. */
  order?: OrderView;
}

const steps = [
  { status: "confirmed", label: "Confirmée" },
  { status: "preparing", label: "En préparation" },
  { status: "shipped", label: "Expédiée" },
] as const;

/** Suivi en trois étapes ; une commande annulée ou en attente n'en a pas. */
const OrderTracking = ({ status }: { status: OrderView["status"] }) => {
  const reached = steps.findIndex((s) => s.status === status);
  if (reached < 0) return null;
  return (
    <ol className="order-steps mt-8" aria-label="Suivi de la commande">
      {steps.map((step, i) => (
        <li
          key={step.status}
          data-done={i <= reached ? "true" : undefined}
          aria-current={i === reached ? "step" : undefined}
        >
          {step.label}
        </li>
      ))}
    </ol>
  );
};

const OrderPage = ({ order }: OrderPageProps) => {
  if (!order) {
    return (
      <div className="wrap pt-10">
        <EmptyState
          title="Commande introuvable"
          resetHref="/compte/commandes"
          resetLabel="Mes commandes"
        />
      </div>
    );
  }

  return (
    <div className="wrap max-w-3xl pt-10">
      <nav className="eyebrow" aria-label="Fil d'Ariane">
        <Link href="/compte">Mon compte</Link>
        <span className="mx-2">/</span>
        <Link href="/compte/commandes">Commandes</Link>
      </nav>
      <h1 className="mt-3 text-3xl">
        Commande n° {order.id.slice(-8).toUpperCase()}
      </h1>
      <p className="mt-3" style={{ color: "var(--muted)" }}>
        Passée le <DateText iso={order.createdAt} />. Commande simulée : aucun
        paiement n'a été demandé, il s'agit d'une boutique de démonstration.
      </p>
      <div className="mt-4">
        <OrderStatusBadge status={order.status} />
      </div>

      <OrderTracking status={order.status} />

      <ul className="mt-8 border-t" style={{ borderColor: "var(--line)" }}>
        {order.items.map((item) => (
          <li
            key={item.id}
            className="flex items-center justify-between gap-4 border-b py-4"
            style={{ borderColor: "var(--line)" }}
          >
            <div className="flex items-center gap-4">
              <div className="product-shade w-16 shrink-0">
                <ShoeImage src={item.image} />
              </div>
              <div>
                {item.productSlug ? (
                  <Link href={`/produit/${item.productSlug}`}>
                    {item.productName}
                  </Link>
                ) : (
                  <div>{item.productName}</div>
                )}
                <div className="text-sm" style={{ color: "var(--muted)" }}>
                  Pointure {String(item.size).replace(".", ",")} ·{" "}
                  {item.quantity} × <PriceTag cents={item.unitPriceCents} /> ·{" "}
                  {item.sku}
                </div>
              </div>
            </div>
            <PriceTag cents={item.lineTotalCents} />
          </li>
        ))}
      </ul>
      <div className="mt-4 flex justify-between text-sm">
        <span>Livraison</span>
        <span>Offerte (simulée)</span>
      </div>
      <div className="mt-2 flex justify-between text-lg">
        <span>Total</span>
        <PriceTag cents={order.totalCents} />
      </div>

      <div className="mt-10 flex flex-wrap gap-3">
        <Link href="/compte/commandes" className="btn">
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
