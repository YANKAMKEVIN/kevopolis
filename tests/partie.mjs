// Partie complète dans un vrai navigateur (Chromium), jouée en vrais clics comme un joueur :
// accueil -> île du jour -> 18 bâtiments posés (choix de la carte puis clic sur la case), une nouvelle main,
// un coup annulé -> minuit -> écran de fin (bilan, vœux, semaine) -> record sauvegardé -> rechargement -> record retrouvé ->
// son coupé retenu -> archipel (12 îles, une partie, île suivante) -> onglet caché (boucle arrêtée) ->
// ancien format repris -> sauvegarde abîmée mise de côté ; tutoriel ouvert à la première partie, image du score téléchargée.
// Puis le tutoriel au clavier seul, et sur iPhone SE : tutoriel passé au doigt, archipel, partie au doigt, partage natif de l'image.
// Lancer : npm run partie
import { chromium, devices } from 'playwright';
import { demarrer } from './serveur.mjs';
import { mkdirSync, readFileSync } from 'node:fs';
import { moveCursor } from '../src/cursor.js';

const sleep = ms => new Promise(r => setTimeout(r, ms));
const OUT = process.env.SMOKE_SHOTS || 'test-results';
const KEY = 'kevopolis.sauvegarde';
mkdirSync(OUT, { recursive: true });
// serveur lancé par le test, page vérifiée (tests/serveur.mjs)
const { PORT, URL, server } = await demarrer();
const fails = [];
const check = (ok, msg) => { console.log(`${ok ? 'OK   ' : 'ÉCHEC'} ${msg}`); if (!ok) fails.push(msg); };

/** Joue jusqu'à minuit : à chaque heure, la meilleure carte et la meilleure case, en vrais clics ou touchers. */
async function play(page, touch) {
  let coups = 0, ratés = 0;
  for (let guard = 0; guard < 40; guard++) {
    const mv = await page.evaluate(() => {
      const k = __kevo, G = k.G; if (!G || k.hour >= 24) return null; let best = null;
      k.hand.forEach((t, h) => { if (!t) return; G.cells.forEach((c, i) => { if (!c.land || c.type) return; c.type = t; const s = k.fullScore(G); c.type = null; if (!best || s > best.s) best = { s, h, i }; }); });
      if (!best) return null; const N = Math.sqrt(G.cells.length), x = best.i % N, y = (best.i / N) | 0;
      const { OX, OY, TW, TH } = k.geo; return { ...best, mx: OX + (x - y) * TW / 2, my: OY + (x + y + 1) * TH / 2, hour: k.hour };
    });
    if (!mv) break;
    const card = page.locator(`#hand > *:nth-child(${mv.h + 1})`);
    if (touch) await card.tap(); else await card.click();
    if (touch) { await page.touchscreen.tap(mv.mx, mv.my); await sleep(150); await page.touchscreen.tap(mv.mx, mv.my); } else await page.mouse.click(mv.mx, mv.my);
    await sleep(120);
    if (await page.evaluate(() => __kevo.hour) === mv.hour) { ratés++; break; }
    coups++;
  }
  return { coups, ratés };
}

/** Boutons visibles de moins de 44 × 44 px (cible trop petite pour le doigt). */
const petites = page => page.evaluate(() => [...document.querySelectorAll('button')]
  .filter(b => b.offsetParent && !b.closest('.hide') && getComputedStyle(b).visibility !== 'hidden')
  .map(b => { const r = b.getBoundingClientRect(); return `${b.id || b.className} ${Math.round(r.width)}×${Math.round(r.height)}`; })
  .filter(t => { const [w, h] = t.split(' ').pop().split('×').map(Number); return w < 44 || h < 44; }));

/** Taille d'un PNG lue dans son en-tête IHDR. @param {Buffer} b */
const pngSize = b => b.length > 24 && b.readUInt32BE(0) === 0x89504e47 ? [b.readUInt32BE(16), b.readUInt32BE(20)] : null;

