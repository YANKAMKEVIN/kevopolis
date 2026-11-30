// @ts-check
/** Pinceaux du rendu isométrique : couleurs, prismes, toits, arbres et dessin de chaque bâtiment.
 * Tout dessine dans `pen.ctx`, que l'on peut faire pointer vers un autre canvas (icônes, miniatures). */
import { pushBeam, pushDot, pushWindow, LIGHTS } from './lights.js';

/** @typedef {import('../types.js').Tile} Tile */

/** Le contexte où l'on dessine. */
export const pen = { ctx: /** @type {CanvasRenderingContext2D} */ (/** @type {unknown} */ (null)) };

// ---------- couleurs ----------
/** @type {Map<string,[number,number,number]>} */
const HEX = new Map();
/** @param {string} c @returns {[number,number,number]} */
function hex(c) {
  let v = HEX.get(c);
  if (!v) { const s = c.replace('#', ''); v = [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)]; HEX.set(c, v); }
  return v;
}
/** Mélange de deux couleurs #rrggbb. @param {string} a @param {string} b @param {number} t */
export function mix(a, b, t) { const A = hex(a), B = hex(b); return '#' + A.map((v, k) => Math.round(v + (B[k] - v) * t).toString(16).padStart(2, '0')).join(''); }
/** Teintes déjà calculées, par couleur puis par écart (aucune chaîne fabriquée pour les retrouver).
 * @type {Map<string,Map<number,string>>} */
const SHADES = new Map();
/** Plus sombre (k < 0) ou plus clair (k > 0) ; mis en cache (appelé des centaines de fois par image). @param {string} c @param {number} k */
export function shade(c, k) {
  let m = SHADES.get(c); if (!m) { m = new Map(); SHADES.set(c, m); }
  let v = m.get(k);
  if (!v) { v = k < 0 ? mix(c, '#1d2240', -k) : mix(c, '#ffffff', k); m.set(k, v); }
  return v;
}

// ---------- géométrie iso ----------
/** Polygone donné par une liste de points (dessins ponctuels : icônes, miniatures). Le chemin reste tracé après.
 * @param {number[][]} pts @param {string} fill */
export function poly(pts, fill) {
  const ctx = pen.ctx; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k][0], pts[k][1]);
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}
/** Quadrilatère, sans tableau (dessin de chaque image). Le chemin reste tracé après.
 * @param {number} ax @param {number} ay @param {number} bx @param {number} by @param {number} cx @param {number} cy @param {number} dx @param {number} dy @param {string|CanvasGradient} fill */
export function quad(ax, ay, bx, by, cx, cy, dx, dy, fill) {
  const ctx = pen.ctx; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.lineTo(cx, cy); ctx.lineTo(dx, dy);
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}
/** Triangle. @param {number} ax @param {number} ay @param {number} bx @param {number} by @param {number} cx @param {number} cy @param {string} fill */
function tri(ax, ay, bx, by, cx, cy, fill) {
  const ctx = pen.ctx; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.lineTo(cx, cy);
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}
/** Losange du dessus d'une case de centre (x, y). @param {number} x @param {number} y @param {number} hw @param {number} hh @param {string} fill */
export function diamond(x, y, hw, hh, fill) { quad(x, y - hh, x + hw, y, x, y + hh, x - hw, y, fill); }
/** @param {number} x @param {number} y @param {number} hw @param {number} hh @param {number} h @param {string} col */
function prism(x, y, hw, hh, h, col) {
  quad(x - hw, y, x, y + hh, x, y + hh - h, x - hw, y - h, shade(col, -.1));
  quad(x, y + hh, x + hw, y, x + hw, y - h, x, y + hh - h, shade(col, -.26));
  quad(x, y - hh - h, x + hw, y - h, x, y + hh - h, x - hw, y - h, shade(col, .12));
}
/** Les quatre coins du dernier quadrilatère calculé par `face` (réutilisés d'une image à l'autre). */
const Q = new Float64Array(8);
/** Quadrilatère sur une face, écrit dans Q : side 'L' ou 'R', a = position le long de la base (0..1), b = hauteur (0..1).
 * @param {number} x @param {number} y @param {number} hw @param {number} hh @param {number} h @param {'L'|'R'} side
 * @param {number} a0 @param {number} a1 @param {number} b0 @param {number} b1 */
