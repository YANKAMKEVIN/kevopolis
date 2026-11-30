// Manette : boutons et stick -> actions, répétition des directions, carte voisine.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { M, DIRS, ZONE_MORTE, masque, repeteur, carteVoisine } from '../../src/manette.js';

/** Manette standard : 17 boutons, deux sticks. @param {number[]} [down] @param {number[]} [axes] */
const pad = (down = [], axes = [0, 0, 0, 0]) => ({ buttons: Array.from({ length: 17 }, (_, k) => ({ pressed: down.includes(k) })), axes });

test('disposition standard : croix, A, B, X, Y, LB, RB, Start', () => {
  const cas = [[12, M.HAUT], [13, M.BAS], [14, M.GAUCHE], [15, M.DROITE], [0, M.VALIDER], [1, M.RETOUR], [2, M.MAIN], [3, M.ANNULER], [4, M.PREC], [5, M.SUIV], [9, M.MENU]];
  for (const [k, bit] of cas) assert.equal(masque(pad([k])), bit, `bouton ${k}`);
  assert.equal(masque(pad()), 0, 'rien de tenu');
  assert.equal(masque(pad([0, 3])), M.VALIDER | M.ANNULER, 'deux boutons à la fois');
  assert.equal(masque(pad([6, 7, 8, 10, 11, 16])), 0, 'gâchettes, Select, sticks cliqués, bouton central : rien');
});

test('stick gauche : zone morte, une seule direction (la plus inclinée)', () => {
  assert.equal(masque(pad([], [ZONE_MORTE - 0.01, 0])), 0, 'stick qui flotte : rien');
  assert.equal(masque(pad([], [0.9, 0])), M.DROITE);
  assert.equal(masque(pad([], [-0.9, 0])), M.GAUCHE);
  assert.equal(masque(pad([], [0, -0.9])), M.HAUT);
  assert.equal(masque(pad([], [0, 0.9])), M.BAS);
  assert.equal(masque(pad([], [0.7, 0.9])), M.BAS, 'diagonale : la direction la plus inclinée seule');
  assert.equal(masque(pad([], [-0.8, 0.6])), M.GAUCHE);
  assert.equal(masque(pad([], [0, 0, 1, 1])), 0, 'stick droit : ignoré');
});

test('manette incomplète (boutons ou axes manquants) : pas d\'erreur', () => {
  assert.equal(masque({ buttons: [{ pressed: true }], axes: [] }), M.VALIDER);
  assert.equal(masque({ buttons: [], axes: [] }), 0);
});

test('un bouton agit une seule fois par appui, même tenu longtemps', () => {
  const r = repeteur(380, 130);
  assert.equal(r(M.MAIN, 0), M.MAIN, 'appui');
  for (let t = 16; t < 3000; t += 16) assert.equal(r(M.MAIN, t), 0, `toujours tenu à ${t} ms : rien (sinon les deux nouvelles mains partent)`);
  assert.equal(r(0, 3000), 0, 'relâché');
  assert.equal(r(M.MAIN, 3016), M.MAIN, 'nouvel appui');
});

test('une direction tenue se répète après un délai, à cadence régulière', () => {
  const r = repeteur(380, 130); let n = 0;
  for (let t = 0; t <= 1000; t += 10) if (r(M.DROITE, t) & M.DROITE) n++;
  // 0 ms, puis 380, 510, 640, 770, 900
  assert.equal(n, 6);
  assert.equal(r(0, 1010), 0);
});

test('changer de direction repart du délai ; un bouton pendant une direction tenue n\'arrête rien', () => {
  const r = repeteur(380, 130);
  assert.equal(r(M.DROITE, 0), M.DROITE);
  assert.equal(r(M.BAS, 100), M.BAS, 'nouvelle direction : tout de suite');
  assert.equal(r(M.BAS, 400), 0, 'pas encore répétée (380 ms après le changement)');
  assert.equal(r(M.BAS, 480), M.BAS);
  assert.equal(r(M.BAS | M.VALIDER, 500), M.VALIDER, 'A pendant la croix tenue');
  assert.equal(r(M.BAS | M.VALIDER, 610), M.BAS, 'la répétition continue, A ne se répète pas');
  assert.ok(DIRS & M.BAS && !(DIRS & M.VALIDER));
});

test('carte voisine : en boucle, places vides sautées', () => {
  assert.equal(carteVoisine(['maison', 'parc', 'phare'], 0, 1), 1);
  assert.equal(carteVoisine(['maison', 'parc', 'phare'], 2, 1), 0, 'après la dernière : la première');
  assert.equal(carteVoisine(['maison', 'parc', 'phare'], 0, -1), 2, 'avant la première : la dernière');
  assert.equal(carteVoisine(['maison', null, 'phare'], 0, 1), 2, 'place vide sautée');
  assert.equal(carteVoisine([null, 'parc', null], 1, 1), 1, 'une seule carte : elle reste');
  assert.equal(carteVoisine([null, null, null], 0, 1), -1, 'main vide');
});
