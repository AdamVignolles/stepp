export interface PriceTagProps {
  cents: number;
  from?: boolean;
}

/**
 * Prix en euros à partir de centimes : "1 290,00 €".
 * Formaté à la main plutôt qu'avec Intl : le serveur (Node/Bun) et le
 * navigateur n'utilisent pas les mêmes espaces insécables, ce qui casse
 * l'hydratation React.
 */
export const formatEuros = (cents: number): string => {
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(Math.round(cents));
  const euros = String(Math.floor(abs / 100)).replace(
    /\B(?=(\d{3})+(?!\d))/g,
    " ",
  );
  const rest = String(abs % 100).padStart(2, "0");
  return `${sign}${euros},${rest} €`;
};

/**
 * Lit un montant saisi en euros ("129", "129,9", "1 290.50 €") et le rend en
 * centimes entiers. `undefined` si la saisie n'est pas un montant positif.
 */
export const parseEuros = (text: string): number | undefined => {
  const clean = text.replace(/[\s\u00a0€]/g, "").replace(",", ".");
  if (!/^\d+(\.\d{0,2})?$/.test(clean)) return undefined;
  return Math.round(Number(clean) * 100);
};

/** Centimes vers la saisie d'un champ : 12990 → "129,90". */
export const centsToInput = (cents: number): string =>
  `${Math.floor(cents / 100)},${String(cents % 100).padStart(2, "0")}`;

const PriceTag = ({ cents, from }: PriceTagProps) => {
  return (
    <span className="price">
      {from ? "dès " : ""}
      {formatEuros(cents)}
    </span>
  );
};

export default PriceTag;
