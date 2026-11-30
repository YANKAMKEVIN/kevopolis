// Mesure de performance dans un vrai navigateur (Chromium), ville finie la nuit (le cas le plus chargé) :
// - mémoire créée par image (échantillonneur du tas de V8, objets ramassés compris) : garde-fou contre le retour
//   des allocations par image (avant la passe 3 : ~60 Ko le jour, ~72 Ko la nuit ; après : ~16 Ko, surtout les nombres
//   passés au canvas) ;
// - temps de dessin d'une image (draw appelé directement, p95), sur ordinateur et sur téléphone ralenti ×4 ;
// - images par seconde affichées sur téléphone ralenti ×4.
// Lancer : npm run perf
import { chromium, devices } from 'playwright';
import { spawn } from 'node:child_process';
import { createServer, connect } from 'node:net';

const free = p => new Promise(res => { const s = createServer().once('error', () => res(false)).listen(p, '127.0.0.1', () => s.close(() => res(true))); });
let PORT = 0;
for (let k = 0; k < 50 && !PORT; k++) { const p = 5200 + Math.floor(Math.random() * 800); if (await free(p)) PORT = p; }
if (!PORT) throw new Error('aucun port libre entre 5200 et 5999');
const URL = `http://127.0.0.1:${PORT}/index.html`;
const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
for (let i = 0; i < 100; i++) {
  const ok = await new Promise(res => { const c = connect(PORT, '127.0.0.1', () => { c.end(); res(true); }); c.on('error', () => res(false)); });
  if (ok) break; await sleep(100);
}
const fails = [];
const check = (ok, msg) => { console.log(`${ok ? 'OK   ' : 'ÉCHEC'} ${msg}`); if (!ok) fails.push(msg); };

/** Ouvre le jeu, joue une île entière (meilleur coup à chaque heure) et attend la nuit. */
async function villeFinie(ctx) {
  await ctx.addInitScript(() => localStorage.setItem('kevopolis.sauvegarde', JSON.stringify({ version: 3, best: {}, days: {}, muted: true, tuto: true, games: 1 })));
  const page = await ctx.newPage();
  await page.goto(URL);
  if (await page.title() !== 'Kevopolis') throw new Error(`la page servie n'est pas Kevopolis (« ${await page.title()} »)`);
  await page.click('#playDaily');
  await page.evaluate(() => { const k = __kevo; while (k.hour < 24) { let best = null; k.hand.forEach((t, h) => { if (!t) return; k.G.cells.forEach((c, i) => { if (!c.land || c.type) return; c.type = t; const s = k.fullScore(k.G); c.type = null; if (!best || s > best.s) best = { s, h, i }; }); }); if (!best) break; k.sel = best.h; k.place(best.i); } });
  await sleep(3500); // la nuit tombe, les bâtiments ont fini de pousser
  return page;
}
/** Temps de dessin d'une image (ms) : médiane et p95 sur n appels directs. */
const drawTimes = (page, n) => page.evaluate(async n => {
  const { draw } = await import('/src/render/frame.js'); const t = [];
  for (let k = 0; k < n; k++) { const t0 = performance.now(); draw(t0); t.push(performance.now() - t0); }
  t.sort((a, b) => a - b); return { med: t[n >> 1], p95: t[Math.floor(n * .95)] };
}, n);
/** Images affichées pendant ms millisecondes. */
const fps = (page, ms) => page.evaluate(ms => new Promise(r => { let n = 0; const t0 = performance.now(); const s = () => { n++; if (performance.now() - t0 < ms) requestAnimationFrame(s); else r(n * 1000 / (performance.now() - t0)); }; requestAnimationFrame(s); }), ms);

const browser = await chromium.launch();
try {
  // ordinateur : mémoire par image et temps de dessin
  const page = await villeFinie(await browser.newContext({ viewport: { width: 1280, height: 800 } }));
  check(await page.evaluate(() => __kevo.hour) === 24 && await page.evaluate(() => __kevo.running), 'ville finie, la nuit tombée, boucle d\'affichage en marche');
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('HeapProfiler.enable');
  await cdp.send('HeapProfiler.startSampling', { samplingInterval: 1024, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true });
  const t0 = await page.evaluate(() => performance.now());
  const images = await page.evaluate(() => new Promise(r => { let n = 0; const t0 = performance.now(); const s = () => { n++; if (performance.now() - t0 < 3000) requestAnimationFrame(s); else r(n); }; requestAnimationFrame(s); }));
  const { profile } = await cdp.send('HeapProfiler.stopSampling');
  let octets = 0; const walk = n => { if (n.callFrame.url.includes('/src/')) octets += n.selfSize; n.children.forEach(walk); }; walk(profile.head);
  const ko = octets / images / 1024;
  check(images > 60 && ko < 30, `ordinateur : ${ko.toFixed(1)} Ko créés par image par le jeu (seuil 30 ; ${images} images en ${((await page.evaluate(() => performance.now()) - t0) / 1000).toFixed(1)} s)`);
  const d = await drawTimes(page, 300);
  check(d.p95 < 8, `ordinateur : dessin d'une image ${d.med.toFixed(2)} ms (médiane), ${d.p95.toFixed(2)} ms (p95, seuil 8)`);
  await page.context().close();

  // téléphone ralenti ×4 (processeur d'entrée de gamme)
  const ph = await villeFinie(await browser.newContext({ ...devices['Pixel 7'] }));
  const pc = await ph.context().newCDPSession(ph);
  await pc.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const dm = await drawTimes(ph, 120);
  const f = await fps(ph, 3000);
  check(dm.p95 < 40, `téléphone ralenti ×4 : dessin ${dm.med.toFixed(1)} ms (médiane), ${dm.p95.toFixed(1)} ms (p95, seuil 40)`);
  check(f > 15, `téléphone ralenti ×4 : ${f.toFixed(0)} images/s affichées (seuil 15)`);
  await ph.context().close();
} finally { await browser.close(); server.kill(); }
console.log(fails.length ? `\n${fails.length} échec(s).` : '\nMesures de performance réussies.');
process.exit(fails.length ? 1 : 0);
