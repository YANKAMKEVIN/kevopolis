// Premier geste guidé : ce que montre la main fantôme selon l'état de la partie (sans navigateur).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cibleGuide, gainSur, meilleureCarte, meilleureCase } from '../../src/guide.js';
import { total } from '../../src/rules.js';
import { makeIsland } from '../../src/island.js';
import { island } from './helpers.mjs';

const vide = () => island(['.......', '.ooooo.', '.ooooo.', '.ooooo.', '.ooooo.', '.ooooo.', '.......']);
/** État d'un nouveau joueur en début de partie, modifiable. */
const etat = (o = {}) => ({ fait: false, over: false, panneau: false, carteChoisie: false, G: vide(), hand: ['maison', 'place', 'phare'], sel: 0, apercu: -1, doigt: true, ...o });

test('gainSur : habitants gagnés par une pose, sans rien laisser sur l\'île', () => {
  const g = island(['.......', '.omo...', '.......']);
  const avant = JSON.stringify(g.cells);
  assert.equal(gainSur(g, 8, 'maison'), 3, 'une maison à côté d\'une maison : 2 pour elle, +1 pour sa voisine');
  assert.equal(gainSur(g, 8, 'atelier'), 1);
  assert.equal(JSON.stringify(g.cells), avant);
});

test('meilleureCase : le plus gros gain ; à égalité, la case la plus proche du centre', () => {
  assert.equal(meilleureCase(vide(), 'maison'), 24, 'île vide : toutes les cases valent 1, on montre le centre');
  const g = island(['.......', '.omo...', '.ooo...', '.......']);
  assert.equal(meilleureCase(g, 'maison'), 16, 'sous la maison : même gain que ses côtés, plus près du centre');
  assert.equal(meilleureCase(island(['.......', '.mm....']), 'maison'), -1, 'île pleine : rien à montrer');
});

test('meilleureCarte : la carte qui rapporte le plus tout de suite, la première à égalité', () => {
  assert.equal(meilleureCarte(vide(), ['maison', 'place', 'parc']), 0, 'maison et parc au bord de l\'eau valent 1 : la première');
  assert.equal(meilleureCarte(vide(), ['maison', 'place', 'phare']), 2, 'un phare au bord de l\'eau vaut 4');
  assert.equal(meilleureCarte(vide(), ['maison', 'atelier', 'place']), 1, 'un atelier seul vaut 3');
  assert.equal(meilleureCarte(vide(), ['place', null, 'atelier']), 2);
  assert.equal(meilleureCarte(vide(), [null, null, null]), -1);
});

test('nouveau joueur : la main montre d\'abord la meilleure carte', () => {
  const c = cibleGuide(etat({ hand: ['maison', 'atelier', 'place'] }));
  assert.deepEqual(c, { genre: 'carte', k: 1, txt: 'Touche ce bâtiment' });
  assert.equal(cibleGuide(etat({ doigt: false }))?.txt, 'Choisis ce bâtiment');
});

test('carte choisie : la main montre la meilleure case pour cette carte', () => {
  const c = cibleGuide(etat({ carteChoisie: true, sel: 0 }));
  assert.deepEqual(c, { genre: 'case', i: 24, encore: false, txt: 'Touche cette case' });
  assert.equal(cibleGuide(etat({ carteChoisie: true, doigt: false }))?.txt, 'Clique sur cette case');
});

test('au doigt, la case touchée une fois demande un second toucher ; une autre case ne change rien', () => {
  assert.deepEqual(cibleGuide(etat({ carteChoisie: true, apercu: 24 })), { genre: 'case', i: 24, encore: true, txt: 'Touche encore pour construire' });
  assert.equal(cibleGuide(etat({ carteChoisie: true, apercu: 10 }))?.txt, 'Touche cette case');
  assert.equal(cibleGuide(etat({ carteChoisie: true, apercu: 24, doigt: false }))?.encore, false, 'à la souris, un clic suffit');
});

test('rien à montrer : geste déjà fait, partie finie, panneau ouvert, main vide', () => {
  for (const o of [{ fait: true }, { over: true }, { panneau: true }, { hand: [null, null, null] }, { carteChoisie: true, hand: [null, 'maison', null] }])
    assert.equal(cibleGuide(etat(o)), null, JSON.stringify(o));
});

test('sur de vraies îles, le guide désigne toujours une carte en main puis une case libre, sans toucher à l\'île', () => {
  for (const seed of ['jour-2026-12-01', 'ile-abcde', 'ile-kev01', 'jour-2027-02-14']) {
    const g = makeIsland(seed), hand = [g.bag.pop(), g.bag.pop(), g.bag.pop()], avant = total(g);
    const a = cibleGuide(etat({ G: g, hand }));
    assert.ok(a && a.genre === 'carte' && hand[a.k], seed);
    const b = cibleGuide(etat({ G: g, hand, sel: a.k, carteChoisie: true }));
    assert.ok(b && b.genre === 'case' && g.cells[b.i].land && !g.cells[b.i].type, seed);
    assert.equal(total(g), avant);
  }
});
