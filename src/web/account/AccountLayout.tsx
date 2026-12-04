import type { MyProfile } from "alepha/api/users";
import { useAuth } from "alepha/react/auth";
import { Link, NestedView, useRouterState } from "alepha/react/router";

import { formatDate } from "../components/DateText.tsx";

export interface AccountLayoutProps {
  profile: MyProfile;
}

const tabs = [
  { href: "/compte", label: "Vue d'ensemble" },
  { href: "/compte/profil", label: "Profil" },
  { href: "/compte/commandes", label: "Commandes" },
  { href: "/compte/panier", label: "Panier" },
  { href: "/compte/securite", label: "Sécurité" },
];

export const displayName = (p: MyProfile) =>
  [p.firstName, p.lastName].filter(Boolean).join(" ") ||
  p.username ||
  p.email ||
  "client";

/**
 * Espace client, sur le modèle du compte Promontres : en-tête de compte,
 * navigation à gauche, contenu à droite. Toute la zone exige une session
 * ($secure dans AppRouter) et chaque appel d'API la vérifie à nouveau.
 */
const AccountLayout = ({ profile }: AccountLayoutProps) => {
  const { logout } = useAuth();
  const path =
    (useRouterState().url.pathname ?? "/compte").replace(/\/$/, "") ||
    "/compte";
  const isActive = (href: string) =>
    href === "/compte"
      ? path === "/compte"
      : path === href || path.startsWith(`${href}/`);
  const isAdmin = profile.roles.includes("admin");

  return (
    <div className="wrap pt-10">
      <div
        className="flex flex-wrap items-end justify-between gap-4 border-b pb-6"
        style={{ borderColor: "var(--line)" }}
      >
        <div>
          <div className="eyebrow">Mon compte</div>
          <h1 className="mt-2 text-3xl">Bonjour, {displayName(profile)}</h1>
          <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>
            {profile.email ? `${profile.email} · ` : ""}client depuis le{" "}
            {formatDate(profile.createdAt)}
          </p>
        </div>
        {isAdmin ? (
          <Link href="/admin" className="btn-quiet">
            Ouvrir l'administration
          </Link>
        ) : null}
      </div>

      <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-10 md:grid-cols-[13rem_minmax(0,1fr)]">
        <nav aria-label="Mon compte" className="account-nav min-w-0">
          <ul className="flex gap-5 overflow-x-auto md:flex-col md:gap-0">
            {tabs.map((t) => (
              <li key={t.href}>
                <Link
                  href={t.href}
                  className="account-link"
                  aria-current={isActive(t.href) ? "page" : undefined}
                >
                  {t.label}
                </Link>
              </li>
            ))}
            <li>
              <button
                type="button"
                className="account-link"
                onClick={() => logout()}
              >
                Se déconnecter
              </button>
            </li>
          </ul>
        </nav>
        <section className="min-w-0">
          <NestedView />
        </section>
      </div>
    </div>
  );
};

export default AccountLayout;
