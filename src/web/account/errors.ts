/** Messages d'erreur de l'API des comptes, traduits pour l'espace client. */
const known: [RegExp, string][] = [
  [/already taken/i, "Ce nom d'utilisateur est déjà pris."],
  [/not available/i, "Ce nom d'utilisateur n'est pas disponible."],
  [/required format/i, "Ce nom d'utilisateur n'a pas le bon format."],
  [
    /current password|invalid password|incorrect/i,
    "Mot de passe actuel incorrect.",
  ],
  [/password/i, "Ce mot de passe ne respecte pas les règles du site."],
];

export const accountError = (error: unknown): string => {
  const message = error instanceof Error ? error.message : "";
  for (const [pattern, text] of known) {
    if (pattern.test(message)) return text;
  }
  return message || "Une erreur est survenue";
};

/** Valeur texte d'un champ de formulaire ("" si absent ou fichier). */
export const formText = (form: FormData, name: string): string => {
  const value = form.get(name);
  return typeof value === "string" ? value : "";
};
