import { $hook, $inject } from "alepha";
import { identities, users } from "alepha/api/users";
import { $logger } from "alepha/logger";
import { $repository } from "alepha/orm";
import { CryptoProvider } from "alepha/security";

/**
 * Compte administrateur de démonstration : identifiant `admin`, mot de
 * passe `admin`, en local comme en production (choix de l'équipe pour la
 * démo).
 *
 * ⚠️ Sur le site public, n'importe qui peut essayer admin / admin. Les
 * données sont fictives, mais changez le mot de passe depuis le compte si le
 * site sert à autre chose qu'à la démo.
 *
 * Le compte est créé directement en base au démarrage, s'il n'existe pas :
 * la règle des 8 caractères minimum reste donc en vigueur pour tous les
 * autres comptes. S'il existe déjà, rien n'est touché (un mot de passe
 * changé depuis reste changé).
 */
export class AdminAccountService {
  protected readonly log = $logger();
  protected readonly crypto = $inject(CryptoProvider);
  protected readonly users = $repository(users);
  protected readonly identities = $repository(identities);

  readonly username = "admin";
  readonly defaultPassword = "admin";

  protected readonly ensureOnReady = $hook({
    on: "ready",
    handler: async () => {
      await this.ensure();
    },
  });

  async ensure(): Promise<void> {
    const existing = await this.users.findOne({
      where: { username: { eqInsensitive: this.username } },
    });
    if (existing) {
      if (!existing.roles.includes("admin") || !existing.enabled) {
        await this.users.updateById(existing.id, {
          roles: [...existing.roles.filter((r) => r !== "admin"), "admin"],
          enabled: true,
        });
      }
      return;
    }

    const user = await this.users.create({
      username: this.username,
      firstName: "Admin",
      roles: ["admin"],
      enabled: true,
    });
    await this.identities.create({
      userId: user.id,
      provider: "credentials",
      password: await this.crypto.hashPassword(this.defaultPassword),
    });
    this.log.info("Compte administrateur « admin » créé");
  }
}
