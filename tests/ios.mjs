/**
 * L'appli iOS de Kevopolis sur un simulateur iPhone (CI macOS) : installation, démarrage, pont natif
 * (journal « natif prêt »), contrôleur plein écran, passage en arrière-plan et retour (événements
 * « kevpause » / « kevreprise » reçus par le jeu), aucune erreur JavaScript, captures d'écran.
 *
 * Lancer (macOS, Xcode) : node tests/ios.mjs chemin/vers/App.app
 */
import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const APP = process.argv[2] || 'ios/build/Build/Products/Debug-iphonesimulator/App.app';
const ROOT = new URL('../', import.meta.url).pathname;
const ID = JSON.parse(readFileSync(`${ROOT}capacitor.config.json`, 'utf8')).appId;
const VERSION = JSON.parse(readFileSync(`${ROOT}package.json`, 'utf8')).version;
const UP = JSON.parse(readFileSync(`${ROOT}capacitor.config.json`, 'utf8')).appId.split('.').pop().toUpperCase();
const OUT = process.env.SMOKE_SHOTS || 'tests/out';
mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const simctl = (...a) => execFileSync('xcrun', ['simctl', ...a], { encoding: 'utf8' });
const fails = [];
const check = (ok, msg) => { console.log(`${ok ? 'OK   ' : 'ÉCHEC'} ${msg}`); if (!ok) fails.push(msg); return ok; };

// L'iPhone le plus récent disponible sur la machine.
const { devices } = JSON.parse(simctl('list', 'devices', 'available', '-j'));
const runtimes = Object.keys(devices).filter((r) => r.includes('iOS')).sort((a, b) => {
  const v = (s) => s.match(/iOS-(\d+)-(\d+)/).slice(1).map(Number);
  const [x, y] = [v(a), v(b)];
  return x[0] - y[0] || x[1] - y[1];
});
const rt = runtimes[runtimes.length - 1];
const phone = devices[rt].filter((d) => /^iPhone \d+( Pro)?$/.test(d.name)).pop() || devices[rt].find((d) => d.name.startsWith('iPhone'));
console.log(`      simulateur : ${phone.name} (${rt.split('.').pop()})`);
try { simctl('boot', phone.udid); } catch { /* déjà démarré */ }
simctl('bootstatus', phone.udid, '-b');
simctl('install', phone.udid, APP);

let journal = '';
const lancer = () => {
  const p = spawn('xcrun', ['simctl', 'launch', '--console-pty', '--terminate-running-process', phone.udid, ID], { stdio: ['ignore', 'pipe', 'pipe'] });
  p.stdout.on('data', (d) => { journal += d; });
  p.stderr.on('data', (d) => { journal += d; });
  return p;
};
const attendre = async (motif, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (journal.includes(motif)) return true; await sleep(250); } return false; };
const capture = (nom) => simctl('io', phone.udid, 'screenshot', `${OUT}/ios-${nom}.png`);

try {
  const t0 = Date.now();
  const app = lancer();
  check(await attendre(`${UP} natif prêt v${VERSION}`, 120000), `appli ouverte, pont natif prêt (« natif prêt v${VERSION} ») en ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  check(journal.includes(`${UP} iOS : contrôleur prêt`), 'contrôleur plein écran (barre d\'état masquée, retour par glisser du bord gauche)');
  await sleep(4000);
  capture('1-demarrage');
  // Arrière-plan : on ouvre Réglages par-dessus, puis on revient au jeu.
  simctl('launch', phone.udid, 'com.apple.Preferences');
  check(await attendre(`${UP} iOS : kevpause`, 15000), 'arrière-plan : le jeu est prévenu (kevpause)');
  await sleep(1500);
  journal += '\n--- retour ---\n';
  simctl('launch', phone.udid, ID);
  check(await attendre(`${UP} iOS : kevreprise`, 15000), 'retour dans l\'appli : le jeu est prévenu (kevreprise)');
  await sleep(2000);
  capture('2-retour');
  const erreurs = journal.split('\n').filter((l) => /\[error\]|TypeError|ReferenceError|SyntaxError|Unhandled/.test(l));
  check(erreurs.length === 0, `aucune erreur JavaScript${erreurs.length ? ' : ' + erreurs.slice(0, 3).join(' | ') : ''}`);
  app.kill();
} catch (e) {
  check(false, `exception : ${e.message}`);
}
writeFileSync(`${OUT}/ios-journal.txt`, journal);
try { simctl('terminate', phone.udid, ID); } catch { /* déjà fermée */ }
console.log(fails.length ? `\n${fails.length} échec(s) sur iOS.` : '\nAppli iOS vérifiée sur simulateur.');
process.exit(fails.length ? 1 : 0);
