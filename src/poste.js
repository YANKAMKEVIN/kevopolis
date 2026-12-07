// @ts-check
/** La poste de Kevopolis (sans DOM) : le verbe du jeu, les mots du cachet rond daté et la géométrie de son texte en arc.
 * L'interface est une carte postale : on « affranchit » l'île du jour, le cachet porte la date du jour,
 * et la carte est oblitérée à minuit sur l'écran de fin. Le dessin est dans src/render/cachet.js. */

/** Le verbe du jeu, à la place de « Jouer ». */
export const VERBE = 'Affranchir';
/** Le bouton principal de l'accueil. */
export const LIBELLE_JOUR = `${VERBE} l'île du jour`;

/** Mois abrégés comme sur un cachet de la poste. */
const MOIS = ['JANV.', 'FÉVR.', 'MARS', 'AVRIL', 'MAI', 'JUIN', 'JUIL.', 'AOÛT', 'SEPT.', 'OCT.', 'NOV.', 'DÉC.'];
const LONG = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });

/** @typedef {{haut:string, bas:string, jour:string, an:string, label:string}} Cachet */

/** Ce que le bas du cachet dit selon la partie : l'île du jour, l'archipel, une île au hasard.
 * @param {import('./types.js').GameSpec['mode']|undefined} mode @param {boolean} [minuit] la carte est oblitérée (écran de fin) */
export function legende(mode, minuit = false) {
  if (minuit) return 'MINUIT';
  return mode === 'archipel' ? 'ARCHIPEL' : mode === 'hasard' ? 'AU HASARD' : 'ÎLE DU JOUR';
}

/** Les mots d'un cachet pour une date locale. @param {Date} d @param {string} [bas] @returns {Cachet} */
export function cachet(d, bas = legende('jour')) {
  return { haut: 'KEVOPOLIS', bas, jour: `${d.getDate()} ${MOIS[d.getMonth()]}`, an: String(d.getFullYear()), label: `Cachet de la poste de Kevopolis, ${LONG.format(d)}` };
}

/** Angles (radians) des n lettres d'un texte en arc, centré sur `milieu`, espacées de `pas` ; l'arc ne dépasse jamais
 * `ouverture` (le pas se resserre pour un texte long). @param {number} n @param {number} milieu @param {number} pas @param {number} [ouverture] @returns {number[]} */
export function anglesArc(n, milieu, pas, ouverture = Math.PI * .8) {
  if (n <= 0) return [];
  const p = n > 1 ? Math.min(pas, ouverture / (n - 1)) : 0;
  return Array.from({ length: n }, (_, k) => milieu + (k - (n - 1) / 2) * p);
}
