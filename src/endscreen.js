// @ts-check
/** Écran de fin : titre qui change (src/praise.js), score, étoiles et barre des seuils, phrase qui nomme la performance,
 * bilan par bâtiment, vœux, meilleur coup, record de l'île, semaine de l'île du jour, puis la prochaine récompense.
 * Les éléments arrivent en file, un toutes les 300 ms ; les boutons sont là tout de suite (la main n'attend jamais). */
import { T } from './rules.js';
import { etat } from './state.js';
import { recordScore, save } from './save.js';
import { summarize, barPos, shareText } from './stats.js';
import { lastDays, streak } from './daily.js';
import { archipelStars, nextLevel, unlocked, LEVELS } from './archipel.js';
import { PAS_FILE, eloge } from './praise.js';
import { icon } from './render/icons.js';
import { endHook, toast } from './ui.js';
import { openArchipel, start, levelSpec, renderDailyInfo } from './menu.js';
import { $, btn, esc } from './util.js';
import { chord } from './audio.js';
import { shareImage } from './share.js';

/** Les groupes de l'écran de fin, dans l'ordre où ils arrivent ; la prochaine récompense ferme la file. */
const FILE = [['endSur', 'endTitle'], ['endScore', 'endDetail'], ['endStars', 'endBar'], ['endMsg'], ['endBreak'], ['endWishes'], ['endMove', 'endBest'], ['endWeek', 'endStreak'], ['endNext']];
/** Fait arriver les éléments en file : chaque groupe non vide reçoit son rang (--i), l'animation repart de zéro. */
function enFile() {
  let i = 0;
  for (const groupe of FILE) {
    const els = groupe.map(id => $(id)).filter(e => !e.classList.contains('hide') && (e.textContent !== '' || e.children.length > 0));
    for (const e of els) { e.classList.remove('file'); e.style.setProperty('--i', String(i)); }
    if (els.length) i++;
  }
  void $('end').offsetWidth; // l'animation repart même si l'écran de fin vient d'être montré
  for (const groupe of FILE) for (const id of groupe) { const e = $(id); if (e.style.getPropertyValue('--i') !== '') e.classList.add('file'); }
  $('end').style.setProperty('--pas', PAS_FILE + 's');
}
const WD = new Intl.DateTimeFormat('fr-FR', { weekday: 'narrow' });

