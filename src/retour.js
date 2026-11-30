// @ts-check
/** Bouton retour du téléphone (appli Android) : que fait-il selon ce qui est à l'écran ?
 * Logique pure, sans DOM, pour être testée sous Node. Elle suit Échap au clavier :
 * l'archipel revient en arrière, les règles rouvertes reprennent la partie, le tutoriel se passe. */

/** @typedef {'archiRetour'|'reprendre'|'accueil'|'finTuto'|'quitter'} ActionRetour */
/** @typedef {{panneau:'intro'|'archi'|'end'|null, enJeu:boolean, aide:boolean, tuto:boolean}} EtatRetour */

/** @param {EtatRetour} e @returns {ActionRetour} */
export function actionRetour(e) {
  if (e.panneau === 'archi') return 'archiRetour';
  // fin de partie : l'accueil (île du jour, archipel, île au hasard) ; de là, un retour quitte l'appli
  if (e.panneau === 'end') return 'accueil';
  if (e.panneau === 'intro') return e.aide && e.enJeu ? 'reprendre' : 'quitter';
  if (e.tuto) return 'finTuto';
  // en pleine partie : l'accueil s'ouvre par-dessus, la partie attend (un second retour la reprend)
  return 'accueil';
}
