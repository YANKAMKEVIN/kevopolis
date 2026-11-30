// @ts-check
/** Manette (sans DOM, testé sous Node) : boutons et stick gauche lus en un masque d'actions,
 * puis un répéteur qui ne déclenche une action qu'à l'appui (front montant), sauf les directions
 * qui se répètent quand on les maintient (comme les flèches du clavier). Disposition « standard » :
 * croix ou stick gauche = directions, A = valider, B = retour, X = nouvelle main, Y = annuler,
 * LB / RB = carte précédente / suivante, Start = menu. */

/** Actions, une par bit. */
export const M = {
  HAUT: 1, BAS: 2, GAUCHE: 4, DROITE: 8,
  VALIDER: 16, RETOUR: 32, MAIN: 64, ANNULER: 128, PREC: 256, SUIV: 512, MENU: 1024,
};
/** Les quatre directions. */
export const DIRS = M.HAUT | M.BAS | M.GAUCHE | M.DROITE;
/** Stick incliné au-delà de cette valeur = une direction (en deçà, le jeu d'un vieux stick ne bouge rien). */
export const ZONE_MORTE = 0.5;

/** Bouton de la disposition standard -> action. @type {ReadonlyArray<[number, number]>} */
const BOUTONS = [
  [12, M.HAUT], [13, M.BAS], [14, M.GAUCHE], [15, M.DROITE],
  [0, M.VALIDER], [1, M.RETOUR], [2, M.MAIN], [3, M.ANNULER], [4, M.PREC], [5, M.SUIV], [9, M.MENU],
];

/** @typedef {{buttons: ReadonlyArray<{pressed: boolean}|undefined>, axes: ReadonlyArray<number>}} PadLike */

/** Masque des actions tenues sur une manette. @param {PadLike} pad @returns {number} */
export function masque(pad) {
  let m = 0;
  for (const [k, bit] of BOUTONS) { const b = pad.buttons[k]; if (b && b.pressed) m |= bit; }
  const ax = pad.axes[0] || 0, ay = pad.axes[1] || 0;
  // le stick ne donne qu'une direction à la fois (la plus inclinée) : pas de diagonale qui saute deux cases
  if (Math.abs(ax) >= Math.abs(ay)) { if (ax <= -ZONE_MORTE) m |= M.GAUCHE; else if (ax >= ZONE_MORTE) m |= M.DROITE; }
  else if (ay <= -ZONE_MORTE) m |= M.HAUT; else if (ay >= ZONE_MORTE) m |= M.BAS;
  return m;
}

/** Répéteur : à chaque image, reçoit le masque tenu et l'heure (ms), renvoie les actions à déclencher.
 * Tout bouton agit une fois par appui ; une direction maintenue se répète après `delai`, puis toutes les `cadence` ms.
 * @param {number} [delai] @param {number} [cadence] @returns {(tenu: number, t: number) => number} */
export function repeteur(delai = 380, cadence = 130) {
  let avant = 0, prochain = 0;
  return (tenu, t) => {
    let out = tenu & ~avant;
    const dirs = tenu & DIRS;
    if (dirs !== (avant & DIRS)) prochain = t + delai;
    else if (dirs && t >= prochain) { out |= dirs; prochain = t + cadence; }
    avant = tenu;
    return out;
  };
}

/** Carte suivante ou précédente de la main, en sautant les places vides ; -1 sans carte.
 * @param {ReadonlyArray<unknown>} main @param {number} sel @param {1|-1} sens @returns {number} */
export function carteVoisine(main, sel, sens) {
  const n = main.length;
  for (let k = 1; k <= n; k++) { const i = ((sel + sens * k) % n + n) % n; if (main[i]) return i; }
  return -1;
}
