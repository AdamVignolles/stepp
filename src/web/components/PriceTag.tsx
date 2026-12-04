export interface PriceTagProps {
  cents: number;
  from?: boolean;
}

/** Prix en euros à partir de centimes, en chiffres tabulaires. */
const PriceTag = ({ cents, from }: PriceTagProps) => {
  const value = new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
  }).format(cents / 100);
  return (
    <span className="price">
      {from ? "dès " : ""}
      {value}
    </span>
  );
};

export default PriceTag;
