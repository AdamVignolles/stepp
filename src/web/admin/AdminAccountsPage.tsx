import { useDialog, useToast } from "@alepha/ui";
import { useClient } from "alepha/react";
import { useState } from "react";

import type { AdminController } from "../../api/controllers/AdminController.ts";
import type {
  AdminAccount,
  AdminAccountList,
} from "../../api/schemas/adminSchemas.ts";
import DateText from "../components/DateText.tsx";
import { errorText } from "./adminLabels.ts";

export interface AdminAccountsPageProps {
  list: AdminAccountList;
}

/** /admin/utilisateurs : comptes, désactivation et réactivation des clients. */
const AdminAccountsPage = ({ list }: AdminAccountsPageProps) => {
  const api = useClient<AdminController>();
  const toast = useToast();
  const dialog = useDialog();
  const [accounts, setAccounts] = useState(list.items);
  const [busy, setBusy] = useState<string | undefined>();

  const toggle = async (account: AdminAccount) => {
    const enabled = !account.enabled;
    if (
      !enabled &&
      !(await dialog.confirm({
        title: `Désactiver ${account.email ?? account.name} ?`,
        description:
          "Ce client ne pourra plus se connecter. Vous pourrez le réactiver.",
        confirmLabel: "Désactiver",
        cancelLabel: "Annuler",
        destructive: true,
      }))
    ) {
      return;
    }
    setBusy(account.id);
    try {
      const next = await api.adminSetAccountEnabled({
        params: { id: account.id },
        body: { enabled },
      });
      setAccounts(next.items);
      toast.success(enabled ? "Compte réactivé" : "Compte désactivé");
    } catch (error) {
      toast.error(errorText(error));
    } finally {
      setBusy(undefined);
    }
  };

  return (
    <div className="shop admin-page">
      <div className="eyebrow">Clients</div>
      <h1 className="mt-1 text-2xl">Utilisateurs</h1>

      <div className="mt-6 overflow-x-auto">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Compte</th>
              <th>Rôle</th>
              <th>Inscription</th>
              <th className="num">Commandes</th>
              <th>Statut</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {accounts.map((a) => {
              const isAdmin = a.roles.includes("admin");
              return (
                <tr key={a.id}>
                  <td>
                    <div>
                      {a.name}
                      {a.isSelf ? " (vous)" : ""}
                    </div>
                    {a.email && a.email !== a.name ? (
                      <div
                        className="text-xs"
                        style={{ color: "var(--muted)" }}
                      >
                        {a.email}
                      </div>
                    ) : null}
                  </td>
                  <td>{isAdmin ? "Administrateur" : "Client"}</td>
                  <td>
                    <DateText iso={a.createdAt} />
                  </td>
                  <td className="num">{a.orderCount}</td>
                  <td>
                    {a.enabled ? (
                      <span className="eyebrow">Actif</span>
                    ) : (
                      <span className="badge-warn">Désactivé</span>
                    )}
                  </td>
                  <td className="text-right">
                    {isAdmin ? null : (
                      <button
                        type="button"
                        className={a.enabled ? "tab" : "btn"}
                        disabled={busy === a.id}
                        onClick={() => toggle(a)}
                      >
                        {a.enabled ? "Désactiver" : "Réactiver"}
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AdminAccountsPage;
