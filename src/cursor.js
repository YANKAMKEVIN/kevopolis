// @ts-check
/** Curseur clavier sur le plateau (sans DOM, testé sous Node) : déplacement aux flèches de terre en terre,
 * nom de la case (colonne A–G, rang 1–7) et phrase lue par les lecteurs d'écran.
 * Les flèches suivent les axes de la grille vue en losange : → et ← le long d'un bord, ↑ et ↓ le long de l'autre. */
import { N, T, total } from './rules.js';

/** @typedef {import('./types.js').Island} Island */
/** @typedef {import('./types.js').Kind} Kind */
/** @typedef {'ArrowUp'|'ArrowDown'|'ArrowLeft'|'ArrowRight'} Arrow */

/** Pas de chaque flèche sur la grille [dx, dy]. @type {Record<Arrow,[number,number]>} */
export const STEP = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] };

/** Case de départ du curseur : la case de terre libre la plus proche du centre, sinon la terre la plus proche.
 * @param {Island} g @returns {number} */
export function startCell(g) {
  let best = -1, bd = 1e9;
  for (let pass = 0; pass < 2 && best < 0; pass++) {
    g.cells.forEach((c, i) => {
      if (!c.land || (pass === 0 && c.type)) return;
      const x = i % N, y = (i / N) | 0, d = (x - 3) ** 2 + (y - 3) ** 2 + i / 1000;
      if (d < bd) { bd = d; best = i; }
    });
  }
  return best;
}

/** Case atteinte par une flèche : la prochaine case de terre dans cette direction (la mer est sautée) ;
 * on reste sur place au bord de l'île. Sans curseur (-1), on part de startCell.
 * @param {Island} g @param {number} from @param {Arrow} key @returns {number} */
export function moveCursor(g, from, key) {
  if (from < 0 || from >= g.cells.length || !g.cells[from].land) return startCell(g);
  const [dx, dy] = STEP[key];
  let x = from % N, y = (from / N) | 0;
  for (;;) {
    x += dx; y += dy;
    if (x < 0 || y < 0 || x >= N || y >= N) return from;
    if (g.cells[y * N + x].land) return y * N + x;
  }
}

/** Nom d'une case : colonne A–G puis rang 1–7 (« C4 »). @param {number} i */
export const cellName = i => String.fromCharCode(65 + (i % N)) + (((i / N) | 0) + 1);

/** Phrase annoncée quand le curseur arrive sur une case : ce qui s'y trouve, ou ce que rapporterait la carte choisie.
 * @param {Island} g @param {number} i @param {Kind|null} type @returns {string} */
export function describe(g, i, type) {
  const c = g.cells[i], name = cellName(i);
  if (!c || !c.land) return `${name} : la mer`;
  if (c.type === 'bois') return `${name} : un bois, on ne construit pas ici`;
  if (c.type) return `${name} : ${T[c.type].nom.toLowerCase()}`;
  if (!type) return `${name} : case libre`;
  const before = total(g); c.type = type; const d = total(g) - before; c.type = null;
  const pts = d === 0 ? 'aucun habitant' : `${d > 0 ? '+' : '−'}${Math.abs(d)} habitant${Math.abs(d) > 1 ? 's' : ''}`;
  return `${name} : case libre, ${T[type].nom.toLowerCase()} ${pts}. Entrée pour construire.`;
}
