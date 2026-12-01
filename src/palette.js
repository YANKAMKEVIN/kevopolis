// @ts-check
/** Couleurs qui portent un sens dans le jeu (sans DOM). Les mêmes valeurs sont déclarées en jetons dans style.css ;
 * tests/unit/palette.test.mjs vérifie qu'elles restent égales, lisibles (4,5:1 au moins avec leur texte)
 * et distinctes pour un œil daltonien (ΔE d'au moins 10 en protanopie, deutéranopie et tritanopie).
 * Aucune ne porte seule une information : un gain a son « + », une perte son « − », un vœu réalisé sa coche. */

export const COULEURS = Object.freeze({
  /** Texte, et seule couleur d'action : le bouton principal de chaque écran. */
  encre: '#1d2433',
  /** Fond des panneaux : crème, jamais blanc pur. */
  papier: '#fffdf8',
  /** Habitants gagnés, vœu réalisé (toujours avec « + » ou « ✓ »). */
  gain: '#17694a',
  /** Habitants perdus (toujours avec « − »). */
  perte: '#c8372d',
  /** Coup qui ne change rien (« +0 »), texte secondaire. */
  neutre: '#5a6170',
  /** Étoiles gagnées (pleines ; les étoiles manquantes sont creuses). */
  or: '#f2b33d',
  /** Texte doré sur le crème, contour des étoiles. */
  orFonce: '#8a5a00',
  /** Pastille du tutoriel, liens discrets. */
  corailFonce: '#b84a32',
});

/** Couleur de la pastille d'un gain ou d'une perte d'habitants. @param {number} d */
export const couleurEffet = d => d > 0 ? COULEURS.gain : d < 0 ? COULEURS.perte : COULEURS.neutre;
