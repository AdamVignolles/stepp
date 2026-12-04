import type { ProductDetail } from "../../api/schemas/productSchemas.ts";

export interface SizePickerProps {
  variants: ProductDetail["variants"];
  selectedId?: string;
  onSelect: (variantId: string) => void;
}

/**
 * Grille de pointures : une case carrée par pointure, épuisée = grisée,
 * barrée et non cliquable. Le seul composant qui n'existe pas chez Promontres.
 */
const SizePicker = ({ variants, selectedId, onSelect }: SizePickerProps) => {
  return (
    <fieldset>
      <legend className="eyebrow mb-3">Pointure (EU)</legend>
      <div className="flex flex-wrap gap-2">
        {variants.map((v) => {
          const soldOut = v.stock <= 0;
          return (
            <button
              key={v.id}
              type="button"
              className="chip"
              disabled={soldOut}
              aria-pressed={selectedId === v.id}
              aria-label={`Pointure ${v.size}${soldOut ? ", épuisée" : ""}`}
              onClick={() => onSelect(v.id)}
            >
              {String(v.size).replace(".", ",")}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
};

export default SizePicker;
