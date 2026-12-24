'use strict';
/* Intro personnalisée, montrée une seule fois par téléphone.
   Pour la retirer : enlever ce fichier, sa ligne dans index.html et son nom dans sw.js, puis lancer construire.py. */
{
const NOM = atob('RmFiaWFu');
const VU = 'bagou.intro.3', APERCU = typeof INTRO_APERCU !== 'undefined' && INTRO_APERCU;
const iphone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const installee = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
let dejaVue = false;
try { dejaVue = localStorage.getItem(VU) === 'oui'; } catch { /* stockage bloqué */ }

const STYLE = `
#intro{position:absolute;inset:0;z-index:20;display:flex;flex-direction:column;background:var(--f);color:var(--t);padding:calc(var(--tete) + 12px) 22px calc(var(--bas)*.7 + 18px);overflow:hidden;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;transition:transform .5s cubic-bezier(.7,0,.3,1)}
#intro.sort{transform:translateY(-102%)}
#intro .barres{flex:none;display:flex;gap:4px;height:4px;position:relative;z-index:3}
#intro .barres i{flex:1;border-radius:2px;background:color-mix(in srgb,var(--a) 30%,transparent);overflow:hidden}
#intro .barres b{display:block;height:100%;background:var(--a);transform-origin:left;transform:scaleX(0)}
#intro .barres .fait b{transform:none}
#intro .barres .joue b{animation:i-barre var(--d) linear forwards}
#intro.pause *{animation-play-state:paused!important}
#intro .haut{flex:none;display:flex;justify-content:space-between;align-items:center;min-height:44px;font-size:15px;font-weight:600;color:var(--a);position:relative;z-index:3}
#intro .haut button{min-height:44px;padding:0 0 0 20px;font-weight:700}
#intro .scene{flex:1;min-height:0;display:flex;flex-direction:column;gap:14px;position:relative}
#intro .geant{flex:1 1 0;min-height:90px;position:relative}
#intro .geant h2{position:absolute;inset:0;margin:0;font:400 100px/1 var(--titre);text-transform:uppercase;white-space:pre;display:flex;flex-direction:column;justify-content:center}
#intro .geant span{display:block;align-self:flex-start;line-height:.98;color:var(--a)}
#intro .geant span:nth-child(even){color:var(--b)}
#intro .geant .acc{padding-top:.17em}
#intro .dit{flex:none;font-size:20px;line-height:1.32;font-weight:600}
#intro .petit{flex:none;font-size:15px;font-weight:600;color:var(--a);text-align:center}
#intro .choix-i{flex:none;display:flex;gap:10px}
#intro .choix-i button{flex:1;min-height:58px;border-radius:29px;padding:0 14px;font-weight:700;font-size:17px;line-height:1.15;background:var(--a);color:var(--f)}
#intro .choix-i .vide{background:none;color:var(--a);box-shadow:inset 0 0 0 2px var(--a);flex:.7}
#intro .zone{position:absolute;top:calc(var(--tete) + 64px);bottom:0;z-index:2}
#intro .avant{left:0;width:30%}#intro .apres{right:0;width:70%}
#intro .zone:focus-visible{outline-offset:-6px}
/* scène « avant, après » */
#intro .vieux{flex:none;align-self:flex-start;position:relative;font:400 34px/1.25 var(--titre);padding:0 4px}
#intro .vieux::after{content:'';position:absolute;left:-4px;right:-4px;top:54%;height:7px;border-radius:4px;background:var(--b);transform-origin:left}
/* scène des cartes */
#intro .paquet{flex:1.15 1 0;min-height:190px;position:relative;align-self:stretch}
#intro .carte{position:absolute;inset:0 14% 0 14%;border-radius:22px;background:var(--cf);color:var(--ca);padding:16px;display:flex;flex-direction:column;justify-content:space-between;font:400 42px/1.1 var(--titre);text-transform:uppercase;box-shadow:0 10px 0 rgba(0,0,0,.14)}
#intro .carte>div{transform:scaleY(1.7);transform-origin:top}
#intro .carte em{align-self:flex-start;font:700 14px/1 var(--corps);text-transform:none;background:var(--ca);color:var(--cf);border-radius:17px;padding:10px 14px}
#intro .doigt{position:absolute;width:54px;height:54px;border-radius:50%;background:rgba(255,255,255,.55);border:3px solid #111;z-index:1}
/* scène du quiz */
#intro .question{flex:none;font:400 38px/1.22 var(--titre)}
#intro .question mark{background:var(--a);color:var(--f);padding:0 .2em}
#intro .rep{margin:0 -22px;flex:none;position:relative}
#intro .rep div{height:62px;display:flex;align-items:center;padding:0 22px;font:400 28px/1 var(--titre);background:var(--cf);color:var(--ca)}
/* scène des notifications */
#intro .notif{flex:none;display:flex;gap:12px;align-items:center;background:#fff;color:#111;border-radius:22px;padding:14px;font-size:15px;line-height:1.3;font-weight:500}
#intro .notif img{width:42px;height:42px;border-radius:10px;flex:none}
#intro .notif b{display:block;font-weight:700}
#intro .pluie span{position:absolute;top:0;font:400 40px/1 var(--titre);color:var(--b);opacity:0;pointer-events:none}
/* mouvements : tout a déjà sa place finale, l'animation ne fait qu'y amener */
#intro .tombe{animation:i-tombe .7s cubic-bezier(.2,1.35,.4,1) backwards;animation-delay:var(--q,0s)}
#intro .monte{animation:i-monte .5s ease-out backwards;animation-delay:var(--q,0s)}
#intro .tampon{animation:i-tampon .38s cubic-bezier(.2,1.5,.4,1) backwards;animation-delay:var(--q,0s)}
#intro .descend{animation:i-descend .6s cubic-bezier(.2,1.25,.4,1) backwards;animation-delay:var(--q,0s)}
#intro .glisse{animation:i-glisse .45s cubic-bezier(.2,1,.4,1) backwards;animation-delay:var(--q,0s)}
#intro .vieux::after{animation:i-raye .3s ease-in 1.5s backwards}
#intro .part{animation:i-part .55s cubic-bezier(.5,0,.8,.5) var(--q) forwards}
#intro .tape{animation:i-tape .5s ease-out var(--q) both}
#intro .eteint{animation:i-eteint .3s linear 3.1s forwards}
#intro .pluie span{animation:i-pluie var(--v) linear var(--q) infinite}
@keyframes i-barre{to{transform:none}}
@keyframes i-tombe{from{transform:translateY(-115vh) rotate(-7deg);visibility:hidden}}
@keyframes i-monte{from{transform:translateY(26px);opacity:0}}
@keyframes i-tampon{from{transform:scale(2.6) rotate(-12deg);opacity:0}}
@keyframes i-descend{from{transform:translateY(-115vh);visibility:hidden}}
@keyframes i-glisse{from{transform:translateX(105%);visibility:hidden}}
@keyframes i-raye{from{transform:scaleX(0)}}
@keyframes i-part{to{transform:translateX(150%) rotate(18deg);visibility:hidden}}
@keyframes i-tape{0%{transform:scale(1.9);opacity:0}45%{transform:scale(.8);opacity:1}75%{transform:scale(1);opacity:1}100%{transform:scale(1.1);opacity:0}}
@keyframes i-eteint{to{opacity:.32}}
@keyframes i-pluie{0%{transform:translateY(-12vh) rotate(0);opacity:1}100%{transform:translateY(105vh) rotate(220deg);opacity:1}}
@media (max-height:700px){#intro .dit{font-size:18px}#intro .question{font-size:33px}#intro .rep div{height:52px}#intro .scene{gap:10px}}
@media (prefers-reduced-motion:reduce){#intro .doigt,#intro .part,#intro .pluie{display:none}}
`;

/* ---------- Fabrique ---------- */
const h = (nom, attrs, ...dedans) => {
  const e = document.createElement(nom);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (k === 'c') e.className = v;
    else if (k === 'clic') e.addEventListener('click', v);
    else if (k === 's') for (const [p, x] of Object.entries(v)) e.style.setProperty(p, x);
    else e.setAttribute(k, v);
  }
  e.append(...dedans.flat().filter((x) => x || x === 0));
  return e;
};
const q = (s) => ({ '--q': s + 's' });
const nb = '\u00a0';
function geant(lignes, { mvt = 'tombe', debut = .15, pas = .16, place = [0, 1, .3] } = {}) {
  const t = h('h2', { 'aria-label': lignes.join(' ') }, lignes.map((l, i) => h('span', { c: mvt + (/[ÀÂÉÈÊÎÔÛÙ]/i.test(l) ? ' acc' : ''), s: q(debut + i * pas), 'aria-hidden': 'true' }, l)));
  const b = h('div', { c: 'geant' }, t);
  b.ajuste = () => {
    const L = b.clientWidth, H = b.clientHeight;
    if (!L || !H) return;
    t.style.fontSize = '100px';
    const s = [...t.children], larg = s.map((x) => { x.style.marginLeft = 0; return x.offsetWidth; }), haut = s.reduce((n, x) => n + x.offsetHeight, 0);
    const f = Math.min(L / Math.max(...larg), H / haut, 2.4);
    t.style.fontSize = f * 100 + 'px';
    t.style.transform = `scaleY(${Math.max(1, Math.min(lignes.length > 1 ? 1.8 : 3, H / (haut * f)))})`;
    s.forEach((x, i) => { x.style.marginLeft = Math.max(0, L - larg[i] * f) * place[i % place.length] + 'px'; });
  };
  return b;
}
const dit = (t, quand) => h('p', { c: 'dit monte', s: q(quand) }, t);
const carte = (lignes, f, a, classe, quand) => h('div', { c: 'carte ' + classe, s: { '--cf': f, '--ca': a, ...q(quand) } }, h('div', {}, lignes.map((l) => h('div', {}, l))), h('em', {}, 'À apprendre'));
const reponse = (mot, f, a, quand, eteint) => h('div', { c: 'glisse', s: { '--cf': f, '--ca': a, ...q(quand) } }, h('span', { c: eteint ? 'eteint' : '' }, mot));
const notif = (titre, texte, quand) => h('div', { c: 'notif descend', s: q(quand) }, h('img', { src: 'icone-192.png', alt: '' }), h('p', {}, h('b', {}, titre), texte));

