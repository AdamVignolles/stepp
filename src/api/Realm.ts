import { $env, z } from "alepha";
import { $realm } from "alepha/api/users";
import { $permission } from "alepha/security";

export class Realm {
  /**
   * Empty by default so a deploy that forgets ADMIN_EMAIL promotes nobody,
   * rather than promoting whoever registers first.
   */
  protected readonly env = $env(
    z.object({
      ADMIN_EMAIL: z.text({
        default: "",
        description:
          "Address promoted to admin on first registration. Set per environment.",
      }),
    }),
  );

  /**
   * AdminRouter's /admin layout is gated on exactly this permission. The
   * default `admin` role holds `*`, so it inherits it; nobody else does.
   */
  adminUi = $permission({
    group: "admin",
    name: "ui",
    description: "Access to the admin UI shell",
  });

  realm = $realm({
    settings: {
      displayName: "stepp",

      /**
       * The first registration matching one of these addresses is promoted
       * to admin: that is how the first admin account is created. Set
       * ADMIN_EMAIL in .env (already done for you locally) and in each
       * deployed environment.
       */
      adminEmails: this.env.ADMIN_EMAIL ? [this.env.ADMIN_EMAIL] : [],

      registrationAllowed: true,
      email: "required",

      /**
       * Users have no username by default ("none"): they sign in by email.
       * Uncomment to change it:
       * - "email": no field at registration, the username is derived from
       *   the email, and signs in as well as the email does.
       * - "optional" / "required": registration asks for one.
       */
      // username: "email",

      /**
       * Phone numbers are off by default ("none") too. "optional" or
       * "required" adds the field at registration.
       */
      // phoneNumber: "optional",

      defaultRoles: ["user"],

      /**
       * All three need to send a code, so they stay off until
       * `features.notifications` is on and a mail provider is configured:
       * a realm that sets one without it refuses to boot.
       */
      verifyEmailRequired: false,
      verifyPhoneRequired: false,
      resetPasswordAllowed: false,

      /**
       * Passkeys: a user adds one from the account page, then signs in with
       * it alone, or clears a second-factor step with it. "disabled" turns
       * them off.
       */
      passkeys: "optional",
    },
    identities: {
      credentials: true,
    },
    features: {
      /**
       * Backed by the database alone. The rest need a mailer, a bucket or
       * more setup: notifications a mail provider, avatars a bucket,
       * parameters and oauth their own configuration, so turn one on once
       * you have wired it. The matching admin and account screens appear on
       * their own: each page resolves its action against /api/_links and
       * hides when it is absent. Audits and the session purge are not
       * features and always run.
       */
      apiKeys: true,
    },
  });
}
