// @ts-check
/** Premier geste guidé (sans DOM, testé sous Node) : selon l'état de la toute première partie, que doit montrer
 * la main fantôme ? D'abord la carte à choisir, puis la case où la poser ; au doigt, la case se touche deux fois
 * (une fois pour voir, une fois pour construire). Dès le premier bâtiment posé, il n'y a plus rien à montrer. */
import { N, total } from './rules.js';

/** @typedef {import('./types.js').Island} Island */
/** @typedef {import('./types.js').Kind} Kind */
/** Ce que la main désigne : une carte de la main (0 à 2) ou une case de l'île.
 * @typedef {{genre:'carte',k:number,txt:string}|{genre:'case',i:number,encore:boolean,txt:string}} Cible */
/** Ce que le guide regarde. `fait` : premier geste déjà accompli (sauvegarde) ; `panneau` : un panneau est ouvert ;
 * `carteChoisie` : le joueur a choisi une carte depuis le début de la partie ; `apercu` : case que le doigt vient
 * de toucher une première fois (-1 sinon) ; `doigt` : écran tactile.
 * @typedef {{fait:boolean,over:boolean,panneau:boolean,carteChoisie:boolean,G:Island,hand:(Kind|null)[],sel:number,apercu:number,doigt:boolean}} EtatGuide */

/** Habitants gagnés (ou perdus) en posant `type` sur la case libre i. @param {Island} g @param {number} i @param {Kind} type */
export function gainSur(g, i, type) {
  const c = g.cells[i], avant = total(g);
  c.type = type; const d = total(g) - avant; c.type = null;
  return d;
}

/** La meilleure case libre pour un bâtiment ; à gain égal, la plus proche du centre de l'île (-1 si l'île est pleine).
 * @param {Island} g @param {Kind} type @returns {number} */
export function meilleureCase(g, type) {
  let best = -1, bg = -1e9, bd = 1e9;
  g.cells.forEach((c, i) => {
    if (!c.land || c.type) return;
    const d = gainSur(g, i, type), x = i % N, y = (i / N) | 0, loin = (x - (N - 1) / 2) ** 2 + (y - (N - 1) / 2) ** 2;
    if (d > bg || (d === bg && loin < bd)) { best = i; bg = d; bd = loin; }
  });
  return best;
}

/** La carte de la main qui rapporte le plus tout de suite ; à égalité, la première (-1 si la main est vide).
 * @param {Island} g @param {(Kind|null)[]} hand @returns {number} */
export function meilleureCarte(g, hand) {
  let best = -1, bg = -1e9;
  hand.forEach((t, k) => {
    if (!t) return;
    const i = meilleureCase(g, t); if (i < 0) return;
    const d = gainSur(g, i, t);
    if (d > bg) { best = k; bg = d; }
  });
  return best;
}

/** Ce que la main fantôme doit montrer, ou null s'il n'y a rien à guider. @param {EtatGuide} e @returns {Cible|null} */
export function cibleGuide(e) {
  if (e.fait || e.over || e.panneau || !e.G) return null;
  if (!e.carteChoisie) {
    const k = meilleureCarte(e.G, e.hand);
    return k < 0 ? null : { genre: 'carte', k, txt: e.doigt ? 'Touche ce bâtiment' : 'Choisis ce bâtiment' };
  }
  const type = e.hand[e.sel];
  if (!type) return null;
  const i = meilleureCase(e.G, type);
  if (i < 0) return null;
  const encore = e.doigt && e.apercu === i;
  return { genre: 'case', i, encore, txt: encore ? 'Touche encore pour construire' : e.doigt ? 'Touche cette case' : 'Clique sur cette case' };
}