/* ---------- Les scènes : couleurs (fond, a, b, texte), durée en secondes, contenu ---------- */
const SCENES = [
  { p: ['#1737e6', '#ffd0e0', '#ffffff', '#ffffff'], tete: 'Message personnel', fait: () => [
    geant(["c'est", 'toi,', NOM + nb + '?'], { place: [0, 1, 0] }),
    dit("Bagou a quelque chose à te dire. Si tu n'es pas " + NOM + ', circule, il n’y a rien à voir.', .9),
    h('div', { c: 'choix-i monte', s: q(1.2) }, h('button', { clic: () => va(1) }, "Oui, c'est moi"), h('button', { c: 'vide', clic: finit }, 'Non'))
  ] },
  { p: ['#c9164f', '#ffe14d', '#ffffff', '#ffffff'], d: 8, tete: 'Nom propre, très courant', fait: () => [
    geant([NOM]),
    dit('Être humain sur le point de parler beaucoup mieux que ses potes.', 1.1),
    dit(`«${nb}${NOM} a sorti “nonobstant” à table. Un long silence a suivi.${nb}»`, 2.9)
  ] },
  { p: ['#ffc928', '#1b1035', '#b80f45', '#1b1035'], d: 7.5, tete: 'Avant, après', fait: () => [
    h('p', { c: 'vieux monte', s: q(.2) }, "C'est un truc de ouf."),
    geant(['époustouflant'], { mvt: 'tampon', debut: 2 }),
    dit("Voilà l'idée. Un mot à la fois, et sans devenir insupportable.", 3.2)
  ] },
  { p: ['#ffb3d1', '#1737e6', '#a80f3b', '#1b1035'], d: 9, tete: 'Le principe', fait: () => [
    geant(['chaque', 'jour'], { place: [0, 1] }),
    h('div', { c: 'paquet monte', s: q(.5) },
      carte(['flagorneur'], '#0f6e44', '#ffd84a', '', 0), carte(['bredouille'], '#5320ab', '#d3f55a', 'part', 4.1), carte(['furtif'], '#1737e6', '#ffd0e0', 'part', 2.3),
      h('i', { c: 'doigt tape', s: { left: '24%', bottom: '10px', ...q(1.8) } }), h('i', { c: 'doigt tape', s: { left: '24%', bottom: '10px', ...q(3.6) } })),
    dit(`Tu apprends le mot, ou tu le connais déjà. Mal cliqué${nb}? La flèche en haut te ramène en arrière.`, 1)
  ] },
  { p: ['#ff6a3d', '#2a0b1c', '#7a0f3c', '#2a0b1c'], d: 8.5, tete: 'Le quiz', fait: () => [
    geant(['on', 'vérifie'], { place: [0, 0] }),
    h('p', { c: 'question monte', s: q(.6) }, `Ce soir, ${NOM} a du `, h('mark', {}, `${nb}?${nb}`), ' à revendre.'),
    h('div', { c: 'rep' }, reponse('fromage', '#ffd0e0', '#2a0b1c', 1, true), reponse('retard', '#ffc928', '#2a0b1c', 1.12, true), reponse('bagou', '#1737e6', '#ffffff', 1.24), h('i', { c: 'doigt tape', s: { left: '96px', bottom: '4px', ...q(2.8) } })),
    dit('Dix questions, 60 secondes ou 3 vies. Les excuses ne comptent pas comme des réponses.', 3.3)
  ] },
  { p: ['#2a0b1c', '#ff9166', '#ffd0e0', '#ffffff'], d: 9.5, tete: 'Les notifications', fait: () => [
    notif('Procrastiner', 'Remettre sans arrêt au lendemain.', .4),
    notif('Obtempérer', `Obéir sans discuter. «${nb}${NOM} finit par obtempérer et ouvrir l'appli.${nb}»`, 2.2),
    geant(['on sait', 'où te', 'trouver'], { debut: 3.4, place: [0, .5, 1] }),
    dit(`Des mots arrivent dans la journée. Tu choisis les heures dans Mes mots, puis Réglages.`, 4.2)
  ] },
  { p: ['#c9f24e', '#1b1035', '#5f1cc0', '#1b1035'], tete: 'Cadeau de ton poteau', fait: () => [
    h('div', { c: 'pluie', 'aria-hidden': 'true' }, [...'ÉÇÀÛŒÊÙÎÉÇÔÈ'].map((l, i) => h('span', { s: { left: (i * 29 + 5) % 92 + '%', '--v': 3.4 + (i * 7 % 5) * .55 + 's', '--q': -(i * .83 % 4) + 's' } }, l))),
    geant(['à toi,', NOM], { place: [0, 1] }),
    dit(`Premier défi${nb}: place «${nb}nonobstant${nb}» dans une conversation aujourd'hui. Bon courage.`, 1),
    h('div', { c: 'choix-i monte', s: q(1.4) }, h('button', { clic: finit }, "J'y vais, nonobstant la flemme"), h('button', { c: 'vide', clic: () => va(1) }, 'Revoir'))
  ] }
];