function face(x, y, hw, hh, h, side, a0, a1, b0, b1) {
  if (side === 'L') {
    const X0 = x - hw + a0 * hw, X1 = x - hw + a1 * hw, Y0 = y + a0 * hh, Y1 = y + a1 * hh;
    Q[0] = X0; Q[1] = Y0 - b0 * h; Q[2] = X1; Q[3] = Y1 - b0 * h; Q[4] = X1; Q[5] = Y1 - b1 * h; Q[6] = X0; Q[7] = Y0 - b1 * h;
  } else {
    const X0 = x + a0 * hw, X1 = x + a1 * hw, Y0 = y + hh - a0 * hh, Y1 = y + hh - a1 * hh;
    Q[0] = X0; Q[1] = Y0 - b0 * h; Q[2] = X1; Q[3] = Y1 - b0 * h; Q[4] = X1; Q[5] = Y1 - b1 * h; Q[6] = X0; Q[7] = Y0 - b1 * h;
  }
}
/** Peint le quadrilatère de Q. @param {string} fill */
const fillQ = fill => quad(Q[0], Q[1], Q[2], Q[3], Q[4], Q[5], Q[6], Q[7], fill);
/** @param {number} x @param {number} y @param {number} hw @param {number} hh @param {number} h @param {number} rh @param {string} col */
function roof(x, y, hw, hh, h, rh, col) {
  tri(x - hw, y - h, x, y + hh - h, x, y - h - rh, shade(col, -.02));
  tri(x, y + hh - h, x + hw, y - h, x, y - h - rh, shade(col, -.22));
}
/** @param {number} x @param {number} y @param {number} hw @param {number} hh @param {number} len */
function shadow(x, y, hw, hh, len) {
  const ctx = pen.ctx; ctx.fillStyle = 'rgba(30,25,60,.16)';
  ctx.beginPath(); ctx.moveTo(x, y + hh); ctx.lineTo(x + hw, y); ctx.lineTo(x + hw + len, y - len * .15); ctx.lineTo(x + len * .6, y + hh + len * .1); ctx.closePath(); ctx.fill();
}
/** Fenêtre (le quadrilatère de Q), retenue pour s'allumer la nuit si le bâtiment est heureux. @param {boolean|number} lit @param {number} night */
function win(lit, night) { fillQ('#3d4a63'); if (lit) pushWindow(Q, night); }
/** Dégradé unitaire du feuillage par contexte et par couleur (placé avec translate/scale).
 * @type {WeakMap<CanvasRenderingContext2D,Map<string,CanvasGradient>>} */
const LEAVES = new WeakMap();
/** @param {CanvasRenderingContext2D} ctx @param {string} col */
function leaves(ctx, col) {
  let m = LEAVES.get(ctx); if (!m) { m = new Map(); LEAVES.set(ctx, m); }
  let gr = m.get(col);
  if (!gr) { gr = ctx.createRadialGradient(-.35, -1.6, .1, 0, -1.3, 1.1); gr.addColorStop(0, shade(col, .25)); gr.addColorStop(1, shade(col, -.2)); m.set(col, gr); }
  return gr;
}
/** @param {number} x @param {number} y @param {number} r @param {string} col */
function tree(x, y, r, col) {
  const ctx = pen.ctx;
  ctx.fillStyle = '#6b5040'; ctx.fillRect(x - r * .12, y - r * .9, r * .24, r * .9);
  ctx.fillStyle = 'rgba(30,25,60,.18)'; ctx.beginPath(); ctx.ellipse(x + r * .5, y, r * .9, r * .35, 0, 0, 6.3); ctx.fill();
  ctx.save(); ctx.translate(x, y); ctx.scale(r, r);
  ctx.fillStyle = leaves(ctx, col); ctx.beginPath(); ctx.arc(0, -1.3, 1, 0, 6.3); ctx.fill();
  ctx.restore();
}
/** @param {number} x @param {number} y @param {number} r */
function pine(x, y, r) {
  const ctx = pen.ctx;
  ctx.fillStyle = 'rgba(30,25,60,.18)'; ctx.beginPath(); ctx.ellipse(x + r * .5, y, r * .8, r * .3, 0, 0, 6.3); ctx.fill();
  tri(x - r * .8, y - r * .2, x, y - r * 2.6, x, y, '#4c7a5c'); tri(x, y, x, y - r * 2.6, x + r * .8, y - r * .2, '#365d48');
}

