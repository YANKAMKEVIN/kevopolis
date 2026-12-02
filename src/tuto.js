// @ts-check
/** Tutoriel de première partie : une bulle non bloquante au-dessus de la main de cartes.
 * Elle se passe à tout moment (bouton « Passer » ou Échap), s'utilise au clavier et au doigt,
 * et n'apparaît qu'une fois (save.tuto). « Revoir le tutoriel » sur l'accueil la relance. */
import { STEPS, advance, counter, nextLabel, texte } from './tutosteps.js';
import { save, persist } from './save.js';
import { $, btn } from './util.js';
import { openPanel } from './panels.js';
import { guideEvent } from './guidage.js';

/** Étape en cours, -1 quand la bulle est fermée. */
let step = -1;
/** Souris et clavier (ordinateur) : les touches s'affichent ; au doigt, jamais. */
const CLAVIER = typeof matchMedia === 'function' ? matchMedia('(hover: hover) and (pointer: fine)') : null;

const box = $('tuto');
/** @returns {boolean} */
export const tutoOpen = () => step >= 0;
/** @returns {number} */
export const tutoStep = () => step;

function clearFocus() { document.querySelectorAll('.tuto-cible').forEach(e => e.classList.remove('tuto-cible')); }

function render() {
  clearFocus();
  if (step < 0 || step >= STEPS.length) { box.classList.add('hide'); return; }
  const s = STEPS[step];
  $('tutoCount').textContent = counter(step);
  $('tutoTitre').textContent = s.titre;
  $('tutoTxt').textContent = texte(s, !!CLAVIER?.matches);
  btn('tutoNext').textContent = nextLabel(step);
  box.dataset.step = s.id;
  box.classList.remove('hide');
  document.querySelector(s.cible)?.classList.add('tuto-cible');
}

/** Ferme la bulle et retient que le tutoriel est vu. */
export function endTuto() {
  if (step < 0) return;
  step = -1; render();
  if (!save.tuto) { save.tuto = true; persist(); }
}

/** Ouvre le tutoriel à la première étape ; le focus va au bouton Suivant (le panneau d'où l'on vient se ferme). */
export function showTuto() {
  step = 0; render();
  btn('tutoNext').focus({ preventScroll: true });
}

/** À appeler quand le joueur agit (carte choisie, bâtiment posé). @param {import('./tutosteps.js').TutoEvent} ev */
export function tutoEvent(ev) {
  if (step < 0) return;
  step = advance(step, ev);
  if (step >= STEPS.length) endTuto(); else render();
}

btn('tutoNext').onclick = () => tutoEvent('suivant');
// « Passer » : le joueur ne veut pas d'aide, la main fantôme s'efface aussi
btn('tutoSkip').onclick = () => { endTuto(); guideEvent('passe'); };
addEventListener('keydown', e => { if (e.key === 'Escape' && step >= 0 && !openPanel()) { e.preventDefault(); btn('tutoSkip').click(); } });
