/**
 * Date en français, formatée à la main : comme pour les prix, Intl peut
 * produire un texte différent côté serveur et navigateur (fuseau, espaces).
 */
export const formatDate = (iso: string): string => {
  const months = [
    "janvier",
    "février",
    "mars",
    "avril",
    "mai",
    "juin",
    "juillet",
    "août",
    "septembre",
    "octobre",
    "novembre",
    "décembre",
  ];
  const d = new Date(iso);
  return `${d.getUTCDate()} ${months[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
};

const DateText = ({ iso }: { iso: string }) => (
  <time dateTime={iso}>{formatDate(iso)}</time>
);

export default DateText;
