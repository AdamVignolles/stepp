import { useDialog, useToast } from "@alepha/ui";
import type {
  MyPasswordController,
  MySession,
  MySessionController,
} from "alepha/api/users";
import { useClient } from "alepha/react";
import { type FormEvent, useState } from "react";

import DateText from "../components/DateText.tsx";
import AccountSection from "./AccountSection.tsx";
import { accountError, formText } from "./errors.ts";

export interface AccountSecurityPageProps {
  sessions: MySession[];
}

const deviceLabel = (s: MySession) => {
  if (!s.userAgent) return "Appareil inconnu";
  const kind =
    s.userAgent.device === "MOBILE"
      ? "Téléphone"
      : s.userAgent.device === "TABLET"
        ? "Tablette"
        : "Ordinateur";
  return `${s.userAgent.browser} · ${s.userAgent.os} · ${kind}`;
};

/** Mot de passe et sessions ouvertes du compte connecté. */
const AccountSecurityPage = (props: AccountSecurityPageProps) => {
  const passwords = useClient<MyPasswordController>();
  const sessionsApi = useClient<MySessionController>();
  const toast = useToast();
  const dialog = useDialog();
  const [sessions, setSessions] = useState(props.sessions);
  const [busy, setBusy] = useState(false);

  const reload = async () => setSessions(await sessionsApi.listMySessions());

  const changePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formEl = event.currentTarget;
    const form = new FormData(formEl);
    const currentPassword = formText(form, "currentPassword");
    const newPassword = formText(form, "newPassword");
    if (newPassword !== formText(form, "confirmPassword")) {
      toast.error("Les deux nouveaux mots de passe ne sont pas identiques.");
      return;
    }
    setBusy(true);
    try {
      const { otherSessionsRevoked } = await passwords.changeMyPassword({
        body: { currentPassword, newPassword },
      });
      formEl.reset();
      toast.success(
        otherSessionsRevoked > 0
          ? `Mot de passe modifié. ${otherSessionsRevoked} autre${otherSessionsRevoked > 1 ? "s" : ""} session${otherSessionsRevoked > 1 ? "s" : ""} déconnectée${otherSessionsRevoked > 1 ? "s" : ""}.`
          : "Mot de passe modifié.",
      );
      await reload();
    } catch (error) {
      toast.error(accountError(error));
    } finally {
      setBusy(false);
    }
  };

  const revoke = async (session: MySession) => {
    setBusy(true);
    try {
      await sessionsApi.deleteMySession({ params: { id: session.id } });
      await reload();
      toast.success("Session déconnectée.");
    } catch (error) {
      toast.error(accountError(error));
    } finally {
      setBusy(false);
    }
  };

  const revokeOthers = async () => {
    const ok = await dialog.confirm({
      title: "Déconnecter les autres appareils ?",
      description: "Seule cette session restera connectée.",
      confirmLabel: "Déconnecter",
      cancelLabel: "Annuler",
    });
    if (!ok) return;
    setBusy(true);
    try {
      const { revoked } = await sessionsApi.deleteMyOtherSessions();
      await reload();
      toast.success(
        `${revoked} session${revoked > 1 ? "s" : ""} déconnectée${revoked > 1 ? "s" : ""}.`,
      );
    } catch (error) {
      toast.error(accountError(error));
    } finally {
      setBusy(false);
    }
  };

  const others = sessions.filter((s) => !s.current);

  return (
    <div className="max-w-2xl space-y-12">
      <AccountSection
        title="Mot de passe"
        text="Changer le mot de passe déconnecte vos autres appareils."
      >
        <form onSubmit={changePassword} className="max-w-md space-y-5">
          <label className="block">
            <span className="eyebrow">Mot de passe actuel</span>
            <input
              type="password"
              name="currentPassword"
              className="field mt-2 w-full"
              autoComplete="current-password"
              required
            />
          </label>
          <label className="block">
            <span className="eyebrow">Nouveau mot de passe</span>
            <input
              type="password"
              name="newPassword"
              className="field mt-2 w-full"
              autoComplete="new-password"
              required
            />
          </label>
          <label className="block">
            <span className="eyebrow">Confirmer le nouveau mot de passe</span>
            <input
              type="password"
              name="confirmPassword"
              className="field mt-2 w-full"
              autoComplete="new-password"
              required
            />
          </label>
          <button type="submit" className="btn" disabled={busy}>
            Modifier le mot de passe
          </button>
        </form>
      </AccountSection>

      <AccountSection
        title="Sessions ouvertes"
        text="Les appareils connectés à votre compte."
        action={
          others.length > 0 ? (
            <button
              type="button"
              className="btn-quiet"
              disabled={busy}
              onClick={revokeOthers}
            >
              Déconnecter les autres
            </button>
          ) : null
        }
      >
        <ul className="border-t" style={{ borderColor: "var(--line)" }}>
          {sessions.map((s) => (
            <li
              key={s.id}
              className="flex flex-wrap items-center justify-between gap-3 border-b py-4"
              style={{ borderColor: "var(--line)" }}
            >
              <div>
                <div>
                  {deviceLabel(s)}
                  {s.current ? (
                    <span className="badge-drop ml-3">Cette session</span>
                  ) : null}
                </div>
                <div className="text-sm" style={{ color: "var(--muted)" }}>
                  Ouverte le <DateText iso={s.createdAt} />
                  {s.lastUsedAt ? (
                    <>
                      {" "}
                      · utilisée le <DateText iso={s.lastUsedAt} />
                    </>
                  ) : null}
                  {s.ip ? ` · ${s.ip}` : ""}
                </div>
              </div>
              {!s.current ? (
                <button
                  type="button"
                  className="tab"
                  disabled={busy}
                  onClick={() => revoke(s)}
                >
                  Déconnecter
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      </AccountSection>
    </div>
  );
};

export default AccountSecurityPage;
