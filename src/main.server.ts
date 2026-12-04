import { AlephaSigil } from "@alepha/lore/sigil";
import { Alepha, run } from "alepha";
import { helmetOptions } from "alepha/server";

import { ApiModule } from "./api/index.ts";
import { WebModule } from "./web/index.ts";

const alepha = Alepha.create();

// A strict Content Security Policy: no inline script the framework did not
// hash or nonce, no third-party host it was not told about. Allow a host with
// alepha.inject(ServerHelmetProvider).addCspSource("script-src", "https://...").
alepha.store.mut(helmetOptions, (old) => ({
  ...old,
  contentSecurityPolicy: {},
}));

alepha.with(ApiModule);
alepha.with(WebModule);
// Télémétrie Lore (vues, erreurs, Web Vitals, feedback) : active en
// production seulement, quand SIGIL_KEY est défini.
alepha.with(AlephaSigil);

run(alepha);