/** Dessin d'un bâtiment, centre du dessus de la case (x, y), demi-largeur s, croissance g (0..1).
 * @param {Tile} type @param {number} x @param {number} y @param {number} s @param {number} g
 * @param {boolean} happy @param {number} night @param {number} t @param {number} seed */
export function building(type, x, y, s, g, happy, night, t, seed) {
  const ctx = pen.ctx;
  if (type === 'maison') {
    const hw = s * .48, hh = hw / 2, h = s * .42 * g;
    shadow(x, y, hw, hh, s * .35 * g);
    prism(x, y, hw, hh, h, '#f4eee2');
    if (g > .6) { face(x, y, hw, hh, h, 'L', .22, .42, .35, .7); win(happy, night); face(x, y, hw, hh, h, 'L', .6, .8, .35, .7); win(happy, night); face(x, y, hw, hh, h, 'R', .4, .62, .0, .62); win(happy && seed % 2 === 1, night); }
    roof(x, y, hw, hh, h, s * .42 * g, '#e2725b');
  } else if (type === 'boutique') {
    const hw = s * .56, hh = hw / 2, h = s * .36 * g;
    shadow(x, y, hw, hh, s * .3 * g);
    prism(x, y, hw, hh, h, '#f2c14e');
    if (g > .6) {
      face(x, y, hw, hh, h, 'L', .15, .85, .12, .55); win(happy, night); face(x, y, hw, hh, h, 'R', .15, .85, .12, .55); win(happy, night);
      for (let k = 0; k < 6; k++) { face(x, y, hw, hh, h, 'L', k / 6, (k + 1) / 6, .62, .84); fillQ(k % 2 ? '#fffaf0' : '#e2725b'); face(x, y, hw, hh, h, 'R', k / 6, (k + 1) / 6, .62, .84); fillQ(k % 2 ? shade('#fffaf0', -.15) : shade('#e2725b', -.15)); }
    }
  } else if (type === 'atelier') {
    const hw = s * .6, hh = hw / 2, h = s * .5 * g;
    shadow(x, y, hw, hh, s * .45 * g);
    prism(x, y, hw, hh, h, '#6f7f92');
    if (g > .6) {
      for (let k = 0; k < 3; k++) { face(x, y, hw, hh, h, 'L', .1 + k * .28, .3 + k * .28, .45, .75); win(happy, night); face(x, y, hw, hh, h, 'R', .1 + k * .28, .3 + k * .28, .45, .75); win(happy && k !== 1, night); }
      const cx = x + hw * .35, cy = y - h - hh * .25; prism(cx, cy, s * .09, s * .045, s * .42 * g, '#c9604c'); // cheminée
    }
  } else if (type === 'phare') {
    const hw = s * .2, hh = hw / 2, h = s * 1.25 * g;
    shadow(x, y, hw, hh, s * .9 * g);
    prism(x, y, hw, hh, h, '#f7f3ea');
    for (let k = 0; k < 3; k++) { const b0 = .12 + k * .28; face(x, y, hw, hh, h, 'L', 0, 1, b0, b0 + .14); fillQ(shade('#e2725b', -.05)); face(x, y, hw, hh, h, 'R', 0, 1, b0, b0 + .14); fillQ(shade('#e2725b', -.22)); }
    const ly = y - h; prism(x, ly, hw * .85, hh * .85, s * .2 * g, night > .2 ? '#ffe08a' : '#cfe7ee');
    roof(x, ly, hw * 1.05, hh * 1.05, s * .2 * g, s * .18 * g, '#2f3a55');
    if (night > .05 && g > .9) pushBeam(x, ly - s * .1, night, t);
  } else if (type === 'place') {
    const hw = s * .82, hh = hw / 2; // pavés
    diamond(x, y, hw, hh, '#e3d8c4');
    ctx.strokeStyle = 'rgba(120,100,80,.18)'; ctx.lineWidth = 1;
    for (let k = 1; k < 4; k++) { const f = k / 4; ctx.beginPath(); ctx.moveTo(x - hw + f * hw, y - f * hh); ctx.lineTo(x + f * hw, y + hh - f * hh); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x - hw + f * hw, y + f * hh); ctx.lineTo(x + f * hw, y - hh + f * hh); ctx.stroke(); }
    const r = s * .34 * Math.max(g, .01);
    ctx.fillStyle = '#c9bba2'; ctx.beginPath(); ctx.ellipse(x, y, r, r / 2, 0, 0, 6.3); ctx.fill();
    ctx.fillStyle = '#b3a487'; ctx.fillRect(x - r, y - s * .08, r * 2, s * .08);
    ctx.fillStyle = '#d8ccb5'; ctx.beginPath(); ctx.ellipse(x, y - s * .08, r, r / 2, 0, 0, 6.3); ctx.fill();
    ctx.fillStyle = night > .3 ? '#7fd3f0' : '#7cc6dc'; ctx.beginPath(); ctx.ellipse(x, y - s * .08, r * .8, r * .4, 0, 0, 6.3); ctx.fill();
    const jet = s * .32 * g * (1 + .08 * Math.sin(t * 6));
    ctx.strokeStyle = 'rgba(230,248,255,.9)'; ctx.lineWidth = Math.max(1.5, s * .035); ctx.beginPath(); ctx.moveTo(x, y - s * .08); ctx.quadraticCurveTo(x, y - s * .08 - jet, x + s * .06, y - s * .08 - jet * .7); ctx.moveTo(x, y - s * .08); ctx.quadraticCurveTo(x, y - s * .08 - jet, x - s * .06, y - s * .08 - jet * .7); ctx.stroke();
    if (happy) pushDot(x, y - s * .1, s * .5, night);
  } else if (type === 'parc') {
    const r = s * .17 * g;
    if (r > 0) { tree(x - s * .32, y - s * .02, r, '#6fae5a'); tree(x + s * .3, y - s * .04, r * 1.1, '#5f9f55'); tree(x, y + s * .18, r * 1.2, '#7ebc63'); }
    if (happy) pushDot(x - s * .05, y + s * .02, s * .25, night * .6);
  } else if (type === 'bois') {
    const r = s * .16; pine(x - s * .3, y, r); pine(x + s * .28, y - s * .05, r * 1.15); pine(x, y - s * .2, r * .9); pine(x + s * .02, y + s * .2, r * 1.2);
  }
}
/** Couleur du dessus d'une case. @param {Tile|null} type */
export function tileTop(type) { return type === 'parc' ? '#a8d184' : type === 'bois' ? '#93bd7a' : '#ece4cf'; }
/** Polices des pastilles par taille, et largeur de chaque texte (mesurée une fois). @type {Map<number,string>} */
const FONTS = new Map();
/** @type {Map<number,Map<string,number>>} */
const WIDTHS = new Map();
/** @param {number} fs */
function font(fs) { let f = FONTS.get(fs); if (!f) { f = `700 ${fs}px Outfit,sans-serif`; FONTS.set(fs, f); } return f; }
// les largeurs mesurées avant l'arrivée de la police Outfit sont fausses : on les oublie quand elle arrive
if (typeof document !== 'undefined' && document.fonts) document.fonts.addEventListener('loadingdone', () => WIDTHS.clear());
/** @param {CanvasRenderingContext2D} ctx @param {string} txt @param {number} fs */
function textWidth(ctx, txt, fs) {
  let m = WIDTHS.get(fs); if (!m) { m = new Map(); WIDTHS.set(fs, m); }
  let w = m.get(txt); if (w === undefined) { w = ctx.measureText(txt).width; m.set(txt, w); }
  return w;
}
/** Texte d'un gain ou d'une perte (« +3 », « −2 »), sans fabriquer de chaîne à chaque image. @type {Map<number,string>} */
const SIGNED = new Map();
/** @param {number} d */
export function signed(d) { let v = SIGNED.get(d); if (!v) { v = (d >= 0 ? '+' : '−') + Math.abs(d); SIGNED.set(d, v); } return v; }
/** Pastille de texte (chiffres d'aperçu et de gain). @param {number} x @param {number} y @param {string} txt @param {string} col @param {number} fs */
export function pill(x, y, txt, col, fs) {
  const ctx = pen.ctx;
  fs = Math.max(13, Math.min(fs, 24)); ctx.font = font(fs); const w = textWidth(ctx, txt, fs) + fs * .9, h = fs * 1.45;
  ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, h / 2); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(txt, x, y + 1);
}
/** Dessine dans un autre contexte le temps de `fn` (les lumières de ce dessin sont jetées).
 * @param {CanvasRenderingContext2D} c2 @param {()=>void} fn */
export function swap(c2, fn) { const keep = pen.ctx, km = LIGHTS.mute; pen.ctx = c2; LIGHTS.mute = true; try { fn(); } finally { pen.ctx = keep; LIGHTS.mute = km; } }
