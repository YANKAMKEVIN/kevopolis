// Image de partage : cadrage de la ville, nom du fichier, partage ou téléchargement, contenu de la carte.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CARD_W, CARD_H, landBounds, fitRect, shareFileName, shareMethod, starLine, skyDots, drawCard } from '../../src/sharecard.js';
import { island } from './helpers.mjs';
import { N } from '../../src/rules.js';

const geo = { OX: 400, OY: 100, TW: 80, TH: 40 };

test('cadrage : une seule case de terre', () => {
  const cells = Array.from({ length: N * N }, (_, i) => ({ land: i === 0 }));
  const r = landBounds(cells, N, geo, 0);
  // case (0,0) : centre (400, 120), demi-largeur 40, bâtiments jusqu'à 2,4 hauteurs au-dessus
  assert.deepEqual(r, { x: 360, y: 120 - 96, w: 80, h: 96 + 36 });
});

test('cadrage : toute l\'île, marge comprise, et rien sans terre', () => {
  const g = island(['ooooooo', 'ooooooo', 'ooooooo', 'ooooooo', 'ooooooo', 'ooooooo', 'ooooooo']);
  const r = landBounds(g.cells, N, geo, 10);
  assert.equal(r.w, N * geo.TW + 20);
  assert.ok(r.x < geo.OX - (N - 1) * geo.TW / 2 - geo.TW / 2);
  assert.equal(landBounds(g.cells.map(() => ({ land: false })), N, geo), null);
});

test('fitRect garde les proportions et centre', () => {
  const f = fitRect({ x: 0, y: 0, w: 200, h: 100 }, { x: 0, y: 0, w: 100, h: 100 });
  assert.deepEqual(f, { x: 0, y: 25, w: 100, h: 50 });
  const g = fitRect({ x: 5, y: 5, w: 10, h: 40 }, { x: 10, y: 10, w: 100, h: 200 });
  assert.equal(g.h, 200); assert.equal(g.w, 50); assert.equal(g.x, 35);
});

test('nom de fichier sans accents ni espaces', () => {
  assert.equal(shareFileName('Île du 28 novembre · Atoll', 57), 'kevopolis-ile-du-28-novembre-atoll-57.png');
  assert.equal(shareFileName('Île « AB12C »', 40), 'kevopolis-ile-ab12c-40.png');
  assert.equal(shareFileName('···', 3), 'kevopolis-3.png');
  assert.ok(shareFileName('x'.repeat(200), 1).length < 80);
});

test('partage natif seulement si le navigateur sait partager un fichier', () => {
  const file = { name: 'a.png' };
  assert.equal(shareMethod(undefined, file), 'download');
  assert.equal(shareMethod({}, file), 'download');
  assert.equal(shareMethod({ share() {} }, file), 'download', 'Web Share sans fichiers (niveau 1)');
  assert.equal(shareMethod({ share() {}, canShare: () => false }, file), 'download');
  assert.equal(shareMethod({ share() {}, canShare: d => d.files[0] === file }, file), 'share');
  assert.equal(shareMethod({ share() {}, canShare: () => { throw new Error('x'); } }, file), 'download');
});

test('étoiles et ciel', () => {
  assert.equal(starLine(0), '☆☆☆'); assert.equal(starLine(2), '★★☆'); assert.equal(starLine(3), '★★★');
  const a = skyDots(), b = skyDots();
  assert.deepEqual(a, b, 'toujours le même ciel');
  assert.ok(a.every(([x, y]) => x >= 0 && x <= CARD_W && y >= 0 && y <= CARD_H * .55));
});

/** Contexte 2D qui enregistre les appels. */
function fakeCtx() {
  const calls = [];
  const grad = { addColorStop() {} };
  return new Proxy({ calls }, {
    get(t, k) {
      if (k === 'calls') return calls;
      if (k === 'createLinearGradient') return () => grad;
      if (typeof k === 'string' && /^[a-z]/.test(k) && !['fillStyle', 'font', 'textAlign', 'textBaseline'].includes(k)) return (...a) => calls.push([k, ...a]);
      return t[k];
    },
    set(t, k, v) { t[k] = v; return true; },
  });
}

test('la carte montre le nom de l\'île, le score, les étoiles et les lumières', () => {
  const c = fakeCtx();
  drawCard(c, { label: 'Le Lagon', score: 63, stars: 2, lit: 15, built: 18 }, { img: 'IMG', src: { x: 10, y: 20, w: 400, h: 300 } });
  const texts = c.calls.filter(x => x[0] === 'fillText').map(x => x[1]);
  for (const t of ['Kevopolis', 'Le Lagon', '63', '★★☆', '15 bâtiments sur 18 brillent dans la nuit']) assert.ok(texts.includes(t), t);
  const img = c.calls.find(x => x[0] === 'drawImage');
  assert.equal(img[1], 'IMG'); assert.deepEqual(img.slice(2, 6), [10, 20, 400, 300]);
  // la ville tient dans sa zone, proportions gardées
  const [dx, dy, dw, dh] = img.slice(6);
  assert.ok(dx >= 60 && dy >= 270 && dx + dw <= CARD_W - 60 + 1e-9 && dy + dh <= 1020 + 1e-9);
  assert.ok(Math.abs(dw / dh - 400 / 300) < 1e-9);
});

test('la carte se dessine aussi sans ville (et au singulier)', () => {
  const c = fakeCtx();
  drawCard(c, { label: 'x', score: 0, stars: 0, lit: 1, built: 1 }, null);
  assert.ok(!c.calls.some(x => x[0] === 'drawImage'));
  assert.ok(c.calls.some(x => x[0] === 'fillText' && x[1] === '1 bâtiment sur 1 brillent dans la nuit'));
});
