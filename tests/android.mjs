/**
 * Parcours complet de l'appli Android de Kevopolis sur un vrai Android (émulateur de la CI ou
 * téléphone branché en USB) : installation, démarrage, police embarquée, pont natif, archipel au
 * doigt, île du jour, tutoriel, bâtiments posés au doigt (deux touchers sur la même case), bouton
 * retour (archipel, tutoriel, partie, accueil, fin de partie), arrière-plan, minuit et écran de fin,
 * paysage, cadence d'images, puis sortie de l'appli.
 *
 * Lancer : npm run mobile:test -- [chemin/vers/app.apk]
 * (APK de debug par défaut : il autorise l'inspection de la WebView par adb)
 */
import { back, check, diag, finish, homeAndBack, inForeground, launch, measureFps, MIN_FPS, rotate, screenPoint, sh, shot, sleep, tapOn, until, VERSION } from './android-kit.mjs';

const APK = process.argv[2] || 'android/app/build/outputs/apk/debug/app-debug.apk';

// Prédicats exécutés dans la page : ils ne dépendent que de leur argument.
/** Panneau `id` ouvert au premier plan ('' : aucun panneau, le plateau seul). */
const panneau = (id) => {
  const ouverts = ['intro', 'archi', 'end'].filter((p) => !document.getElementById(p).classList.contains('hide'));
  return (ouverts[ouverts.length - 1] ?? '') === id;
};

/** Toucher, puis attente du résultat ; sur l'émulateur lent un toucher se perd parfois : on réessaie. */
async function toucherVers(page, sel, libelle, fn, arg = null) {
  for (let essai = 1; essai <= 3; essai++) {
    if (await page.evaluate((s) => !!document.querySelector(s), sel)) await tapOn(page, sel);
    if (await page.waitForFunction(fn, arg, { timeout: 8000 }).then(() => true, () => false)) return check(true, libelle);
    console.log(`      essai ${essai} : ${libelle} pas encore là`);
  }
  await diag(libelle);
  return check(false, libelle);
}

/** Bouton retour, puis attente de l'état attendu. */
async function retourVers(page, libelle, fn, arg = null) {
  await back();
  if (await until(page, libelle, fn, 8000, arg)) return check(true, libelle);
  await diag(libelle);
  return check(false, libelle);
}

/** Pose un bâtiment au doigt : premier toucher (aperçu) puis second sur la même case. */
async function poserAuDoigt(page) {
  for (let essai = 1; essai <= 3; essai++) {
    const c = await page.evaluate(() => {
      const k = window.__kevo, { OX, OY, TW, TH } = k.geo, n = Math.round(Math.sqrt(k.G.cells.length));
      // une case libre au milieu de l'île (loin des bords et du HUD)
      const libres = k.G.cells.map((c, i) => (c.land && !c.type ? i : -1)).filter((i) => i >= 0);
      const i = libres[Math.floor(libres.length / 2)];
      const x = i % n, y = Math.floor(i / n);
      return { i, hour: k.hour, x: OX + ((x - y) * TW) / 2, y: OY + ((x + y) * TH) / 2 + TH / 2 };
    });
    const p = await screenPoint(page, c.x, c.y);
    await sh(`input tap ${p.x} ${p.y}`);
    await sleep(500);
    await sh(`input tap ${p.x} ${p.y}`);
    if (await until(page, `bâtiment posé en ${c.i}`, ([i]) => !!window.__kevo.G.cells[i].type, 5000, [c.i])) return c;
    console.log(`      essai ${essai} : rien de posé en ${c.i} (${p.x},${p.y} px)`);
  }
  return null;
}

