import { useDialog, useToast } from "@alepha/ui";
import { useClient } from "alepha/react";
import { Link, useRouter } from "alepha/react/router";
import { type FormEvent, useState } from "react";

import type { AdminController } from "../../api/controllers/AdminController.ts";
import type { ProductStatus } from "../../api/entities/products.ts";
import type {
  AdminProductDetail,
  AdminRefs,
  AdminVariant,
} from "../../api/schemas/adminSchemas.ts";
import {
  centsToInput,
  formatEuros,
  parseEuros,
} from "../components/PriceTag.tsx";
import { errorText, productStatusLabels } from "./adminLabels.ts";

/** Valeur texte d'un champ de formulaire ("" si absent). */
const formText = (data: FormData, key: string): string => {
  const value = data.get(key);
  return typeof value === "string" ? value : "";
};

export interface AdminProductEditPageProps {
  /** Absent : création d'un nouveau produit. */
  product?: AdminProductDetail;
  refs: AdminRefs;
  notFound?: boolean;
}

/** /admin/produits/:id : fiche modèle, puis pointures, SKU et stock. */
const AdminProductEditPage = (props: AdminProductEditPageProps) => {
  const api = useClient<AdminController>();
  const router = useRouter();
  const toast = useToast();
  const dialog = useDialog();
  const [product, setProduct] = useState(props.product);
  const [busy, setBusy] = useState(false);

  if (props.notFound) {
    return (
      <div className="shop admin-page">
        <h1 className="text-2xl">Produit introuvable</h1>
        <Link href="/admin/produits" className="btn-quiet mt-6 inline-flex">
          Retour aux produits
        </Link>
      </div>
    );
  }

  const run = async (
    label: string,
    action: () => Promise<AdminProductDetail>,
  ) => {
    setBusy(true);
    try {
      const next = await action();
      setProduct(next);
      toast.success(label);
      return next;
    } catch (error) {
      toast.error(errorText(error));
      return undefined;
    } finally {
      setBusy(false);
    }
  };

  const save = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const text = (k: string) => formText(data, k);
    const price = parseEuros(text("price"));
    if (price === undefined) {
      toast.error("Prix invalide : par exemple 129,90");
      return;
    }
    const body = {
      name: text("name").trim(),
      brandId: text("brandId"),
      categoryId: text("categoryId"),
      basePriceCents: price,
      status: text("status") as ProductStatus,
      description: text("description"),
      imageUrl: text("imageUrl").trim(),
    };
    if (product) {
      await run("Produit enregistré", () =>
        api.adminUpdateProduct({ params: { id: product.id }, body }),
      );
    } else {
      const created = await run("Produit créé : ajoutez ses pointures", () =>
        api.adminCreateProduct({ body }),
      );
      if (created) await router.push(`/admin/produits/${created.id}`);
    }
  };

  const remove = async () => {
    if (!product) return;
    const message = product.ordered
      ? "Il a déjà été commandé : il sera retiré du catalogue, les commandes passées restent intactes."
      : "Il n'a jamais été commandé : il sera supprimé définitivement avec ses pointures.";
    const ok = await dialog.confirm({
      title: product.ordered
        ? "Archiver ce produit ?"
        : "Supprimer ce produit ?",
      description: message,
      confirmLabel: product.ordered ? "Archiver" : "Supprimer",
      cancelLabel: "Annuler",
      destructive: true,
    });
    if (!ok) return;
    setBusy(true);
    try {
      const res = await api.adminRemoveProduct({ params: { id: product.id } });
      toast.success(res.archived ? "Produit archivé" : "Produit supprimé");
      await router.push("/admin/produits");
    } catch (error) {
      toast.error(errorText(error));
      setBusy(false);
    }
  };

  return (
    <div className="shop admin-page max-w-5xl">
      <Link href="/admin/produits" className="eyebrow">
        ← Produits
      </Link>
      <h1 className="mt-2 text-2xl">
        {product ? product.name : "Nouveau produit"}
      </h1>
      {product?.status === "active" ? (
        <Link
          href={`/produit/${product.slug}`}
          className="tab mt-2 inline-block"
        >
          Voir sur la boutique
        </Link>
      ) : null}

      <form
        key={product?.id ?? "new"}
        onSubmit={save}
        className="card mt-6 grid gap-4 p-6 sm:grid-cols-2"
      >
        <label className="admin-label sm:col-span-2">
          Nom du modèle
          <input
            name="name"
            className="field"
            required
            minLength={2}
            defaultValue={product?.name}
          />
        </label>
        <label className="admin-label">
          Marque
          <select
            name="brandId"
            className="field"
            required
            defaultValue={product?.brandId}
          >
            {props.refs.brands.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </label>
        <label className="admin-label">
          Catégorie
          <select
            name="categoryId"
            className="field"
            required
            defaultValue={product?.categoryId}
          >
            {props.refs.categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label className="admin-label">
          Prix du modèle (€)
          <input
            name="price"
            className="field"
            inputMode="decimal"
            required
            placeholder="129,90"
            defaultValue={product ? centsToInput(product.basePriceCents) : ""}
          />
        </label>
        <label className="admin-label">
          Statut
          <select
            name="status"
            className="field"
            defaultValue={product?.status ?? "draft"}
          >
            {(Object.keys(productStatusLabels) as ProductStatus[]).map((s) => (
              <option key={s} value={s}>
                {productStatusLabels[s]}
              </option>
            ))}
          </select>
        </label>
        <label className="admin-label sm:col-span-2">
          Image (URL ou chemin, par exemple /demo/shoe-city.svg)
          <input
            name="imageUrl"
            className="field"
            defaultValue={product?.imageUrl ?? ""}
          />
        </label>
        <label className="admin-label sm:col-span-2">
          Description
          <textarea
            name="description"
            className="field min-h-28"
            defaultValue={product?.description ?? ""}
          />
        </label>
        <div className="flex flex-wrap gap-3 sm:col-span-2">
          <button type="submit" className="btn" disabled={busy}>
            {product ? "Enregistrer" : "Créer le produit"}
          </button>
          {product && product.status !== "archived" ? (
            <button
              type="button"
              className="btn-quiet"
              disabled={busy}
              onClick={remove}
            >
              {product.ordered ? "Archiver" : "Supprimer"}
            </button>
          ) : null}
        </div>
      </form>

      {product ? (
        <Variants product={product} busy={busy} run={run} />
      ) : (
        <p className="mt-6 text-sm" style={{ color: "var(--muted)" }}>
          Les pointures et leur stock se renseignent une fois le produit créé.
        </p>
      )}
    </div>
  );
};

interface VariantsProps {
  product: AdminProductDetail;
  busy: boolean;
  run: (
    label: string,
    action: () => Promise<AdminProductDetail>,
  ) => Promise<unknown>;
}

const Variants = ({ product, busy, run }: VariantsProps) => {
  const api = useClient<AdminController>();
  const add = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const size = Number(formText(data, "size").replace(",", "."));
    const stock = Number(formText(data, "stock"));
    const priceText = formText(data, "price").trim();
    const price = priceText ? parseEuros(priceText) : undefined;
    if (priceText && price === undefined) return;
    const done = await run(`Pointure ${size} ajoutée`, () =>
      api.adminAddVariant({
        params: { id: product.id },
        body: { size, stock, priceOverrideCents: price },
      }),
    );
    if (done) form.reset();
  };

  return (
    <section className="mt-10">
      <h2 className="text-xl">Pointures et stock</h2>
      <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>
        Prix vide : la pointure suit le prix du modèle (
        {formatEuros(product.basePriceCents)}).
      </p>
      <div className="mt-4 overflow-x-auto">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Pointure</th>
              <th>SKU</th>
              <th>Prix spécifique (€)</th>
              <th>Stock</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {product.variants.map((v) => (
              <VariantRow
                key={`${v.id}-${v.stock}-${v.sku}-${v.priceOverrideCents}`}
                variant={v}
                busy={busy}
                run={run}
              />
            ))}
          </tbody>
        </table>
      </div>

      <form onSubmit={add} className="mt-4 flex flex-wrap items-end gap-3">
        <label className="admin-label">
          Pointure
          <input
            name="size"
            className="field w-24"
            required
            inputMode="decimal"
            placeholder="42"
          />
        </label>
        <label className="admin-label">
          Stock
          <input
            name="stock"
            className="field w-24"
            type="number"
            min={0}
            required
            defaultValue={0}
          />
        </label>
        <label className="admin-label">
          Prix spécifique (€)
          <input
            name="price"
            className="field w-32"
            inputMode="decimal"
            placeholder="optionnel"
          />
        </label>
        <button type="submit" className="btn" disabled={busy}>
          Ajouter la pointure
        </button>
      </form>
    </section>
  );
};

