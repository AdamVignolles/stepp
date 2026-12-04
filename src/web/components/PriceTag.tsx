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

const PriceTag = ({ cents, from }: PriceTagProps) => {
  return (
    <span className="price">
      {from ? "dès " : ""}
      {formatEuros(cents)}
    </span>
  );
};

export default PriceTag;
