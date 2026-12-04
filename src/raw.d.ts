/** Import d'un fichier texte tel quel (Vite `?raw`), ex. le CSV du seed. */
declare module "*?raw" {
  const content: string;
  export default content;
}
