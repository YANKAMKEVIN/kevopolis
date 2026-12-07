// Manette, touches maintenues et petits téléphones, dans un vrai navigateur (Chromium) :
// - une partie entière à la manette seule (fausse manette « standard » branchée sur navigator.getGamepads) :
//   accueil, archipel et retour, tutoriel, cartes (LB/RB), curseur (croix), construire (A), nouvelle main (X),
//   annuler (Y), règles (Start), écran de fin parcouru à la croix ;
// - une touche maintenue (répétition du clavier) n'agit qu'une fois : R, Z, Ctrl+Z ;
// - sur les téléphones étroits, aucun bouton de la partie n'est recouvert et « Annuler » répond au doigt.
// Lancer : npm run manette
import { chromium, devices } from 'playwright';
import { mkdirSync } from 'node:fs';
import { demarrer } from './serveur.mjs';
import { moveCursor } from '../src/cursor.js';

const sleep = ms => new Promise(r => setTimeout(r, ms));
const OUT = process.env.SMOKE_SHOTS || 'test-results';
mkdirSync(OUT, { recursive: true });
const { URL, server } = await demarrer();
const fails = [];
const check = (ok, msg) => { console.log(`${ok ? 'OK   ' : 'ÉCHEC'} ${msg}`); if (!ok) fails.push(msg); };

const B = { A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, START: 9, HAUT: 12, BAS: 13, GAUCHE: 14, DROITE: 15 };
const FL = { ArrowUp: B.HAUT, ArrowDown: B.BAS, ArrowLeft: B.GAUCHE, ArrowRight: B.DROITE };
/** Fausse manette : 17 boutons, 4 axes ; branchée avant le chargement du jeu. */
const fausseManette = () => {
  const pad = { id: 'manette de test', index: 0, connected: true, mapping: 'standard', timestamp: 0,
    buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })), axes: [0, 0, 0, 0] };
  /** @type {any} */ (window).__pad = pad;
  Object.defineProperty(navigator, 'getGamepads', { value: () => [pad, null, null, null] });
  addEventListener('load', () => dispatchEvent(new Event('gamepadconnected')));
};
/** Appui bref sur un bouton (tenu trois images, puis relâché). */
async function appui(page, k, tenu = 70) {
  await page.evaluate(k => { window.__pad.buttons[k].pressed = true; }, k); await sleep(tenu);
  await page.evaluate(k => { window.__pad.buttons[k].pressed = false; }, k); await sleep(70);
}
const etat = page => page.evaluate(() => ({ hour: __kevo.hour, sel: document.querySelector('#hand .card.sel')?.dataset.k, cur: __kevo.cursor,
  focus: document.activeElement?.id || document.activeElement?.className, ov: document.activeElement?.closest('.ov')?.id || null,
  tuto: document.getElementById('tuto').classList.contains('hide') ? null : document.getElementById('tuto').dataset.step }));
/** Plus courte suite de flèches d'une case à l'autre (mêmes déplacements que le jeu). */
function chemin(g, from, to) {
  const prev = new Map([[from, null]]), q = [from];
  while (q.length) { const i = q.shift(); if (i === to) break; for (const k of Object.keys(FL)) { const j = moveCursor(g, i, k); if (!prev.has(j)) { prev.set(j, [i, k]); q.push(j); } } }
  const keys = []; for (let i = to; prev.get(i); i = prev.get(i)[0]) keys.unshift(prev.get(i)[1]);
  return keys;
}

