// JavaScript plutôt que TypeScript : le projet n'embarque pas les types de Node,
// et ce lanceur n'a besoin que de process et de node:fs.
/**
 * `bun run seed` : recharge le catalogue de démo dans la base qu'utilise
 * `bun run dev`.
 *
 * Sans DATABASE_URL (ni dans l'environnement ni dans .env), `alepha dev`
 * travaille sur node_modules/.alepha/sqlite.db, alors qu'un `bun` lancé à la
 * main prendrait un autre fichier (bun-sqlite.db) : on lui donne le même.
 */
import { existsSync, readFileSync } from "node:fs";

const envFile = existsSync(".env") ? readFileSync(".env", "utf8") : "";
const hasDatabaseUrl =
  !!process.env.DATABASE_URL || /^\s*DATABASE_URL\s*=\s*\S/m.test(envFile);

if (!hasDatabaseUrl) {
  process.env.DATABASE_URL = "node_modules/.alepha/sqlite.db";
}
process.env.SEED = "true";
// Pas de synchronisation du schéma ici : lancée par Bun sur la base de
// `alepha dev`, elle recrée certaines tables (dont `users`) et efface les
// comptes. Le seed n'écrit que dans les tables de la boutique, que
// `bun run dev` a déjà créées.
process.env.DATABASE_SYNC = "false";
process.env.NODE_ENV ??= "development";

await import("../src/main.server.ts");