/** Affiche l'écran de fin et enregistre la partie. */
export function showEnd() {
  const g = etat.G, sum = summarize(g), s = sum.score, st = sum.stars, spec = etat.spec;
  const day = spec.mode === 'jour' ? spec.seed.replace(/^jour-/, '') : null;
  const starsBefore = archipelStars(save.best);
  const partie = save.games;
  const best = recordScore(g.seedStr, s, day);
  const opened = LEVELS.filter(l => l.need > starsBefore && l.need <= archipelStars(save.best));
  const fermee = LEVELS.find(l => !unlocked(l, save.best));
  const mots = eloge({
    sum, seed: g.seedStr, partie, ancien: best, mode: spec.mode, ouvertes: opened.map(l => l.nom),
    fermee: fermee ? { nom: fermee.nom, manque: fermee.need - archipelStars(save.best) } : null, serie: day ? streak(save.days, day) : 0,
  });
  $('endSur').textContent = spec.mode === 'archipel' ? `Minuit · ${spec.label}` : 'Minuit à Kevopolis';
  $('endTitle').textContent = mots.titre;
  $('end').classList.toggle('echec', !mots.victoire);
  $('endScore').textContent = String(s);
  $('endDetail').textContent = `habitants · ${sum.base} par les bâtiments, ${sum.bonus} par ${sum.bonus / 5} vœu${sum.bonus > 5 ? 'x' : ''}`;
  // étoile gagnée : pleine ; étoile manquante : creuse (la forme le dit, pas seulement la teinte)
  $('endStars').innerHTML = [0, 1, 2].map(k => `<span class="${k < st ? '' : 'off'}">★</span>`).join('');
  $('endStars').setAttribute('aria-label', `${st} étoile${st > 1 ? 's' : ''} sur 3`);
  // barre des seuils
  $('endFill').style.width = (barPos(s, g.stars) * 100).toFixed(1) + '%';
  $('endTicks').innerHTML = g.stars.map((v, k) => `<span style="left:${(barPos(v, g.stars) * 100).toFixed(1)}%" class="${k < st ? 'on' : ''}">${v}</span>`).join('');
  $('endNext').textContent = mots.recompense;
  $('endMsg').textContent = mots.phrase;
  // bilan par bâtiment
  $('endBreak').innerHTML = sum.byType.map(b => `<li><canvas data-t="${b.type}"></canvas><span>${b.n} × ${T[b.type].nom.toLowerCase()}</span><b class="${b.pts < 0 ? 'neg' : ''}">${b.pts > 0 ? '+' : b.pts < 0 ? '−' : ''}${Math.abs(b.pts)}</b></li>`).join('');
  $('endBreak').querySelectorAll('canvas').forEach(c => icon(/** @type {HTMLCanvasElement} */ (c), /** @type {import('./types.js').Kind} */ (/** @type {HTMLElement} */ (c).dataset.t)));
  $('endWishes').innerHTML = sum.wishes.map(w => `<li class="${w.done ? 'ok' : ''}"><i>${w.done ? '✓' : ''}</i><span>${esc(w.txt)}</span><b>${w.done ? '+5' : ''}</b></li>`).join('');
  const bm = etat.bestMove;
  $('endMove').textContent = bm && bm.d > 0 ? `Meilleur coup : ${T[bm.type].nom.toLowerCase()} à ${bm.hour} h, +${bm.d}.` : '';
  $('endBest').textContent = s > best && best > 0 ? `Nouveau record sur cette île (ancien : ${best}).` : best > 0 ? `Record sur cette île : ${Math.max(best, s)}.` : 'Premier score enregistré sur cette île.';
  // île du jour : la semaine et la série
  const week = $('endWeek');
  week.classList.toggle('hide', !day);
  if (day) {
    week.innerHTML = lastDays(save.days, day).map(x => {
      const [y, m, d] = x.day.split('-').map(Number);
      return `<span class="${x.score === null ? 'off' : ''}${x.day === day ? ' now' : ''}" title="${x.day}"><small>${WD.format(new Date(y, m - 1, d))}</small>${x.score ?? '·'}</span>`;
    }).join('');
    const n = streak(save.days, day);
    $('endStreak').textContent = n > 1 ? `Série : ${n} jours d'affilée sur l'île du jour.` : '';
  } else $('endStreak').textContent = '';
  // archipel : île suivante, îles nouvellement ouvertes
  const nx = spec.mode === 'archipel' && spec.level ? nextLevel(spec.level, save.best) : null;
  const nextB = btn('next');
  nextB.classList.toggle('hide', !nx);
  // une seule couleur d'action : « Île suivante » si elle existe, sinon « Rejouer cette île »
  // (sans étoile, c'est « Rejouer » qui reste le bouton principal : l'échec se relance en un toucher)
  btn('again').classList.toggle('alt', !!nx && mots.victoire); nextB.classList.toggle('alt', !mots.victoire);
  if (nx) { nextB.textContent = `Île suivante : ${nx.nom}`; nextB.onclick = () => start(levelSpec(nx.id)); }
  btn('toArchi').classList.toggle('hide', spec.mode !== 'archipel');
  if (opened.length) setTimeout(() => toast(`Nouvelle île ouverte : ${opened.map(l => l.nom).join(', ')}`), 900);
  $('intro').classList.add('hide'); $('archi').classList.add('hide'); etat.mode = null;
  enFile();
  $('end').classList.remove('hide'); chord(); renderDailyInfo();
  btn('copy').onclick = () => {
    const txt = shareText(etat.label, s, st);
    if (navigator.clipboard) navigator.clipboard.writeText(txt).then(() => toast('Score copié'), () => toast(txt)); else toast(txt);
  };
  btn('shareImg').onclick = () => {
    shareImage(shareText(etat.label, s, st)).then(
      how => { if (how !== 'annule') toast(how === 'share' ? 'Image partagée' : 'Image enregistrée'); },
      () => toast('Image impossible à créer'));
  };
}
btn('toArchi').onclick = () => openArchipel('end');
endHook.show = showEnd;
