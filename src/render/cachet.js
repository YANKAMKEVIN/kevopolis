// @ts-check
/** Le cachet rond de la poste, dessiné une fois sur un petit canvas (jamais à chaque image) : deux filets,
 * le nom de la ville en arc en haut, la légende en arc en bas, la date au centre. Les mots viennent de src/poste.js. */
import { anglesArc } from '../poste.js';
import { COULEURS } from '../palette.js';

/** Côté du dessin en pixels (affiché entre 74 et 84 px : net jusqu'à une densité de 2). */
const COTE = 192;

/** Texte en arc, lettre par lettre. `dedans` : lu depuis l'intérieur du cercle (arc du bas).
 * @param {CanvasRenderingContext2D} c @param {string} txt @param {number} r @param {number} milieu @param {number} pas @param {boolean} dedans */
function arc(c, txt, r, milieu, pas, dedans) {
  const lettres = [...txt], angles = anglesArc(lettres.length, milieu, pas);
  lettres.forEach((l, k) => {
    const a = dedans ? angles[lettres.length - 1 - k] : angles[k];
    c.save(); c.translate(Math.cos(a) * r, Math.sin(a) * r); c.rotate(a + (dedans ? -Math.PI / 2 : Math.PI / 2)); c.fillText(l, 0, 0); c.restore();
  });
}

/** Dessine le cachet et le décrit aux lecteurs d'écran. @param {HTMLCanvasElement} canvas @param {import('../poste.js').Cachet} mots */
export function dessinerCachet(canvas, mots) {
  canvas.width = canvas.height = COTE;
  canvas.setAttribute('aria-label', mots.label);
  const c = canvas.getContext('2d'); if (!c) return;
  const R = COTE / 2;
  c.clearRect(0, 0, COTE, COTE);
  c.save(); c.translate(R, R);
  c.strokeStyle = c.fillStyle = COULEURS.encre; c.globalAlpha = .86;
  c.lineWidth = 4.5; c.beginPath(); c.arc(0, 0, R - 5, 0, Math.PI * 2); c.stroke();
  c.lineWidth = 2.5; c.beginPath(); c.arc(0, 0, R * .6, 0, Math.PI * 2); c.stroke();
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = '600 20px Outfit, sans-serif';
  arc(c, mots.haut, R * .8, -Math.PI / 2, .215, false);
  arc(c, mots.bas, R * .8, Math.PI / 2, .215, true);
  // deux points séparent les arcs, à 9 h et à 3 h
  for (const x of [-R * .8, R * .8]) { c.beginPath(); c.arc(x, 0, 3.5, 0, Math.PI * 2); c.fill(); }
  c.font = '700 26px Outfit, sans-serif'; c.fillText(mots.jour, 0, -11, R * 1.08);
  c.font = '600 21px Outfit, sans-serif'; c.fillText(mots.an, 0, 17);
  c.restore();
}
