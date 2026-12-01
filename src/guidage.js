// @ts-check
/** Premier geste guidé, côté écran : une main fantôme montre la carte à choisir puis la case où construire,
 * la cible reste éclairée et le reste de l'écran s'assombrit (voile percé, src/guide.js décide quoi montrer).
 * Rien ici ne prend de toucher (pointer-events:none) : on touche la cible « à travers » la main.
 * Le guide s'efface au premier bâtiment posé et ne revient plus (save.guide) ; passer le tutoriel l'efface aussi.
 * La position n'est recalculée que lorsque la partie change (jamais à chaque image). */
import { cibleGuide } from './guide.js';
import { etat } from './state.js';
import { save, persist } from './save.js';
import { XY, cellXY } from './render/view.js';
import { openPanel } from './panels.js';
import { $ } from './util.js';

const boite = $('guide'), bulle = $('guideTxt');
const cartes = /** @type {HTMLElement[]} */ ([...document.querySelectorAll('.card')]);
const DOIGT = typeof matchMedia === 'function' ? matchMedia('(pointer:coarse)') : null;

/** Le joueur a choisi une carte depuis le début de la partie. */
let carteChoisie = false;
/** Dernière cible affichée (rien n'est réécrit dans la page si elle n'a pas changé). */
let cle = '';

/** Ce que montre le guide en ce moment, ou null. @returns {import('./guide.js').Cible|null} */
export function cibleActuelle() {
  return cibleGuide({
    fait: save.guide, over: etat.over, panneau: !!openPanel(), carteChoisie, G: etat.G, hand: etat.hand, sel: etat.sel,
    apercu: etat.hover >= 0 && etat.hover === etat.lastTouchCell ? etat.hover : -1, doigt: !!DOIGT && DOIGT.matches,
  });
}

/** Place la main, le voile et la consigne sur la cible, ou cache le guide. */
export function majGuide() {
  const c = cibleActuelle();
  if (!c) { if (cle !== '') { cle = ''; boite.hidden = true; } return; }
  let x = 0, y = 0, r = 0;
  if (c.genre === 'carte') { const b = cartes[c.k].getBoundingClientRect(); x = b.left + b.width / 2; y = b.top + b.height / 2; r = Math.min(Math.max(b.width, b.height) * .6, 92); }
  else { cellXY(c.i); x = XY[0]; y = XY[1]; r = etat.TW * .6; }
  const k = `${c.genre}:${Math.round(x)}:${Math.round(y)}:${Math.round(r)}:${c.txt}`;
  if (k === cle) return;
  cle = k;
  boite.style.setProperty('--gx', x.toFixed(1) + 'px'); boite.style.setProperty('--gy', y.toFixed(1) + 'px'); boite.style.setProperty('--gr', r.toFixed(1) + 'px');
  bulle.textContent = c.txt;
  // la consigne passe au-dessus de la cible quand elle sortirait de l'écran par le bas (cartes de la main)
  boite.classList.toggle('haut', y + r + 110 > innerHeight);
  boite.dataset.genre = c.genre;
  boite.hidden = false;
}

/** Ce qui fait avancer le guide : nouvelle partie, carte choisie, bâtiment posé, tutoriel passé ou redemandé.
 * @param {'nouvelle'|'carte'|'pose'|'passe'|'revoir'} ev */
export function guideEvent(ev) {
  if (ev === 'nouvelle') carteChoisie = false;
  else if (ev === 'carte') carteChoisie = true;
  else if (ev === 'revoir') { carteChoisie = false; if (save.guide) { save.guide = false; persist(); } }
  else if (!save.guide) { save.guide = true; persist(); }
  majGuide();
}

/** Vrai tant que la main fantôme est à l'écran. */
export const guideVisible = () => !boite.hidden;

// un panneau qui s'ouvre ou se ferme, l'écran qui tourne : la cible a bougé
const veille = new MutationObserver(majGuide);
for (const id of ['intro', 'archi', 'end']) veille.observe($(id), { attributes: true, attributeFilter: ['class'] });
addEventListener('resize', () => { cle = '!'; majGuide(); });
