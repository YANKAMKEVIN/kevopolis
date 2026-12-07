// Grille « top 10 mobile », mesurée dans un vrai navigateur sur deux téléphones debout (412 × 915 et 360 × 640) :
// accueil à un seul gros bouton sous le pouce, un toucher avant de jouer, premier geste guidé par la main fantôme
// (touchée « à travers ») en moins de 10 s, aucun toucher sans effet, la main qui ne revient pas, contrastes d'au
// moins 4,5:1, cibles d'au moins 44 px, écran de fin en file (300 ms) avec un titre qui change, échec relancé en un toucher.
// Lancer : npm run grille
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { demarrer } from './serveur.mjs';
import { mesurerTextes, petitesCibles } from './support/lisibilite.mjs';
import { PAS_FILE, TITRES, TITRE_ECHEC } from '../src/praise.js';

const OUT = process.env.SMOKE_SHOTS || 'test-results';
const KEY = 'kevopolis.sauvegarde';
mkdirSync(OUT, { recursive: true });
const { URL, server } = await demarrer();
const fails = [];
const check = (ok, msg) => { console.log(`${ok ? 'OK   ' : 'ÉCHEC'} ${msg}`); if (!ok) fails.push(msg); return ok; };
const sleep = ms => new Promise(r => setTimeout(r, ms));

/** Attend qu'un panneau ait fini de s'effacer ou d'apparaître (transition d'opacité) avant de mesurer ou de toucher. */
const pose = (page, id, visible) => page.waitForFunction(([id, v]) => { const e = document.getElementById(id); return e.classList.contains('hide') !== v && getComputedStyle(e).opacity === (v ? '1' : '0'); }, [id, visible], { timeout: 8000 });
/** Où le guide pointe (centre de la cible, en pixels CSS), son genre et sa consigne ; null s'il est caché. */
const guide = page => page.evaluate(() => {
  const g = document.getElementById('guide'); if (g.hidden) return null;
  const s = getComputedStyle(g);
  return { x: parseFloat(s.getPropertyValue('--gx')), y: parseFloat(s.getPropertyValue('--gy')), r: parseFloat(s.getPropertyValue('--gr')), genre: g.dataset.genre, txt: document.getElementById('guideTxt').textContent };
});
/** Les textes sous 4,5:1, en clair. */
const illisibles = async (page, racine) => (await page.evaluate(mesurerTextes, racine)).filter(t => t.ratio < 4.5).map(t => `${t.ratio}:1 ${t.ou} « ${t.texte} »`);
/** Finit la partie par le crochet de test : les meilleurs coups (ou les pires, pour un échec). */
const finir = (page, pires) => page.evaluate(pires => {
  const k = __kevo;
  for (let n = 0; n < 40 && k.hour < 24; n++) {
    let best = null;
    k.hand.forEach((t, h) => { if (!t) return; k.G.cells.forEach((c, i) => { if (!c.land || c.type) return; c.type = t; const s = k.fullScore(k.G) * (pires ? -1 : 1); c.type = null; if (!best || s > best.s) best = { s, h, i }; }); });
    if (!best) break; k.sel = best.h; k.place(best.i);
  }
}, pires);
/** Attend l'écran de fin et la fin de sa file (la récompense, dernière arrivée, est entièrement visible). */
async function finAffichee(page) {
  await page.waitForSelector('#end:not(.hide)', { timeout: 8000 });
  await page.waitForFunction(() => { const e = document.getElementById('endNext'); return e.classList.contains('file') && getComputedStyle(e).opacity === '1' && e.getAnimations().every(a => a.playState === 'finished'); }, null, { timeout: 8000 });
}

