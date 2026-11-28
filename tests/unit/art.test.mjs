// Visuels : chaque image chargée par le jeu existe, et l'archipel a son prompt pour un vrai tableau.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { ART_FILES, MOTIFS } from '../../src/art.js';

const root = new URL('../../', import.meta.url).pathname;

test('chaque visuel chargé par le jeu est dans art/ (aucune requête en 404)', () => {
  for (const n of ART_FILES) { const f = `${root}art/${n}.webp`; assert.ok(existsSync(f), f); assert.ok(statSync(f).size > 500, f); }
});

test('motifs : une bande de 128 px de haut, un carré par motif', () => {
  const b = readFileSync(`${root}art/motifs.webp`);
  // en-tête WebP VP8 (avec perte) : largeur et hauteur sur 14 bits aux octets 26 à 29
  assert.equal(b.toString('ascii', 0, 4), 'RIFF'); assert.equal(b.toString('ascii', 12, 16), 'VP8 ');
  const w = b.readUInt16LE(26) & 0x3fff, h = b.readUInt16LE(28) & 0x3fff;
  assert.equal(h, 128); assert.equal(w, 128 * MOTIFS.length);
});

test('le fond de l\'archipel a un prompt pour être repeint (tools/art/generer.sh)', () => {
  const d = JSON.parse(readFileSync(`${root}tools/art/prompts.json`, 'utf8'));
  const a = d.images.find(i => i.fichier === 'archipel');
  assert.ok(a && a.prompt.length > 80 && a.detourer === false);
  assert.ok(readFileSync(`${root}style.css`, 'utf8').includes('url(art/archipel.webp)'));
});
