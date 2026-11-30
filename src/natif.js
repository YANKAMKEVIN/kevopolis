// @ts-check
/** Applis Android et iOS (Capacitor) : retour et mise en arrière-plan. Dans le navigateur, rien ne change.
 * Retour : bouton retour d'Android, glisser depuis le bord gauche sur iOS. MainActivity (Android) et
 * KevViewController (iOS, ios/App/App/SceneDelegate.swift) envoient au document « kevretour », « kevpause » et « kevreprise » (les écouteurs du plugin
 * App peuvent être effacés par Capacitor au démarrage de la page). */
import { VERSION } from './rules.js';
import { etat } from './state.js';
import { $, btn } from './util.js';
import { openPanel } from './panels.js';
import { tutoOpen } from './tuto.js';
import { actionRetour } from './retour.js';
import { qualite } from './render/qualite.js';

/** Le pont natif de Capacitor, s'il existe (absent dans le navigateur). */
function capacitor() {
  const C = /** @type {any} */ (window).Capacitor;
  return C && typeof C.isNativePlatform === 'function' && C.isNativePlatform() ? C : null;
}

/** Vrai dans l'appli (Android ou iOS). */
export const isNative = () => !!capacitor();

/** @returns {import('./retour.js').EtatRetour} */
export function etatRetour() {
  const p = openPanel();
  return {
    panneau: /** @type {'intro'|'archi'|'end'|null} */ (p ? p.id : null),
    enJeu: !!etat.G && !etat.over,
    aide: etat.mode === 'help',
    tuto: tutoOpen(),
  };
}

/** Exécute l'action du bouton retour (sauf quitter). @param {import('./retour.js').ActionRetour} a */
export function appliquerRetour(a) {
  if (a === 'archiRetour') btn('archiBack').click();
  else if (a === 'reprendre') btn('playDaily').click();
  else if (a === 'finTuto') btn('tutoSkip').click();
  else if (a === 'accueil') { $('end').classList.add('hide'); btn('help').click(); }
}

export function initNatif() {
  const C = capacitor();
  if (!C) return;
  // Téléphone qui peine : résolution du canvas baissée d'elle-même (render/qualite.js).
  qualite.auto = true;
  document.documentElement.classList.add('natif', C.getPlatform && C.getPlatform() === 'ios' ? 'ios' : 'android');
  const App = typeof C.registerPlugin === 'function' ? C.registerPlugin('App') : C.Plugins && C.Plugins.App;
  document.addEventListener('kevretour', () => {
    const a = actionRetour(etatRetour());
    console.info(`KEVOPOLIS retour : ${a}`);
    // iOS ne laisse pas une appli se fermer elle-même (règle de l'App Store) : « quitter » n'y fait rien.
    if (a === 'quitter') { if (C.getPlatform() === 'android' && App && typeof App.exitApp === 'function') App.exitApp(); }
    else appliquerRetour(a);
  });
  // arrière-plan : son coupé tout de suite (visibilitychange peut n'arriver qu'au retour dans l'appli)
  document.addEventListener('kevpause', () => { if (etat.AC && etat.AC.state === 'running') etat.AC.suspend().catch(() => {}); });
  console.info(`KEVOPOLIS natif prêt v${VERSION}`);
}