/* ---------- Déroulé, comme une story ---------- */
let intro = null, ici = 0, appui = 0, fondAppli = '';
/* La page derrière prend la couleur de la scène : l'iPhone s'en sert pour teinter le haut et le bas de l'écran. */
const racine = document.documentElement.style, meta = document.querySelector('meta[name=theme-color]');
const teinte = (c) => { racine.setProperty('--fond', c); meta.content = c; };
const veille = new ResizeObserver((l) => { for (const x of l) x.target.ajuste?.(); });
function va(n) {
  if (n < 0 || n >= SCENES.length) return;
  ici = n;
  const s = SCENES[n], film = n > 0 && n < SCENES.length - 1;
  ['--f', '--a', '--b', '--t'].forEach((v, i) => intro.style.setProperty(v, s.p[i]));
  intro.style.setProperty('--d', (s.d || 1) + 's');
  teinte(s.p[0]);
  const barres = h('div', { c: 'barres', 'aria-hidden': 'true' }, n > 0 && SCENES.slice(1).map((_, i) => h('i', { c: i + 1 < n || (i + 1 === n && !film) ? 'fait' : i + 1 === n ? 'joue' : '' }, h('b'))));
  barres.addEventListener('animationend', (e) => { if (e.animationName === 'i-barre') va(n + 1); });
  const passer = h('button', { clic: finit }, 'Passer');
  intro.classList.remove('pause');
  intro.replaceChildren(barres, h('div', { c: 'haut' }, h('span', {}, s.tete), n < SCENES.length - 1 && n > 0 && passer),
    h('div', { c: 'scene' }, s.fait(), film && h('p', { c: 'petit' }, 'Touche pour la suite')),
    ...(film ? [h('button', { c: 'zone avant', 'aria-label': 'Scène précédente', clic: () => touche(-1) }), h('button', { c: 'zone apres', 'aria-label': 'Scène suivante', clic: () => touche(1) })] : []));
  veille.disconnect();
  for (const g of intro.querySelectorAll('.geant')) { g.ajuste(); veille.observe(g); }
}
/* Appui bref : scène d'avant ou d'après. Appui long : pause, le temps de lire. */
function touche(sens) { const long = appui && Date.now() - appui > 350; appui = 0; if (!long) va(ici + sens); }
function finit() {
  try { localStorage.setItem(VU, 'oui'); } catch { /* tant pis, elle reviendra */ }
  veille.disconnect();
  teinte(fondAppli);
  intro.classList.add('sort');
  const fin = intro;
  setTimeout(() => { fin.remove(); if (APERCU) lance(); }, APERCU ? 1400 : 520);
}
function lance() {
  fondAppli = getComputedStyle(document.documentElement).getPropertyValue('--fond').trim();
  intro = h('section', { id: 'intro', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Introduction' });
  intro.addEventListener('pointerdown', () => { appui = Date.now(); intro.classList.add('pause'); });
  for (const x of ['pointerup', 'pointercancel', 'pointerleave']) intro.addEventListener(x, () => intro.classList.remove('pause'));
  intro.addEventListener('contextmenu', (e) => e.preventDefault());
  document.getElementById('app').append(intro);
  va(0);
  document.fonts?.ready.then(() => { for (const g of intro.querySelectorAll('.geant')) g.ajuste(); });
}
/* Dans Safari, on laisse d'abord installer l'appli : l'intro l'attendra derrière l'icône. */
if (APERCU || (!dejaVue && !(iphone && !installee))) {
  document.head.append(h('style', {}, STYLE));
  lance();
}
}
