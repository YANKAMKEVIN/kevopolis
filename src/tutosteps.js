// @ts-check
/** Tutoriel de première partie : les étapes et leur enchaînement (sans DOM).
 * Chaque étape montre une zone de l'écran (`cible`, un sélecteur) et attend soit le bouton « Suivant »,
 * soit une action du joueur (`attend`) : choisir une carte, poser un bâtiment. */

/** Ce qui fait avancer le tutoriel : le bouton Suivant, une carte choisie, un bâtiment posé.
 * @typedef {'suivant'|'carte'|'pose'} TutoEvent */
/** @typedef {{id:string,titre:string,txt:string,cible:string,attend:TutoEvent|null}} TutoStep */

/** @type {readonly TutoStep[]} */
export const STEPS = [
  { id: 'main', titre: 'Ta main', cible: '#hand', attend: 'carte',
    txt: 'Voici trois bâtiments. Choisis-en un en le touchant, ou avec les touches 1, 2, 3.' },
  { id: 'poser', titre: 'Construire', cible: '#c', attend: 'pose',
    txt: 'Pose-le sur une case libre de l\'île. Le chiffre affiché sur la case annonce les habitants gagnés ou perdus. Au doigt : touche une fois pour voir, une seconde fois pour poser. Au clavier : les flèches, puis Entrée.' },
  { id: 'heure', titre: 'Une heure passe', cible: '.clock', attend: null,
    txt: 'Chaque bâtiment fait avancer l\'horloge d\'une heure. À minuit, seuls les bâtiments heureux restent éclairés. Annuler (Z) reprend un coup.' },
  { id: 'voeux', titre: 'Les vœux', cible: '#goals', attend: null,
    txt: 'Réalise les trois vœux de l\'île : +5 habitants chacun. Bonne journée !' },
];

/** Étape suivante après un évènement ; STEPS.length quand le tutoriel est fini.
 * « Suivant » avance toujours ; une action n'avance que l'étape qui l'attend ;
 * poser un bâtiment pendant l'étape « main » la saute aussi (le joueur a compris).
 * @param {number} step @param {TutoEvent} ev @returns {number} */
export function advance(step, ev) {
  if (step < 0 || step >= STEPS.length) return STEPS.length;
  if (ev === 'suivant') return step + 1;
  const cur = STEPS[step];
  if (cur.attend === ev) return step + 1;
  if (ev === 'pose' && cur.attend === 'carte') return step + 2;
  return step;
}

/** Libellé du bouton principal (dernière étape : « C'est parti »). @param {number} step */
export const nextLabel = step => step >= STEPS.length - 1 ? 'C\'est parti' : 'Suivant';

/** « 2 / 4 ». @param {number} step */
export const counter = step => `${Math.min(step + 1, STEPS.length)} / ${STEPS.length}`;
