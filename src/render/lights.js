// @ts-check
/** Les lumières de la nuit, sans allocation par image : fenêtres allumées, halos des parcs et des places,
 * faisceaux des phares. Les bâtiments les déposent dans une réserve d'objets réutilisés pendant le dessin
 * de l'île ; `drawLights` les peint ensuite par-dessus la lumière ambiante. */

/** Une lumière : fenêtre (k = 0, quatre coins dans p), halo (k = 1, centre p[0..1], rayon r)
 * ou faisceau (k = 2, source p[0..1], angle t). @typedef {{k:number,a:number,r:number,t:number,p:Float64Array}} Light */

/** Réserve des lumières : `n` premières utilisées à cette image. `mute` : dessin hors de l'île (icônes), lumières jetées. */
/** @type {{n:number,mute:boolean,list:Light[]}} */
export const LIGHTS = { n: 0, mute: false, list: [] };

/** Prochaine lumière libre (la réserve ne grandit qu'aux premières images). @returns {Light} */
function next() {
  if (LIGHTS.n === LIGHTS.list.length) LIGHTS.list.push({ k: 0, a: 0, r: 0, t: 0, p: new Float64Array(8) });
  return LIGHTS.list[LIGHTS.n++];
}
/** Fenêtre allumée : quatre coins (x, y) lus dans q. @param {Float64Array} q @param {number} a */
export function pushWindow(q, a) { if (LIGHTS.mute) return; const L = next(); L.k = 0; L.a = a; L.p.set(q); }
/** Halo rond. @param {number} x @param {number} y @param {number} r @param {number} a */
export function pushDot(x, y, r, a) { if (LIGHTS.mute) return; const L = next(); L.k = 1; L.a = a; L.r = r; L.p[0] = x; L.p[1] = y; }
/** Faisceau de phare qui tourne. @param {number} x @param {number} y @param {number} a @param {number} t */
export function pushBeam(x, y, a, t) { if (LIGHTS.mute) return; const L = next(); L.k = 2; L.a = a; L.t = t; L.p[0] = x; L.p[1] = y; }

/** Dégradés unitaires (centre 0,0, rayon 1) par contexte : on les place avec translate/scale au lieu d'en créer un par lumière.
 * @type {WeakMap<CanvasRenderingContext2D,{dot:CanvasGradient,beam:CanvasGradient}>} */
const UNIT = new WeakMap();
/** @param {CanvasRenderingContext2D} ctx */
function unit(ctx) {
  let u = UNIT.get(ctx);
  if (!u) {
    const dot = ctx.createRadialGradient(0, 0, 0, 0, 0, 1); dot.addColorStop(0, 'rgba(255,220,140,.9)'); dot.addColorStop(1, 'rgba(255,220,140,0)');
    const beam = ctx.createRadialGradient(0, 0, 0, 0, 0, 1); beam.addColorStop(0, 'rgba(255,236,170,.9)'); beam.addColorStop(1, 'rgba(255,236,170,0)');
    u = { dot, beam }; UNIT.set(ctx, u);
  }
  return u;
}

/** Peint les lumières de l'image. @param {CanvasRenderingContext2D} ctx @param {number} tw largeur d'une case */
export function drawLights(ctx, tw) {
  const u = unit(ctx);
  ctx.save();
  for (let n = 0; n < LIGHTS.n; n++) {
    const L = LIGHTS.list[n], p = L.p;
    if (L.k === 0) {
      ctx.globalAlpha = L.a; ctx.shadowColor = '#ffcf6a'; ctx.shadowBlur = tw * .18;
      ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(p[2], p[3]); ctx.lineTo(p[4], p[5]); ctx.lineTo(p[6], p[7]); ctx.closePath();
      ctx.fillStyle = '#ffd98a'; ctx.fill();
    } else if (L.k === 1) {
      ctx.shadowBlur = 0; ctx.globalAlpha = L.a * .55;
      ctx.save(); ctx.translate(p[0], p[1]); ctx.scale(L.r, L.r); ctx.fillStyle = u.dot; ctx.beginPath(); ctx.arc(0, 0, 1, 0, 6.3); ctx.fill(); ctx.restore();
    } else {
      ctx.shadowBlur = 0; ctx.globalAlpha = L.a * .5;
      const a = L.t * .9, len = tw * 3.2, sp = .16;
      ctx.save(); ctx.translate(p[0], p[1]); ctx.scale(len, len); ctx.fillStyle = u.beam;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a - sp), Math.sin(a - sp) * .5); ctx.lineTo(Math.cos(a + sp), Math.sin(a + sp) * .5); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
}
