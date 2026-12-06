import type { MyProfile } from "alepha/api/users";
import { Link } from "alepha/react/router";

import type { CartView } from "../../api/schemas/cartSchemas.ts";
import type { OrderList } from "../../api/schemas/orderSchemas.ts";
import PriceTag from "../components/PriceTag.tsx";
import ShoeImage from "../components/ShoeImage.tsx";
import AccountSection from "./AccountSection.tsx";
import OrderRows from "./OrderRows.tsx";

export interface AccountOverviewPageProps {
  profile: MyProfile;
  orders: OrderList;
  cart: CartView;
}

const inProgress = ["pending", "confirmed", "preparing"];

/** Vue d'ensemble : chiffres du compte, dernières commandes, panier, profil. */
const AccountOverviewPage = ({
  profile,
  orders,
  cart,
}: AccountOverviewPageProps) => {
  const active = orders.items.filter((o) => inProgress.includes(o.status));
  const spentCents = orders.items
    .filter((o) => o.status !== "cancelled")
    .reduce((sum, o) => sum + o.totalCents, 0);

  return (
    <div className="space-y-12">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="stat">
          <div className="eyebrow">Commandes</div>
          <strong>{orders.items.length}</strong>
        </div>
        <div className="stat">
          <div className="eyebrow">En cours</div>
          <strong>{active.length}</strong>
        </div>
        <div className="stat">
          <div className="eyebrow">Total commandé</div>
          <strong>
            <PriceTag cents={spentCents} />
          </strong>
        </div>
        <div className="stat">
          <div className="eyebrow">Dans le panier</div>
          <strong>
            {cart.itemCount} paire{cart.itemCount > 1 ? "s" : ""}
          </strong>
        </div>
      </div>

      <AccountSection
        title="Dernières commandes"
        action={
          orders.items.length > 0 ? (
            <Link href="/compte/commandes" className="tab">
              Tout voir
            </Link>
          ) : null
        }
      >
        {orders.items.length === 0 ? (
          <div className="card px-6 py-10 text-center">
            <p style={{ color: "var(--muted)" }}>
              Vous n'avez pas encore passé de commande.
            </p>
            <Link href="/catalogue" className="btn-quiet mt-5">
              Voir le catalogue
            </Link>
          </div>
        ) : (
          <OrderRows orders={orders.items.slice(0, 3)} />
        )}
      </AccountSection>

      <div className="grid gap-10 lg:grid-cols-2">
        <AccountSection
          title="Mon panier"
          action={
            <Link href="/compte/panier" className="tab">
              Ouvrir
            </Link>
          }
        >
          {cart.items.length === 0 ? (
            <p style={{ color: "var(--muted)" }}>Votre panier est vide.</p>
          ) : (
            <div className="card p-5">
              <div className="flex gap-2">
                {cart.items.slice(0, 4).map((item) => (
                  <div key={item.id} className="product-shade w-16">
                    <ShoeImage src={item.image} />
                  </div>
                ))}
                {cart.items.length > 4 ? (
                  <div className="product-shade w-16 text-sm">
                    +{cart.items.length - 4}
                  </div>
                ) : null}
              </div>
              <div className="mt-4 flex justify-between">
                <span>
                  {cart.itemCount} paire{cart.itemCount > 1 ? "s" : ""}
                </span>
                <PriceTag cents={cart.totalCents} />
              </div>
              <Link href="/compte/panier" className="btn mt-4 w-full">
                Finaliser la commande
              </Link>
            </div>
          )}
        </AccountSection>

        <AccountSection
          title="Mes informations"
          action={
            <Link href="/compte/profil" className="tab">
              Modifier
            </Link>
          }
        >
          <dl className="card divide-y p-0 text-sm">
            {[
              [
                "Nom",
                [profile.firstName, profile.lastName]
                  .filter(Boolean)
                  .join(" ") || "—",
              ],
              ["Nom d'utilisateur", profile.username ?? "—"],
              ["E-mail", profile.email ?? "—"],
              [
                "Compte",
                profile.roles.includes("admin") ? "Administrateur" : "Client",
              ],
            ].map(([label, value]) => (
              <div
                key={label}
                className="flex justify-between gap-4 px-5 py-3"
                style={{ borderColor: "var(--line)" }}
              >
                <dt style={{ color: "var(--muted)" }}>{label}</dt>
                <dd className="truncate">{value}</dd>
              </div>
            ))}
          </dl>
        </AccountSection>
      </div>
    </div>
  );
};

export default AccountOverviewPage;