/** Le parcours d'un nouveau joueur, au doigt. @param {import('playwright').Browser} browser @param {number} w @param {number} h */
async function parcours(browser, w, h) {
  const tag = `${w}×${h}`;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, reducedMotion: 'no-preference' });
  const page = await ctx.newPage(); const errs = [];
  page.on('pageerror', e => errs.push(String(e))); page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const t0 = Date.now();
  await page.goto(URL);
  if (await page.title() !== 'Kevopolis') throw new Error(`la page servie n'est pas Kevopolis (« ${await page.title()} »)`);
  await page.waitForFunction(() => !!window.__kevo?.G);
  await page.evaluate(() => document.fonts.ready);
  check(Date.now() - t0 < 4000, `${tag} : accueil jouable en ${Date.now() - t0} ms (moins de 4 s), sans logo ni écran d'attente`);

  // --- accueil : un seul gros bouton sous le pouce ---
  const b = await page.locator('#playDaily').boundingBox(), centre = (b.y + b.height / 2) / h * 100;
  check(b.width >= 240 && b.height >= 52, `${tag} : bouton principal ${Math.round(b.width)} × ${Math.round(b.height)} px (au moins 240 × 52)`);
  check(centre >= 72 && centre <= 79, `${tag} : bouton principal centré à ${centre.toFixed(1)} % de la hauteur (entre 72 et 79 %)`);
  check(Math.abs(b.x + b.width / 2 - w / 2) <= 1, `${tag} : bouton principal centré en largeur`);
  const acc = await page.evaluate(() => {
    const vis = e => { const s = getComputedStyle(e); return s.display !== 'none' && s.visibility !== 'hidden' && e.getBoundingClientRect().width > 0; };
    const btns = [...document.querySelectorAll('#intro button')].filter(vis), p = document.getElementById('playDaily'), sp = getComputedStyle(p);
    return { principaux: btns.filter(x => x.classList.contains('btn') && !x.classList.contains('alt')).map(x => x.id), fonds: [...new Set(btns.filter(x => x.classList.contains('btn')).map(x => getComputedStyle(x).backgroundColor))].length,
      total: btns.length, taille: parseFloat(sp.fontSize), graisse: +sp.fontWeight, mots: document.getElementById('intro').innerText.trim().split(/\s+/).length, regles: vis(document.getElementById('rules')) };
  });
  check(acc.principaux.join() === 'playDaily' && acc.fonds === 2, `${tag} : un seul bouton à la couleur d'action, les ${acc.total - 1} autres discrets`);
  check(acc.taille >= 20 && acc.graisse >= 700, `${tag} : texte du bouton principal gras, ${acc.taille} px (au moins 20)`);
  check(acc.mots <= 30 && !acc.regles, `${tag} : pas de mur de texte à l'accueil (${acc.mots} mots, règles rangées derrière « ? »)`);
  let mal = await illisibles(page, '#intro');
  check(mal.length === 0, `${tag} : accueil, tous les textes à 4,5:1 au moins${mal.length ? ' (' + mal.join(' ; ') + ')' : ''}`);
  let mini = await page.evaluate(petitesCibles);
  check(mini.length === 0, `${tag} : accueil, cibles d'au moins 44 × 44 px${mini.length ? ' (' + mini.join(', ') + ')' : ''}`);
  // --- habillage « carte postale » : timbre dentelé, cachet du jour, lettrage, rien ne se chevauche ---
  // le cachet arrive en se posant (une fois) : on mesure quand il est posé
  await page.waitForFunction(() => document.querySelector('#intro .obliteration').getAnimations().every(a => a.playState === 'finished'), null, { timeout: 5000 });
  const hab = await page.evaluate(async () => {
    await document.fonts.ready;
    const r = s => document.querySelector(s).getBoundingClientRect(), cs = (s, p) => getComputedStyle(document.querySelector(s), p);
    const dans = (a, b) => a.left >= b.left - 1 && a.right <= b.right + 1 && a.top >= b.top - 1 && a.bottom <= b.bottom + 1;
    const croise = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
    const carton = (() => { const p = document.querySelector('#intro .panel'), c = getComputedStyle(p, '::before'), b = p.getBoundingClientRect(); const left = parseFloat(c.left), top = parseFloat(c.top), w = parseFloat(c.width), h = parseFloat(c.height); return { left: b.left + left, top: b.top + top, right: b.left + left + w, bottom: b.top + top + h }; })();
    // la signature « Bons baisers » n'apparaît que s'il y a la place : quand elle est là, elle tient aussi sur le carton
    const sig = getComputedStyle(document.querySelector('#intro .signature')).display !== 'none';
    const blocs = ['#intro .tete h2', '#intro .lead', ...(sig ? ['#intro .signature'] : []), '#dailyInfo', '#playDaily', '#playArchipel', '#playRandom', '#intro .ver'].map(r);
    // le cachet est penché : on mesure son cercle (le rectangle englobant d'un canvas tourné dépasse dans les coins vides)
    const rond = (() => { const e = document.getElementById('cachetJour'), b = e.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2, q = e.offsetWidth / 2; return { left: x - q, right: x + q, top: y - q, bottom: y + q }; })();
    const pix = document.getElementById('cachetJour').getContext('2d').getImageData(0, 0, 192, 192).data; let encre = 0; for (let k = 3; k < pix.length; k += 4) if (pix[k] > 40) encre++;
    return { titre: cs('#intro h2').fontFamily, serif: document.fonts.check("400 20px 'DM Serif Display'"), plume: document.fonts.check('700 20px Caveat') && /Caveat/.test(cs('#intro .lead').fontFamily),
      verbe: document.getElementById('playDaily').textContent, rayon: cs('#playDaily').borderRadius, dents: (cs('#playDaily').backgroundImage.match(/radial-gradient/g) || []).length,
      label: document.getElementById('cachetJour').getAttribute('aria-label'), encre, houle: cs('.flamme', '::before').animationName,
      dedans: blocs.every(b => dans(b, carton)), libres: blocs.every((a, i) => blocs.every((b, j) => i >= j || !croise(a, b))), cachetLibre: ![rond, document.querySelector('#intro .flamme').getBoundingClientRect()].some(o => croise(o, (() => { const g = document.createRange(); g.selectNodeContents(document.querySelector('#intro .tete h2')); return g.getBoundingClientRect(); })())) && dans(rond, carton) };
  });
  check(/DM Serif Display/.test(hab.titre) && hab.serif && hab.plume, `${tag} : titre en DM Serif Display, message à la plume (Caveat), polices embarquées chargées`);
  check(hab.verbe === 'Affranchir l\'île du jour' && hab.rayon === '0px' && hab.dents === 4, `${tag} : le bouton principal est un timbre dentelé « ${hab.verbe} » (4 bords de dents, aucun arrondi)`);
  const auj = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date());
  check(hab.label === `Cachet de la poste de Kevopolis, ${auj}` && hab.encre > 2000, `${tag} : cachet rond dessiné à la date du jour (« ${hab.label} », ${hab.encre} px d'encre)`);
  check(hab.houle === 'houle', `${tag} : mouvement signature, la flamme du cachet ondule (${hab.houle})`);
  check(hab.dedans && hab.libres && hab.cachetLibre, `${tag} : tout tient sur le carton du verso, sans chevauchement (dedans ${hab.dedans}, libres ${hab.libres}, cachet ${hab.cachetLibre})`);
  await page.screenshot({ path: `${OUT}/grille-${w}-1-accueil.png` });

  // --- un toucher, et l'on joue : la main montre la carte ---
  let touchers = 0, sansEffet = 0;
  await page.tap('#playDaily'); touchers++;
  await pose(page, 'intro', false);
  const avantJeu = touchers;
  let g = await guide(page);
  if (!check(!!g && g.genre === 'carte', `${tag} : la main fantôme apparaît sur une carte (« ${g?.txt} »)`)) { await ctx.close(); return; }
  const pe = await page.evaluate(() => [document.getElementById('guide'), ...document.querySelectorAll('#guide *')].every(e => getComputedStyle(e).pointerEvents === 'none'));
  const main = await page.locator('#guideMain').boundingBox();
  check(pe && main && main.width > 30 && main.height > 40, `${tag} : la main est visible et ne prend aucun toucher (pointer-events:none)`);
  const sous = await page.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return { carte: !!e?.closest('.card'), k: e?.closest('.card')?.dataset.k }; }, [g.x, g.y]);
  check(sous.carte, `${tag} : sous la main, c'est bien la carte ${+sous.k + 1} que l'on touche`);
  const voile = await page.evaluate(() => getComputedStyle(document.querySelector('.guide-voile')).backgroundImage);
  check(/radial-gradient/.test(voile) && /rgba\(11, 16, 41, 0\.5\)/.test(voile), `${tag} : cible éclairée, reste assombri par un voile (pas d'opacité posée sur les éléments)`);
  await page.screenshot({ path: `${OUT}/grille-${w}-2-main-carte.png` });
  // premier geste : toucher la carte, à travers la main
  await page.touchscreen.tap(g.x, g.y + 10); touchers++;
  const tGeste = Date.now() - t0;
  await page.waitForFunction(() => document.getElementById('guide').dataset.genre === 'case', null, { timeout: 3000 }).catch(() => {});
  g = await guide(page);
  if (!check(g?.genre === 'case' && await page.evaluate(k => __kevo.hand[k] !== null && document.querySelectorAll('.card')[k].classList.contains('sel'), +sous.k), `${tag} : toucher à travers la main choisit la carte, la main passe à une case (« ${g?.txt} »)`)) sansEffet++;
  check(avantJeu <= 2, `${tag} : ${avantJeu} toucher avant de jouer (2 au plus)`);
  check(tGeste < 10000, `${tag} : premier geste de jeu ${(tGeste / 1000).toFixed(1)} s après l'ouverture (moins de 10 s)`);
  // la case montrée est libre, et c'est la meilleure pour la carte choisie
  const cas = await page.evaluate(async ([x, y]) => {
    const { pick } = await import('/src/render/view.js'); const { meilleureCase } = await import('/src/guide.js');
    const k = __kevo, i = pick(x, y); return { i, libre: i >= 0 && k.G.cells[i].land && !k.G.cells[i].type, meilleure: meilleureCase(k.G, k.hand[[...document.querySelectorAll('.card')].findIndex(c => c.classList.contains('sel'))]) };
  }, [g.x, g.y]);
  check(cas.libre && cas.i === cas.meilleure, `${tag} : la main montre une case libre, la meilleure pour cette carte (case ${cas.i})`);
  await page.touchscreen.tap(g.x, g.y); touchers++;
  await page.waitForFunction(() => /encore/.test(document.getElementById('guideTxt').textContent), null, { timeout: 3000 }).catch(() => {});
  g = await guide(page);
  if (!check(g?.txt === 'Touche encore pour construire' && await page.evaluate(() => __kevo.hour) === 6, `${tag} : premier toucher sur la case = aperçu, la main demande le second (« ${g?.txt} »)`)) sansEffet++;
  await page.screenshot({ path: `${OUT}/grille-${w}-3-main-case.png` });
  await page.touchscreen.tap(g.x, g.y); touchers++;
  await page.waitForFunction(() => __kevo.hour === 7, null, { timeout: 3000 }).catch(() => {});
  if (!check(await page.evaluate(() => __kevo.hour) === 7, `${tag} : second toucher, le bâtiment est posé (7 h)`)) sansEffet++;
  check(sansEffet === 0, `${tag} : ${touchers} touchers, aucun sans effet`);
  check(await guide(page) === null && await page.locator('#guide').isHidden(), `${tag} : premier geste fait, la main disparaît`);
  check((await page.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY))?.guide === true, `${tag} : premier geste retenu dans la sauvegarde (version 4)`);

  // --- en partie : contrastes et cibles (bulle du tutoriel ouverte) ---
  // on mesure un écran posé : un bandeau en plein fondu (« Vœu réalisé ») n'a pas encore sa couleur finale
  await page.waitForFunction(() => document.getAnimations().every(a => a.playState !== 'running'), null, { timeout: 3000 }).catch(() => {});
  mal = await illisibles(page, 'body');
  check(mal.length === 0, `${tag} : en partie, tous les textes à 4,5:1 au moins${mal.length ? ' (' + mal.join(' ; ') + ')' : ''}`);
  mini = await page.evaluate(petitesCibles);
  check(mini.length === 0, `${tag} : en partie, cibles d'au moins 44 × 44 px${mini.length ? ' (' + mini.join(', ') + ')' : ''}`);
  // --- au doigt, la bulle du tutoriel ne parle jamais du clavier ---
  const bulle = (await page.locator('#tuto').isVisible()) ? await page.locator('#tutoTxt').innerText() : '';
  check(bulle !== '' && !/clavier|Entrée|\(Z\)|1, 2, 3/i.test(bulle), `${tag} : bulle du tutoriel sans touche du clavier (« ${bulle} »)`);

  const geo = await page.evaluate(() => __kevo.geo);
  console.log(`      ${tag} : case du plateau ${geo.TW.toFixed(0)} × ${geo.TH.toFixed(0)} px (losange ; posée en deux touchers, le premier montre l'aperçu)`);

  // --- la main ne revient pas ---
  await page.reload(); await page.waitForFunction(() => !!window.__kevo?.G);
  await page.tap('#playDaily'); await pose(page, 'intro', false); await sleep(300);
  check(await page.locator('#guide').isHidden(), `${tag} : partie suivante, la main ne revient pas`);

  // --- victoire : titre, phrase, file de 300 ms, récompense en dernier ---
  await finir(page, false);
  await finAffichee(page);
  const fin = await page.evaluate(() => {
    const d = id => { const e = document.getElementById(id), s = getComputedStyle(e); return { id, i: +e.style.getPropertyValue('--i'), delai: parseFloat(s.animationDelay), file: e.classList.contains('file'), txt: e.textContent }; };
    const files = [...document.querySelectorAll('#end .file')].map(e => d(e.id));
    const vis = e => !e.classList.contains('hide');
    const r = document.getElementById('endNext').getBoundingClientRect(), bt = document.querySelector('#end .btns').getBoundingClientRect();
    return { files, titre: document.getElementById('endTitle').textContent, phrase: document.getElementById('endMsg').textContent, etoiles: document.getElementById('endStars').getAttribute('aria-label'),
      principaux: [...document.querySelectorAll('#end .btn')].filter(e => vis(e) && !e.classList.contains('alt')).map(e => e.id), recompenseVisible: r.top >= 0 && r.bottom <= bt.top + 1,
      creuses: [...document.querySelectorAll('#endStars .off')].every(e => getComputedStyle(e).color === 'rgba(0, 0, 0, 0)' && parseFloat(getComputedStyle(e).webkitTextStrokeWidth) > 0) };
  });
  check(TITRES.includes(fin.titre), `${tag} : titre de victoire tiré de la liste (« ${fin.titre} »)`);
  check(/\d+ (bâtiments|habitants?)/.test(fin.phrase), `${tag} : la phrase nomme la performance (« ${fin.phrase} »)`);
  const rangs = [...new Set(fin.files.map(f => f.i))].sort((a, b) => a - b), dernier = fin.files.reduce((a, f) => f.delai > a.delai ? f : a);
  check(fin.files.length >= 8 && rangs.every((r, k) => r === k) && fin.files.every(f => Math.abs(f.delai - f.i * PAS_FILE) < 0.001), `${tag} : ${rangs.length} groupes en file, un toutes les ${PAS_FILE * 1000} ms (${fin.files.map(f => f.delai).join(' ')})`);
  check(dernier.id === 'endNext' && fin.files.filter(f => f.delai === dernier.delai).length === 1 && dernier.txt.length > 10, `${tag} : la prochaine récompense arrive en dernier (« ${dernier.txt} »)`);
  check(fin.recompenseVisible, `${tag} : la récompense est à l'écran sans défiler`);
  check(fin.principaux.length === 1 && fin.principaux[0] === 'again', `${tag} : écran de fin, un seul bouton à la couleur d'action (${fin.principaux.join()})`);
  check(/^\d étoiles? sur 3$/.test(fin.etoiles) && fin.creuses, `${tag} : étoiles lues (« ${fin.etoiles} »), les manquantes sont creuses (forme, pas seulement teinte)`);
  mal = await illisibles(page, '#end');
  check(mal.length === 0, `${tag} : écran de fin, tous les textes à 4,5:1 au moins${mal.length ? ' (' + mal.join(' ; ') + ')' : ''}`);
  await page.locator('#end .panel').evaluate(e => e.scrollTo(0, e.scrollHeight)); await sleep(150);
  mal = await illisibles(page, '#end');
  check(mal.length === 0, `${tag} : écran de fin défilé, tous les textes à 4,5:1 au moins${mal.length ? ' (' + mal.join(' ; ') + ')' : ''}`);
  mini = await page.evaluate(petitesCibles);
  check(mini.length === 0, `${tag} : écran de fin, cibles d'au moins 44 × 44 px${mini.length ? ' (' + mini.join(', ') + ')' : ''}`);
  await page.locator('#end .panel').evaluate(e => e.scrollTo(0, 0));
  await page.screenshot({ path: `${OUT}/grille-${w}-4-victoire.png` });

  // --- le titre change d'une partie à l'autre ---
  const titres = [fin.titre];
  for (let n = 0; n < 2; n++) {
    await page.tap('#again'); await pose(page, 'end', false);
    await finir(page, false); await finAffichee(page);
    titres.push(await page.locator('#endTitle').innerText());
  }
  check(titres[0] !== titres[1] && titres[1] !== titres[2] && titres.every(t => TITRES.includes(t)), `${tag} : trois victoires, trois titres (${titres.join(' / ')})`);

  // --- échec : court, dit pourquoi, relance en un toucher ---
  await page.tap('#again'); await pose(page, 'end', false);
  await finir(page, true); await finAffichee(page);
  const ech = await page.evaluate(() => ({ titre: document.getElementById('endTitle').textContent, phrase: document.getElementById('endMsg').textContent, classe: document.getElementById('end').classList.contains('echec'),
    principaux: [...document.querySelectorAll('#end .btn')].filter(e => !e.classList.contains('hide') && !e.classList.contains('alt')).map(e => e.id), score: +document.getElementById('endScore').textContent }));
  check(ech.titre === TITRE_ECHEC && ech.classe, `${tag} : sans étoile (${ech.score} habitants), titre d'échec « ${ech.titre} »`);
  check(/^Il manquait \d+ habitants? pour la première étoile\. .+\.$/.test(ech.phrase) && ech.phrase.length < 120, `${tag} : l'échec dit pourquoi, en ${ech.phrase.length} caractères (« ${ech.phrase} »)`);
  mal = await illisibles(page, '#end');
  check(mal.length === 0, `${tag} : écran d'échec, tous les textes à 4,5:1 au moins${mal.length ? ' (' + mal.join(' ; ') + ')' : ''}`);
  await page.screenshot({ path: `${OUT}/grille-${w}-5-echec.png` });
  await page.tap('#again'); await pose(page, 'end', false);
  check(ech.principaux.join() === 'again' && await page.evaluate(() => __kevo.hour) === 6, `${tag} : échec relancé en un toucher (« Rejouer cette île »)`);
  check(errs.length === 0, `${tag} : aucune erreur${errs.length ? ' : ' + errs.slice(0, 2).join(' | ') : ''}`);
  await ctx.close();
}

