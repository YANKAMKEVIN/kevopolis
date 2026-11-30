// Qualité automatique de l'appli : la résolution baisse quand les images arrivent trop lentement.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FENETRE, LENT_MS, PALIERS, palierSuivant, suivreImage } from '../../src/render/qualite.js';

const q = (/** @type {Partial<{auto:boolean,plafond:number}>} */ o = {}) => ({ auto: true, plafond: PALIERS[0], n: 0, total: 0, ...o });
const fenetre = (/** @type {any} */ s, /** @type {number} */ dt) => { let r = null; for (let i = 0; i < FENETRE; i++) r = suivreImage(s, dt) ?? r; return r; };

test('dans le navigateur (auto coupé), rien ne change', () => {
  const s = q({ auto: false });
  assert.equal(fenetre(s, 200), null);
  assert.equal(s.plafond, 2);
});

test('images fluides : la résolution reste la plus fine', () => {
  const s = q();
  for (let k = 0; k < 5; k++) assert.equal(fenetre(s, 16), null);
  assert.equal(s.plafond, 2);
});

test('images lentes : un palier de moins par fenêtre, jusqu\'au dernier', () => {
  const s = q();
  assert.equal(fenetre(s, LENT_MS + 20), 1.5);
  assert.equal(fenetre(s, LENT_MS + 20), 1);
  assert.equal(fenetre(s, LENT_MS + 20), 0.75);
  assert.equal(fenetre(s, LENT_MS + 20), null, 'plus de palier : on n\'insiste pas');
  assert.equal(s.plafond, 0.75);
});

test('une image très longue (retour d\'arrière-plan) ne compte pas', () => {
  const s = q();
  assert.equal(fenetre(s, 5000), null);
  assert.equal(s.n, 0);
});

test('paliers suivants', () => {
  assert.equal(palierSuivant(2), 1.5);
  assert.equal(palierSuivant(0.75), 0.75);
  assert.equal(palierSuivant(3), 2);
});
