// @ts-check
/** Tutoriel de première partie : les étapes et leur enchaînement (sans DOM).
 * Chaque étape montre une zone de l'écran (`cible`, un sélecteur) et attend soit le bouton « Suivant »,
 * soit une action du joueur (`attend`) : choisir une carte, poser un bâtiment. */

/** Ce qui fait avancer le tutoriel : le bouton Suivant, une carte choisie, un bâtiment posé.
 * @typedef {'suivant'|'carte'|'pose'} TutoEvent */
/** `txt` vaut pour le doigt ; `clavier`, s'il existe, s'ajoute seulement quand on joue au clavier et à la souris.
 * @typedef {{id:string,titre:string,txt:string,clavier?:string,cible:string,attend:TutoEvent|null}} TutoStep */

/** @type {readonly TutoStep[]} */
export const STEPS = [
  { id: 'main', titre: 'Ta main', cible: '#hand', attend: 'carte',
    txt: 'Voici trois bâtiments. Touche celui que tu veux poser.', clavier: 'Au clavier : 1, 2, 3.' },
  { id: 'poser', titre: 'Construire', cible: '#c', attend: 'pose',
    txt: 'Pose-le sur une case libre : le chiffre annonce les habitants gagnés ou perdus. Touche une fois pour voir, une seconde pour poser.', clavier: 'Au clavier : flèches, puis Entrée.' },
  { id: 'heure', titre: 'Une heure passe', cible: '.clock', attend: null,
    txt: 'Chaque bâtiment fait avancer l\'horloge d\'une heure. À minuit, seuls les bâtiments heureux restent éclairés. Le bouton ↶ reprend un coup.', clavier: 'Au clavier : Z.' },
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

/** Texte d'une étape : la consigne au doigt, plus les touches seulement pour qui joue au clavier.
 * @param {TutoStep} s @param {boolean} clavier @returns {string} */
export const texte = (s, clavier) => clavier && s.clavier ? `${s.txt} ${s.clavier}` : s.txt;

/** Libellé du bouton principal (dernière étape : « C'est parti »). @param {number} step */
export const nextLabel = step => step >= STEPS.length - 1 ? 'C\'est parti' : 'Suivant';

/** « 2 / 4 ». @param {number} step */
export const counter = step => `${Math.min(step + 1, STEPS.length)} / ${STEPS.length}`;
