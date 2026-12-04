import { Link } from "alepha/react/router";

import type { ProductCard as ProductCardData } from "../../api/schemas/productSchemas.ts";
import PriceTag from "./PriceTag.tsx";
import ShoeImage from "./ShoeImage.tsx";

export interface ProductCardProps {
  product: ProductCardData;
}

/** Carte du catalogue : image sur fond gris, marque, nom, prix "dès". */
const ProductCard = ({ product }: ProductCardProps) => {
  return (
    <Link href={`/produit/${product.slug}`} className="product-card block">
      <div className="product-shade">
        <ShoeImage
          src={product.image?.url}
          alt={product.image?.alt}
          category={product.category.slug}
          lazy
        />
      </div>
      <div className="mt-3 flex items-start justify-between gap-3">
        <div>
          <div className="eyebrow">{product.brand.name}</div>
          <h3 className="mt-1 text-[15px]">{product.name}</h3>
        </div>
        <PriceTag cents={product.priceCents} />
      </div>
      {!product.inStock ? (
        <span className="badge-warn mt-2 inline-block">Épuisé</span>
      ) : null}
    </Link>
  );
};

export default ProductCard;
