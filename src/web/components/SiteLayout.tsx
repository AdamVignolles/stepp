import { DialogProvider, Toaster, TooltipProvider } from "@alepha/ui";
import { useAuth } from "alepha/react/auth";
import { Link, NestedView } from "alepha/react/router";

/** En-tête, contenu, pied de page noir : la structure de Promontres. */
const SiteLayout = () => {
  const { user } = useAuth();
  const isAdmin = (user?.roles ?? []).includes("admin");
  return (
    <TooltipProvider>
      <DialogProvider>
        <div className="shop">
          <header className="border-b" style={{ borderColor: "var(--line)" }}>
            <div className="wrap flex h-16 items-center justify-between gap-6">
              <Link href="/" className="logo">
                stepp
              </Link>
              <nav className="hidden gap-6 sm:flex">
                <Link href="/" className="tab">
                  Accueil
                </Link>
                <Link href="/catalogue" className="tab">
                  Catalogue
                </Link>
                <Link href="/compte/commandes" className="tab">
                  Commandes
                </Link>
              </nav>
              <div className="flex items-center gap-4">
                <Link href="/panier" className="tab">
                  Panier
                </Link>
                {isAdmin ? (
                  <Link href="/admin" className="tab">
                    Admin
                  </Link>
                ) : null}
                {user ? (
                  <Link href="/compte" className="tab">
                    Mon compte
                  </Link>
                ) : (
                  <Link href="/auth/login" className="tab">
                    Connexion
                  </Link>
                )}
              </div>
            </div>
            {/* Sur téléphone, la navigation passe sur une seconde ligne. */}
            <nav
              className="wrap flex h-11 items-center gap-6 border-t sm:hidden"
              style={{ borderColor: "var(--line)" }}
            >
              <Link href="/" className="tab">
                Accueil
              </Link>
              <Link href="/catalogue" className="tab">
                Catalogue
              </Link>
              <Link href="/compte/commandes" className="tab">
                Commandes
              </Link>
            </nav>
          </header>

          <main className="flex-1">
            <NestedView />
          </main>

          <footer className="site-footer mt-20">
            <div className="wrap grid gap-8 py-12 sm:grid-cols-3">
              <div>
                <div className="logo">stepp</div>
                <p className="mt-3 text-sm">
                  Boutique de démonstration : aucun paiement ni livraison réels.
                </p>
              </div>
              <div className="text-sm">
                <div className="eyebrow" style={{ color: "#a3a3a3" }}>
                  Boutique
                </div>
                <p className="mt-3">
                  Sneakers · Running · Trail · Randonnée · Ville · Basketball ·
                  Boots · Sandales
                </p>
              </div>
              <div className="text-sm">
                <div className="eyebrow" style={{ color: "#a3a3a3" }}>
                  Projet
                </div>
                <p className="mt-3">Projet e-commerce en binôme, 2026–2027.</p>
              </div>
            </div>
          </footer>
        </div>
        <Toaster />
      </DialogProvider>
    </TooltipProvider>
  );
};

export default SiteLayout;
