// @ts-check
/** Les mots de l'écran de fin (sans DOM, testé sous Node) : un titre de victoire qui change d'une partie à l'autre,
 * une phrase qui nomme ce que le joueur a réussi, et la prochaine récompense, montrée en dernier.
 * Sans étoile, c'est un échec : il est court, dit pourquoi, et « Rejouer cette île » relance en un toucher. */
import { T, hash } from './rules.js';

/** @typedef {import('./stats.js').Summary} Summary */
/** @typedef {import('./types.js').Mode} Mode */
/** Ce que l'on sait de la partie finie. `partie` : parties déjà finies avant celle-ci ; `ancien` : record précédent
 * de l'île (0 sans record) ; `ouvertes` : îles de l'archipel que cette partie vient d'ouvrir ; `fermee` : la prochaine
 * île encore fermée et les étoiles qui manquent ; `serie` : jours d'affilée sur l'île du jour, celui-ci compris.
 * @typedef {{sum:Summary,seed:string,partie:number,ancien:number,mode:Mode,ouvertes:string[],fermee:{nom:string,manque:number}|null,serie:number}} Fin */
/** @typedef {{victoire:boolean,titre:string,phrase:string,recompense:string}} Eloge */

/** Titres de victoire : on en change à chaque partie. @type {readonly string[]} */
export const TITRES = [
  'La ville s\'allume !', 'Quelle belle nuit !', 'Minuit en lumière', 'Bravo, architecte !',
  'L\'île rayonne', 'Une nuit étoilée', 'Du beau travail !', 'La baie scintille',
];
export const TITRE_ECHEC = 'La nuit reste sombre';
/** Écart entre deux éléments de l'écran de fin qui arrivent en file, en secondes. */
export const PAS_FILE = 0.3;

const RANG = ['première', 'deuxième', 'troisième'];
/** @param {number} n @param {string} mot */
const pl = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;

/** Titre de victoire : deux parties de suite n'ont jamais le même. @param {string} seed @param {number} partie */
export function titreVictoire(seed, partie) { return TITRES[(hash(seed) % TITRES.length + Math.max(0, partie)) % TITRES.length]; }

/** Pourquoi la première étoile a manqué : la cause la plus coûteuse, en une phrase. @param {Summary} sum */
export function pourquoi(sum) {
  const pire = sum.byType.filter(b => b.pts < 0).sort((a, b) => a.pts - b.pts)[0];
  if (pire) return `Tes ${T[pire.type].nom.toLowerCase()}s t'ont fait perdre ${pl(-pire.pts, 'habitant')}.`;
  const eteints = sum.built - sum.lit;
  if (eteints > 0) return eteints > 1 ? `${eteints} bâtiments éteints ne rapportent rien.` : 'Un bâtiment éteint ne rapporte rien.';
  if (!sum.wishes.some(w => w.done)) return 'Aucun vœu réalisé : chacun vaut 5 habitants.';
  return 'Rapproche les bâtiments qui s\'entraident.';
}

/** La phrase qui nomme la performance. @param {Fin} f */
function performance(f) {
  const { sum } = f, brillent = `${sum.lit} bâtiments sur ${sum.built} brillent dans la nuit`;
  if (f.ancien > 0 && sum.score > f.ancien) return `Nouveau record : ${pl(sum.score - f.ancien, 'habitant')} de plus que ton meilleur soir.`;
  if (sum.stars === 3) return `Une ville légendaire : ${brillent}.`;
  const voeux = sum.wishes.filter(w => w.done).length;
  if (voeux === sum.wishes.length && voeux > 0) return `Tous les vœux réalisés, et ${brillent}.`;
  if (sum.lit === sum.built && sum.built > 0) return `Pas une fenêtre éteinte : tes ${sum.built} bâtiments brillent tous.`;
  return `${sum.stars === 2 ? 'Une ville rayonnante' : 'Une jolie ville'} : ${brillent}.`;
}

/** La prochaine récompense : île ouverte, étoile suivante, île du lendemain. @param {Fin} f */
function recompense(f) {
  const { sum } = f, out = [];
  if (f.ouvertes.length) out.push(`Nouvelle île ouverte : ${f.ouvertes.join(', ')}.`);
  if (sum.stars === 0 && sum.next !== null) out.push(`La première étoile est à ${sum.score + sum.next} habitants.`);
  else if (sum.next !== null) out.push(`Encore ${pl(sum.next, 'habitant')} pour la ${RANG[sum.stars]} étoile.`);
  else {
    out.push('Les trois étoiles !');
    if (f.mode === 'archipel' && !f.ouvertes.length && f.fermee) out.push(`Encore ${f.fermee.manque} ★ pour ouvrir ${f.fermee.nom}.`);
  }
  if (f.mode === 'jour') out.push(f.serie > 1 ? `Demain, une nouvelle île : ${f.serie + 1} jours d'affilée si tu reviens.` : 'Demain, une nouvelle île.');
  return out.join(' ');
}

/** Les mots de l'écran de fin. @param {Fin} f @returns {Eloge} */
export function eloge(f) {
  const { sum } = f, victoire = sum.stars > 0;
  if (!victoire) {
    const manque = sum.next ?? 0;
    return { victoire, titre: TITRE_ECHEC, phrase: `Il manquait ${pl(manque, 'habitant')} pour la première étoile. ${pourquoi(sum)}`, recompense: recompense(f) };
  }
  return { victoire, titre: titreVictoire(f.seed, f.partie), phrase: performance(f), recompense: recompense(f) };
}
