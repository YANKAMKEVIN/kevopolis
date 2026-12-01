// Les mots de l'écran de fin : titres qui varient, phrase qui nomme la performance, échec expliqué, récompense.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PAS_FILE, TITRES, TITRE_ECHEC, eloge, pourquoi, titreVictoire } from '../../src/praise.js';
import { readFileSync } from 'node:fs';

/** Bilan d'une partie, modifiable. */
const bilan = (o = {}) => ({
  base: 48, bonus: 5, score: 53, stars: 1, lit: 15, built: 18, next: 1,
  byType: [{ type: 'maison', n: 7, pts: 17 }, { type: 'atelier', n: 3, pts: 9 }],
  wishes: [{ id: 'a', txt: 'A', done: true }, { id: 'b', txt: 'B', done: false }, { id: 'c', txt: 'C', done: false }], ...o,
});
const fin = (o = {}) => ({ sum: bilan(), seed: 'jour-2026-12-01', partie: 0, ancien: 0, mode: 'hasard', ouvertes: [], fermee: null, serie: 0, ...o });

test('six à huit titres de victoire, tous différents, courts', () => {
  assert.ok(TITRES.length >= 6 && TITRES.length <= 8, String(TITRES.length));
  assert.equal(new Set(TITRES).size, TITRES.length);
  for (const t of TITRES) assert.ok(t.length >= 8 && t.length <= 22, t);
  assert.ok(!TITRES.includes(TITRE_ECHEC));
});

test('le titre change à chaque partie et fait le tour de tous les titres', () => {
  for (const seed of ['jour-2026-12-01', 'archipel-aube', 'ile-x']) {
    const suite = Array.from({ length: TITRES.length }, (_, k) => titreVictoire(seed, k));
    assert.equal(new Set(suite).size, TITRES.length, seed);
    for (let k = 0; k < 20; k++) assert.notEqual(titreVictoire(seed, k), titreVictoire(seed, k + 1));
  }
  assert.equal(titreVictoire('ile-x', 3), titreVictoire('ile-x', 3), 'même partie, même titre');
});

test('victoire : la phrase nomme la performance', () => {
  assert.equal(eloge(fin()).phrase, 'Une jolie ville : 15 bâtiments sur 18 brillent dans la nuit.');
  assert.equal(eloge(fin({ sum: bilan({ stars: 2, score: 57, next: 9 }) })).phrase, 'Une ville rayonnante : 15 bâtiments sur 18 brillent dans la nuit.');
  assert.equal(eloge(fin({ sum: bilan({ stars: 3, score: 70, next: null }) })).phrase, 'Une ville légendaire : 15 bâtiments sur 18 brillent dans la nuit.');
  assert.equal(eloge(fin({ sum: bilan({ lit: 18 }) })).phrase, 'Pas une fenêtre éteinte : tes 18 bâtiments brillent tous.');
  assert.match(eloge(fin({ sum: bilan({ wishes: [{ id: 'a', txt: 'A', done: true }] }) })).phrase, /^Tous les vœux réalisés, et 15 bâtiments/);
  assert.equal(eloge(fin({ ancien: 47 })).phrase, 'Nouveau record : 6 habitants de plus que ton meilleur soir.');
  assert.equal(eloge(fin({ ancien: 52 })).phrase, 'Nouveau record : 1 habitant de plus que ton meilleur soir.');
  assert.match(eloge(fin({ ancien: 60 })).phrase, /^Une jolie ville/, 'record non battu : on n\'en parle pas');
  const e = eloge(fin());
  assert.equal(e.victoire, true); assert.ok(TITRES.includes(e.titre));
});

test('échec (aucune étoile) : court, dit pourquoi, et la relance est annoncée', () => {
  const sum = bilan({ stars: 0, score: 34, next: 6, byType: [{ type: 'maison', n: 6, pts: 9 }, { type: 'atelier', n: 4, pts: -4 }] });
  const e = eloge(fin({ sum }));
  assert.equal(e.victoire, false); assert.equal(e.titre, TITRE_ECHEC);
  assert.equal(e.phrase, 'Il manquait 6 habitants pour la première étoile. Tes ateliers t\'ont fait perdre 4 habitants.');
  assert.ok(e.phrase.length < 110);
  assert.equal(e.recompense, 'La première étoile est à 40 habitants.');
});

test('pourquoi : la cause la plus coûteuse d\'abord', () => {
  assert.equal(pourquoi(bilan({ byType: [{ type: 'atelier', n: 2, pts: -1 }, { type: 'maison', n: 2, pts: 4 }] })), 'Tes ateliers t\'ont fait perdre 1 habitant.');
  assert.equal(pourquoi(bilan({ lit: 13 })), '5 bâtiments éteints ne rapportent rien.');
  assert.equal(pourquoi(bilan({ lit: 17 })), 'Un bâtiment éteint ne rapporte rien.');
  assert.equal(pourquoi(bilan({ lit: 18, wishes: [{ id: 'a', txt: 'A', done: false }] })), 'Aucun vœu réalisé : chacun vaut 5 habitants.');
  assert.match(pourquoi(bilan({ lit: 18 })), /Rapproche/);
});

test('la prochaine récompense : étoile suivante, île ouverte, île du lendemain', () => {
  assert.equal(eloge(fin()).recompense, 'Encore 1 habitant pour la deuxième étoile.');
  assert.equal(eloge(fin({ sum: bilan({ stars: 2, next: 9 }) })).recompense, 'Encore 9 habitants pour la troisième étoile.');
  assert.equal(eloge(fin({ sum: bilan({ stars: 3, next: null }) })).recompense, 'Les trois étoiles !');
  assert.equal(eloge(fin({ mode: 'jour', serie: 1 })).recompense, 'Encore 1 habitant pour la deuxième étoile. Demain, une nouvelle île.');
  assert.equal(eloge(fin({ mode: 'jour', serie: 4, sum: bilan({ stars: 3, next: null }) })).recompense, 'Les trois étoiles ! Demain, une nouvelle île : 5 jours d\'affilée si tu reviens.');
  assert.equal(eloge(fin({ mode: 'archipel', ouvertes: ['Le Lagon'] })).recompense, 'Nouvelle île ouverte : Le Lagon. Encore 1 habitant pour la deuxième étoile.');
  assert.equal(eloge(fin({ mode: 'archipel', sum: bilan({ stars: 3, next: null }), fermee: { nom: 'Les Jumelles', manque: 2 } })).recompense, 'Les trois étoiles ! Encore 2 ★ pour ouvrir Les Jumelles.');
});

test('la file de l\'écran de fin : 300 ms entre deux éléments, délai nul en mouvements réduits, la récompense en dernier', () => {
  assert.equal(PAS_FILE, 0.3);
  const css = readFileSync(new URL('../../style.css', import.meta.url), 'utf8');
  assert.match(css, /#end \.file\{[^}]*animation-delay:calc\(var\(--i,0\)\*var\(--pas,\.3s\)\)/);
  assert.match(css, /prefers-reduced-motion:reduce\)\{[^@]*#end \.file\{[^}]*animation-delay:0s/);
  const js = readFileSync(new URL('../../src/endscreen.js', import.meta.url), 'utf8');
  const file = /const FILE = (\[\[.*\]\]);/.exec(js);
  assert.ok(file, 'ordre de la file déclaré dans endscreen.js');
  const ordre = JSON.parse(file[1].replace(/'/g, '"'));
  assert.deepEqual(ordre.at(-1), ['endNext'], 'la prochaine récompense ferme la file');
  const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
  for (const id of ordre.flat()) assert.ok(html.includes(`id="${id}"`), id);
});
