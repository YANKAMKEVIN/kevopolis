// @ts-check
/** Manette branchée sur le jeu : elle passe par les mêmes chemins que le clavier (flèches, Entrée, R, Z, Échap),
 * si bien qu'une partie entière, les panneaux et le tutoriel se jouent aussi à la manette.
 * Dans un panneau (accueil, archipel, écran de fin) : la croix passe d'un bouton à l'autre, A appuie, B ou Start reviennent.
 * En jeu : la croix promène le curseur, A construit (ou « Suivant » dans le tutoriel), LB / RB changent de carte,
 * X = nouvelle main, Y = annuler, B = passer le tutoriel, Start = règles (la partie attend). */
import { M, DIRS, masque, repeteur, carteVoisine } from './manette.js';
import { etat } from './state.js';
import { cv } from './render/view.js';
import { cards } from './ui.js';
import { openPanel } from './panels.js';
import { tutoOpen, tutoStep } from './tuto.js';
import { STEPS } from './tutosteps.js';
import { btn } from './util.js';

/** Envoie une touche aux écouteurs du jeu (les mêmes que pour le clavier). @param {string} key */
const touche = key => dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
/** @type {ReadonlyArray<[number, string]>} */
const FLECHES = [[M.HAUT, 'ArrowUp'], [M.BAS, 'ArrowDown'], [M.GAUCHE, 'ArrowLeft'], [M.DROITE, 'ArrowRight']];

/** Dans un panneau : la croix déplace le focus de bouton en bouton (en boucle). @param {HTMLElement} p @param {number} f */
function dansPanneau(p, f) {
  if (f & DIRS) {
    const list = [...p.querySelectorAll('button')].filter(b => !b.disabled && b.offsetParent && !b.closest('.hide'));
    if (list.length) {
      const i = list.indexOf(/** @type {HTMLButtonElement} */ (document.activeElement)), d = f & (M.HAUT | M.GAUCHE) ? -1 : 1;
      const b = list[i < 0 ? 0 : (i + d + list.length) % list.length];
      b.focus(); b.scrollIntoView({ block: 'nearest' });
    }
  }
  if (f & M.VALIDER) { const a = document.activeElement; if (a instanceof HTMLButtonElement && p.contains(a)) a.click(); }
  if (f & (M.RETOUR | M.MENU)) touche('Escape');
}

/** En jeu. @param {number} f */
function enJeu(f) {
  for (const [bit, key] of FLECHES) if (f & bit) touche(key);
  if (f & (M.PREC | M.SUIV)) { const k = carteVoisine(etat.hand, etat.sel, f & M.PREC ? -1 : 1); if (k >= 0 && k !== etat.sel) cards[k].click(); }
  if (f & M.MAIN) touche('r');
  if (f & M.ANNULER) touche('z');
  if (f & M.VALIDER) {
    // tutoriel sur une étape qui attend « Suivant » : A avance ; sinon A montre le curseur, puis construit
    if (tutoOpen() && !STEPS[tutoStep()].attend) btn('tutoNext').click();
    else if (!etat.kbd) touche('ArrowRight');
    else { cv.focus({ preventScroll: true }); touche('Enter'); }
  }
  if (f & M.RETOUR) touche('Escape');
  if (f & M.MENU && !etat.over) btn('help').click();
}

/** Applique les actions d'une image. @param {number} f */
export function agir(f) {
  if (!f) return;
  document.documentElement.classList.add('manette');
  const p = openPanel();
  if (p) dansPanneau(p, f); else if (etat.G) enJeu(f);
}

const rep = repeteur();
let actif = false;
/** Lit les manettes à chaque image tant qu'il y en a une (la boucle s'endort onglet caché, avec requestAnimationFrame).
 * @param {number} t */
function boucle(t) {
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  let tenu = 0, n = 0;
  for (const p of pads) if (p && p.connected) { tenu |= masque(p); n++; }
  if (!n) { actif = false; return; }
  agir(rep(tenu, t));
  requestAnimationFrame(boucle);
}
addEventListener('gamepadconnected', () => { if (!actif) { actif = true; requestAnimationFrame(boucle); } });
// la souris ou le doigt reprennent la main : plus de cadre de focus forcé
addEventListener('pointerdown', () => document.documentElement.classList.remove('manette'));
