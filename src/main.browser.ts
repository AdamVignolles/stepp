import { AlephaSigil } from "@alepha/lore/sigil";
import { Alepha, run } from "alepha";

import { WebModule } from "./web/index.ts";

const alepha = Alepha.create();

alepha.with(WebModule);
// Télémétrie Lore (vues, erreurs, Web Vitals, feedback) : active en
// production seulement, quand SIGIL_KEY est défini.
alepha.with(AlephaSigil);

run(alepha);