async function manetteSeule(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  await ctx.addInitScript(fausseManette);
  const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(String(e)));
  await page.goto(URL); await sleep(500);
  let e = await etat(page);
  check(e.focus === 'playDaily', `manette : à l'ouverture, le focus est sur « Affranchir l'île du jour » (${e.focus})`);
  await appui(page, B.BAS); await appui(page, B.BAS);
  e = await etat(page);
  check(e.focus === 'playRandom', `manette : la croix passe d'un bouton de l'accueil à l'autre (${e.focus})`);
  const cadre = await page.evaluate(() => { const s = getComputedStyle(document.activeElement); return `${s.outlineStyle} ${s.outlineWidth}`; });
  check(cadre === 'dashed 3px', `manette : le bouton choisi est cerné d'un pointillé « à découper » (${cadre})`);
  await appui(page, B.HAUT); await appui(page, B.A); await sleep(500);
  e = await etat(page);
  check(e.ov === 'archi', `manette : A sur « L'archipel » l'ouvre, le focus entre dans les îles (${e.focus})`);
  await appui(page, B.B); await sleep(300);
  check(await page.locator('#archi').evaluate(x => x.classList.contains('hide')) && (await etat(page)).ov === 'intro', 'manette : B ferme l\'archipel et revient à l\'accueil');
  await appui(page, B.HAUT); await appui(page, B.A); await sleep(400);
  e = await etat(page);
  check(e.hour === 6 && e.tuto === 'main' && await page.locator('#intro').evaluate(x => x.classList.contains('hide')), `manette : île du jour lancée, tutoriel ouvert (${e.tuto})`);
  // tutoriel : RB choisit la carte suivante, la croix montre le curseur, A construit, A passe les bulles « Suivant »
  await appui(page, B.RB); e = await etat(page);
  check(e.sel === '1' && e.tuto === 'poser', `manette : RB choisit la carte suivante, le tutoriel avance (carte ${e.sel}, ${e.tuto})`);
  await appui(page, B.LB); await appui(page, B.LB); e = await etat(page);
  check(e.sel === '2', `manette : LB revient en arrière, en boucle (carte ${e.sel})`);
  await appui(page, B.A); e = await etat(page);
  check(e.cur >= 0 && e.focus === 'c' && e.hour === 6, `manette : un premier A montre le curseur sur l'île sans construire (case ${e.cur})`);
  await appui(page, B.A); e = await etat(page);
  check(e.hour === 7 && e.tuto === 'heure', `manette : A construit sur la case du curseur (${e.hour} h, tutoriel « ${e.tuto} »)`);
  await appui(page, B.A); await appui(page, B.A); e = await etat(page);
  check(e.tuto === null && e.hour === 7, 'manette : A passe les deux bulles « Suivant », le tutoriel se ferme');
  // nouvelle main (X tenu longtemps : une seule), annuler (Y)
  await appui(page, B.X, 1200); e = await etat(page);
  check(e.hour === 8 && await page.locator('#rrInfo').innerText() === '−1 h · 1 restante', `manette : X tenu 1,2 s = une seule nouvelle main (${e.hour} h)`);
  await appui(page, B.Y); e = await etat(page);
  check(e.hour === 7, `manette : Y annule (${e.hour} h)`);
  // Start : les règles s'ouvrent, la partie attend ; Start ou B la reprennent
  await appui(page, B.START); await sleep(200);
  check(await page.locator('#intro:not(.hide)').count() === 1 && await page.locator('#playDaily').innerText() === 'Reprendre' && (await etat(page)).ov === 'intro',
    'manette : Start ouvre les règles, le focus y entre');
  await appui(page, B.START); await sleep(200);
  check(await page.locator('#intro').evaluate(x => x.classList.contains('hide')) && (await etat(page)).hour === 7, 'manette : Start referme les règles et reprend la partie');
  // la partie entière : carte (RB), croix jusqu'à la meilleure case (stick pour la première), A
  let coups = 0;
  for (let guard = 0; guard < 30; guard++) {
    const mv = await page.evaluate(() => {
      const k = __kevo, G = k.G; if (k.hour >= 24) return null; let best = null;
      k.hand.forEach((t, h) => { if (!t) return; G.cells.forEach((c, i) => { if (!c.land || c.type) return; c.type = t; const s = k.fullScore(G); c.type = null; if (!best || s > best.s) best = { s, h, i }; }); });
      return best && { ...best, g: { cells: G.cells.map(c => ({ land: c.land, type: c.type })) }, cur: k.cursor, hour: k.hour };
    });
    if (!mv) break;
    for (let n = 0; n < 3 && (await etat(page)).sel !== String(mv.h); n++) await appui(page, B.RB);
    let cur = (await etat(page)).cur;
    if (cur < 0) { await appui(page, B.A); cur = (await etat(page)).cur; }
    for (const key of chemin(mv.g, cur, mv.i)) {
      // une fois sur deux au stick plutôt qu'à la croix
      if (guard % 2) { const ax = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[key];
        await page.evaluate(a => { window.__pad.axes[0] = a[0]; window.__pad.axes[1] = a[1]; }, ax); await sleep(70);
        await page.evaluate(() => { window.__pad.axes[0] = 0; window.__pad.axes[1] = 0; }); await sleep(70);
      } else await appui(page, FL[key]);
    }
    await appui(page, B.A);
    if ((await etat(page)).hour === mv.hour) break;
    coups++;
  }
  check(coups === 17, `manette : la partie jusqu'à minuit, ${coups} bâtiments posés à la croix, au stick et à A (17 attendus)`);
  await page.waitForSelector('#end:not(.hide)', { timeout: 6000 }).catch(() => {});
  await sleep(300);
  e = await etat(page);
  check(e.ov === 'end' && e.focus === 'again', `manette : écran de fin, le focus est sur « Rejouer cette île » (${e.focus})`);
  await appui(page, B.BAS); e = await etat(page);
  check(e.ov === 'end' && e.focus === 'newIsland', `manette : la croix passe au bouton suivant, les boutons cachés sont sautés (${e.focus})`);
  await page.screenshot({ path: `${OUT}/manette-fin.png` });
  await appui(page, B.HAUT); await appui(page, B.A); await sleep(300);
  e = await etat(page);
  check(e.hour === 6 && await page.locator('#end').evaluate(x => x.classList.contains('hide')), 'manette : A sur « Rejouer » relance l\'île');
  // la souris reprend la main : plus de cadre forcé
  await page.mouse.click(5, 400);
  check(!(await page.evaluate(() => document.documentElement.classList.contains('manette'))), 'manette : un clic de souris retire le mode manette');
  check(errs.length === 0, `manette : aucune erreur${errs.length ? ' : ' + errs[0] : ''}`);
  await ctx.close();
}