let error = null;
try {
  const t0 = Date.now();
  const page = await launch(APK);
  await until(page, 'le jeu démarre', () => !!window.__kevo?.G && !document.getElementById('intro').classList.contains('hide'), 120000);
  check(true, `appli ouverte et accueil affiché en ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  // Charge la police depuis les fichiers de l'appli (elle n'est lue qu'à son premier usage).
  await page.evaluate(() => document.fonts.load('600 20px Outfit').then(() => document.fonts.ready)).catch(() => {});
  check(await page.evaluate(() => [...document.fonts].some((f) => f.family.replace(/"/g, '') === 'Outfit' && f.status === 'loaded')), 'police embarquée chargée (hors ligne)');
  await page.evaluate(() => document.fonts.load("400 20px 'DM Serif Display'").then(() => document.fonts.ready)).catch(() => {});
  check(await page.evaluate(() => [...document.fonts].some((f) => f.family.replace(/"/g, '') === 'DM Serif Display' && f.status === 'loaded')), 'police de titre (DM Serif Display) embarquée chargée (hors ligne)');
  check(await page.evaluate(() => window.Capacitor?.isNativePlatform() && document.documentElement.classList.contains('natif')), 'pont natif Capacitor actif');
  check((await sh('logcat -d -s Capacitor/Console:*')).includes(`KEVOPOLIS natif prêt v${VERSION}`), `bouton retour branché (journal : « natif prêt v${VERSION} »)`);
  check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'portrait : aucun débordement horizontal');
  await until(page, 'cartes peintes chargées', () => window.__kevo.art !== undefined, 20000);
  await shot('1-accueil');

  // L'archipel au doigt ; le retour ramène à l'accueil (l'appli ne se ferme pas).
  await toucherVers(page, '#playArchipel', "l'archipel au toucher", panneau, 'archi');
  await shot('2-archipel');
  await retourVers(page, "retour sur l'archipel : accueil", panneau, 'intro');

  // L'île du jour, avec le tutoriel de première partie ; le retour le passe.
  await toucherVers(page, '#playDaily', "île du jour au toucher", panneau, '');
  const tuto = await until(page, 'tutoriel affiché', () => !document.getElementById('tuto').classList.contains('hide'), 5000);
  check(tuto, 'première partie : le tutoriel s\'affiche');
  if (tuto) await retourVers(page, 'retour sur le tutoriel : tutoriel passé, partie en cours', () => document.getElementById('tuto').classList.contains('hide') && !!window.__kevo.G && window.__kevo.hour === 6);

  // Deux bâtiments posés au doigt : l'horloge avance d'une heure à chaque fois.
  for (const n of [1, 2]) {
    const c = await poserAuDoigt(page);
    if (!check(!!c, `bâtiment ${n} posé au doigt (deux touchers sur la même case)`)) await diag(`bâtiment ${n}`);
  }
  const heure = await page.evaluate(() => window.__kevo.hour);
  check(heure === 8, `l'horloge a avancé de deux heures (${heure} h)`);
  await sleep(800);
  await shot('3-partie');
  // Le téléphone règle seul sa résolution (render/qualite.js) : on mesure une fois qu'elle ne bouge plus.
  for (let t = 0, dpr = 0, stable = 0; t < 60 && stable < 2; t += 4) {
    const d = await page.evaluate(() => window.__kevo.dpr);
    stable = d === dpr ? stable + 1 : 0;
    dpr = d;
    await sleep(4000);
  }
  const fps = await measureFps(page);
  check(fps >= MIN_FPS, `cadence sur l'île : ${fps.toFixed(0)} images/s, résolution ${await page.evaluate(() => window.__kevo.dpr)} (minimum ${MIN_FPS} sur l'émulateur)`);

  // Retour en pleine partie : l'accueil s'ouvre par-dessus ; un second retour reprend la même partie.
  await retourVers(page, "retour en partie : l'accueil s'ouvre, l'appli ne se ferme pas", panneau, 'intro');
  check(await page.evaluate(() => document.getElementById('playDaily').textContent === 'Reprendre'), "l'accueil propose « Reprendre »");
  await retourVers(page, 'second retour : la partie reprend là où elle était', ([h]) => ['intro', 'archi', 'end'].every((p) => document.getElementById(p).classList.contains('hide')) && window.__kevo.hour === h, [heure]);

  // Arrière-plan (bouton accueil) : la boucle s'arrête derrière, la partie est intacte au retour.
  await homeAndBack();
  await sleep(1500);
  const apres = await page.evaluate(() => ({ running: window.__kevo.running, hour: window.__kevo.hour }));
  if (!check(apres.running && apres.hour === heure, `après un passage en arrière-plan : la partie est intacte et l'île s'anime (${JSON.stringify(apres)})`)) await diag('après accueil');

  // Jusqu'à minuit (coups joués par le crochet de test : le toucher est déjà vérifié plus haut).
  await page.evaluate(() => {
    const k = window.__kevo;
    for (let n = 0; n < 40 && k.hour < 24; n++) { const i = k.G.cells.findIndex((c) => c.land && !c.type); if (i < 0) break; k.place(i); }
  });
  const fin = await until(page, 'écran de fin', () => !document.getElementById('end').classList.contains('hide'), 15000);
  if (!check(fin, 'minuit : écran de fin')) await diag('écran de fin');
  await sleep(1200);
  await shot('4-minuit');

  // Retour sur l'écran de fin : l'accueil.
  await retourVers(page, "retour sur l'écran de fin : accueil", panneau, 'intro');

  // Téléphone tourné à l'horizontale : l'appli suit, les boutons de l'accueil restent entiers.
  await rotate(page, 1);
  const tenue = await page.evaluate(() => {
    const inside = (el) => { const b = el?.getBoundingClientRect(); return !!b && b.width > 0 && b.left >= -1 && b.right <= innerWidth + 1; };
    const btns = ['playDaily', 'playArchipel', 'playRandom'].map((id) => document.getElementById(id));
    return { w: innerWidth, h: innerHeight, paysage: innerWidth > innerHeight, overflow: document.documentElement.scrollWidth > innerWidth + 1, boutons: btns.every(inside) };
  });
  check(tenue.paysage && !tenue.overflow && tenue.boutons, `paysage : accueil entier en largeur (${JSON.stringify(tenue)})`);
  await shot('5-paysage');
  await rotate(page, 0);

  // Retour depuis l'accueil, la partie finie : l'appli se ferme.
  await sleep(800);
  await back();
  await sleep(2500);
  if (!check(!(await inForeground()), "retour depuis l'accueil : l'appli se ferme")) await diag("retour à l'accueil");
} catch (err) {
  error = err;
}
await finish(error);
