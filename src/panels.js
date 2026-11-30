// @ts-check
/** Panneaux (accueil, archipel, écran de fin) au clavier : un panneau caché ne reçoit plus le focus
 * (il est seulement transparent), et quand un panneau est ouvert, le jeu derrière lui non plus.
 * Le focus entre dans le panneau qui s'ouvre et revient sur le plateau quand tout se ferme. */
import { $ } from './util.js';

const PANELS = ['intro', 'archi', 'end'].map(id => $(id));
/** Ce qui est derrière les panneaux. */
const GAME = ['.hud', '#hand', '#c', '#tuto'].map(s => /** @type {HTMLElement} */ (document.querySelector(s)));

/** Le panneau ouvert (le dernier de la page s'il y en a deux), ou null. @returns {HTMLElement|null} */
export function openPanel() {
  for (let k = PANELS.length - 1; k >= 0; k--) if (!PANELS[k].classList.contains('hide')) return PANELS[k];
  return null;
}

/** Premier bouton utilisable d'un panneau. @param {HTMLElement} p @returns {HTMLElement|null} */
function firstButton(p) {
  return /** @type {HTMLElement|null} */ ([...p.querySelectorAll('button')].find(b => !b.disabled && !b.classList.contains('hide')) || null);
}

/** Remet `inert` à jour et place le focus. Appelé à chaque ouverture ou fermeture de panneau. */
export function syncPanels() {
  const open = openPanel();
  const lost = () => document.activeElement === document.body || !document.activeElement || !!document.activeElement.closest('[inert]');
  for (const p of PANELS) p.inert = p !== open;
  for (const e of GAME) if (e) e.inert = !!open;
  if (open) { if (!open.contains(document.activeElement)) firstButton(open)?.focus({ preventScroll: true }); }
  // tout est fermé : le tutoriel s'il est ouvert, sinon le plateau
  else if (lost()) $($('tuto').classList.contains('hide') ? 'c' : 'tutoNext').focus({ preventScroll: true });
}

const watch = new MutationObserver(syncPanels);
for (const p of PANELS) watch.observe(p, { attributes: true, attributeFilter: ['class'] });
syncPanels();
