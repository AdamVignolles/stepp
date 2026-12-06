import type { ReactNode } from "react";

/** Titre de section de l'espace compte, avec une action à droite. */
const AccountSection = ({
  title,
  text,
  action,
  children,
}: {
  title: string;
  text?: string;
  action?: ReactNode;
  children: ReactNode;
}) => (
  <div>
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="text-xl">{title}</h2>
        {text ? (
          <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>
            {text}
          </p>
        ) : null}
      </div>
      {action}
    </div>
    <div className="mt-6">{children}</div>
  </div>
);

export default AccountSection;