/** Mouvements réduits : la main ne bouge pas, la file de l'écran de fin arrive d'un coup. */
async function calme(browser) {
  const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await page.goto(URL); await page.waitForFunction(() => !!window.__kevo?.G);
  check(await page.evaluate(() => getComputedStyle(document.querySelector('.flamme'), '::before').animationName === 'none' && getComputedStyle(document.querySelector('#intro .obliteration')).animationName === 'none'), 'mouvements réduits : la flamme du cachet ne bouge pas, le cachet est posé sans élan');
  await page.tap('#playDaily'); await pose(page, 'intro', false);
  check(await page.evaluate(() => !document.getElementById('guide').hidden && getComputedStyle(document.getElementById('guideMain')).animationName === 'none'), 'mouvements réduits : la main est là, immobile');
  // passer le tutoriel efface aussi la main, pour de bon
  await page.tap('#tutoSkip');
  check(await page.locator('#guide').isHidden() && (await page.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY))?.guide === true, '« Passer » le tutoriel efface aussi la main, pour de bon');
  await finir(page, false); await finAffichee(page);
  const delais = await page.evaluate(() => [...document.querySelectorAll('#end .file')].map(e => parseFloat(getComputedStyle(e).animationDelay)));
  check(delais.length >= 8 && delais.every(d => d === 0), `mouvements réduits : écran de fin sans attente (délais ${[...new Set(delais)].join()} s)`);
  // « Revoir le tutoriel » ramène la main (demande explicite du joueur)
  await page.tap('#again'); await pose(page, 'end', false);
  await page.tap('#help'); await pose(page, 'intro', true);
  await page.tap('#tutoAgain'); await pose(page, 'intro', false);
  check(await page.locator('#guide').isVisible() && await page.locator('#tuto').isVisible(), '« Revoir le tutoriel » ramène le tutoriel et la main');
  await ctx.close();
}

const browser = await chromium.launch();
try {
  await parcours(browser, 412, 915);
  await parcours(browser, 360, 640);
  await calme(browser);
} catch (e) { fails.push(`erreur du test : ${e.stack || e}`); console.log(e); } finally { await browser.close(); server.kill(); }
console.log(fails.length ? `\n${fails.length} échec(s).` : '\nGrille top 10 : tout est tenu.');
process.exit(fails.length ? 1 : 0);
