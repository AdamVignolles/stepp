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
import { Badge, btn, PageHeader, Table, td, th, tr } from "./ui.tsx";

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

  const customers = accounts.filter((a) => !a.roles.includes("admin")).length;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Utilisateurs">
        {customers} client{customers > 1 ? "s" : ""}. Un compte désactivé ne
        peut plus se connecter ; ses commandes restent visibles.
      </PageHeader>

      <Table
        head={
          <tr>
            <th className={th}>Compte</th>
            <th className={th}>Rôle</th>
            <th className={th}>Inscription</th>
            <th className={`${th} text-right`}>Commandes</th>
            <th className={th}>Statut</th>
            <th className={th}>
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        }
      >
        {accounts.map((a) => {
          const isAdmin = a.roles.includes("admin");
          return (
            <tr key={a.id} className={tr}>
              <td className={td}>
                <div className="flex items-center gap-3">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#f1f1ef] text-[11px] font-medium text-[#3d3d3d] uppercase">
                    {(a.name || "?").slice(0, 2)}
                  </span>
                  <span className="min-w-0">
                    <span className="block font-medium">
                      {a.name}
                      {a.isSelf ? (
                        <span className="font-normal text-[#6b6b6b]">
                          {" "}
                          (vous)
                        </span>
                      ) : null}
                    </span>
                    {a.email && a.email !== a.name ? (
                      <span className="text-xs text-[#6b6b6b]">{a.email}</span>
                    ) : null}
                  </span>
                </div>
              </td>
              <td className={td}>{isAdmin ? "Administrateur" : "Client"}</td>
              <td className={`${td} text-[#5c5c5c]`}>
                <DateText iso={a.createdAt} />
              </td>
              <td className={`${td} text-right tabular-nums`}>
                {a.orderCount}
              </td>
              <td className={td}>
                {a.enabled ? (
                  <Badge>Actif</Badge>
                ) : (
                  <Badge tone="warn">Désactivé</Badge>
                )}
              </td>
              <td className={`${td} text-right`}>
                {isAdmin ? null : (
                  <button
                    type="button"
                    className={btn(a.enabled ? "danger" : "secondary")}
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
      </Table>
    </div>
  );
};

export default AdminAccountsPage;