/** Une touche maintenue se répète (~30 fois par seconde) : R, Z et Ctrl+Z n'agissent qu'une fois par appui. */
async function touchesMaintenues(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  await ctx.addInitScript(() => localStorage.setItem('kevopolis.sauvegarde', JSON.stringify({ version: 3, best: {}, days: {}, muted: true, tuto: true, games: 1 })));
  const page = await ctx.newPage(); await page.goto(URL); await page.click('#playDaily');
  const tenir = async k => { await page.keyboard.down(k); for (let n = 0; n < 8; n++) await page.keyboard.down(k); await page.keyboard.up(k); };
  await tenir('r');
  check(await page.evaluate(() => __kevo.hour) === 7 && await page.locator('#rrInfo').innerText() === '−1 h · 1 restante', 'clavier : R maintenu = une seule nouvelle main (avant : les deux partaient)');
  for (let n = 0; n < 4; n++) await page.evaluate(() => { const k = __kevo; k.place(k.G.cells.findIndex(c => c.land && !c.type)); });
  await tenir('z');
  check(await page.evaluate(() => __kevo.hour) === 10, 'clavier : Z maintenu = un seul coup annulé (avant : toute la partie)');
  await page.keyboard.down('Control'); await tenir('z'); await page.keyboard.up('Control');
  check(await page.evaluate(() => __kevo.hour) === 9, 'clavier : Ctrl+Z maintenu = un seul coup annulé');
  await page.keyboard.press('ArrowRight'); const c0 = await page.evaluate(() => __kevo.cursor);
  await page.keyboard.down('ArrowDown'); await page.keyboard.down('ArrowDown'); await page.keyboard.up('ArrowDown');
  check(await page.evaluate(() => __kevo.cursor) !== c0, 'clavier : une flèche maintenue, elle, continue de déplacer le curseur');
  await ctx.close();
}

/** Téléphones étroits : chaque bouton de la partie est le premier sous le doigt en son centre et sur ses bords. */
async function petitsTelephones(browser) {
  for (const [w, h] of [[320, 568], [360, 640], [412, 915], [568, 320], [667, 375]]) {
    const ctx = await browser.newContext({ ...devices['iPhone SE'], viewport: { width: w, height: h } });
    await ctx.addInitScript(() => localStorage.setItem('kevopolis.sauvegarde', JSON.stringify({ version: 3, best: {}, days: {}, muted: true, tuto: true, games: 1 })));
    const page = await ctx.newPage(); await page.goto(URL); await page.tap('#playDaily');
    for (let n = 0; n < 3; n++) await page.evaluate(() => { const k = __kevo; k.place(k.G.cells.findIndex(c => c.land && !c.type)); });
    await sleep(300);
    const caches = await page.evaluate(() => [...document.querySelectorAll('.hud button, #hand button')].filter(b => b.getBoundingClientRect().width > 0).flatMap(b => {
      const r = b.getBoundingClientRect();
      return [[r.left + r.width / 2, r.top + r.height / 2], [r.left + 4, r.top + r.height / 2], [r.right - 4, r.top + r.height / 2]]
        .filter(([x, y]) => !b.contains(document.elementFromPoint(x, y))).slice(0, 1).map(() => b.id || b.className);
    }));
    const u = await page.locator('#undo').boundingBox(); await page.touchscreen.tap(u.x + u.width / 2, u.y + u.height / 2); await sleep(150);
    const heure = await page.evaluate(() => __kevo.hour);
    check(caches.length === 0 && heure === 8, `${w}×${h} au doigt : aucun bouton recouvert${caches.length ? ' (' + caches.join(', ') + ')' : ''}, « Annuler » répond (${heure} h)`);
    if (w === 320) await page.screenshot({ path: `${OUT}/manette-320.png` });
    await ctx.close();
  }
}

const browser = await chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});
try {
  await manetteSeule(browser);
  await touchesMaintenues(browser);
  await petitsTelephones(browser);
} finally { await browser.close(); server.kill(); }
console.log(fails.length ? `\n${fails.length} échec(s).` : '\nManette, touches maintenues et petits téléphones : réussi.');
process.exit(fails.length ? 1 : 0);
