// Serveur local des tests de navigateur (machine partagée avec d'autres jeux) : port libre tiré entre 5200 et 5999,
// serveur lancé par ce processus (jamais un serveur existant réutilisé), puis on vérifie que la page servie
// est bien Kevopolis : si un autre programme a pris le port entre-temps, le test s'arrête au lieu de tester un autre jeu.
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';

const libre = p => new Promise(res => { const s = createServer().once('error', () => res(false)).listen(p, '127.0.0.1', () => s.close(() => res(true))); });
const sleep = ms => new Promise(r => setTimeout(r, ms));

/** Démarre le serveur et rend { PORT, URL (index.html), base, server }. Réessaie sur un autre port si celui-ci est pris. */
export async function demarrer(page = 'index.html') {
  for (let essai = 0; essai < 5; essai++) {
    let PORT = 0;
    for (let k = 0; k < 50 && !PORT; k++) { const p = 5200 + Math.floor(Math.random() * 800); if (await libre(p)) PORT = p; }
    if (!PORT) throw new Error('aucun port libre entre 5200 et 5999');
    const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { stdio: 'ignore', cwd: new URL('..', import.meta.url).pathname });
    let mort = false; server.once('exit', () => { mort = true; });
    const base = `http://127.0.0.1:${PORT}/`;
    for (let i = 0; i < 100 && !mort; i++) {
      const html = await fetch(base + 'index.html').then(r => (r.ok ? r.text() : ''), () => null);
      if (html !== null) {
        if (!mort && html.includes('<title>Kevopolis</title>')) return { PORT, base, URL: base + page, server };
        break; // quelqu'un d'autre répond sur ce port
      }
      await sleep(100);
    }
    server.kill();
  }
  throw new Error('impossible de servir Kevopolis sur un port libre');
}
