import { useToast } from "@alepha/ui";
import { useClient } from "alepha/react";
import { useAuth } from "alepha/react/auth";
import { Link, useRouter } from "alepha/react/router";
import { useState } from "react";

import type { CartController } from "../../api/controllers/CartController.ts";
import type { ProductDetail } from "../../api/schemas/productSchemas.ts";
import EmptyState from "../components/EmptyState.tsx";
import PriceTag from "../components/PriceTag.tsx";
import ShoeImage from "../components/ShoeImage.tsx";
import SizePicker from "../components/SizePicker.tsx";

export interface ProductPageProps {
  /** Absent quand le produit n'existe pas ou a été archivé. */
  product?: ProductDetail;
}

const ProductPage = ({ product }: ProductPageProps) => {
  if (!product) {
    return (
      <div className="wrap pt-10">
        <EmptyState
          title="Produit introuvable"
          text="Ce modèle n'existe pas ou n'est plus en vente."
          resetHref="/catalogue"
          resetLabel="Voir le catalogue"
        />
      </div>
    );
  }
  return <ProductView product={product} />;
};

const ProductView = ({ product }: { product: ProductDetail }) => {
  const { user } = useAuth();
  const router = useRouter();
  const toast = useToast();
  const cartApi = useClient<CartController>();
  const [variantId, setVariantId] = useState<string | undefined>();
  const [adding, setAdding] = useState(false);
  const variant = product.variants.find((v) => v.id === variantId);
  const image = product.images[0];

  const addToCart = async () => {
    if (!variant) return;
    if (!user) {
      // Le panier est réservé aux clients connectés : retour ici après connexion.
      await router.push("/auth/login", {
        query: { redirect: `/produit/${product.slug}` },
      });
      return;
    }
    setAdding(true);
    try {
      // Seuls la pointure et la quantité partent : le serveur fixe le prix.
      await cartApi.addCartItem({
        body: { variantId: variant.id, quantity: 1 },
      });
      toast.success(
        `${product.name}, pointure ${variant.size}, ajouté au panier`,
        {
          action: {
            label: "Voir le panier",
            onClick: () => router.push("/panier"),
          },
        },
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Ajout impossible");
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="wrap pt-8">
      <nav className="eyebrow" aria-label="Fil d'Ariane">
        <Link href="/catalogue">Catalogue</Link>
        <span className="mx-2">/</span>
        <Link href={`/catalogue?category=${product.category.slug}`}>
          {product.category.name}
        </Link>
      </nav>

      <div className="mt-6 grid gap-10 md:grid-cols-2">
        <div className="product-shade">
          <ShoeImage
            src={image?.url}
            alt={image?.alt}
            category={product.category.slug}
          />
        </div>

        <div>
          <div className="eyebrow">{product.brand.name}</div>
          <h1 className="mt-2 text-3xl">{product.name}</h1>
          <div className="mt-3 text-xl">
            <PriceTag cents={variant?.priceCents ?? product.priceCents} />
          </div>

          <div className="mt-8">
            <SizePicker
              variants={product.variants}
              selectedId={variantId}
              onSelect={setVariantId}
            />
          </div>

          <p className="mt-4 min-h-6 text-sm" aria-live="polite">
            {!product.inStock ? (
              <span className="badge-warn">
                Toutes les pointures sont épuisées
              </span>
            ) : variant ? (
              variant.stock <= 2 ? (
                <span className="badge-warn">
                  Plus que {variant.stock} paire{variant.stock > 1 ? "s" : ""}
                </span>
              ) : (
                <span className="badge-drop">En stock</span>
              )
            ) : (
              <span style={{ color: "var(--muted)" }}>
                Choisissez votre pointure.
              </span>
            )}
          </p>

          <button
            type="button"
            className="btn mt-6 w-full sm:w-auto"
            disabled={!variant || adding}
            onClick={addToCart}
          >
            Ajouter au panier
          </button>
          {!user ? (
            <p className="mt-3 text-sm" style={{ color: "var(--muted)" }}>
              Connexion requise pour commander.
            </p>
          ) : null}

          <div
            className="mt-10 border-t pt-6"
            style={{ borderColor: "var(--line)" }}
          >
            <h2 className="eyebrow">Description</h2>
            <p className="mt-3" style={{ color: "var(--muted)" }}>
              {product.description}
            </p>
            <dl className="mt-6 grid grid-cols-2 gap-y-2 text-sm">
              <dt style={{ color: "var(--muted)" }}>Marque</dt>
              <dd>{product.brand.name}</dd>
              <dt style={{ color: "var(--muted)" }}>Catégorie</dt>
              <dd>{product.category.name}</dd>
              <dt style={{ color: "var(--muted)" }}>Référence</dt>
              <dd>{variant?.sku ?? "—"}</dd>
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductPage;
