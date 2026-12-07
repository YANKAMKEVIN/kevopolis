// Habillage « carte postale » : le verbe du jeu, les mots du cachet daté, le texte en arc, et les garde-fous de l'habillage
// (polices embarquées avec leur licence, composants génériques retirés, mouvement coupé en mouvements réduits).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { LIBELLE_JOUR, VERBE, anglesArc, cachet, legende } from '../../src/poste.js';

const root = new URL('../../', import.meta.url).pathname;
const lire = f => readFileSync(root + f, 'utf8');
const css = lire('carte-postale.css'), html = lire('index.html');

test('le verbe du jeu est « Affranchir », sur le bouton de l\'accueil comme dans le code', () => {
  assert.equal(VERBE, 'Affranchir'); assert.equal(LIBELLE_JOUR, 'Affranchir l\'île du jour');
  assert.ok(html.includes(`<button class="btn" id="playDaily">${LIBELLE_JOUR}</button>`));
  assert.ok(!/>Jouer\b/.test(html), 'plus de bouton « Jouer »');
});

test('cachet : date locale du jour, mois abrégé, libellé lu par les lecteurs d\'écran', () => {
  const c = cachet(new Date(2026, 11, 4));
  assert.deepEqual([c.haut, c.bas, c.jour, c.an], ['KEVOPOLIS', 'ÎLE DU JOUR', '4 DÉC.', '2026']);
  assert.equal(c.label, 'Cachet de la poste de Kevopolis, 4 décembre 2026');
  assert.equal(cachet(new Date(2027, 0, 31)).jour, '31 JANV.');
  assert.equal(cachet(new Date(2027, 7, 1), legende('archipel')).bas, 'ARCHIPEL');
  // douze mois, tous courts (ils tiennent dans le cercle intérieur)
  for (let m = 0; m < 12; m++) assert.ok(cachet(new Date(2026, m, 28)).jour.length <= 9, String(m));
});

test('légende du cachet : île du jour, archipel, île au hasard ; « MINUIT » quand la carte est oblitérée', () => {
  assert.equal(legende('jour'), 'ÎLE DU JOUR'); assert.equal(legende('archipel'), 'ARCHIPEL'); assert.equal(legende('hasard'), 'AU HASARD');
  assert.equal(legende(undefined), 'ÎLE DU JOUR'); assert.equal(legende('jour', true), 'MINUIT');
});

test('texte en arc : centré sur son milieu, pas régulier, jamais plus large que l\'ouverture', () => {
  assert.deepEqual(anglesArc(0, 0, .2), []); assert.deepEqual(anglesArc(1, 1.5, .2), [1.5]);
  const a = anglesArc(9, -Math.PI / 2, .215);
  assert.equal(a.length, 9); assert.ok(Math.abs(a[4] + Math.PI / 2) < 1e-9, 'lettre du milieu au sommet');
  for (let k = 1; k < a.length; k++) assert.ok(Math.abs(a[k] - a[k - 1] - .215) < 1e-9);
  const long = anglesArc(40, 0, .215, 2);
  assert.ok(Math.abs(long[39] - long[0] - 2) < 1e-9, 'texte long : resserré dans l\'ouverture');
});

test('polices embarquées avec leur licence OFL, aucune requête vers un autre site', () => {
  for (const f of ['fonts/dm-serif-display-latin-400-normal.woff2', 'fonts/caveat-latin-700-normal.woff2', 'fonts/OFL-DMSerifDisplay.txt', 'fonts/OFL-Caveat.txt']) assert.ok(existsSync(root + f), f);
  for (const l of ['fonts/OFL-DMSerifDisplay.txt', 'fonts/OFL-Caveat.txt']) assert.match(lire(l), /SIL Open Font License/);
  assert.match(css, /@font-face\{font-family:'DM Serif Display'[^}]*url\(fonts\/dm-serif-display-latin-400-normal\.woff2\)/);
  assert.match(css, /@font-face\{font-family:Caveat[^}]*url\(fonts\/caveat-latin-700-normal\.woff2\)/);
  assert.ok(!/https?:\/\//.test(css.replace(/http:\/\/www\.w3\.org\/2000\/svg/g, '')), 'aucune adresse externe');
  assert.ok(html.indexOf('style.css') < html.indexOf('carte-postale.css'), 'l\'habillage est chargé après la structure');
});

test('composants génériques retirés : ni verre dépoli ni pastille arrondie sur les boutons, panneaux et HUD', () => {
  const tout = lire('style.css') + css;
  assert.ok(!/backdrop-filter:blur/.test(tout), 'plus de flou derrière les panneaux');
  assert.match(css, /\.btn:not\(\.alt\),\.ib\.on,\.isle\{[^}]*border-radius:0/, 'timbre : bords dentelés, pas arrondis');
  assert.match(css, /\.btn\.alt,[^{]*\{background:none;border-radius:0;border-bottom:/, 'bouton secondaire : une ligne d\'adresse');
  assert.match(css, /\.panel\{[^}]*border-radius:3px/); assert.match(css, /\.tuto\{[^}]*border-image:var\(--avion\)/, 'tutoriel : pli par avion');
});

test('mouvement signature (la flamme du cachet ondule) : transform seul, coupé en mouvements réduits', () => {
  assert.match(css, /@keyframes houle\{to\{transform:translateX\(-24px\)\}\}/);
  assert.match(css, /@media\(prefers-reduced-motion:reduce\)\{\s*\.flamme::before,#intro\.titre \.obliteration\{animation:none\}/);
});
