// @ts-check
/** Habillage « carte postale » côté page : le cachet de l'accueil porte la date du jour, celui de l'écran de fin
 * oblitère la carte à minuit. Les cachets sont redessinés quand la police est prête et quand un panneau s'ouvre,
 * jamais à chaque image. Le reste de l'habillage est en CSS (carte-postale.css). */
import { cachet, legende } from './poste.js';
import { dessinerCachet } from './render/cachet.js';
import { etat } from './state.js';
import { $ } from './util.js';

const jour = /** @type {HTMLCanvasElement} */ ($('cachetJour')), fin = /** @type {HTMLCanvasElement} */ ($('cachetFin'));

/** Redessine les deux cachets à la date locale. @param {Date} [d] */
export function majCachets(d = new Date()) {
  dessinerCachet(jour, cachet(d));
  dessinerCachet(fin, cachet(d, etat.spec && etat.spec.mode !== 'jour' ? legende(etat.spec.mode) : legende('jour', true)));
}

majCachets();
// la police arrive après le premier dessin : on recommence une fois
if (document.fonts) document.fonts.ready.then(() => majCachets());
// un panneau s'ouvre (accueil rouvert le lendemain, écran de fin) : la date et la légende sont à jour
const veille = new MutationObserver(() => majCachets());
for (const id of ['intro', 'end']) veille.observe($(id), { attributes: true, attributeFilter: ['class'] });
