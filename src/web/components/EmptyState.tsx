import { Link } from "alepha/react/router";

export interface EmptyStateProps {
  title: string;
  text?: string;
  resetHref?: string;
  resetLabel?: string;
}

const EmptyState = ({
  title,
  text,
  resetHref,
  resetLabel,
}: EmptyStateProps) => {
  return (
    <div className="card px-6 py-16 text-center">
      <h2 className="text-lg">{title}</h2>
      {text ? (
        <p className="mt-2" style={{ color: "var(--muted)" }}>
          {text}
        </p>
      ) : null}
      {resetHref ? (
        <Link href={resetHref} className="btn-quiet mt-6">
          {resetLabel ?? "Effacer les filtres"}
        </Link>
      ) : null}
    </div>
  );
};

export default EmptyState;
