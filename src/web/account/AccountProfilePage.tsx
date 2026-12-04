import { useToast } from "@alepha/ui";
import type { MyProfile, MyProfileController } from "alepha/api/users";
import { useClient } from "alepha/react";
import { type FormEvent, useState } from "react";

import AccountSection from "./AccountSection.tsx";
import { accountError, formText } from "./errors.ts";

export interface AccountProfilePageProps {
  profile: MyProfile;
}

/**
 * Profil : prénom, nom et nom d'utilisateur. L'e-mail ne se change pas ici
 * (Alepha l'exige par un parcours de vérification) et le rôle encore moins :
 * le serveur n'accepte que ces trois champs, pour le compte connecté.
 */
const AccountProfilePage = ({ profile: initial }: AccountProfilePageProps) => {
  const api = useClient<MyProfileController>();
  const toast = useToast();
  const [profile, setProfile] = useState(initial);
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (name: string) => formText(form, name).trim();
    setBusy(true);
    try {
      const body: Record<string, unknown> = {
        firstName: text("firstName") || null,
        lastName: text("lastName") || null,
      };
      if (profile.username !== undefined) body.username = text("username");
      setProfile(await api.updateMyProfile({ body: body as never }));
      toast.success("Profil enregistré");
    } catch (error) {
      toast.error(accountError(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-xl space-y-12">
      <AccountSection
        title="Profil"
        text="Ces informations apparaissent sur votre compte et vos commandes."
      >
        <form onSubmit={submit} className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="block">
              <span className="eyebrow">Prénom</span>
              <input
                name="firstName"
                className="field mt-2 w-full"
                defaultValue={profile.firstName ?? ""}
                maxLength={100}
                autoComplete="given-name"
              />
            </label>
            <label className="block">
              <span className="eyebrow">Nom</span>
              <input
                name="lastName"
                className="field mt-2 w-full"
                defaultValue={profile.lastName ?? ""}
                maxLength={100}
                autoComplete="family-name"
              />
            </label>
          </div>
          {profile.username !== undefined ? (
            <label className="block">
              <span className="eyebrow">Nom d'utilisateur</span>
              <input
                name="username"
                className="field mt-2 w-full"
                defaultValue={profile.username}
                required
                autoComplete="username"
              />
            </label>
          ) : null}
          <button type="submit" className="btn" disabled={busy}>
            {busy ? "Enregistrement…" : "Enregistrer"}
          </button>
        </form>
      </AccountSection>

      <AccountSection title="Adresse e-mail">
        <div className="card flex flex-wrap items-center justify-between gap-3 px-5 py-4">
          <span>{profile.email ?? "Aucune adresse"}</span>
          {profile.email ? (
            <span className={profile.emailVerified ? "badge-drop" : "eyebrow"}>
              {profile.emailVerified ? "Vérifiée" : "Non vérifiée"}
            </span>
          ) : null}
        </div>
        <p className="mt-2 text-sm" style={{ color: "var(--muted)" }}>
          L'adresse e-mail sert à la connexion ; elle ne se modifie pas depuis
          cette page.
        </p>
      </AccountSection>
    </div>
  );
};

export default AccountProfilePage;
