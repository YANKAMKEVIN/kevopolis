// Mesures faites dans la page (passées à page.evaluate) : contraste réel de chaque texte visible, alpha composé,
// et taille des cibles tactiles. Les fonctions sont autonomes : elles ne lisent rien en dehors de la page.

/** Contraste de chaque texte visible. Chaque fond et chaque opacité des parents est composé ; ce qui est posé
 * sur une image ou sur le plateau est mesuré deux fois, sur la nuit la plus sombre et sur le jour le plus clair,
 * et l'on garde le pire des deux. Les boutons désactivés sont laissés de côté (exemption WCAG).
 * @param {string} [racine] sélecteur de la zone à mesurer
 * @returns {{texte:string,ou:string,ratio:number,px:number}[]} du moins lisible au plus lisible */
export function mesurerTextes(racine = 'body') {
  /** @param {string} css @returns {number[]} r, g, b, alpha */
  const rgba = css => { const m = css.match(/[\d.]+/g); if (!m) return [0, 0, 0, 0]; const v = m.map(Number); return [v[0], v[1], v[2], v.length > 3 ? v[3] : 1]; };
  /** @param {number[]} dessus @param {number} a @param {number[]} dessous */
  const poser = (dessus, a, dessous) => dessus.map((v, k) => v * a + dessous[k] * (1 - a));
  /** @param {number[]} c */
  const lum = c => { const f = (/** @type {number} */ v) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  /** @param {number[]} a @param {number[]} b */
  const contraste = (a, b) => { const [h, l] = [lum(a), lum(b)].sort((x, y) => y - x); return (h + 0.05) / (l + 0.05); };
  const FONDS = [[10, 15, 40], [255, 255, 255]];
  const out = [];
  const root = document.querySelector(racine);
  if (!root) return [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const vus = new Set();
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const el = n.parentElement, txt = (n.textContent || '').trim();
    if (!el || !txt || vus.has(el)) continue;
    vus.add(el);
    // [role=img] : dessin (étoiles pleines ou creuses, cernées), pas un texte
    if (el.closest('.hide, .sr, [hidden], [role=img], script, style, button:disabled')) continue;
    const cs = getComputedStyle(el), r = el.getBoundingClientRect();
    if (cs.visibility === 'hidden' || cs.display === 'none' || r.width === 0 || r.height === 0) continue;
    if (r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) continue;
    /** @type {HTMLElement[]} */ const chaine = [];
    for (let e = /** @type {HTMLElement|null} */ (el); e; e = e.parentElement) chaine.unshift(e);
    if (chaine.some(e => +getComputedStyle(e).opacity === 0)) continue;
    /** Couleur du texte et du fond rendus par le groupe k, posé sur `derriere`.
     * @param {number} k @param {number[]} derriere @returns {[number[],number[]]} */
    const peindre = (k, derriere) => {
      const s = getComputedStyle(chaine[k]), bg = rgba(s.backgroundColor), o = +s.opacity;
      const fond = poser(bg.slice(0, 3), bg[3], derriere);
      /** @type {[number[],number[]]} */ let paire;
      if (k === chaine.length - 1) { const c = rgba(s.color); paire = [poser(c.slice(0, 3), c[3], fond), fond]; } else paire = peindre(k + 1, fond);
      return [poser(paire[0], o, derriere), poser(paire[1], o, derriere)];
    };
    let ratio = 99;
    for (const f of FONDS) { const [t, b] = peindre(0, f); ratio = Math.min(ratio, contraste(t, b)); }
    out.push({ texte: txt.slice(0, 40), ou: (el.id ? '#' + el.id : el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : '')) + ' < ' + (el.parentElement?.id || el.parentElement?.className || ''), ratio: Math.round(ratio * 100) / 100, px: parseFloat(cs.fontSize) });
  }
  return out.sort((a, b) => a.ratio - b.ratio);
}

/** Boutons et liens visibles plus petits que `min` × `min` pixels CSS.
 * @param {number} [min] @returns {string[]} */
export function petitesCibles(min = 44) {
  return [...document.querySelectorAll('button, a[href], [role=button]')]
    .filter(b => { const s = getComputedStyle(b); return /** @type {HTMLElement} */ (b).offsetParent && !b.closest('.hide, [hidden]') && s.visibility !== 'hidden'; })
    .map(b => { const r = b.getBoundingClientRect(); return { nom: b.id || String(b.className), w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10 }; })
    .filter(b => b.w < min || b.h < min).map(b => `${b.nom} ${b.w}×${b.h}`);
}
