import { DialogProvider, Toaster, TooltipProvider } from "@alepha/ui";
import { useAuth } from "alepha/react/auth";
import {
  Link,
  NestedView,
  useRouter,
  useRouterState,
} from "alepha/react/router";
import { useState } from "react";

import type { AdminStats } from "../../api/schemas/adminSchemas.ts";

export interface AdminLayoutProps {
  counts: AdminStats;
}

interface Tab {
  href: string;
  label: string;
  count?: number;
}

const groups = (s: AdminStats): { title: string; tabs: Tab[] }[] => [
  { title: "Pilotage", tabs: [{ href: "/admin", label: "Tableau de bord" }] },
  {
    title: "Boutique",
    tabs: [
      { href: "/admin/produits", label: "Produits" },
      { href: "/admin/commandes", label: "Commandes", count: s.ordersToHandle },
    ],
  },
  {
    title: "Clients",
    tabs: [{ href: "/admin/utilisateurs", label: "Utilisateurs" }],
  },
];

const initials = (name?: string) =>
  (name ?? "?")
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

/**
 * Coquille de l'administration, sur le modèle de celle de Promontres :
 * barre latérale blanche, en-tête avec fil d'Ariane et recherche, contenu
 * sur fond gris très clair. Thème clair, comme la boutique.
 */
const AdminLayout = ({ counts }: AdminLayoutProps) => {
  const { user } = useAuth();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const path =
    (useRouterState().url.pathname ?? "/admin").replace(/\/$/, "") || "/admin";
  const isActive = (t: Tab) =>
    t.href === "/admin"
      ? path === "/admin"
      : path === t.href || path.startsWith(`${t.href}/`);
  const all = groups(counts);
  const current = all.flatMap((g) => g.tabs).find(isActive)?.label ?? "Admin";

  const nav = (
    <nav aria-label="Administration" className="flex flex-col gap-5">
      {all.map((g) => (
        <div key={g.title} className="flex flex-col gap-0.5">
          <span className="px-3 pb-1 text-[11px] tracking-[0.12em] text-[#767676] uppercase">
            {g.title}
          </span>
          {g.tabs.map((t) => {
            const active = isActive(t);
            return (
              <Link
                key={t.href}
                href={t.href}
                aria-current={active ? "page" : undefined}
                onClick={() => setMenuOpen(false)}
                className={`relative flex min-h-9 items-center justify-between gap-3 rounded-md px-3 no-underline ${
                  active
                    ? "bg-[#111111] font-medium text-white"
                    : "text-[#3d3d3d] hover:bg-[#f1f1ef] hover:text-[#111111]"
                }`}
              >
                <span>{t.label}</span>
                {t.count ? (
                  <span
                    className={`min-w-5 rounded-full px-1.5 py-0.5 text-center text-[11px] leading-none font-semibold ${
                      active
                        ? "bg-white text-[#111111]"
                        : "bg-[#111111] text-white"
                    }`}
                  >
                    {t.count > 999 ? "999+" : t.count}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );

  const brand = (
    <Link
      href="/admin"
      className="flex flex-col items-start gap-1.5 px-3 no-underline"
    >
      <span className="logo text-[#111111]">stepp</span>
      <span className="text-[10px] tracking-[0.16em] text-[#6b6b6b] uppercase">
        Administration
      </span>
    </Link>
  );

  const back = (
    <Link
      href="/"
      className="mt-auto px-3 text-[13px] text-[#5c5c5c] no-underline hover:underline"
    >
      ← Voir la boutique
    </Link>
  );

  return (
    <TooltipProvider>
      <DialogProvider>
        <div className="adm flex min-h-screen bg-[#f7f7f5] font-[Inter,system-ui,sans-serif] text-sm text-[#111111]">
          <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col gap-7 overflow-y-auto border-r bg-white px-3 py-5 lg:flex">
            {brand}
            {nav}
            {back}
          </aside>

          {menuOpen ? (
            <div className="fixed inset-0 z-40 lg:hidden">
              <button
                type="button"
                aria-label="Fermer le menu"
                onClick={() => setMenuOpen(false)}
                className="absolute inset-0 bg-black/30"
              />
              <aside className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col gap-6 overflow-y-auto bg-white px-3 py-5 shadow-xl">
                <div className="flex items-center justify-between pr-1">
                  {brand}
                  <button
                    type="button"
                    aria-label="Fermer le menu"
                    onClick={() => setMenuOpen(false)}
                    className="flex size-9 items-center justify-center rounded-md text-lg hover:bg-[#f1f1ef]"
                  >
                    ×
                  </button>
                </div>
                {nav}
                {back}
              </aside>
            </div>
          ) : null}

          <div className="flex min-w-0 flex-1 flex-col">
            <header className="sticky top-0 z-30 border-b bg-white">
              <div className="flex min-h-15 items-center gap-3 px-4 py-2.5 sm:px-7">
                <button
                  type="button"
                  aria-label="Ouvrir le menu"
                  aria-expanded={menuOpen}
                  onClick={() => setMenuOpen(true)}
                  className="flex size-9 shrink-0 items-center justify-center rounded-md border lg:hidden"
                >
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    aria-hidden="true"
                  >
                    <path d="M4 7h16M4 12h16M4 17h16" />
                  </svg>
                </button>
                <span className="hidden text-[#6b6b6b] sm:inline">
                  Admin / <span className="text-[#111111]">{current}</span>
                </span>
                <form
                  role="search"
                  className="ml-auto w-full max-w-sm"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const q = new FormData(e.currentTarget).get("q");
                    const text = typeof q === "string" ? q.trim() : "";
                    void router.push(
                      text
                        ? `/admin/produits?q=${encodeURIComponent(text)}`
                        : "/admin/produits",
                    );
                  }}
                >
                  <label htmlFor="admin-q" className="sr-only">
                    Rechercher un produit
                  </label>
                  <input
                    id="admin-q"
                    name="q"
                    type="search"
                    placeholder="Rechercher un produit (nom, marque)"
                    className="h-9 w-full rounded-md border bg-[#f7f7f5] px-3 text-[13px] outline-none focus:border-[#111111]"
                  />
                </form>
                {user ? (
                  <span
                    title={user.name ?? user.email}
                    className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#111111] text-xs font-medium text-white"
                  >
                    {initials(user.name ?? user.email)}
                  </span>
                ) : null}
              </div>
            </header>
            <main className="w-full max-w-[1240px] px-4 py-7 sm:px-7">
              <NestedView />
            </main>
          </div>
        </div>
        <Toaster />
      </DialogProvider>
    </TooltipProvider>
  );
};

export default AdminLayout;
