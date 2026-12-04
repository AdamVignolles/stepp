import { lore } from "@alepha/lore/cli";
import { defineConfig } from "alepha/cli/config";
import { infra } from "alepha/cli/infra";

/**
 * Déploiement via Lore, projet "minpricing" (comme dealradar et Promontres),
 * sur l'hôte OVH "ovh-adam". L'app Lore s'appelle "stepp", copie "production".
 *
 *   alepha deploy            # build, migrations, déploiement
 *   alepha infra status      # état de la copie déployée
 *
 * Variables à fournir en production (jamais dans Git) : APP_SECRET,
 * DATABASE_URL et SIGIL_KEY (clé créée depuis l'onglet Settings de la copie
 * stepp/production dans Lore). ADMIN_EMAIL est facultatif.
 */
export default defineConfig({
  plugins: [
    infra({
      environments: {
        production: lore({ project: "minpricing" }),
      },
    }),
  ],
});
