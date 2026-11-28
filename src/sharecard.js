// @ts-check
/** Image de partage du score (sans DOM) : cadrage de la ville sur l'écran, nom du fichier,
 * choix entre le partage du téléphone et le téléchargement, dessin de la carte. */

/** Taille de l'image partagée : un portrait 4:5, bien reçu par les messageries et réseaux. */
export const CARD_W = 1080, CARD_H = 1350;

/** @typedef {{x:number,y:number,w:number,h:number}} Rect */
/** Ce que dit la carte. @typedef {{label:string,score:number,stars:number,lit:number,built:number}} CardData */

/**
 * Rectangle (pixels CSS) qui contient toute la terre de l'île telle qu'elle est dessinée à l'écran,
 * bâtiments compris (ils montent jusqu'à ~2,4 hauteurs de case au-dessus du sol), avec une marge.
 * @param {{land:boolean}[]} cells @param {number} n côté de la grille
 * @param {{OX:number,OY:number,TW:number,TH:number}} geo @param {number} [pad]
 * @returns {Rect|null} null s'il n'y a pas de terre
 */
export function landBounds(cells, n, geo, pad = 16) {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  cells.forEach((c, i) => {
    if (!c.land) return;
    const x = i % n, y = (i / n) | 0, cx = geo.OX + (x - y) * geo.TW / 2, cy = geo.OY + (x + y + 1) * geo.TH / 2;
    x0 = Math.min(x0, cx - geo.TW / 2); x1 = Math.max(x1, cx + geo.TW / 2);
    y0 = Math.min(y0, cy - geo.TH * 2.4); y1 = Math.max(y1, cy + geo.TH * .9);
  });
  if (x0 === Infinity) return null;
  return { x: x0 - pad, y: y0 - pad, w: x1 - x0 + 2 * pad, h: y1 - y0 + 2 * pad };
}

/** Le plus grand rectangle de proportions `src` qui tient dans `box`, centré. @param {Rect} src @param {Rect} box @returns {Rect} */
export function fitRect(src, box) {
  const k = Math.min(box.w / src.w, box.h / src.h), w = src.w * k, h = src.h * k;
  return { x: box.x + (box.w - w) / 2, y: box.y + (box.h - h) / 2, w, h };
}

/** Nom du fichier : « kevopolis-ile-du-28-novembre-ronde-57.png » (sans accents ni espaces).
 * @param {string} label @param {number} score */
export function shareFileName(label, score) {
  const slug = label.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48);
  return `kevopolis-${slug ? slug + '-' : ''}${score}.png`;
}

/** 'share' si le navigateur sait partager ce fichier (Web Share API, niveau 2), sinon 'download'.
 * @param {{share?:Function,canShare?:(d:{files:File[]})=>boolean}|undefined} nav @param {File} file
 * @returns {'share'|'download'} */
export function shareMethod(nav, file) {
  try { return nav && typeof nav.share === 'function' && typeof nav.canShare === 'function' && nav.canShare({ files: [file] }) ? 'share' : 'download'; } catch { return 'download'; }
}

/** Étoiles pleines puis vides. @param {number} st */
export const starLine = st => '★'.repeat(st) + '☆'.repeat(3 - st);

/** Petites étoiles du ciel, toujours aux mêmes places (graine fixe). @param {number} n @returns {[number,number,number][]} */
export function skyDots(n = 70) {
  let s = 12345; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: n }, () => [r() * CARD_W, r() * CARD_H * .55, .6 + r() * 1.8]);
}

/**
 * Dessine la carte de partage : ciel de nuit, la ville telle qu'elle brille à minuit, le score et les étoiles.
 * @param {CanvasRenderingContext2D} c @param {CardData} data
 * @param {{img:CanvasImageSource,src:Rect}|null} city la ville (zone `src` de l'image `img`, en pixels de l'image)
 */
export function drawCard(c, data, city) {
  const W = CARD_W, H = CARD_H, sky = c.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#0b1029'); sky.addColorStop(.55, '#1b2a5a'); sky.addColorStop(1, '#3a2f5c');
  c.fillStyle = sky; c.fillRect(0, 0, W, H);
  c.fillStyle = 'rgba(255,248,225,.75)';
  for (const [x, y, r] of skyDots()) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); }
  // la ville
  if (city) { const f = fitRect(city.src, { x: 60, y: 270, w: W - 120, h: 720 }); c.drawImage(city.img, city.src.x, city.src.y, city.src.w, city.src.h, f.x, f.y, f.w, f.h); }
  // textes
  c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  c.fillStyle = '#fff8e8'; c.font = '700 84px Outfit, system-ui, sans-serif'; c.fillText('Kevopolis', W / 2, 140);
  c.fillStyle = 'rgba(255,248,232,.72)'; c.font = '500 40px Outfit, system-ui, sans-serif'; c.fillText(data.label, W / 2, 205, W - 120);
  c.fillStyle = '#fff8e8'; c.font = '700 150px Outfit, system-ui, sans-serif'; c.fillText(String(data.score), W / 2, 1190);
  c.fillStyle = 'rgba(255,248,232,.8)'; c.font = '500 40px Outfit, system-ui, sans-serif'; c.fillText('habitants à minuit', W / 2, 1240);
  c.fillStyle = '#f2b33d'; c.font = '600 64px Outfit, system-ui, sans-serif'; c.fillText(starLine(data.stars), W / 2, 1052);
  c.fillStyle = 'rgba(255,248,232,.6)'; c.font = '400 32px Outfit, system-ui, sans-serif';
  c.fillText(`${data.lit} bâtiment${data.lit > 1 ? 's' : ''} sur ${data.built} brillent dans la nuit`, W / 2, 1300, W - 120);
}