const VariantRow = ({
  variant,
  busy,
  run,
}: { variant: AdminVariant } & Omit<VariantsProps, "product">) => {
  const api = useClient<AdminController>();
  const dialog = useDialog();
  const [stock, setStock] = useState(String(variant.stock));
  const [sku, setSku] = useState(variant.sku);
  const [price, setPrice] = useState(
    variant.priceOverrideCents === undefined
      ? ""
      : centsToInput(variant.priceOverrideCents),
  );
  const priceCents = price.trim() ? parseEuros(price) : null;
  const dirty =
    stock !== String(variant.stock) ||
    sku !== variant.sku ||
    (priceCents ?? undefined) !== variant.priceOverrideCents;
  const valid =
    /^\d+$/.test(stock) && sku.trim() !== "" && priceCents !== undefined;

  return (
    <tr>
      <td>{String(variant.size).replace(".", ",")}</td>
      <td>
        <input
          className="field w-64"
          aria-label={`SKU pointure ${variant.size}`}
          value={sku}
          onChange={(e) => setSku(e.target.value)}
        />
      </td>
      <td>
        <input
          className="field w-28"
          inputMode="decimal"
          aria-label={`Prix pointure ${variant.size}`}
          value={price}
          onChange={(e) => setPrice(e.target.value)}
        />
      </td>
      <td>
        <div className="flex items-center gap-2">
          <input
            className="field w-24"
            type="number"
            min={0}
            aria-label={`Stock pointure ${variant.size}`}
            value={stock}
            onChange={(e) => setStock(e.target.value)}
          />
          {variant.stock === 0 ? (
            <span className="badge-warn">Épuisé</span>
          ) : variant.stock < 3 ? (
            <span className="badge-warn">Faible</span>
          ) : null}
        </div>
      </td>
      <td>
        <div className="flex justify-end gap-3">
          <button
            type="button"
            className="btn"
            disabled={busy || !dirty || !valid}
            onClick={() =>
              run(`Pointure ${variant.size} enregistrée`, () =>
                api.adminUpdateVariant({
                  params: { id: variant.id },
                  body: {
                    stock: Number(stock),
                    sku: sku.trim(),
                    priceOverrideCents: priceCents,
                  },
                }),
              )
            }
          >
            Enregistrer
          </button>
          <button
            type="button"
            className="tab"
            disabled={busy || variant.ordered}
            title={
              variant.ordered
                ? "Déjà commandée : mettez le stock à 0"
                : undefined
            }
            onClick={async () => {
              const ok = await dialog.confirm({
                title: `Supprimer la pointure ${variant.size} ?`,
                confirmLabel: "Supprimer",
                cancelLabel: "Annuler",
                destructive: true,
              });
              if (ok) {
                await run(`Pointure ${variant.size} supprimée`, () =>
                  api.adminRemoveVariant({ params: { id: variant.id } }),
                );
              }
            }}
          >
            Supprimer
          </button>
        </div>
      </td>
    </tr>
  );
};

export default AdminProductEditPage;
