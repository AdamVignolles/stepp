import type { ReactNode } from "react";

/**
 * Briques de l'administration, reprises de l'admin de Promontres : fond
 * gris très clair, panneaux blancs bordés, coins légèrement arrondis,
 * noir d'encre pour l'action principale.
 */

export const PageHeader = (props: {
  title: string;
  children?: ReactNode;
  aside?: ReactNode;
}) => (
  <div className="flex flex-wrap items-end justify-between gap-4">
    <div className="flex max-w-2xl flex-col gap-1">
      <h1 className="font-[Inter_Tight,Inter,sans-serif] text-[26px] font-medium">
        {props.title}
      </h1>
      {props.children ? (
        <p className="m-0 text-sm text-[#5c5c5c]">{props.children}</p>
      ) : null}
    </div>
    {props.aside}
  </div>
);

export const Panel = (props: {
  title: string;
  aside?: ReactNode;
  className?: string;
  children: ReactNode;
}) => (
  <section
    className={`flex min-w-0 flex-col rounded-lg border bg-white ${props.className ?? ""}`}
  >
    <div className="flex items-center justify-between gap-3 border-b px-[18px] py-3.5">
      <h2 className="text-[15px] font-semibold">{props.title}</h2>
      {props.aside}
    </div>
    {props.children}
  </section>
);

export const StatTile = (props: {
  label: string;
  value: ReactNode;
  detail?: ReactNode;
  tone?: "warn";
}) => (
  <div className="flex flex-col gap-1 rounded-lg border bg-white px-[18px] py-4">
    <span className="text-xs text-[#5c5c5c]">{props.label}</span>
    <span className="font-[Inter_Tight,Inter,sans-serif] text-[28px] leading-tight font-medium tabular-nums">
      {props.value}
    </span>
    {props.detail ? (
      <span
        className={`text-xs ${props.tone === "warn" ? "text-[#8a4b12]" : "text-[#6b6b6b]"}`}
      >
        {props.detail}
      </span>
    ) : null}
  </div>
);

/** Classes d'un bouton : principal (noir), secondaire (bordé) ou danger. */
export const btn = (
  variant: "primary" | "secondary" | "danger" = "secondary",
) =>
  `inline-flex h-9 shrink-0 cursor-pointer items-center justify-center whitespace-nowrap rounded-md px-3.5 text-[13px] no-underline disabled:cursor-default disabled:opacity-50 ${
    variant === "primary"
      ? "bg-[#111111] text-white hover:bg-[#2b2b2b]"
      : variant === "danger"
        ? "border border-[#e2c4c4] bg-white text-[#8a1f1f] hover:bg-[#fbf3f3]"
        : "border bg-white text-[#111111] hover:bg-[#f4f4f2]"
  }`;

export const inputClass =
  "h-9 min-w-0 rounded-md border bg-white px-3 text-[13px] outline-none focus:border-[#111111]";

export const labelClass = "flex flex-col gap-1.5 text-xs text-[#5c5c5c]";

/** Filtres en pastilles au-dessus d'une liste. */
export const FilterPills = <T extends string>(props: {
  label: string;
  value: T | undefined;
  options: { value?: T; label: string; count?: number }[];
  onChange: (value: T | undefined) => void;
}) => (
  <div className="flex flex-wrap gap-1.5" role="group" aria-label={props.label}>
    {props.options.map((o) => {
      const active = props.value === o.value;
      return (
        <button
          key={o.label}
          type="button"
          aria-pressed={active}
          onClick={() => props.onChange(o.value)}
          className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-[13px] ${
            active
              ? "border-[#111111] bg-[#111111] text-white"
              : "bg-white hover:bg-[#f4f4f2]"
          }`}
        >
          {o.label}
          {o.count !== undefined ? (
            <span className={active ? "text-[#cfcfcf]" : "text-[#767676]"}>
              {o.count}
            </span>
          ) : null}
        </button>
      );
    })}
  </div>
);

/** Étiquette de statut : vert pour ce qui est bon, orangé pour ce qui alerte. */
export const Badge = (props: {
  tone?: "good" | "warn" | "neutral";
  children: ReactNode;
}) => (
  <span
    className={`inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${
      props.tone === "good"
        ? "bg-[#e6f2e9] text-[#1a5c33]"
        : props.tone === "warn"
          ? "bg-[#f7eddf] text-[#8a4b12]"
          : "bg-[#f1f1ef] text-[#3d3d3d]"
    }`}
  >
    {props.children}
  </span>
);

/** Tableau bordé : en-tête gris clair, lignes séparées par un filet. */
export const Table = (props: {
  minWidth?: number;
  head: ReactNode;
  children: ReactNode;
}) => (
  <div className="overflow-x-auto rounded-lg border bg-white">
    <table
      className="w-full text-[13px]"
      style={{ minWidth: props.minWidth ?? 720 }}
    >
      <thead className="border-b bg-[#fafaf9] text-left text-xs text-[#5c5c5c]">
        {props.head}
      </thead>
      <tbody>{props.children}</tbody>
    </table>
  </div>
);

export const th = "px-3 py-2 font-normal";
export const td = "px-3 py-2.5 align-middle";
export const tr = "border-b last:border-0";
