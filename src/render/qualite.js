// @ts-check
/** Qualité automatique de l'appli (Android, iOS) : si les images arrivent trop lentement, le canvas
 * passe à une résolution plus basse (plafond du devicePixelRatio). Dans le navigateur, rien ne change. */

/** Plafonds successifs du devicePixelRatio, du plus fin au plus économe. */
export const PALIERS = [2, 1.5, 1, 0.75];
/** Image moyenne plus lente que ça (ms) sur une fenêtre : on descend d'un palier. */
export const LENT_MS = 40;
/** Nombre d'images par fenêtre de mesure. */
export const FENETRE = 30;
/** Au-delà (ms), l'image ne compte pas : retour d'arrière-plan, onglet ralenti. */
const IGNORE_MS = 250;

export const qualite = { auto: false, plafond: PALIERS[0], n: 0, total: 0 };

/** Palier suivant (plus économe), ou le même s'il n'y en a plus. */
export function palierSuivant(/** @type {number} */ plafond) {
  const i = PALIERS.indexOf(plafond);
  return i < 0 ? PALIERS[0] : PALIERS[Math.min(i + 1, PALIERS.length - 1)];
}

/**
 * Compte une image de `dt` ms ; rend le nouveau plafond quand il faut baisser la résolution, sinon null.
 * N'alloue rien (appelée à chaque image).
 * @param {typeof qualite} q
 * @param {number} dt
 */
export function suivreImage(q, dt) {
  if (!q.auto || dt <= 0 || dt > IGNORE_MS) return null;
  q.total += dt;
  if (++q.n < FENETRE) return null;
  const lent = q.total / q.n > LENT_MS;
  q.n = 0; q.total = 0;
  if (!lent) return null;
  const p = palierSuivant(q.plafond);
  if (p === q.plafond) return null;
  q.plafond = p;
  return p;
}
