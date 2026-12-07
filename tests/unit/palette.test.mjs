// Palette : lisibilité (4,5:1 au moins) et daltonisme (ΔE d'au moins 10 entre deux couleurs qui portent une règle).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { COULEURS, couleurEffet } from '../../src/palette.js';
import { DEFICIENCES, compose, contrast, deltaE, hex, simulate } from '../support/vision.mjs';

const css = readFileSync(new URL('../../style.css', import.meta.url), 'utf8');
const jeton = nom => { const m = css.match(new RegExp(`--${nom}:(#[0-9a-fA-F]{6})`)); if (!m) throw new Error(`jeton introuvable : ${nom}`); return m[1]; };
const BLANC = hex('#ffffff'), PAPIER = hex(COULEURS.papier), ENCRE = hex(COULEURS.encre);

test('les jetons de style.css et src/palette.js disent la même chose', () => {
  for (const [nom, css] of [['encre', 'ink'], ['action', 'action'], ['plume', 'plume'], ['papier', 'papier'], ['gain', 'gain'], ['perte', 'perte'], ['neutre', 'neutre'], ['or', 'or'], ['orFonce', 'or-fonce'], ['corailFonce', 'corail-fonce']])
    assert.equal(jeton(css).toLowerCase(), COULEURS[nom], `${nom} / --${css}`);
});

test('fond crème et texte encre : ni blanc pur ni noir pur, contraste large', () => {
  assert.notEqual(COULEURS.papier, '#ffffff'); assert.notEqual(COULEURS.encre, '#000000');
  assert.ok(contrast(ENCRE, PAPIER) >= 12);
});

test('texte blanc sur les pastilles (gain, perte, neutre, bouton d\'action, pastille du tutoriel) : 4,5:1 au moins', () => {
  for (const nom of ['gain', 'perte', 'neutre', 'encre', 'action', 'corailFonce']) { const r = contrast(BLANC, hex(COULEURS[nom])); assert.ok(r >= 4.5, `${nom} : ${r.toFixed(2)}`); }
});

test('textes colorés sur le crème (gains du bilan, texte secondaire, seuils dorés) : 4,5:1 au moins', () => {
  for (const nom of ['gain', 'perte', 'neutre', 'orFonce', 'corailFonce', 'plume']) { const r = contrast(hex(COULEURS[nom]), PAPIER); assert.ok(r >= 4.5, `${nom} : ${r.toFixed(2)}`); }
  // sur les fonds teintés du panneau de fin : case de la semaine (or à 18 %), jour non joué (encre à 5 %), récompense (or à 20 %)
  for (const [fond, a] of [[COULEURS.or, .18], [COULEURS.encre, .05], [COULEURS.or, .2]]) {
    const bg = compose(hex(fond), a, PAPIER);
    for (const nom of ['encre', 'neutre']) { const r = contrast(hex(COULEURS[nom]), bg); assert.ok(r >= 4.5, `${nom} sur ${fond} à ${a} : ${r.toFixed(2)}`); }
  }
});

test('compteur du sac (blanc sur pastille sombre à 62 %) lisible sur le ciel le plus clair comme sur la nuit', () => {
  for (const ciel of ['#ffffff', '#aedfe0', '#f6c1a6', '#0a0f28']) { const r = contrast(BLANC, compose(hex('#0b1029'), .62, hex(ciel))); assert.ok(r >= 4.5, `${ciel} : ${r.toFixed(2)}`); }
  assert.match(css, /\.side \.left\{[^}]*background:rgba\(11,16,41,\.62\)/);
});

test('daltonisme : gain, perte et neutre restent distincts (ΔE ≥ 10) en protanopie, deutéranopie et tritanopie', () => {
  const regles = ['gain', 'perte', 'neutre'];
  for (const d of DEFICIENCES) for (let a = 0; a < regles.length; a++) for (let b = a + 1; b < regles.length; b++) {
    const e = deltaE(simulate(hex(COULEURS[regles[a]]), d), simulate(hex(COULEURS[regles[b]]), d));
    assert.ok(e >= 10, `${regles[a]} / ${regles[b]} en ${d} : ΔE ${e.toFixed(1)}`);
  }
});

test('daltonisme : l\'étoile gagnée (or) et l\'étoile manquante (contour gris) restent distinctes, et leur forme diffère', () => {
  for (const d of DEFICIENCES) { const e = deltaE(simulate(hex(COULEURS.or), d), simulate(hex(COULEURS.neutre), d)); assert.ok(e >= 10, `${d} : ${e.toFixed(1)}`); }
  assert.match(css, /\.stars \.off,\.isle \.st \.off\{color:transparent;-webkit-text-stroke:/, 'étoile manquante creuse');
});

test('jamais la couleur seule : un gain a son signe, un vœu sa coche, le son coupé sa barre', () => {
  assert.equal(couleurEffet(3), COULEURS.gain); assert.equal(couleurEffet(-2), COULEURS.perte); assert.equal(couleurEffet(0), COULEURS.neutre);
  const ui = readFileSync(new URL('../../src/ui.js', import.meta.url), 'utf8');
  assert.ok(ui.includes("floatText(i, (d >= 0 ? '+' : '−') + Math.abs(d), couleurEffet(d))"), 'chiffre flottant signé');
  assert.ok(ui.includes("done.has(k) ? '✓' : ''"), 'vœu réalisé coché');
  const frame = readFileSync(new URL('../../src/render/frame.js', import.meta.url), 'utf8');
  assert.ok(frame.includes('signed(prev.tot), couleurEffet(prev.tot)') && frame.includes('signed(d), couleurEffet(d)'), 'aperçu signé');
  assert.match(css, /\.ib\.coupe::after\{/, 'son coupé : note barrée');
  // plus aucune ancienne teinte trop claire pour du texte
  for (const vieux of ['#3aa76d', '#d9534f']) assert.ok(!css.includes(vieux) && !ui.includes(vieux) && !frame.includes(vieux), vieux);
});
