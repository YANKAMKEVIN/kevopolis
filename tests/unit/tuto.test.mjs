// Tutoriel de première partie : étapes et enchaînement (sans navigateur).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STEPS, advance, nextLabel, counter } from '../../src/tutosteps.js';

test('quatre étapes courtes : la main, construire, l\'heure, les vœux', () => {
  assert.deepEqual(STEPS.map(s => s.id), ['main', 'poser', 'heure', 'voeux']);
  for (const s of STEPS) { assert.ok(s.txt.length > 20 && s.txt.length < 220, s.id); assert.ok(s.titre && s.cible, s.id); }
});

test('les cibles existent dans la page', async () => {
  const { readFileSync } = await import('node:fs');
  const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
  for (const s of STEPS) {
    const sel = s.cible;
    const ok = sel.startsWith('#') ? html.includes(`id="${sel.slice(1)}"`) : html.includes(`class="${sel.slice(1)}"`);
    assert.ok(ok, sel);
  }
});

test('« Suivant » avance toujours, jusqu\'à la fin', () => {
  let s = 0;
  for (let k = 1; k <= STEPS.length; k++) { s = advance(s, 'suivant'); assert.equal(s, k); }
  assert.equal(advance(STEPS.length, 'suivant'), STEPS.length);
});

test('choisir une carte fait passer de la main à construire, pas plus loin', () => {
  assert.equal(advance(0, 'carte'), 1);
  assert.equal(advance(1, 'carte'), 1, 'pendant « construire », rechoisir une carte ne fait rien');
  assert.equal(advance(2, 'carte'), 2);
});

test('poser un bâtiment fait passer à l\'heure, même sans avoir touché de carte', () => {
  assert.equal(advance(1, 'pose'), 2);
  assert.equal(advance(0, 'pose'), 2, 'le joueur a déjà compris la main');
  assert.equal(advance(2, 'pose'), 2, 'les étapes d\'explication attendent « Suivant »');
  assert.equal(advance(3, 'pose'), 3);
});

test('étape hors bornes : tutoriel fini', () => {
  assert.equal(advance(-1, 'suivant'), STEPS.length);
  assert.equal(advance(99, 'carte'), STEPS.length);
});

test('libellés : compteur et dernier bouton', () => {
  assert.equal(counter(0), '1 / 4'); assert.equal(counter(3), '4 / 4');
  assert.equal(nextLabel(0), 'Suivant'); assert.equal(nextLabel(STEPS.length - 1), 'C\'est parti');
});

test('une partie complète jouée en suivant le tutoriel le termine en deux actions et deux « Suivant »', () => {
  let s = 0;
  s = advance(s, 'carte'); s = advance(s, 'pose'); s = advance(s, 'pose'); s = advance(s, 'carte');
  assert.equal(s, 2);
  s = advance(s, 'suivant'); s = advance(s, 'suivant');
  assert.equal(s, STEPS.length);
});

test('au doigt, aucune touche du clavier dans les bulles ; au clavier, les touches s\'ajoutent', async () => {
  const { texte } = await import('../../src/tutosteps.js');
  const TOUCHES = /clavier|Entrée|Échap|\(Z\)|\b1, 2, 3\b|flèches/i;
  for (const s of STEPS) assert.doesNotMatch(texte(s, false), TOUCHES, s.id);
  assert.match(texte(STEPS[0], true), /1, 2, 3/);
  assert.match(texte(STEPS[1], true), /Entrée/);
  assert.equal(texte(STEPS[3], true), STEPS[3].txt, 'une étape sans touche ne change pas');
});
