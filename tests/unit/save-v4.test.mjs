// Sauvegarde v4 : le premier geste guidé (main fantôme vue une seule fois), migration depuis la v3 et les précédentes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { KEY, SAVE_VERSION, MIGRATIONS, defaults, migrate, isValid, load, parse } from '../../src/save.js';
import { memStore } from './helpers.mjs';

const v3 = (o = {}) => ({ version: 3, muted: false, best: {}, days: {}, games: 0, tuto: false, ...o });

test('version 4 : par défaut, le premier geste n\'est pas encore fait', () => {
  assert.equal(SAVE_VERSION, 4);
  assert.equal(defaults().guide, false);
  assert.ok(isValid(defaults()));
});

test('v3 → v4 : qui a vu ou passé le tutoriel ne revoit pas la main ; un nouveau joueur la voit', () => {
  assert.equal(MIGRATIONS[3](v3()).guide, false);
  assert.equal(MIGRATIONS[3](v3({ tuto: true })).guide, true);
  const d = migrate(v3({ tuto: true, games: 3, best: { 'ile-x': 41 }, days: { '2026-11-30': 41 }, muted: true }));
  assert.ok(isValid(d));
  assert.deepEqual(d, { version: 4, muted: true, best: { 'ile-x': 41 }, days: { '2026-11-30': 41 }, games: 3, tuto: true, guide: true });
});

test('v1 et v2 arrivent en v4 : un joueur qui a déjà un record ne voit ni tutoriel ni main', () => {
  const d1 = migrate({ version: 1, muted: false, best: { 'jour-2026-11-26': 57 } });
  assert.ok(isValid(d1)); assert.equal(d1.tuto, true); assert.equal(d1.guide, true);
  const d2 = migrate({ version: 2, muted: false, best: {}, days: {}, games: 0 });
  assert.ok(isValid(d2)); assert.equal(d2.guide, false);
});

test('chargement d\'une v3 : réécrite en v4, l\'original gardé à côté', () => {
  const text = JSON.stringify(v3({ tuto: true, games: 2 })), st = memStore({ [KEY]: text });
  const d = load(st);
  assert.equal(d.version, 4); assert.equal(d.guide, true);
  assert.equal(st.getItem(KEY + '.v3'), text);
  assert.deepEqual(JSON.parse(st.getItem(KEY)), d);
});

test('guide doit être un booléen ; une v4 sans lui est refusée', () => {
  for (const guide of [undefined, 0, 1, 'oui', null]) assert.equal(isValid({ ...defaults(), guide }), false, String(guide));
  assert.equal(parse(JSON.stringify({ version: 4, muted: false, best: {}, days: {}, games: 0, tuto: true })), null);
});
