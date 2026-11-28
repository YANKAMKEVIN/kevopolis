// @ts-check
/**
 * Visuels peints avec Codex (dossier art/, prompts dans tools/art/prompts.json). Le fond de l'archipel
 * et les motifs des miniatures (mer, pavés) sont tirés du tableau d'ouverture par tools/art/archipel.py.
 * Le jeu reste jouable sans eux : tant qu'une image n'est pas chargée, le dessin
 * procédural d'origine prend le relais.
 */

export const ART_FILES = /** @type {const} */ ([
  'titre', 'carte_maison', 'carte_parc', 'carte_boutique', 'carte_atelier', 'carte_place', 'carte_phare',
  'archipel', 'motifs',
]);

/** @type {Map<string, HTMLImageElement>} */
const loaded = new Map();

/**
 * Charge tous les visuels. Se résout quand tout est chargé, ou au bout de `maxMs`
 * (une image lente ou absente ne bloque jamais le jeu).
 * @param {number} [maxMs]
 * @returns {Promise<number>} nombre d'images prêtes
 */
export function loadArt(maxMs = 4000) {
  const all = ART_FILES.map(name => new Promise(res => {
    const im = new Image();
    im.decoding = 'async';
    im.onload = () => { loaded.set(name, im); res(true); };
    im.onerror = () => res(false);
    im.src = `art/${name}.webp`;
  }));
  return Promise.race([
    Promise.all(all),
    new Promise(res => setTimeout(res, maxMs)),
  ]).then(() => loaded.size);
}

/**
 * L'image si elle est prête, sinon null.
 * @param {string} name
 * @returns {HTMLImageElement|null}
 */
export function art(name) { return loaded.get(name) || null; }

/** Les motifs peints de 128 px rangés côte à côte dans art/motifs.webp. */
export const MOTIFS = /** @type {const} */ (['eau', 'paves']);
/** @type {Map<string, HTMLCanvasElement>} */
const tiles = new Map();
/**
 * Un motif peint répétable pour ce contexte, ou null tant que l'image n'est pas prête.
 * @param {CanvasRenderingContext2D} c2 @param {typeof MOTIFS[number]} name
 * @returns {CanvasPattern|null}
 */
export function motif(c2, name) {
  const img = art('motifs'); if (!img) return null;
  let t = tiles.get(name);
  if (!t) {
    t = document.createElement('canvas'); t.width = t.height = 128;
    /** @type {CanvasRenderingContext2D} */ (t.getContext('2d')).drawImage(img, MOTIFS.indexOf(name) * 128, 0, 128, 128, 0, 0, 128, 128);
    tiles.set(name, t);
  }
  return c2.createPattern(t, 'repeat');
}