/** Écran de fin sur ordinateur : « Partager l'image » télécharge la carte PNG 1080×1350 (pas de Web Share). */
async function partageTelechargement(page) {
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 8000 }), page.click('#shareImg')]);
  const path = `${OUT}/partage.png`; await dl.saveAs(path);
  const buf = readFileSync(path), sz = pngSize(buf);
  check(/^kevopolis-ile-du-.+-\d+\.png$/.test(dl.suggestedFilename()) && sz?.[0] === 1080 && sz?.[1] === 1350 && buf.length > 50000,
    `partage : image PNG 1080×1350 téléchargée (${dl.suggestedFilename()}, ${(buf.length / 1024).toFixed(0)} Ko)`);
  await page.waitForFunction(() => document.getElementById('toast').textContent === 'Image enregistrée', null, { timeout: 3000 }).then(() => check(true, 'partage : message « Image enregistrée »'), () => check(false, 'partage : message « Image enregistrée »'));
  // la ville est bien sur la carte : la zone centrale n'est pas d'une seule couleur
  const varie = await page.evaluate(async src => {
    const im = new Image(); im.src = src; await im.decode();
    const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const x = c.getContext('2d'); x.drawImage(im, 0, 0);
    const d = x.getImageData(140, 380, 800, 560).data, seen = new Set();
    for (let i = 0; i < d.length; i += 4 * 97) seen.add((d[i] >> 4) + ',' + (d[i + 1] >> 4) + ',' + (d[i + 2] >> 4));
    return seen.size;
  }, 'data:image/png;base64,' + buf.toString('base64'));
  check(varie > 40, `partage : la ville la nuit est dessinée sur la carte (${varie} teintes)`);
}

/** Tutoriel joué au clavier seul, puis « Revoir le tutoriel » et Échap. */
async function tutorielClavier(browser) {
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage();
  const errs = []; page.on('pageerror', e => errs.push(String(e)));
  await page.goto(URL);
  await page.focus('#playDaily'); await page.keyboard.press('Enter'); await sleep(300);
  const step = () => page.getAttribute('#tuto', 'data-step');
  check(await page.locator('#tuto').isVisible() && await page.locator('#tutoCount').innerText() === '1 / 4' && await page.evaluate(() => document.activeElement?.id) === 'tutoNext',
    'tutoriel (clavier) : ouvert à l\'étape 1, focus sur « Suivant »');
  check(await page.locator('#hand.tuto-cible').count() === 1, 'tutoriel : la main de cartes est mise en avant');
  check(await page.getAttribute('#tuto', 'role') === 'dialog' && await page.getAttribute('#tutoTxt', 'aria-live') === 'polite', 'tutoriel : annoncé aux lecteurs d\'écran (dialogue, texte en direct)');
  await page.keyboard.press('2');
  check(await step() === 'poser' && await page.evaluate(() => __kevo.hand[1] !== null), 'tutoriel : la touche 2 choisit une carte et passe à « Construire »');
  // pose au clavier : une flèche amène le curseur sur l'île, Entrée construit
  await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowLeft');
  // l'île du jour change chaque jour : si la case sous le curseur est prise (bois, eau…), on avance jusqu'à une case libre
  const libre = async () => / : case libre, /.test(await page.locator('#annonce').innerText());
  for (let k = 0; k < 49 && !(await libre()); k++) await page.keyboard.press(k % 7 === 6 ? 'ArrowDown' : 'ArrowRight');
  check(await page.evaluate(() => document.activeElement?.id) === 'c' && /^[A-G][1-7] : case libre, .+ Entrée pour construire\.$/.test(await page.locator('#annonce').innerText()),
    `tutoriel : les flèches donnent le focus au plateau et annoncent la case (« ${await page.locator('#annonce').innerText()} »)`);
  await page.keyboard.press('Enter'); await sleep(200);
  check(await step() === 'heure' && await page.evaluate(() => __kevo.hour) === 7 && await page.locator('.clock.tuto-cible').count() === 1, 'tutoriel : poser un bâtiment passe à « Une heure passe », l\'horloge est montrée');
  await page.focus('#tutoNext'); await page.keyboard.press('Enter');
  check(await step() === 'voeux' && await page.locator('#tutoNext').innerText() === 'C\'est parti' && await page.locator('#goals.tuto-cible').count() === 1, 'tutoriel : Entrée passe aux vœux, bouton « C\'est parti »');
  await page.keyboard.press('Enter');
  check(!(await page.locator('#tuto').isVisible()) && await page.locator('.tuto-cible').count() === 0, 'tutoriel : fini, bulle fermée');
  check((await page.evaluate(k => JSON.parse(localStorage.getItem(k)).tuto, KEY)) === true, 'tutoriel : retenu dans la sauvegarde');
  await page.reload(); await page.click('#playDaily'); await sleep(300);
  check(!(await page.locator('#tuto').isVisible()), 'tutoriel : ne revient pas à la partie suivante');
  await page.click('#help');
  check(await page.locator('#tutoAgain').isVisible(), 'accueil : bouton « Revoir le tutoriel »');
  await page.click('#tutoAgain'); await sleep(300);
  check(await page.locator('#tuto').isVisible() && await step() === 'main' && await page.locator('#intro').evaluate(e => e.classList.contains('hide')), 'revoir le tutoriel : relancé sur la partie en cours');
  await page.keyboard.press('Escape');
  check(!(await page.locator('#tuto').isVisible()), 'tutoriel : Échap le passe');
  check(errs.length === 0, 'tutoriel : aucune erreur');
  await page.context().close();
}

