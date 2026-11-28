// @ts-check
/** Partage du score en image : la ville la nuit (copie du plateau à l'écran) sur une carte 1080×1350.
 * Partage natif du téléphone si le navigateur sait partager un fichier, sinon téléchargement du PNG. */
import { N } from './rules.js';
import { etat } from './state.js';
import { cv } from './render/view.js';
import { summarize } from './stats.js';
import { CARD_H, CARD_W, drawCard, landBounds, shareFileName, shareMethod } from './sharecard.js';

/** Fabrique la carte de la partie en cours. @returns {HTMLCanvasElement} */
export function shareCanvas() {
  const out = document.createElement('canvas'); out.width = CARD_W; out.height = CARD_H;
  const c = /** @type {CanvasRenderingContext2D} */ (out.getContext('2d'));
  const sum = summarize(etat.G), r = landBounds(etat.G.cells, N, etat);
  const d = etat.DPR, src = r && { x: Math.max(0, r.x * d), y: Math.max(0, r.y * d), w: Math.min(cv.width, r.w * d), h: Math.min(cv.height, r.h * d) };
  drawCard(c, { label: etat.label, score: sum.score, stars: sum.stars, lit: sum.lit, built: sum.built }, src ? { img: softCity(src), src: { x: 0, y: 0, w: src.w, h: src.h } } : null);
  return out;
}

/** La ville découpée sur l'écran, fondue sur les bords pour se poser dans le ciel de la carte.
 * @param {import('./sharecard.js').Rect} r zone de l'écran, en pixels du canvas */
function softCity(r) {
  const o = document.createElement('canvas'); o.width = Math.max(1, Math.round(r.w)); o.height = Math.max(1, Math.round(r.h));
  const c = /** @type {CanvasRenderingContext2D} */ (o.getContext('2d'));
  c.drawImage(cv, r.x, r.y, r.w, r.h, 0, 0, o.width, o.height);
  c.globalCompositeOperation = 'destination-in';
  c.setTransform(1, 0, 0, o.height / o.width, 0, 0);
  const g = c.createRadialGradient(o.width / 2, o.width / 2, o.width * .38, o.width / 2, o.width / 2, o.width * .58);
  g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g; c.fillRect(0, 0, o.width, o.width);
  return o;
}

/** @param {HTMLCanvasElement} c @returns {Promise<Blob>} */
const toPng = c => new Promise((res, rej) => c.toBlob(b => b ? res(b) : rej(new Error('image vide')), 'image/png'));

/** Télécharge un fichier. @param {Blob} blob @param {string} name */
function download(blob, name) {
  const url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = name; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/** Partage (ou télécharge) l'image du score.
 * @param {string} text texte joint au partage
 * @returns {Promise<'share'|'download'|'annule'>} */
export async function shareImage(text) {
  const blob = await toPng(shareCanvas()), name = shareFileName(etat.label, summarize(etat.G).score);
  const file = new File([blob], name, { type: 'image/png' });
  if (shareMethod(navigator, file) === 'share') {
    try { await navigator.share({ files: [file], title: 'Kevopolis', text }); return 'share'; } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return 'annule';
    }
  }
  download(blob, name);
  return 'download';
}
