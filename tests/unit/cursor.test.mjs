// Curseur clavier sur le plateau : départ, flèches de terre en terre, noms de cases, annonces.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STEP, startCell, moveCursor, cellName, describe } from '../../src/cursor.js';
import { island } from './helpers.mjs';
import { N } from '../../src/rules.js';

const g = island([
  '.......',
  '.oooo..',
  '.o.mo..',
  '.oo.oo.',
  '.otoo..',
  '..oo...',
  '.......',
]);

test('départ : la case libre la plus proche du centre', () => {
  assert.equal(startCell(g), 3 * N + 2, 'D4 est la mer, D3 est construite : C4, à égalité avec E4 et D5, vient en premier');
  const pleine = island(['.......', '.......', '.......', '...m...', '.......', '.......', '.......']);
  assert.equal(startCell(pleine), 3 * N + 3, 'sans case libre, la terre la plus proche');
  assert.equal(startCell(island([])), -1, 'pas de terre : pas de curseur');
});

test('sans curseur, une flèche le pose sur la case de départ', () => {
  for (const k of Object.keys(STEP)) assert.equal(moveCursor(g, -1, k), startCell(g));
  assert.equal(moveCursor(g, 0, 'ArrowRight'), startCell(g), 'depuis la mer aussi');
});

test('les flèches suivent les axes de la grille', () => {
  const c = 1 * N + 2;
  assert.equal(moveCursor(g, c, 'ArrowRight'), 1 * N + 3);
  assert.equal(moveCursor(g, c, 'ArrowLeft'), 1 * N + 1);
  assert.equal(moveCursor(g, 3 * N + 2, 'ArrowUp'), 1 * N + 2, 'la mer en C3 est sautée');
  assert.equal(moveCursor(g, 4 * N + 2, 'ArrowDown'), 5 * N + 2);
});

test('la mer est sautée, le bord de l\'île arrête le curseur', () => {
  assert.equal(moveCursor(g, 3 * N + 2, 'ArrowRight'), 3 * N + 4, 'D4 (mer) sautée');
  assert.equal(moveCursor(g, 1 * N + 4, 'ArrowRight'), 1 * N + 4, 'rien à droite : on reste');
  assert.equal(moveCursor(g, 1 * N + 1, 'ArrowUp'), 1 * N + 1);
  assert.equal(moveCursor(g, 5 * N + 2, 'ArrowDown'), 5 * N + 2);
});

test('depuis n\'importe quelle case de terre, toute la terre est atteignable', () => {
  const land = g.cells.map((c, i) => c.land ? i : -1).filter(i => i >= 0);
  for (const from of land) {
    const seen = new Set([from]), q = [from];
    while (q.length) { const i = q.shift(); for (const k of Object.keys(STEP)) { const j = moveCursor(g, i, k); assert.ok(g.cells[j].land); if (!seen.has(j)) { seen.add(j); q.push(j); } } }
    assert.equal(seen.size, land.length, `depuis ${cellName(from)}`);
  }
});

test('noms de cases : colonne A–G, rang 1–7', () => {
  assert.equal(cellName(0), 'A1');
  assert.equal(cellName(N - 1), 'G1');
  assert.equal(cellName(3 * N + 2), 'C4');
  assert.equal(cellName(N * N - 1), 'G7');
});

test('annonces : mer, bois, bâtiment, case libre avec ou sans carte', () => {
  assert.equal(describe(g, 0, 'maison'), 'A1 : la mer');
  assert.equal(describe(g, 4 * N + 2, 'maison'), 'C5 : un bois, on ne construit pas ici');
  assert.equal(describe(g, 2 * N + 3, 'maison'), 'D3 : maison');
  assert.equal(describe(g, 1 * N + 1, null), 'B2 : case libre');
  assert.match(describe(g, 1 * N + 3, 'maison'), /^D2 : case libre, maison \+3 habitants\. Entrée pour construire\.$/);
  assert.match(describe(g, 1 * N + 1, 'atelier'), /^B2 : case libre, atelier \+3 habitants/);
  assert.match(describe(g, 2 * N + 4, 'atelier'), /^E3 : case libre, atelier \+1 habitant\./, 'singulier (−2 à côté de la maison)');
});

test('l\'annonce ne modifie pas l\'île', () => {
  const avant = JSON.stringify(g.cells);
  describe(g, 1 * N + 3, 'phare');
  assert.equal(JSON.stringify(g.cells), avant);
});
