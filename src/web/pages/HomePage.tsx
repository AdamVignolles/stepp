import type { ProductCard as ProductCardData } from "../../api/schemas/productSchemas.ts";
import ProductCard from "../components/ProductCard.tsx";

export interface HomePageProps {
  newest: ProductCardData[];
  total: number;
}

const categories = ["Running", "Lifestyle", "Trail", "Ville"];

const HomePage = ({ newest, total }: HomePageProps) => {
  return (
    <>
      <section className="wrap pt-14 pb-12 sm:pt-20">
        <div className="eyebrow">Nouvelle saison</div>
        <h1 className="mt-4 max-w-2xl text-4xl leading-tight sm:text-5xl">
          Des chaussures choisies, pointure par pointure.
        </h1>
        <p className="mt-5 max-w-xl" style={{ color: "var(--muted)" }}>
          {total} modèles en démonstration. Choisissez votre pointure, ajoutez
          au panier, validez : la commande est simulée, sans paiement.
        </p>
        <div className="mt-8 flex flex-wrap gap-2">
          {categories.map((name) => (
            <span key={name} className="btn-quiet">
              {name}
            </span>
          ))}
        </div>
      </section>

      <section className="wrap">
        <div
          className="flex items-baseline justify-between border-t pt-6"
          style={{ borderColor: "var(--line)" }}
        >
          <h2 className="text-xl">Nouveautés</h2>
          <span className="eyebrow">{newest.length} modèles</span>
        </div>
        {newest.length === 0 ? (
          <p className="mt-8" style={{ color: "var(--muted)" }}>
            Le catalogue est vide. Lancez <code>bun run seed</code> pour charger
            les produits de démonstration.
          </p>
        ) : (
          <div className="mt-8 grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-4">
            {newest.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>
    </>
  );
};

export default HomePage;