/** Plus courte suite de flèches d'une case à l'autre (mêmes déplacements que le jeu). */
function arrows(g, from, to) {
  const prev = new Map([[from, null]]), q = [from];
  while (q.length) {
    const i = q.shift(); if (i === to) break;
    for (const k of ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']) { const j = moveCursor(g, i, k); if (!prev.has(j)) { prev.set(j, [i, k]); q.push(j); } }
  }
  const keys = []; for (let i = to; prev.get(i); i = prev.get(i)[0]) keys.unshift(prev.get(i)[1]);
  return keys;
}
/** Où est le focus : id, ou « panneau caché » s'il est dans un panneau invisible. */
// (le focus qui sort vers la barre du navigateur, sur BODY, compte comme resté : c'est le cycle normal de Tab)
const focusInfo = page => page.evaluate(() => { const a = document.activeElement; const ov = a?.closest('.ov'); return { id: a?.id || a?.tagName, ov: a === document.body ? 'navigateur' : ov?.id || null, hidden: !!ov?.classList.contains('hide') }; });
/** Les panneaux traversés par n appuis sur Tab (sans compter la sortie vers le navigateur). */
async function tabs(page, n) { const seen = new Set(); for (let k = 0; k < n; k++) { await page.keyboard.press('Tab'); const f = await focusInfo(page); if (f.ov !== 'navigateur') seen.add(f.ov); } return seen; }

/** Une partie entière au clavier seul, sans souris : focus, panneaux, curseur, Échap, écran de fin. */
async function clavierSeul(browser) {
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage();
  const errs = []; page.on('pageerror', e => errs.push(String(e)));
  await page.addInitScript(k => localStorage.setItem(k, JSON.stringify({ version: 3, best: {}, days: {}, muted: true, tuto: true })), KEY);
  await page.goto(URL);
  check((await focusInfo(page)).id === 'playDaily', 'clavier : à l\'ouverture, le focus est sur « Affranchir l\'île du jour »');
  let seen = await tabs(page, 12);
  check(seen.size === 1 && seen.has('intro'), `clavier : Tab reste dans l'accueil (${[...seen].join(', ')})`);
  await page.keyboard.press('Shift+Tab'); await page.focus('#playArchipel'); await page.keyboard.press('Enter'); await sleep(200);
  check((await focusInfo(page)).ov === 'archi', 'clavier : l\'archipel ouvert, le focus entre dans les îles');
  await page.keyboard.press('Escape'); await sleep(200);
  check(await page.locator('#archi').evaluate(e => e.classList.contains('hide')) && (await focusInfo(page)).ov === 'intro', 'clavier : Échap ferme l\'archipel et revient à l\'accueil');
  await page.focus('#playDaily'); await page.keyboard.press('Enter'); await sleep(200);
  seen = new Set(); let inHidden = 0;
  for (let k = 0; k < 16; k++) { await page.keyboard.press('Tab'); const f = await focusInfo(page); if (f.ov && f.ov !== 'navigateur') inHidden++; seen.add(f.id); }
  check(inHidden === 0 && seen.has('c') && seen.has('reroll'), `clavier : en partie, Tab ne passe plus par les boutons des panneaux cachés (${inHidden}) et atteint le plateau`);
  // les règles rouvertes pendant la partie : le jeu derrière ne prend plus le focus, Échap reprend
  await page.focus('#help'); await page.keyboard.press('Enter'); await sleep(200);
  seen = await tabs(page, 10);
  check(seen.size === 1 && seen.has('intro') && await page.locator('#playDaily').innerText() === 'Reprendre', 'clavier : règles ouvertes en partie, Tab reste dans le panneau');
  await page.keyboard.press('Escape'); await sleep(200);
  check(await page.locator('#intro').evaluate(e => e.classList.contains('hide')) && await page.evaluate(() => __kevo.hour) === 6, 'clavier : Échap referme les règles et reprend la partie');
  // clic droit sur une case libre : rien n'est construit
  const free = await page.evaluate(() => { const k = __kevo, G = k.G, N = 7; const i = G.cells.findIndex(c => c.land && !c.type); const x = i % N, y = (i / N) | 0; const { OX, OY, TW, TH } = k.geo; return { mx: OX + (x - y) * TW / 2, my: OY + (x + y + 1) * TH / 2 }; });
  await page.mouse.click(free.mx, free.my, { button: 'right' });
  check(await page.evaluate(() => __kevo.hour) === 6, 'clic droit sur l\'île : aucun bâtiment posé');
  // Tab jusqu'au plateau : le curseur apparaît aussitôt, sur une case annoncée
  await page.focus('#snd'); await page.keyboard.press('Shift+Tab');
  const surPlateau = await page.evaluate(() => ({ id: document.activeElement?.id, cur: __kevo.cursor }));
  check(surPlateau.id === 'c' && surPlateau.cur >= 0 && /^[A-G][1-7] : /.test(await page.locator('#annonce').innerText()),
    `clavier : Maj+Tab amène sur le plateau, le curseur apparaît et la case est annoncée (${JSON.stringify(surPlateau)})`);
  check(await page.getAttribute('#hand .card.sel', 'aria-pressed') === 'true' && await page.locator('#hand .card[aria-pressed=false]').count() === 2 && await page.getAttribute('#toast', 'role') === 'status',
    'lecteurs d\'écran : carte choisie signalée (aria-pressed), messages annoncés (role=status)');
  // la partie entière : touche de la carte, flèches jusqu'à la meilleure case, Entrée
  let coups = 0, ratés = 0, annonces = 0;
  for (let guard = 0; guard < 30; guard++) {
    const mv = await page.evaluate(() => {
      const k = __kevo, G = k.G; if (k.hour >= 24) return null; let best = null;
      k.hand.forEach((t, h) => { if (!t) return; G.cells.forEach((c, i) => { if (!c.land || c.type) return; c.type = t; const s = k.fullScore(G); c.type = null; if (!best || s > best.s) best = { s, h, i }; }); });
      return best && { ...best, g: { cells: G.cells.map(c => ({ land: c.land, type: c.type })) }, cur: k.cursor, hour: k.hour };
    });
    if (!mv) break;
    await page.keyboard.press(String(mv.h + 1));
    for (const key of arrows(mv.g, mv.cur, mv.i)) await page.keyboard.press(key);
    if (/^[A-G][1-7] : case libre, /.test(await page.locator('#annonce').innerText())) annonces++;
    await page.keyboard.press('Enter'); await sleep(60);
    if (await page.evaluate(() => __kevo.hour) === mv.hour) { ratés++; break; }
    coups++;
  }
  check(coups === 18 && ratés === 0 && annonces === 18, `clavier : 18 bâtiments posés aux flèches et à Entrée, chaque case annoncée (${coups}, ${annonces} annonces)`);
  await page.waitForSelector('#end:not(.hide)', { timeout: 6000 });
  await sleep(200);
  const f = await focusInfo(page);
  check(f.ov === 'end' && f.id === 'again', `clavier : écran de fin, le focus est sur « Rejouer cette île » (${f.id})`);
  seen = await tabs(page, 10);
  check(seen.size === 1 && seen.has('end'), 'clavier : Tab reste dans l\'écran de fin');
  await page.focus('#again'); await page.keyboard.press('Enter'); await sleep(200);
  check(await page.evaluate(() => __kevo.hour) === 6 && await page.locator('#end').evaluate(e => e.classList.contains('hide')), 'clavier : Entrée sur « Rejouer » relance l\'île');
  // mouvements réduits : un bâtiment posé est entier tout de suite (pas de rebond), la mer ne bouge plus
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const calme = await page.evaluate(async () => {
    const { draw, fx } = await import('/src/render/frame.js'); const k = __kevo, c = document.getElementById('c');
    const i = k.G.cells.findIndex(x => x.land && !x.type); k.place(i); fx.length = 0; // (le chiffre gagné s'efface, c'est voulu)
    const t = performance.now(); draw(t); const a = c.getContext('2d').getImageData(0, 0, c.width, c.height).data.slice();
    draw(t + 900); const b = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let n = 0; for (let j = 0; j < a.length; j += 4) if (Math.abs(a[j] - b[j]) + Math.abs(a[j + 1] - b[j + 1]) + Math.abs(a[j + 2] - b[j + 2]) > 30) n++;
    k.G.cells[i].type = null; return n / (a.length / 4);
  });
  check(calme < .002, `mouvements réduits : rien ne bouge entre deux images à 0,9 s d'écart (${(calme * 100).toFixed(2)} % des pixels)`);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  check(errs.length === 0, 'clavier : aucune erreur');
  await page.context().close();
}

const browser = await chromium.launch();
try {
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  const save = () => page.evaluate(k => JSON.parse(localStorage.getItem(k) || 'null'), KEY);
  const ailleurs = []; page.on('request', r => { if (!r.url().startsWith(`http://127.0.0.1:${PORT}/`) && !/^(data|blob):/.test(r.url())) ailleurs.push(r.url()); });

  await page.goto(URL);
  if (await page.title() !== 'Kevopolis') throw new Error(`la page servie n'est pas Kevopolis (« ${await page.title()} »)`);
  check(/^v\d+\.\d+\.\d+$/.test(await page.locator('#ver').innerText()), 'numéro de version sur l\'accueil');
  await page.waitForFunction(() => __kevo.art !== undefined, null, { timeout: 10000 });
  check(await page.evaluate(async () => { await document.fonts.ready; return document.fonts.check('700 16px Outfit') && [...document.fonts].some(f => f.family === 'Outfit' && f.status === 'loaded'); }),
    'police Outfit embarquée et chargée');
  check(await page.evaluate(() => __kevo.art) === 9, 'les 9 visuels peints sont chargés (titre, 6 cartes, fond et motifs de l\'archipel)');
  check((await page.locator('#intro').evaluate(e => getComputedStyle(e).backgroundImage)).includes('titre.webp'), 'tableau peint sous l\'accueil');
  await page.click('#playDaily');
  const seed = await page.evaluate(() => __kevo.G.seedStr);
  check(await page.locator('#tuto').isVisible() && await page.getAttribute('#tuto', 'data-step') === 'main', 'première partie : le tutoriel s\'ouvre (on le laisse ouvert et on joue)');
  check(/^jour-\d{4}-\d{2}-\d{2}$/.test(seed), `île du jour (${seed})`);

  // une nouvelle main, puis un coup annulé
  await page.click('#reroll');
  check(await page.evaluate(() => __kevo.hour) === 7, 'nouvelle main : une heure passe');
  await page.click('#undo');
  check(await page.evaluate(() => __kevo.hour) === 6, 'annuler : retour à 6 h');

  const r = await play(page, false);
  check(r.ratés === 0 && r.coups === 18, `18 bâtiments posés en vrais clics (${r.coups}, ${r.ratés} raté)`);
  await page.screenshot({ path: `${OUT}/partie-1-minuit.png` });
  await page.waitForSelector('#end:not(.hide)', { timeout: 6000 });
  const score = +(await page.locator('#endScore').innerText());
  check(score >= 40, `écran de fin : ${score} habitants, au moins une étoile`);
  await page.screenshot({ path: `${OUT}/partie-2-fin.png` });
  check(await page.locator('#endBreak li').count() >= 3, `écran de fin : bilan par bâtiment (${await page.locator('#endBreak li').count()} lignes)`);
  check(await page.locator('#endWishes li').count() === 3, 'écran de fin : les trois vœux');
  check(await page.locator('#endWeek span').count() === 7 && await page.locator('#endWeek').isVisible(), 'écran de fin : la semaine de l\'île du jour');
  check(/\d+ habitant|trois étoiles/i.test(await page.locator('#endNext').innerText()), 'écran de fin : ce qui manque pour l\'étoile suivante');
  let d = await save();
  check(d?.version === 4 && d.best?.[seed] === score && d.days?.[seed.slice(5)] === score, 'record de l\'île et jour joué sauvegardés, version 4');
  check(d?.tuto === true && !(await page.locator('#tuto').isVisible()), 'partie finie le tutoriel ouvert : il se ferme et est retenu comme vu');
  await partageTelechargement(page);

  await page.click('#again');
  await page.click('#snd');
  check((await save())?.muted === true, 'son coupé sauvegardé');
  await page.reload();
  // (1.8 : le son coupé se lit à la note barrée et à aria-pressed, plus à une simple baisse d'opacité)
  check(await page.evaluate(() => { const b = document.getElementById('snd'); return b.classList.contains('coupe') && b.getAttribute('aria-pressed') === 'false' && getComputedStyle(b, '::after').content !== 'none'; }), 'après rechargement : son toujours coupé (note barrée)');
  await page.click('#playDaily');
  await play(page, false);
  await page.waitForSelector('#end:not(.hide)', { timeout: 6000 });
  check((await page.locator('#endBest').innerText()).includes(String(score)), `après rechargement : record de l'île retrouvé (« ${await page.locator('#endBest').innerText()} »)`);

  // l'archipel : douze îles, deux ouvertes ; une partie en vrais clics sur la première
  await page.reload();
  await page.click('#playArchipel');
  check(await page.locator('#isles .isle').count() === 12, 'archipel : douze îles');
  check(await page.locator('#isles .isle:not(:disabled)').count() === 2, 'archipel : deux îles ouvertes au départ');
  await page.screenshot({ path: `${OUT}/partie-4-archipel.png` });
  check((await page.locator('#archi').evaluate(e => getComputedStyle(e).backgroundImage)).includes('archipel.webp'), 'archipel : fond peint à l\'heure bleue');
  const eau = await page.locator('.isle[data-id=aube] canvas').evaluate(c => {
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 100 && d[i + 2] > d[i] + 30 && d[i + 1] > d[i] + 30) n++;
    return n / (d.length / 4);
  });
  check(eau > .02, `archipel : miniature posée sur un lagon peint (${(eau * 100).toFixed(0)} % de mer)`);
  await page.click('.isle[data-id=aube]');
  check(await page.evaluate(() => __kevo.spec.level) === 'aube' && await page.locator('#islandName').innerText() === 'Île de l\'Aube', 'archipel : Île de l\'Aube lancée');
  const ra = await play(page, false);
  await page.waitForSelector('#end:not(.hide)', { timeout: 6000 });
  const sa = +(await page.locator('#endScore').innerText());
  check(ra.coups === 18 && (await save())?.best?.['archipel-aube'] === sa, `archipel : partie complète, record ${sa} sauvegardé`);
  check(await page.locator('#next').isVisible() && (await page.locator('#next').innerText()).includes('Le Lagon'), 'archipel : bouton « Île suivante » vers Le Lagon');
  check(!(await page.locator('#endWeek').isVisible()), 'archipel : pas de semaine de l\'île du jour');
  await page.screenshot({ path: `${OUT}/partie-5-archipel-fin.png` });
  await page.click('#next');
  check(await page.evaluate(() => __kevo.spec.level) === 'lagon' && await page.locator('#end').evaluate(e => e.classList.contains('hide')), 'île suivante lancée');
  // onglet caché : la boucle d'affichage s'arrête, puis repart
  check(await page.evaluate(() => __kevo.running), 'boucle d\'affichage en marche');
  const setHidden = h => page.evaluate(h => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => h }); document.dispatchEvent(new Event('visibilitychange')); }, h);
  const sonAvant = await page.evaluate(() => __kevo.audio);
  await setHidden(true); await sleep(300);
  check(!(await page.evaluate(() => __kevo.running)), 'onglet caché : boucle d\'affichage arrêtée');
  const sonCache = await page.evaluate(() => __kevo.audio);
  check(sonAvant === 'running' && sonCache === 'suspended', `onglet caché : son mis en veille (${sonAvant} → ${sonCache})`);
  await setHidden(false); await sleep(300);
  check(await page.evaluate(() => __kevo.running), 'onglet revenu : boucle relancée');
  await page.click('#hand .card:not(.empty)'); await sleep(200);
  check(await page.evaluate(() => __kevo.audio) === 'running', 'onglet revenu : le son repart au premier geste');

  await page.evaluate(s => { localStorage.clear(); localStorage.setItem('kevo-best-' + s, '99'); localStorage.setItem('kevo-mute', '0'); }, seed);
  await page.reload();
  check((await save())?.best?.[seed] === 99, 'ancien record (format d\'avant) repris');
  check(await page.evaluate(() => localStorage.getItem('kevo-mute') === null), 'anciennes clés nettoyées');

  await page.evaluate(k => localStorage.setItem(k, '{abîmée'), KEY);
  await page.reload();
  await page.click('#playDaily');
  check(await page.evaluate(k => localStorage.getItem(k + '.abimee'), KEY) === '{abîmée', 'sauvegarde abîmée mise de côté, le jeu démarre');
  check(ailleurs.length === 0, `aucune requête vers un autre site (police, images : tout est servi par le jeu)${ailleurs.length ? ' : ' + ailleurs.slice(0, 2).join(' ') : ''}`);
  check(errors.length === 0, `aucune erreur console${errors.length ? ' : ' + errors.slice(0, 3).join(' | ') : ''}`);
  await page.close();

  await tutorielClavier(browser);
  await clavierSeul(browser);

  const ctx = await browser.newContext({ ...devices['iPhone SE'] });
  // téléphone qui sait partager un fichier (Web Share API) : on retient ce qui est partagé
  await ctx.addInitScript(() => {
    window.__partages = []; window.__essais = 0;
    navigator.canShare = d => !!(d && d.files && d.files.length && d.files.every(f => f.type === 'image/png'));
    navigator.share = async d => {
      window.__essais++;
      if (window.__annuler) throw new DOMException('annulé', 'AbortError');
      const f = d.files[0]; window.__partages.push({ name: f.name, type: f.type, size: f.size, text: d.text, sig: [...new Uint8Array(await f.slice(0, 8).arrayBuffer())] });
    };
  });
  const ph = await ctx.newPage(); const perr = []; ph.on('pageerror', e => perr.push(String(e)));
  await ph.goto(URL);
  let mini = await petites(ph);
  check(mini.length === 0, `iPhone SE : boutons de l'accueil d'au moins 44 × 44 px${mini.length ? ' (' + mini.join(', ') + ')' : ''}`);
  await ph.tap('#playArchipel'); await sleep(700);
  mini = await petites(ph);
  check(mini.length === 0, `iPhone SE : îles de l'archipel d'au moins 44 × 44 px${mini.length ? ' (' + mini.join(', ') + ')' : ''}`);
  const fitsW = await ph.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
  const back = await ph.locator('#archiBack').boundingBox();
  check(fitsW && back && back.y + back.height <= ph.viewportSize().height + 1, 'iPhone SE : archipel sans débordement, « Retour » à l\'écran');
  await ph.screenshot({ path: `${OUT}/partie-6-iphone-archipel.png` });
  await ph.tap('#archiBack'); await sleep(700);
  await ph.tap('#playRandom');
  const tb = await ph.locator('#tuto').boundingBox(), hb = await ph.locator('#hand .card').first().boundingBox();
  check(await ph.locator('#tuto').isVisible() && tb.y >= 0 && tb.x >= 0 && tb.x + tb.width <= 321 && tb.y + tb.height < hb.y,
    'iPhone SE : bulle du tutoriel à l\'écran, au-dessus des cartes');
  mini = await petites(ph);
  check(mini.length === 0, `iPhone SE : en partie (outils, cartes, tutoriel), cibles d'au moins 44 × 44 px${mini.length ? ' (' + mini.join(', ') + ')' : ''}`);
  await ph.tap('#tutoSkip');
  check(!(await ph.locator('#tuto').isVisible()) && (await ph.evaluate(k => JSON.parse(localStorage.getItem(k)).tuto, KEY)) === true, 'iPhone SE : « Passer » au doigt ferme le tutoriel pour de bon');
  const m = await play(ph, true);
  await ph.waitForSelector('#end:not(.hide)', { timeout: 6000 }).catch(() => {});
  await ph.screenshot({ path: `${OUT}/partie-3-iphone-se.png` });
  check(m.coups === 18 && await ph.locator('#end:not(.hide)').count() === 1, `iPhone SE au doigt : partie complète (${m.coups} bâtiments)`);
  mini = await petites(ph);
  check(mini.length === 0, `iPhone SE : écran de fin, boutons d'au moins 44 × 44 px${mini.length ? ' (' + mini.join(', ') + ')' : ''}`);
  // l'image (1080×1350) peut mettre plus d'une seconde à se fabriquer sur une machine chargée : on attend le partage, pas un délai fixe
  await ph.tap('#shareImg');
  await ph.waitForFunction(() => window.__partages.length === 1 && document.getElementById('toast').textContent === 'Image partagée', null, { timeout: 10000 }).catch(() => {});
  const sh = await ph.evaluate(() => window.__partages);
  check(sh.length === 1 && sh[0].type === 'image/png' && sh[0].sig.join() === '137,80,78,71,13,10,26,10' && sh[0].size > 20000 && /^kevopolis-ile-.+-\d+\.png$/.test(sh[0].name) && /habitants/.test(sh[0].text),
    `iPhone SE : « Partager l'image » ouvre le partage du téléphone avec un PNG (${sh[0]?.name}, ${sh[0]?.size} octets)`);
  check((await ph.locator('#toast').innerText()) === 'Image partagée', 'iPhone SE : message « Image partagée »');
  await ph.evaluate(() => { window.__annuler = true; });
  let dlAnnule = false; ph.once('download', () => { dlAnnule = true; });
  await ph.tap('#shareImg');
  await ph.waitForFunction(() => window.__essais === 2, null, { timeout: 10000 }).catch(() => {}); await sleep(500);
  check(!dlAnnule && (await ph.evaluate(() => window.__essais)) === 2 && (await ph.evaluate(() => window.__partages.length)) === 1, 'iPhone SE : partage annulé, rien n\'est téléchargé');
  check(perr.length === 0, 'iPhone SE : aucune erreur');
} finally { await browser.close(); server.kill(); }
console.log(fails.length ? `\n${fails.length} échec(s).` : '\nPartie complète réussie.');
process.exit(fails.length ? 1 : 0);
