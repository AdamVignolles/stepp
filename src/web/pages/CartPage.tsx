import { useToast } from "@alepha/ui";
import { useClient } from "alepha/react";
import { Link, useRouter } from "alepha/react/router";
import { useState } from "react";

import type { CartController } from "../../api/controllers/CartController.ts";
import type { OrdersController } from "../../api/controllers/OrdersController.ts";
import type { CartView } from "../../api/schemas/cartSchemas.ts";
import EmptyState from "../components/EmptyState.tsx";
import PriceTag from "../components/PriceTag.tsx";
import ShoeImage from "../components/ShoeImage.tsx";

export interface CartPageProps {
  cart: CartView;
  /** Affiché dans l'espace compte : sans marge ni titre de page. */
  embedded?: boolean;
}

const errorMessage = (error: unknown) =>
  error instanceof Error ? error.message : "Une erreur est survenue";

const CartPage = (props: CartPageProps) => {
  const { embedded } = props;
  const cartApi = useClient<CartController>();
  const ordersApi = useClient<OrdersController>();
  const router = useRouter();
  const toast = useToast();
  const [cart, setCart] = useState(props.cart);
  const [busy, setBusy] = useState(false);

  const run = async (action: () => Promise<CartView>) => {
    setBusy(true);
    try {
      setCart(await action());
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const checkout = async () => {
    setBusy(true);
    try {
      const order = await ordersApi.createOrder();
      await router.push(`/commande/${order.id}`);
    } catch (error) {
      toast.error(errorMessage(error));
      // Le stock a pu changer : on relit le panier pour afficher l'état réel.
      setCart(await cartApi.getCart());
      setBusy(false);
    }
  };

  if (cart.items.length === 0) {
    return (
      <div className={embedded ? "" : "wrap pt-10"}>
        {embedded ? null : <h1 className="text-3xl">Panier</h1>}
        <div className={embedded ? "" : "mt-8"}>
          <EmptyState
            title="Votre panier est vide"
            text="Choisissez un modèle et une pointure dans le catalogue."
            resetHref="/catalogue"
            resetLabel="Voir le catalogue"
          />
        </div>
      </div>
    );
  }

  return (
    <div className={embedded ? "" : "wrap pt-10"}>
      {embedded ? null : <h1 className="text-3xl">Panier</h1>}

      <div
        className={`grid gap-10 ${embedded ? "xl:grid-cols-[1fr_20rem]" : "mt-8 lg:grid-cols-[1fr_22rem]"}`}
      >
        <ul className="border-t" style={{ borderColor: "var(--line)" }}>
          {cart.items.map((item) => (
            <li
              key={item.id}
              className="grid grid-cols-[6rem_1fr] gap-4 border-b py-5 sm:grid-cols-[7rem_1fr_auto]"
              style={{ borderColor: "var(--line)" }}
            >
              <Link
                href={`/produit/${item.productSlug}`}
                className="product-shade"
              >
                <ShoeImage src={item.image} />
              </Link>
              <div>
                <div className="eyebrow">{item.brandName}</div>
                <Link
                  href={`/produit/${item.productSlug}`}
                  className="mt-1 block"
                >
                  {item.productName}
                </Link>
                <div className="mt-1 text-sm" style={{ color: "var(--muted)" }}>
                  Pointure {String(item.size).replace(".", ",")} ·{" "}
                  <PriceTag cents={item.unitPriceCents} />
                </div>
                {!item.available ? (
                  <span className="badge-warn mt-2 inline-block">
                    {item.stock > 0
                      ? `Plus que ${item.stock} en stock`
                      : "Plus disponible"}
                  </span>
                ) : null}
                <div className="mt-3 flex items-center gap-2">
                  <label className="sr-only" htmlFor={`qty-${item.id}`}>
                    Quantité
                  </label>
                  <select
                    id={`qty-${item.id}`}
                    className="field w-20"
                    value={item.quantity}
                    disabled={busy}
                    onChange={(e) =>
                      run(() =>
                        cartApi.updateCartItem({
                          params: { id: item.id },
                          body: { quantity: Number(e.target.value) },
                        }),
                      )
                    }
                  >
                    {Array.from(
                      {
                        length: Math.max(
                          1,
                          Math.min(10, Math.max(item.stock, item.quantity)),
                        ),
                      },
                      (_, i) => i + 1,
                    ).map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="tab"
                    disabled={busy}
                    onClick={() =>
                      run(() =>
                        cartApi.removeCartItem({ params: { id: item.id } }),
                      )
                    }
                  >
                    Retirer
                  </button>
                </div>
              </div>
              <div className="col-start-2 text-right sm:col-start-auto">
                <PriceTag cents={item.lineTotalCents} />
              </div>
            </li>
          ))}
        </ul>

        <aside className="card h-fit p-6">
          <h2 className="eyebrow">Récapitulatif</h2>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <dt>
                Sous-total ({cart.itemCount} paire
                {cart.itemCount > 1 ? "s" : ""})
              </dt>
              <dd>
                <PriceTag cents={cart.totalCents} />
              </dd>
            </div>
            <div className="flex justify-between">
              <dt>Livraison</dt>
              <dd>Offerte (simulée)</dd>
            </div>
          </dl>
          <div
            className="mt-4 flex justify-between border-t pt-4 text-lg"
            style={{ borderColor: "var(--line)" }}
          >
            <span>Total</span>
            <PriceTag cents={cart.totalCents} />
          </div>
          <button
            type="button"
            className="btn mt-6 w-full"
            disabled={busy || !cart.canCheckout}
            onClick={checkout}
          >
            Valider la commande
          </button>
          <p className="mt-3 text-xs" style={{ color: "var(--muted)" }}>
            Commande de démonstration : aucun paiement n'est demandé ni débité.
          </p>
        </aside>
      </div>
    </div>
  );
};

export default CartPage;
