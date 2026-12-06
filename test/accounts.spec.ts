import { Alepha } from "alepha";
import { SessionService, UserController } from "alepha/api/users";
import { describe, expect, it } from "vitest";

import { AdminController } from "../src/api/controllers/AdminController.ts";
import { ApiModule } from "../src/api/index.ts";

/**
 * Comptes (cahier des charges §8 et §11) : inscription, rôle décidé par le
 * serveur, connexion et compte désactivé. Les comptes sont ceux d'Alepha.
 */
const setup = async () => {
  const alepha = Alepha.create({ env: { ADMIN_EMAIL: "chef@stepp.fr" } }).with(
    ApiModule,
  );
  const users = alepha.inject(UserController);
  const sessions = alepha.inject(SessionService);
  const admin = alepha.inject(AdminController);
  await alepha.start();

  const register = async (
    email: string,
    extra: Record<string, unknown> = {},
  ) => {
    const intent = await users.createRegistrationIntent.run({
      body: { email, password: "MotDePasse-Solide-2026", ...extra } as never,
      query: {},
    });
    return users.createUserFromIntent.run({
      body: { intentId: intent.intentId },
    });
  };
  const login = (email: string, password = "MotDePasse-Solide-2026") =>
    sessions.login("credentials", email, password);

  return { register, login, admin };
};

describe("comptes", () => {
  it("un client inscrit reçoit le rôle user, même s'il demande admin", async () => {
    const { register } = await setup();

    const user = await register("pirate@exemple.fr", { roles: ["admin"] });
    expect(user.roles).toEqual(["user"]);
  });

  it("seule l'adresse ADMIN_EMAIL devient administrateur, à la connexion", async () => {
    const { register, login } = await setup();
    await register("chef@stepp.fr");
    await register("bob@exemple.fr");

    expect((await login("chef@stepp.fr")).roles).toContain("admin");
    expect((await login("bob@exemple.fr")).roles).toEqual(["user"]);
  });

  it("se connecte avec le bon mot de passe et refuse le mauvais", async () => {
    const { register, login } = await setup();
    const user = await register("alice@exemple.fr");

    expect((await login("alice@exemple.fr")).id).toBe(user.id);
    await expect(login("alice@exemple.fr", "mauvais")).rejects.toThrow(
      "Invalid credentials",
    );
  });

  it("un compte désactivé par l'admin ne peut plus se connecter", async () => {
    const { register, login, admin } = await setup();
    await register("chef@stepp.fr");
    const chef = await login("chef@stepp.fr");
    const alice = await register("alice@exemple.fr");
    const asAdmin = { user: { id: chef.id, name: "Chef", roles: chef.roles } };

    await admin.adminSetAccountEnabled.run(
      { params: { id: alice.id }, body: { enabled: false } },
      asAdmin,
    );
    await expect(login("alice@exemple.fr")).rejects.toThrow(
      "Invalid credentials",
    );

    await admin.adminSetAccountEnabled.run(
      { params: { id: alice.id }, body: { enabled: true } },
      asAdmin,
    );
    expect((await login("alice@exemple.fr")).id).toBe(alice.id);
  });

  it("le compte de démo admin / admin existe et est administrateur", async () => {
    const { login } = await setup();

    const admin = await login("admin", "admin");
    expect(admin.roles).toContain("admin");
    await expect(login("admin", "mauvais")).rejects.toThrow(
      "Invalid credentials",
    );
  });

  it("une adresse en admin@… ne prend pas l'identifiant du compte admin", async () => {
    const { register, login } = await setup();

    const user = await register("admin@exemple.fr");
    expect(user.roles).toEqual(["user"]);
    expect((await login("admin", "admin")).roles).toContain("admin");
  });
});
