import { useState } from "react";

/** Illustration de repli par catégorie (public/demo). */
const shapes: Record<string, string> = {
  sneakers: "sneaker",
  basketball: "sneaker",
  running: "running",
  trail: "trail",
  randonnee: "randonnee",
  ville: "ville",
  boots: "boots",
  sandales: "sandale",
};

export const fallbackImage = (categorySlug?: string) =>
  `/demo/${shapes[categorySlug ?? ""] ?? "sneaker"}-gris.svg`;

export interface ShoeImageProps {
  src?: string;
  alt?: string;
  category?: string;
  lazy?: boolean;
}

/**
 * Photo produit. Les photos viennent des CDN des marques et revendeurs :
 * si l'une ne répond plus, on affiche l'illustration de la catégorie au lieu
 * d'une image cassée.
 */
const ShoeImage = ({ src, alt = "", category, lazy }: ShoeImageProps) => {
  const fallback = fallbackImage(category);
  const [failed, setFailed] = useState(false);
  const url = !src || failed ? fallback : src;
  return (
    <img
      src={url}
      alt={alt}
      loading={lazy ? "lazy" : undefined}
      referrerPolicy="no-referrer"
      className={url === fallback ? "is-illustration" : "is-photo"}
      onError={() => setFailed(true)}
    />
  );
};

export default ShoeImage;
