// @ts-check
/** Souris, doigt et clavier. Au doigt : un premier toucher montre l'aperçu, un second sur la même case pose.
 * Au clavier : 1 2 3 choisissent la carte, les flèches promènent un curseur sur l'île, Entrée ou Espace construit. */
import { etat } from './state.js';
import { cv, pick } from './render/view.js';
import { $ } from './util.js';
import { cards, renderHand } from './ui.js';
import { place, reroll, undo } from './game.js';
import { ac } from './audio.js';
import { tutoEvent } from './tuto.js';
import { guideEvent, majGuide } from './guidage.js';
import { openPanel } from './panels.js';
import { STEP, describe, moveCursor } from './cursor.js';

/** Annonce pour les lecteurs d'écran (zone en direct). @param {string} txt */
const announce = txt => { $('annonce').textContent = txt; };

cv.addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse') return;
  const i = pick(e.clientX, e.clientY); etat.hover = i; etat.kbd = false;
  cv.style.cursor = i >= 0 && etat.G && etat.G.cells[i].land && !etat.G.cells[i].type && !etat.over ? 'pointer' : 'default';
});
cv.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !etat.kbd) etat.hover = -1; });
cv.addEventListener('pointerdown', e => {
  if (!etat.G || etat.over) return;
  // clic droit ou molette : pas de construction (le menu contextuel ne pose pas de maison)
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  ac(); const i = pick(e.clientX, e.clientY); etat.kbd = false;
  if (e.pointerType === 'mouse') { place(i); return; }
  if (i >= 0 && i === etat.lastTouchCell && etat.hover === i) { place(i); etat.lastTouchCell = -1; } else { etat.hover = i; etat.lastTouchCell = i; }
  majGuide();
});
cv.addEventListener('contextmenu', e => e.preventDefault());
cards.forEach((b, k) => b.addEventListener('click', () => {
  ac(); if (!etat.hand[k]) return;
  etat.sel = k; renderHand(); etat.lastTouchCell = -1; tutoEvent('carte'); guideEvent('carte');
  if (etat.kbd && etat.hover >= 0) announce(describe(etat.G, etat.hover, etat.hand[etat.sel]));
}));
// le plateau reçoit le focus au clavier (Tab, retour d'un panneau) : le curseur apparaît tout de suite
cv.addEventListener('focus', () => {
  if (!etat.G || etat.over || etat.kbd || !cv.matches(':focus-visible')) return;
  etat.hover = moveCursor(etat.G, -1, 'ArrowRight'); etat.kbd = true; etat.lastTouchCell = -1;
  if (etat.hover >= 0) announce(describe(etat.G, etat.hover, etat.hand[etat.sel]));
});
// le plateau quitte le mode clavier quand il perd le focus (le curseur disparaît)
cv.addEventListener('blur', () => { if (etat.kbd) { etat.kbd = false; etat.hover = -1; } });

/** Construit sur la case du curseur et y laisse le curseur. */
function placeAtCursor() {
  const i = etat.hover, h = etat.hour; if (i < 0) return;
  place(i);
  etat.hover = i; etat.kbd = true;
  if (etat.hour === h) announce(describe(etat.G, i, etat.hand[etat.sel]));
}

addEventListener('keydown', e => {
  // Ctrl+R (recharger), Cmd+Z… : ne pas déclencher les raccourcis du jeu, sauf annuler
  // une touche maintenue se répète (~30 fois par seconde) : pour R, Z et Entrée, un appui = une action,
  // sinon R maintenu brûlait les deux nouvelles mains et Z défaisait toute la partie
  const once = !e.repeat;
  if (e.ctrlKey || e.metaKey || e.altKey) { if ((e.key === 'z' || e.key === 'Z') && once && !openPanel()) undo(); return; }
  if (!etat.G || openPanel()) return;
  const onBoard = document.activeElement === cv || document.activeElement === document.body;
  if (e.key in STEP) {
    if (etat.over) return;
    e.preventDefault();
    const had = etat.kbd;
    if (document.activeElement !== cv) cv.focus({ preventScroll: true });
    etat.hover = moveCursor(etat.G, had ? etat.hover : -1, /** @type {import('./cursor.js').Arrow} */ (e.key));
    etat.kbd = true; etat.lastTouchCell = -1;
    if (etat.hover >= 0) announce(describe(etat.G, etat.hover, etat.hand[etat.sel]));
  } else if ((e.key === 'Enter' || e.key === ' ') && onBoard && etat.kbd && !etat.over) { e.preventDefault(); if (once) placeAtCursor(); }
  else if (['1', '2', '3'].includes(e.key) && etat.hand[+e.key - 1]) {
    etat.sel = +e.key - 1; renderHand(); tutoEvent('carte'); guideEvent('carte');
    if (etat.kbd && etat.hover >= 0) announce(describe(etat.G, etat.hover, etat.hand[etat.sel]));
  }
  else if ((e.key === 'r' || e.key === 'R') && once) reroll();
  else if ((e.key === 'z' || e.key === 'Z') && once) undo();
});
