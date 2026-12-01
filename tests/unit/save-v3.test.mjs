// Sauvegarde v3 : le tutoriel de première partie (vu ou passé), migration depuis la v2 et la v1.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { KEY, SAVE_VERSION, MIGRATIONS, defaults, migrate, isValid, load, fromLegacy, LEGACY_BEST } from '../../src/save.js';
import { memStore } from './helpers.mjs';

const v2 = (o = {}) => ({ version: 2, muted: false, best: {}, days: {}, games: 0, ...o });

test('par défaut, le tutoriel n\'a pas été vu', () => {
  assert.equal(SAVE_VERSION, 4);
  assert.equal(defaults().tuto, false);
  assert.ok(isValid(defaults()));
});

test('v2 → v3 : quelqu\'un qui a déjà joué ne revoit pas le tutoriel', () => {
  assert.equal(MIGRATIONS[2](v2()).tuto, false);
  assert.equal(MIGRATIONS[2](v2({ games: 4 })).tuto, true);
  assert.equal(MIGRATIONS[2](v2({ best: { 'ile-x': 30 } })).tuto, true);
  const d = migrate(v2({ games: 1, days: { '2026-11-27': 50 } }));
  assert.ok(isValid(d)); assert.equal(d.version, SAVE_VERSION); assert.deepEqual(d.days, { '2026-11-27': 50 });
});

test('v1 → v3 en deux étapes', () => {
  const d = migrate({ version: 1, muted: true, best: { 'jour-2026-11-26': 57 } });
  assert.ok(isValid(d)); assert.equal(d.tuto, true); assert.deepEqual(d.days, { '2026-11-26': 57 });
  assert.equal(migrate({ version: 1, muted: false, best: {} }).tuto, false);
});

test('ancien format avec des records : tutoriel considéré comme vu', () => {
  assert.equal(fromLegacy({ [LEGACY_BEST + 'ile-ab']: '44' }).tuto, true);
  assert.equal(fromLegacy({ 'kevo-mute': '1' }).tuto, false);
});

test('chargement d\'une v2 : réécrite au format actuel, l\'original gardé à côté', () => {
  const text = JSON.stringify(v2({ games: 2 })), st = memStore({ [KEY]: text });
  const d = load(st);
  assert.equal(d.version, SAVE_VERSION); assert.equal(d.tuto, true);
  assert.equal(st.getItem(KEY + '.v2'), text);
  assert.deepEqual(JSON.parse(st.getItem(KEY)), d);
});

test('tuto doit être un booléen', () => {
  for (const tuto of [undefined, 0, 1, 'oui', null]) assert.equal(isValid({ ...defaults(), tuto }), false, String(tuto));
});
