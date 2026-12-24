'use strict';
/* Bagou. Les mots sont dans mots.js (fabriqué par construire.py). Tout est gardé sur le téléphone. */
{
const NATURES = { adj: 'Adjectif', nm: 'Nom masculin', nf: 'Nom féminin', n: 'Nom', v: 'Verbe', adv: 'Adverbe', loc: 'Expression' };
const NIVEAUX = { 1: 'Courant', 2: 'Soutenu', 3: 'Recherché' };
/* Une palette par thème : fond, syllabes paires, syllabes impaires, texte, texte sur bouton. */
const PALETTES = [
  ['#1737e6', '#ffd0e0', '#ffffff', '#ffffff', '#0d1f8c'],
  ['#c9164f', '#ffe14d', '#ffffff', '#ffffff', '#6d0528'],
  ['#ff6a3d', '#2a0b1c', '#7a0f3c', '#2a0b1c', '#ffb59c'],
  ['#ffc928', '#1b1035', '#b80f45', '#1b1035', '#ffc928'],
  ['#2a0b1c', '#ff9166', '#ffd0e0', '#ffffff', '#2a0b1c'],
  ['#ffb3d1', '#1737e6', '#a80f3b', '#1b1035', '#ffffff'],
  ['#0aa5ad', '#06222b', '#ffffff', '#06222b', '#8fe6ea'],
  ['#5320ab', '#d3f55a', '#ffffff', '#ffffff', '#2f0f68'],
  ['#d42a12', '#ffffff', '#ffd84a', '#ffffff', '#a81c08'],
  ['#0f6e44', '#ffd84a', '#ffffff', '#ffffff', '#0a4229'],
  ['#c9f24e', '#1b1035', '#5f1cc0', '#1b1035', '#c9f24e']
];
const PAGE = ['#1737e6', '#ffffff', '#ffffff', '#ffffff', '#1737e6']; /* écrans de liste et de réglages */
const PLACEMENTS = [[0, 1, .15, 1], [0, .33, .66, 1], [0, 0, 0, 0], [1, .6, .3, 0], [0, 1, 1, 0], [.5, 0, 1, .5]];
const INTERVALLES = [0, 1, 3, 7, 14, 30, 90]; /* jours avant la prochaine révision, selon la case */
const ACQUIS = 5;
const SESSION = 12;
const CLE = 'bagou.v1';

const W = MOTS.map((m) => ({ syl: m[0].split('/'), mot: m[0].replaceAll('/', ''), nat: m[1], niv: m[2], th: m[3], def: m[4], ex: m[5], simple: m[6] }));
const PAR_MOT = new Map(W.map((w) => [w.mot, w]));

/* ---------- Petits outils ---------- */
const $ = (id) => document.getElementById(id);
const vue = $('vue'), fiche = $('fiche'), onglets = $('onglets');
const jourDe = (t) => { const d = new Date(t); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
const aujourdhui = () => jourDe(Date.now());
const hasard = (t) => t[Math.floor(Math.random() * t.length)];
const melange = (t) => { t = [...t]; for (let i = t.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [t[i], t[j]] = [t[j], t[i]]; } return t; };
const nu = (s) => s.toLowerCase().replaceAll('œ', 'oe').replaceAll('æ', 'ae').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const serre = (s) => nu(s).replace(/^(se |s['’])/, '').replace(/[^a-z]/g, '');
const pluriel = (n, un, des) => `${n} ${n > 1 ? des : un}`;
const annonce = (t) => { $('annonce').textContent = t; };
const empreinte = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.codePointAt(0)) >>> 0; return h; };

function el(nom, attrs, ...enfants) {
  const e = document.createElement(nom);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === false || v == null) continue;
    if (k === 'clic') e.addEventListener('click', v);
    else if (k === 'style') for (const [p, x] of Object.entries(v)) e.style.setProperty(p, x);
    else if (k === 'classe') e.className = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...enfants.flat().filter((x) => x != null && x !== false).map((x) => (typeof x === 'string' ? insecable(x) : x)));
  return e;
}
/* Typographie française : pas de « : » ni de « ? » tout seul en début de ligne. */
function insecable(s) { return s.replace(/ ([:;?!»%])/g, '\u00a0$1').replace(/« /g, '«\u00a0'); }
const DESSINS = {
  son: 'M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a7.800 7.800 0 0 1 0 11',
  croix: 'M6 6l12 12M18 6L6 18',
  retour: 'M9 14L4 9l5-5M4 9h10a5.500 5.500 0 0 1 0 11h-4',
  reglages: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.500v5M9 14.500v5'
};
function icone(nom) {
  const ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg'), p = document.createElementNS(ns, 'path');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'i'); s.setAttribute('aria-hidden', 'true');
  p.setAttribute('d', DESSINS[nom]); s.append(p); return s;
}
const variables = (p) => ({ '--fond': p[0], '--a': p[1], '--b': p[2], '--texte': p[3], '--surbtn': p[4] });
function couleurs(p) {
  for (const [k, v] of Object.entries(variables(p))) document.documentElement.style.setProperty(k, v);
  document.querySelector('meta[name=theme-color]').content = p[0];
}

/* ---------- Mémoire ---------- */
const neuf = () => ({ v: 1, pret: false, regl: { tri: 1, niv: [2, 3], th: THEMES.map((_, i) => i), parJour: 5 }, mots: {}, histo: [], jour: null, serie: { n: 0, j: 0 }, quiz: { dix: 0, chrono: 0, survie: 0 }, notif: { actif: false, heures: ['11:00', '15:00', '19:00'], mots: 'mix', th: '' } });
function nettoie(x) {
  /* Remet d'aplomb une sauvegarde relue ou collée : on ne garde que ce qui a la bonne forme. */
  const s = neuf(), nb = (v, min, max) => Number.isFinite(v) && v >= min && v <= max;
  if (!x || x.v !== 1 || typeof x.mots !== 'object' || !x.mots) return null;
  s.pret = !!x.pret;
  const r = x.regl || {};
  if (Array.isArray(r.niv)) { const n = r.niv.filter((k) => NIVEAUX[k]); if (n.length) s.regl.niv = !r.tri && n.length === 3 ? [2, 3] : n; } /* sans « tri » : ancien réglage d'office, trop facile */
  if (Array.isArray(r.th)) { const t = r.th.filter((k) => Number.isInteger(k) && THEMES[k]); if (t.length) s.regl.th = t; }
  if ([3, 5, 10].includes(r.parJour)) s.regl.parJour = r.parJour;
  for (const [m, e] of Object.entries(x.mots)) {
    if (!PAR_MOT.has(m) || !e) continue;
    if (e.k) s.mots[m] = { k: 1 };
    else if (nb(e.b, 0, 6) && nb(e.d, 0, 1e6)) s.mots[m] = { b: Math.floor(e.b), d: Math.floor(e.d), p: nb(e.p, 0, 1e6) ? Math.floor(e.p) : 0 };
  }
  if (x.serie && nb(x.serie.n, 0, 1e5) && nb(x.serie.j, 0, 1e6)) s.serie = { n: x.serie.n, j: x.serie.j };
  for (const f of Object.keys(s.quiz)) if (x.quiz && nb(x.quiz[f], 0, 1e5)) s.quiz[f] = Math.floor(x.quiz[f]);
  const o = x.notif;
  if (o) {
    const h = Array.isArray(o.heures) ? [...new Set(o.heures.filter((x) => /^([01]\d|2[0-3]):(00|30)$/.test(x)))].sort().slice(0, 6)
      : [1, 3, 5].includes(o.nb) && nb(o.de, 6, 14) && nb(o.a, 17, 23) ? creneaux(o) : []; /* ancien réglage : un nombre et une plage */
    s.notif = { actif: o.actif === true, heures: h.length ? h : s.notif.heures, mots: ['miens', 'neufs'].includes(o.mots) ? o.mots : 'mix', th: Number.isInteger(o.th) && THEMES[o.th] ? o.th : '' };
  }
  const j = x.jour;
  if (j && nb(j.j, 0, 1e6) && Array.isArray(j.appris)) {
    s.jour = { j: j.j, appris: j.appris.filter((m) => PAR_MOT.has(m)), cible: nb(j.cible, 1, 500) ? j.cible : 5, cur: PAR_MOT.has(j.cur) ? j.cur : null, defi: PAR_MOT.has(j.defi) ? j.defi : null, place: !!j.place };
  }
  if (Array.isArray(x.histo)) {
    s.histo = x.histo.filter((h) => h && PAR_MOT.has(h.m) && nb(h.t, 0, 1e14)).slice(-500).map((h) => ({ m: h.m, t: h.t, o: ['jour', 'notif'].includes(h.o) ? h.o : 'liste' }));
  } else if (s.jour) s.histo = s.jour.appris.map((m, i) => ({ m, t: s.jour.j * 864e5 + 432e5 + i, o: 'jour' })); /* version d'avant l'historique */
  return s;
}
let S = neuf(), stockage = true;
try { S = nettoie(JSON.parse(localStorage.getItem(CLE))) || neuf(); } catch { /* première visite ou stockage bloqué */ }
function garde() { try { localStorage.setItem(CLE, JSON.stringify(S)); stockage = true; } catch { stockage = false; } rafraichitFile(); }

const etat = (w) => S.mots[w.mot];
const enCours = () => W.filter((w) => etat(w) && !etat(w).k);
const aReviser = () => { const j = aujourdhui(); return enCours().filter((w) => etat(w).d <= j); };
const serie = () => (S.serie.j >= aujourdhui() - 1 ? S.serie.n : 0);
function actif() {
  const j = aujourdhui();
  if (S.serie.j !== j) S.serie = { n: S.serie.j === j - 1 ? S.serie.n + 1 : 1, j };
}
function journee() {
  const j = aujourdhui();
  if (!S.jour || S.jour.j !== j) { S.jour = { j, appris: [], cible: S.regl.parJour, cur: null, defi: null, place: false }; garde(); }
  return S.jour;
}
function apprendre(w, origine = 'liste') { S.mots[w.mot] = { b: 0, d: aujourdhui(), p: 0 }; note(w.mot, origine); actif(); }
function connu(w, origine = 'liste') { S.mots[w.mot] = { k: 1 }; note(w.mot, origine); }
function retire(w) {
  delete S.mots[w.mot];
  if (!S.jour) return;
  S.jour.appris = S.jour.appris.filter((m) => m !== w.mot);
  if (S.jour.defi === w.mot) { S.jour.defi = null; S.jour.place = false; }
}

/* ---------- Historique : les mots vus ces 7 derniers jours ---------- */
const JOURS_HISTO = 7;
function histoRecent() { const limite = aujourdhui() - JOURS_HISTO + 1; return S.histo.filter((h) => jourDe(h.t) >= limite); }
function note(m, origine, t = Date.now()) {
  S.histo = [...histoRecent().filter((h) => h.m !== m), { m, t, o: origine }].sort((a, b) => a.t - b.t);
}
function dernierGeste() {
  /* Le dernier choix fait aujourd'hui sur une affiche, s'il n'a pas été révisé depuis : on peut revenir dessus. */
  const j = aujourdhui(), h = S.histo.filter((x) => x.o === 'jour' && jourDe(x.t) === j && S.mots[x.m]).at(-1);
  const e = h && S.mots[h.m];
  return e && (e.k || (e.b === 0 && e.d === j && !e.p)) ? PAR_MOT.get(h.m) : null;
}
function reviens() {
  const w = dernierGeste();
  if (!w) return;
  retire(w);
  S.histo = S.histo.filter((h) => h.m !== w.mot);
  journee().cur = w.mot; garde(); annonce(`Retour à ${w.mot}.`);
  courante = 'jour'; vueJour();
}
async function recupereRecus() {
  /* Les mots arrivés en notification sont notés par sw.js : on les range dans l'historique. */
  if (!('caches' in window) || !S.pret) return;
  const c = await caches.open(FILE_NOTIFS), r = await c.match('recus');
  if (!r) return;
  const recus = await r.json();
  await c.delete('recus');
  for (const [m, t] of recus) if (PAR_MOT.has(m) && t <= Date.now() && !S.histo.some((h) => h.m === m && jourDe(h.t) >= jourDe(t))) note(m, 'notif', t);
  garde();
  if (courante === 'mots' && F.onglet === 'histo' && relisteMots && $('liste')) relisteMots(true);
}
/* Plus on répond « Je connais » à un niveau, moins il revient ; plus on y apprend de mots, plus il revient. */
const DEPART = { 1: .25, 2: .5, 3: .7 };
function interets() {
  const vus = { 1: 0, 2: 0, 3: 0 }, appris = { 1: 0, 2: 0, 3: 0 };
  for (const [m, e] of Object.entries(S.mots)) { const { niv } = PAR_MOT.get(m); vus[niv]++; if (!e.k) appris[niv]++; }
  return Object.fromEntries([1, 2, 3].map((n) => [n, ((appris[n] + DEPART[n] * 6) / (vus[n] + 6)) ** 2]));
}
function tire(liste, poids = interets()) {
  const niv = [1, 2, 3].filter((n) => liste.some((w) => w.niv === n));
  let r = Math.random() * niv.reduce((t, n) => t + poids[n], 0);
  const n = niv.find((x) => (r -= poids[x]) <= 0) || niv.at(-1);
  return hasard(liste.filter((w) => w.niv === n));
}
function pioche(eviter) {
  const libres = W.filter((w) => !etat(w) && S.regl.niv.includes(w.niv) && S.regl.th.includes(w.th));
  const varies = libres.filter((w) => w.th !== eviter);
  return libres.length ? tire(varies.length ? varies : libres) : null;
}
const quand = (d) => { const n = d - aujourdhui(); return n <= 0 ? "aujourd'hui" : n === 1 ? 'demain' : `dans ${n} jours`; };

/* ---------- Voix ---------- */
function dire(texte) {
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(texte);
  u.lang = 'fr-FR'; u.rate = .9;
  const v = speechSynthesis.getVoices().find((x) => /^fr[-_]FR/i.test(x.lang));
  if (v) u.voice = v;
  speechSynthesis.speak(u);
}
const boutonSon = (w) => ('speechSynthesis' in window) && el('button', { classe: 'btn vide rond', 'aria-label': `Écouter « ${w.mot} »`, clic: () => dire(w.mot) }, icone('son'));

/* ---------- L'affiche : le mot en lettres géantes ---------- */
function enLignes(w, max = 4) {
  /* Un mot n'est jamais coupé : il tient en entier sur sa ligne, une couleur par syllabe pour aider à le dire.
     Une expression passe à la ligne entre ses mots ; au-delà de max lignes, on regroupe les plus courtes. */
  if (!w.mot.includes(' ')) return [w.syl.map((t, i) => ({ t, c: i % 2 }))];
  const lignes = w.mot.split(' ').map((m, i) => [{ t: (i ? ' ' : '') + m, c: i % 2 }]);
  const taille = (l) => l.reduce((n, x) => n + x.t.length, 0);
  while (lignes.length > max) {
    let k = 0;
    for (let i = 1; i < lignes.length - 1; i++) if (taille(lignes[i]) + taille(lignes[i + 1]) < taille(lignes[k]) + taille(lignes[k + 1])) k = i;
    lignes.splice(k, 2, [...lignes[k], ...lignes[k + 1]]);
  }
  return lignes;
}
function titre(lignes, nom, graine) {
  const h1 = el('h1', { 'aria-label': nom }, lignes.map((l, n) => el('span', { classe: 'ligne' + (/[àâäéèêëîïôöùûüç]/i.test(l.map((x) => x.t).join('')) ? ' acc' : ''), style: { '--n': n }, 'aria-hidden': 'true' },
    l.map((x, i) => el('span', { classe: 'c' + x.c }, i ? x.t : x.t.trimStart())))));
  const boite = el('div', { classe: 'titre' }, h1);
  boite.ajuste = () => {
    const L = boite.clientWidth, H = boite.clientHeight;
    if (!L || !H) return;
    h1.style.fontSize = '100px';
    const spans = [...h1.children];
    const largeurs = spans.map((s) => { s.style.marginLeft = 0; return s.offsetWidth; });
    const hauteur = spans.reduce((n, s) => n + s.offsetHeight, 0);
    const taille = Math.min(L / Math.max(...largeurs), H / hauteur, 2.5) * 100;
    h1.style.fontSize = taille + 'px';
    /* On étire les lettres en hauteur pour remplir l'affiche, davantage quand le mot est seul sur sa ligne. */
    h1.style.transform = `scaleY(${Math.max(1, Math.min(spans.length > 1 ? 2.1 : 3, H / (hauteur * taille / 100)))})`;
    const place = PLACEMENTS[graine % PLACEMENTS.length];
    spans.forEach((s, i) => { s.style.marginLeft = Math.max(0, L - largeurs[i] * taille / 100) * place[spans.length === 1 ? 0 : i % 4] + 'px'; });
  };
  return boite;
}
function phrase(w, montrer, max = 52) {
  const [avant, reste] = w.ex.split('{'), [forme, apres] = reste.split('}');
  const texte = el('span', {}, avant, el('mark', {}, montrer ? forme : ' ? '), apres);
  return aLaTaille(el('p', { classe: 'phrase' }, texte), max);
}
function aLaTaille(p, max) {
  p.ajuste = () => {
    let t = max;
    p.style.fontSize = t + 'px';
    while (t > 20 && (p.firstElementChild.offsetHeight > p.clientHeight || p.scrollWidth > p.clientWidth)) { t -= 2; p.style.fontSize = t + 'px'; }
  };
  return p;
}
/* Un titre est recalculé dès que sa place change. L'iPhone annonce par exemple la hauteur de l'encoche
   juste après l'ouverture : sans ça, le titre garderait son ancienne taille et passerait sur le texte. */
const veille = new ResizeObserver((liste) => { for (const x of liste) x.target.ajuste?.(); deborde(); });
/* Un écran ne devient défilant que si son contenu ne tient vraiment pas. */
function deborde() { for (const e of document.querySelectorAll('.affiche,.quiz')) e.classList.toggle('defilant', e.scrollHeight > e.clientHeight + 2); }
function ajuste() {
  veille.disconnect();
  for (const e of document.querySelectorAll('.titre,.phrase')) if (e.ajuste) { e.ajuste(); veille.observe(e); }
  deborde();
}

function affiche(w, { gauche, droite, actions, info, entre }) {
  const s = el('section', { classe: 'affiche' + (entre ? ' entre' : ''), style: variables(PALETTES[w.th]) });
  let dos = false;
  const milieu = el('div', { style: { display: 'contents' } });
  const dessine = () => {
    const bascule = el('button', { classe: 'lien', clic: () => { dos = !dos; s.classList.remove('entre'); dessine(); ajuste(); } }, dos ? 'Revoir la définition' : 'Voir un exemple');
    milieu.replaceChildren(...(dos
      ? [phrase(w, true), el('p', { classe: 'def' }, `Au lieu de : ${w.simple}`), bascule]
      : [titre(enLignes(w), w.mot, empreinte(w.mot)), el('p', { classe: 'def' }, w.def), bascule]));
  };
  dessine();
  s.append(el('div', { classe: 'tete' }, gauche || '', el('span', { style: { 'margin-right': 'auto' } }, `${NATURES[w.nat]}, ${NIVEAUX[w.niv].toLowerCase()}`), droite || ''), milieu,
    ...(info ? [el('p', { classe: 'info' }, info)] : []), el('div', { classe: 'actions' }, actions));
  return s;
}

/* ---------- Navigation ---------- */
let courante = 'jour';
function montre(noeud, menu = true) {
  vue.replaceChildren(noeud);
  onglets.hidden = !menu;
  majMenu();
  ajuste();
}
function majMenu() {
  for (const b of onglets.querySelectorAll('button')) { if (b.dataset.vue === courante) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); }
  const n = aReviser().length;
  $('pastille').hidden = !n; $('pastille').textContent = n > 99 ? '99+' : n;
}
function va(v) { courante = v; fermeFiche(); ({ jour: vueJour, reviser: vueReviser, quiz: vueQuiz, mots: vueMots })[v](); }
onglets.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) va(b.dataset.vue); });

/* ---------- Accueil (première ouverture) ---------- */
const surIphone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const installee = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
function boutonsChoix(options, estChoisi, choisir) {
  const boite = el('div', { classe: 'choix' });
  const dessine = () => boite.replaceChildren(...options.map(([v, nom]) => el('button', { 'aria-pressed': String(estChoisi(v)), clic: () => { choisir(v); garde(); dessine(); } }, nom)));
  dessine();
  return boite;
}
/* Coche ou décoche, en gardant toujours au moins un choix. */
const bascule = (liste, v) => (liste.includes(v) ? (liste.length > 1 ? liste.filter((x) => x !== v) : liste) : [...liste, v].sort((a, b) => a - b));
const choixNiveaux = () => boutonsChoix(Object.entries(NIVEAUX).map(([k, n]) => [+k, n]), (v) => S.regl.niv.includes(v), (v) => { S.regl.niv = bascule(S.regl.niv, v); });
const choixRythme = () => boutonsChoix([[3, '3 mots'], [5, '5 mots'], [10, '10 mots']], (v) => S.regl.parJour === v, (v) => {
  S.regl.parJour = v;
  if (S.jour && S.jour.appris.length < v) S.jour.cible = v;
});
function vueAccueil() {
  couleurs(PALETTES[0]);
  montre(el('section', { classe: 'affiche accueil entre' },
    titre([[{ t: 'ba', c: 0 }, { t: 'gou', c: 1 }]], 'Bagou', 4),
    el('p', { classe: 'texte' }, `Le bagou, c'est l'aisance pour parler. Quelques mots par jour, choisis parmi ${W.length}, et tu les ressors au bon moment.`),
    el('h2', {}, 'Quels mots ?'), choixNiveaux(),
    el('h2', {}, 'Combien par jour ?'), choixRythme(),
    surIphone && !installee && el('p', { classe: 'astuce' }, "Avant de commencer : touche Partager, puis « Sur l'écran d'accueil ». Ouvre ensuite Bagou depuis son icône, tes progrès y seront bien gardés."),
    el('div', { classe: 'actions', style: { 'margin-bottom': 'calc(var(--bas)*.7 + 8px)' } }, el('button', { classe: 'btn', clic: () => {
      S.pret = true; S.jour = null; garde();
      try { navigator.storage?.persist?.().catch(() => {}); } catch { /* sans importance */ }
      va('jour');
    } }, "C'est parti"))), false);
}

/* ---------- Aujourd'hui ---------- */
function vueJour() {
  const j = journee();
  if (j.appris.length >= j.cible) return vueFin();
  let w = PAR_MOT.get(j.cur);
  if (!w || etat(w) || !S.regl.niv.includes(w.niv) || !S.regl.th.includes(w.th)) {
    w = pioche(w ? w.th : -1);
    j.cur = w ? w.mot : null; garde();
  }
  if (!w) return j.appris.length ? vueFin(true) : vueTermine();
  couleurs(PALETTES[w.th]);
  const suivant = () => { const n = pioche(w.th); j.cur = n ? n.mot : null; garde(); vueJour(); };
  const avant = dernierGeste();
  montre(affiche(w, {
    entre: true,
    gauche: avant && el('button', { classe: 'croix annule', 'aria-label': `Revenir au mot précédent, ${avant.mot}`, clic: reviens }, icone('retour')),
    droite: el('span', { classe: 'points', role: 'img', 'aria-label': `${j.appris.length} mots appris sur ${j.cible}` }, j.cible <= 10
      ? Array.from({ length: j.cible }, (_, i) => el('i', { classe: i < j.appris.length ? 'ok' : '' })) : `${j.appris.length} sur ${j.cible}`),
    actions: [
      el('button', { classe: 'btn', clic: () => { apprendre(w, 'jour'); j.appris.push(w.mot); annonce(`${w.mot} ajouté à tes mots.`); suivant(); } }, 'À apprendre'),
      el('button', { classe: 'btn vide', clic: () => { connu(w, 'jour'); suivant(); } }, 'Je connais'),
      boutonSon(w)
    ]
  }));
}
function vueFin(plusRien) {
  const j = journee(), p = PALETTES[3];
  couleurs(p);
  if (!j.defi || !etat(PAR_MOT.get(j.defi))) { j.defi = hasard(j.appris); garde(); }
  const d = PAR_MOT.get(j.defi), n = serie(), reste = aReviser().length;
  const bouton = el('button', { disabled: j.place, clic: () => {
    const e = etat(d);
    if (e && !e.k) e.p = (e.p || 0) + 1;
    j.place = true; garde(); bouton.disabled = true; bouton.textContent = 'Bien joué !'; annonce('Bien joué !');
  } }, j.place ? 'Bien joué !' : "C'est fait");
  montre(el('section', { classe: 'affiche entre', style: variables(p) },
    titre([[{ t: 'dans', c: 0 }], [{ t: 'la', c: 1 }], [{ t: 'poche', c: 0 }]], 'Dans la poche', 0),
    el('p', { classe: 'def', style: { 'margin-bottom': '12px' } }, `${pluriel(j.appris.length, 'nouveau mot', 'nouveaux mots')} aujourd'hui${n > 1 ? `, et ${n} jours d'affilée` : ''}.`),
    el('ul', { classe: 'liste-jour' }, j.appris.slice(-10).map((m) => el('li', {}, el('button', { clic: () => ouvre(PAR_MOT.get(m)) }, m)))),
    dernierGeste() && el('button', { classe: 'lien', clic: reviens }, `Revenir au dernier mot`),
    el('div', { classe: 'defi' }, el('p', {}, `Ton défi : place « ${d.mot} » dans une conversation.`), bouton),
    el('div', { classe: 'actions' },
      reste > 0 && el('button', { classe: 'btn', clic: () => { courante = 'reviser'; session(aReviser()); } }, 'Les réviser'),
      !plusRien && el('button', { classe: 'btn vide', clic: () => { j.cible = j.appris.length + S.regl.parJour; garde(); vueJour(); } }, `Encore ${S.regl.parJour} mots`))));
}
function vueTermine() {
  couleurs(PALETTES[3]);
  montre(el('section', { classe: 'affiche', style: variables(PALETTES[3]) },
    titre([[{ t: 'tout', c: 0 }], [{ t: 'vu', c: 1 }]], 'Tout vu', 0),
    el('p', { classe: 'def', style: { 'margin-bottom': '14px' } }, "Tu as passé en revue tous les mots des niveaux et des thèmes choisis. Ajoutes-en d'autres dans les réglages."),
    el('div', { classe: 'actions' }, el('button', { classe: 'btn', clic: () => { courante = 'mots'; vueReglages(); } }, 'Ouvrir les réglages'))));
}

/* ---------- Réviser ---------- */
const BANDES = [['#ffd0e0', '#2a0b1c'], ['#ffc928', '#2a0b1c'], ['#1737e6', '#ffffff'], ['#2a0b1c', '#ffd0e0']];
const radicaux = (w) => new Set(nu(`${w.simple} ${w.def} ${w.mot}`).split(/[^a-z]+/).filter((x) => x.length > 3 && !VIDES.has(x)).map((x) => x.slice(0, 5)));
const VIDES = new Set('dans avec sans pour plus tres trop bien fait faire etre quelque quelqu chose quand cela tout toute tous dont comme leur leurs elle avoir sont sous entre aussi parler personne petit petite grand grande autre autres facon maniere'.split(' '));
function leurres(w) {
  /* Même nature, et aucun mot en commun dans la définition : une seule bonne réponse possible. */
  const genre = (n) => (n === 'n' ? 'nm' : n), R = radicaux(w);
  const pris = [w], voisins = melange(W.filter((x) => x !== w && genre(x.nat) === genre(w.nat)));
  const proches = [...voisins.filter((x) => Math.abs(x.niv - w.niv) <= 1), ...voisins];
  for (const x of proches) {
    if (pris.length > 3) break;
    if (pris.includes(x) || [...radicaux(x)].some((r) => R.has(r))) continue;
    pris.push(x);
  }
  return pris.slice(1);
}
function genreQuestion(w) {
  const b = etat(w) ? etat(w).b || 0 : 0;
  if (b >= 4 && w.nat !== 'loc') return 'ecrire';
  return [hasard(['phrase', 'def']), 'def', 'sens', 'phrase'][b] || 'def';
}
function vueReviser() {
  const dus = aReviser(), appris = enCours();
  if (dus.length) return session(dus);
  const p = PALETTES[2];
  couleurs(p);
  const prochain = appris.length ? Math.min(...appris.map((w) => etat(w).d)) : 0;
  montre(el('section', { classe: 'affiche', style: variables(p) },
    appris.length ? titre([[{ t: 'à', c: 0 }], [{ t: 'jour', c: 1 }]], 'À jour', 0) : titre([[{ t: 'rien', c: 0 }], [{ t: 'à', c: 1 }], [{ t: 'revoir', c: 0 }]], 'Rien à revoir', 0),
    el('p', { classe: 'def', style: { 'margin-bottom': '14px' } }, appris.length
      ? `Aucun mot à revoir pour l'instant. Prochaine révision ${quand(prochain)}.` : "Ajoute d'abord des mots depuis « Aujourd'hui », ils viendront se faire réviser ici."),
    el('div', { classe: 'actions' }, appris.length
      ? el('button', { classe: 'btn', clic: () => session(appris, true) }, "M'entraîner quand même")
      : el('button', { classe: 'btn', clic: () => va('jour') }, 'Découvrir des mots'))));
}
/* Une partie de questions : révision (avance le calendrier du mot), entraînement libre,
   ou quiz (jeu = { forme: 'dix' | 'chrono' | 'survie', genre }), qui ne touche pas au calendrier. */
function session(mots, libre, jeu) {
  couleurs(['#ff6a3d', '#2a0b1c', '#7a0f3c', '#2a0b1c', '#ffb59c']);
  const forme = jeu ? jeu.forme : '', sansFin = forme === 'chrono' || forme === 'survie';
  const tas = melange(mots);
  if (!libre && !jeu) tas.sort((x, y) => etat(x).b - etat(y).b);
  const file = tas.slice(0, sansFin ? tas.length : jeu ? 10 : SESSION).map((w) => ({ w }));
  const total = file.length, rates = [];
  const compteur = el('span', { style: { 'margin-left': 'auto' }, role: 'timer', 'aria-live': 'off' });
  let faits = 0, justes = 0, vies = 3, fini = false, battement = 0, auto = 0, finA = 0;
  const arrete = () => { fini = true; clearInterval(battement); clearTimeout(auto); };
  const affiche60 = () => {
    const r = Math.ceil((finA - Date.now()) / 1000);
    compteur.textContent = `${Math.max(0, r)} s`;
    if (r <= 0) finir();
  };
  const finir = () => {
    if (fini) return;
    arrete();
    if (jeu) return resultatQuiz({ mots, jeu, justes, faits, total, rates });
    const encore = libre ? 0 : aReviser().length, p = PALETTES[2];
    montre(el('section', { classe: 'affiche entre', style: variables(p) },
      titre([[{ t: String(justes), c: 0 }], [{ t: 'sur ' + total, c: 1 }]], `${justes} sur ${total}`, 0),
      el('p', { classe: 'def', style: { 'margin-bottom': '14px' } }, justes === total ? 'Sans faute. Ces mots-là reviendront de plus en plus rarement.' : libre ? 'Entraînement terminé.' : 'Les mots ratés reviendront dès demain, les autres plus tard.'),
      el('div', { classe: 'actions' },
        encore > 0 && el('button', { classe: 'btn', clic: () => session(aReviser()) }, `Continuer (${encore})`),
        el('button', { classe: encore ? 'btn vide' : 'btn', clic: () => va('jour') }, 'Terminer'))));
  };
  const pose = () => {
    if (fini) return;
    clearTimeout(auto);
    if (forme === 'survie' && !vies) return finir();
    if (!file.length && sansFin) file.push(...melange(mots).map((w) => ({ w })));
    const q = file.shift();
    if (!q) return finir();
    const { w } = q;
    const genre = q.genre || (!jeu ? genreQuestion(w) : jeu.genre !== 'melange' ? jeu.genre : hasard(forme === 'chrono' || w.nat === 'loc' ? ['phrase', 'def', 'sens'] : ['phrase', 'def', 'sens', 'ecrire']));
    let repondu = false;
    if (forme === 'survie') compteur.textContent = `${justes} ${justes > 1 ? 'bons' : 'bon'}, ${pluriel(vies, 'vie', 'vies')}`;
    else if (forme !== 'chrono') compteur.textContent = q.reprise ? 'On réessaie' : `${faits + 1} sur ${total}`;
    const retour = el('p', { classe: 'retour', role: 'status' });
    const suite = el('button', { classe: 'suite', disabled: true, clic: pose }, genre === 'ecrire' ? 'Écris le mot' : 'Touche ta réponse');
    const juge = (ok, presque) => {
      if (fini) return;
      repondu = true;
      if (!q.reprise) { faits++; if (ok) justes++; else rates.push(w); }
      if (!ok && forme === 'survie') vies--;
      const e = etat(w), suivi = !libre && !jeu && e && !e.k;
      if (suivi) {
        if (!ok) { e.b = 0; e.d = aujourdhui() + 1; }
        else if (!q.reprise) { e.b = Math.min(6, e.b + 1); e.d = aujourdhui() + INTERVALLES[e.b]; }
        actif(); garde();
      }
      if (!ok && !q.reprise && !jeu) file.push({ w, reprise: true, genre: genre === 'ecrire' ? 'def' : genre });
      retour.replaceChildren(el('b', {}, ok ? (presque ? `Oui, mais ça s'écrit « ${w.mot} ».` : 'Bien vu !') : `C'était « ${w.mot} ».`),
        insecable(ok ? (suivi ? ` Tu le reverras ${quand(e.d)}.` : '') : genre === 'sens' ? '' : ` ${w.def}`));
      suite.disabled = false;
      suite.textContent = forme === 'survie' && !vies ? 'Voir mon score' : 'Continuer';
      suite.focus({ preventScroll: true });
      if (forme === 'chrono') auto = setTimeout(pose, ok ? 600 : 1900);
    };
    const haut = el('div', { classe: 'tete' }, el('span', {}, { phrase: 'Quel mot manque ?', def: 'Quel mot veut dire…', sens: 'Que veut dire ce mot ?', ecrire: 'Retrouve le mot' }[genre]),
      compteur, el('button', { classe: 'croix', 'aria-label': 'Arrêter', clic: () => { arrete(); va(jeu ? 'quiz' : 'jour'); } }, icone('croix')));
    let sujet, bas = '';
    if (genre === 'ecrire') {
      const lettres = w.mot.replace(/^(se |s')/, '');
      const champ = el('input', { id: 'reponse', type: 'text', 'aria-label': 'Ta réponse', placeholder: lettres[0] + '…', autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'done' });
      const jeter = el('button', { classe: 'lien', type: 'button', clic: () => { if (repondu) return; champ.disabled = true; jeter.hidden = true; juge(false); } }, 'Je ne sais plus');
      const formulaire = el('form', { classe: 'ecrire' }, champ, el('button', { classe: 'btn', type: 'submit' }, 'OK'));
      formulaire.addEventListener('submit', (e) => {
        e.preventDefault();
        const x = serre(champ.value), y = serre(w.mot), d = distance(x, y);
        if (repondu || !x) return;
        champ.disabled = true; jeter.hidden = true;
        juge(d === 0 || (d === 1 && y.length > 5), d === 1);
      });
      sujet = [aLaTaille(el('p', { classe: 'phrase courte' }, el('span', {}, w.def)), 34), formulaire,
        el('p', { classe: 'indice' }, `${lettres.replace(/[^\p{L}]/gu, '').length} lettres`), jeter];
    } else {
      sujet = genre === 'phrase' ? phrase(w, false) : genre === 'def' ? aLaTaille(el('p', { classe: 'phrase' }, el('span', {}, w.def)), 46) : titre(enLignes(w, 2), w.mot, 2);
      const choix = melange([w, ...leurres(w)]);
      const boutons = choix.map((x, i) => el('button', { classe: 'bande', style: { '--bg': BANDES[i][0], '--fg': BANDES[i][1] }, clic: () => {
        if (repondu || fini) return;
        juge(x === w);
        if (genre === 'phrase') { sujet.querySelector('mark').textContent = w.ex.split('{')[1].split('}')[0]; sujet.ajuste(); }
        boutons.forEach((b, k) => {
          b.disabled = true;
          if (choix[k] !== w) b.classList.add('eteinte');
          if (choix[k] === x && x !== w) b.classList.add('ratee');
          if (genre !== 'sens') b.append(el('small', {}, choix[k].simple));
        });
      } }, genre === 'sens' ? el('span', {}, x.def) : el('strong', { classe: x.mot.length > 15 ? 'long' : '' }, x.mot)));
      bas = el('div', { classe: 'bandes' }, boutons);
    }
    montre(el('section', { classe: 'quiz' }, el('div', { classe: 'enonce' }, haut, sujet, retour), bas, suite), false);
  };
  if (forme === 'chrono') { finA = Date.now() + 60000; battement = setInterval(affiche60, 200); affiche60(); }
  pose();
}

/* ---------- Quiz : une partie quand on veut ---------- */
const Q = { source: '', th: '', genre: 'melange', forme: 'dix' };
const FORMES = { dix: '10 questions', chrono: '60 secondes', survie: '3 vies' };
const GENRES = { melange: 'Un mélange', phrase: 'Mot manquant', def: 'Trouver le mot', sens: 'Trouver le sens', ecrire: 'Écrire le mot' };
function reserveQuiz() {
  const base = Q.source === 'miens' ? enCours() : W.filter((w) => S.regl.niv.includes(w.niv));
  return base.filter((w) => (Q.th === '' || w.th === +Q.th) && (Q.genre !== 'ecrire' || w.nat !== 'loc'));
}
function vueQuiz() {
  const p = PALETTES[7], n = enCours().length;
  couleurs(p);
  if (!Q.source || (Q.source === 'miens' && n < 5)) Q.source = n >= 10 ? 'miens' : 'tous';
  const info = el('p', { classe: 'info', role: 'status' }), lancer = el('button', { classe: 'btn', clic: () => session(reserveQuiz(), true, { forme: Q.forme, genre: Q.genre }) }, 'Lancer le quiz');
  const maj = () => {
    const r = reserveQuiz().length, rec = S.quiz[Q.forme];
    lancer.disabled = r < 5;
    info.textContent = r < 5 ? 'Il faut au moins 5 mots pour jouer. Élargis le thème ou prends toute la bibliothèque.'
      : `${pluriel(r, 'mot possible', 'mots possibles')}, ${rec ? `record à battre : ${rec}` : 'pas encore de record'}.`;
  };
  const groupe = (options, cle) => boutonsChoix(options, (v) => Q[cle] === v, (v) => { Q[cle] = v; maj(); });
  const theme = el('select', { id: 'q-theme', classe: 'liste-theme', 'aria-label': 'Thème du quiz' }, [['', 'Tous les thèmes'], ...THEMES.map((t, i) => [String(i), t])].map(([v, t]) => el('option', { value: v }, t)));
  theme.value = Q.th;
  theme.addEventListener('change', () => { Q.th = theme.value; maj(); });
  maj();
  montre(el('section', { classe: 'affiche accueil reglage-quiz entre', style: variables(p) },
    titre([[{ t: 'qu', c: 0 }, { t: 'iz', c: 1 }]], 'Quiz', 2),
    el('h2', {}, 'Quels mots ?'), n >= 5 ? groupe([['miens', `Mes ${n} mots`], ['tous', 'Toute la bibliothèque']], 'source') : '', theme,
    el('h2', {}, 'Quelles questions ?'), groupe(Object.entries(GENRES), 'genre'),
    el('h2', {}, 'Quel rythme ?'), groupe(Object.entries(FORMES), 'forme'),
    info, el('div', { classe: 'actions' }, lancer)));
}
function resultatQuiz({ mots, jeu, justes, faits, total, rates }) {
  const p = PALETTES[7], avant = S.quiz[jeu.forme] || 0, record = justes > avant;
  if (record) S.quiz[jeu.forme] = justes;
  if (faits >= 5) actif();
  garde(); couleurs(p);
  const uniques = [...new Set(rates)], nouveaux = uniques.filter((w) => !etat(w) || etat(w).k);
  const fin = { dix: 'sur ' + total, chrono: 'en 60 s', survie: justes > 1 ? 'bons' : 'bon' }[jeu.forme];
  const ajout = nouveaux.length > 0 && el('button', { classe: 'lien', clic: () => {
    nouveaux.forEach((w) => apprendre(w)); garde(); majMenu();
    ajout.disabled = true; ajout.textContent = 'Ajoutés, tu pourras les réviser.'; annonce('Mots ajoutés.');
  } }, nouveaux.length > 1 ? `Ajouter les ${nouveaux.length} mots ratés à mes mots` : 'Ajouter le mot raté à mes mots');
  montre(el('section', { classe: 'affiche entre', style: variables(p) },
    titre([[{ t: String(justes), c: 0 }], [{ t: fin, c: 1 }]], `${justes} ${fin}`, 0),
    el('p', { classe: 'def', style: { 'margin-bottom': '10px' } }, record ? `Nouveau record !${avant ? ` Avant, c'était ${avant}.` : ''}` : jeu.forme === 'dix' && justes === total ? 'Sans faute !' : `Ton record reste à ${avant}.`,
      uniques.length ? ' À revoir :' : ''),
    uniques.length > 0 && el('ul', { classe: 'liste-jour' }, uniques.slice(0, 8).map((w) => el('li', {}, el('button', { clic: () => ouvre(w) }, w.mot)))),
    ajout,
    el('div', { classe: 'actions' }, el('button', { classe: 'btn', clic: () => session(mots, true, jeu) }, 'Rejouer'), el('button', { classe: 'btn vide', clic: () => va('quiz') }, 'Changer'))));
}
function distance(a, b) {
  let l = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const n = [i]; for (let k = 1; k <= b.length; k++) n[k] = Math.min(l[k] + 1, n[k - 1] + 1, l[k - 1] + (a[i - 1] === b[k - 1] ? 0 : 1)); l = n; }
  return l[b.length];
}

/* ---------- Mes mots ---------- */
const F = { onglet: 'liste', texte: '', etat: 'miens', th: '', niv: '' };
const ALPHA = [...W].sort((a, b) => serre(a.mot).localeCompare(serre(b.mot)));
const ETATS = { miens: 'Mes mots', cours: 'En cours', acquis: 'Acquis', connus: 'Connus', neufs: 'Pas vus', tous: 'Tous' };
const PASSE = {
  tous: () => true, neufs: (e) => !e, connus: (e) => !!e && !!e.k,
  miens: (e) => !!e && !e.k, cours: (e) => !!e && !e.k && e.b < ACQUIS, acquis: (e) => !!e && !e.k && e.b >= ACQUIS
};
const jauge = (e) => (e ? (e.k ? 'connu' : el('span', {}, el('span', { classe: 'jauge', role: 'img', 'aria-label': `étape ${e.b} sur 6` }, Array.from({ length: 6 }, (_, i) => el('i', { classe: i < e.b ? 'ok' : '' }))), e.b >= ACQUIS ? 'acquis' : '')) : '');
let relisteMots = null;
const rangee = (w, etiquette) => el('button', { classe: 'mot', style: variables(PALETTES[w.th]), clic: () => ouvre(w) }, el('span', { style: { flex: '1' } }, el('strong', {}, w.mot), el('span', {}, w.def)), el('em', {}, etiquette));
const enteteMots = (...reste) => el('div', { classe: 'entete' },
  el('div', {}, el('h1', { classe: 'gros' }, 'Mes mots'), el('button', { classe: 'vers-reglages', clic: vueReglages }, icone('reglages'), 'Réglages')),
  boutonsChoix([['liste', 'Ma liste'], ['histo', '7 derniers jours']], (v) => F.onglet === v, (v) => { F.onglet = v; vueMots(); }), reste);
function nomDuJour(j) {
  const n = aujourdhui() - j;
  if (n === 0) return "Aujourd'hui";
  if (n === 1) return 'Hier';
  const t = new Date(j * 864e5).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
  return t[0].toUpperCase() + t.slice(1);
}
function vueHisto() {
  const compte = el('p', { classe: 'compte', role: 'status' }), liste = el('div', { id: 'liste' }), defile = el('div', { classe: 'defile' }, liste);
  relisteMots = (garderPlace) => {
    const y = defile.scrollTop, vus = histoRecent().reverse(), blocs = [];
    let jour = null;
    for (const h of vus) {
      const w = PAR_MOT.get(h.m), e = etat(w), j = jourDe(h.t);
      if (j !== jour) { jour = j; blocs.push(el('h2', { classe: 'jour-histo' }, nomDuJour(j))); }
      blocs.push(rangee(w, e ? (e.k ? 'connu' : e.b >= ACQUIS ? 'acquis' : 'à apprendre') : h.o === 'notif' ? 'reçu' : 'retiré'));
    }
    liste.replaceChildren(...(blocs.length ? blocs : [el('p', { classe: 'vide-liste' }, 'Les mots que tu verras resteront ici pendant 7 jours.')]));
    compte.textContent = vus.length ? `${pluriel(vus.length, 'mot vu', 'mots vus')}. Touche un mot pour changer d'avis.` : '';
    defile.scrollTop = garderPlace ? y : 0;
  };
  montre(el('section', { classe: 'page' }, enteteMots(compte), defile));
  relisteMots();
}
function vueMots() {
  couleurs(PAGE);
  if (F.onglet === 'histo') return vueHisto();
  const compte = el('p', { classe: 'compte', role: 'status' }), liste = el('div', { id: 'liste' }), defile = el('div', { classe: 'defile' }, liste);
  const guet = new IntersectionObserver((x) => { if (x[0].isIntersecting) ajoute(); }, { root: defile, rootMargin: '600px' });
  const borne = el('div', { style: { height: '1px' } });
  let trouves = [], rendus = 0;
  const ajoute = () => {
    borne.remove();
    liste.append(...trouves.slice(rendus, rendus + 60).map((w) => rangee(w, jauge(etat(w)))));
    rendus += 60;
    if (rendus < trouves.length) { liste.append(borne); guet.observe(borne); }
  };
  relisteMots = (garderPlace) => {
    const t = nu(F.texte.trim()), y = defile.scrollTop, avant = rendus;
    trouves = ALPHA.filter((w) => PASSE[t ? 'tous' : F.etat](etat(w)) && (F.th === '' || w.th === +F.th) && (F.niv === '' || w.niv === +F.niv) && (!t || nu(w.mot).includes(t) || nu(w.simple).includes(t)));
    if (t) trouves.sort((a, b) => nu(b.mot).startsWith(t) - nu(a.mot).startsWith(t));
    liste.replaceChildren(); rendus = 0;
    if (trouves.length) do ajoute(); while (garderPlace && rendus < avant && rendus < trouves.length);
    else liste.append(el('p', { classe: 'vide-liste' }, t ? 'Aucun mot trouvé.' : F.etat === 'miens' && !enCours().length ? "Tes mots apparaîtront ici dès que tu en auras choisi dans « Aujourd'hui »." : 'Rien ici pour le moment.'));
    compte.textContent = pluriel(trouves.length, 'mot', 'mots') + (t ? ' dans toute la bibliothèque' : '');
    defile.scrollTop = garderPlace ? y : 0;
  };
  const menu = (id, nom, options, val, change) => {
    const s = el('select', { id, 'aria-label': nom }, options.map(([v, n]) => el('option', { value: v }, n)));
    s.value = val; s.addEventListener('change', () => { change(s.value); relisteMots(); });
    return s;
  };
  const champ = el('input', { id: 'recherche', classe: 'recherche', type: 'search', placeholder: 'Chercher un mot ou un sens', autocomplete: 'off', autocorrect: 'off', spellcheck: 'false' });
  champ.value = F.texte;
  champ.addEventListener('input', () => { F.texte = champ.value; relisteMots(); });
  montre(el('section', { classe: 'page' },
    enteteMots(champ,
      el('div', { classe: 'filtres' },
        menu('f-etat', 'Afficher', Object.entries(ETATS), F.etat, (v) => { F.etat = v; }),
        menu('f-theme', 'Thème', [['', 'Thèmes'], ...THEMES.map((t, i) => [String(i), t])], F.th, (v) => { F.th = v; }),
        menu('f-niveau', 'Niveau', [['', 'Niveaux'], ...Object.entries(NIVEAUX)], F.niv, (v) => { F.niv = v; })),
      compte), defile));
  relisteMots();
}

/* ---------- Fiche d'un mot, ouverte par-dessus ---------- */
let avantFiche = null, ficheChangee = false;
function ouvre(w) {
  if (fiche.hidden) avantFiche = { p: ['--fond', '--a', '--b', '--texte', '--surbtn'].map((k) => document.documentElement.style.getPropertyValue(k)), foyer: document.activeElement };
  const e = etat(w), change = (f, dit) => () => { f(); ficheChangee = true; garde(); annonce(dit); majMenu(); ouvre(w); if (courante === 'mots' && relisteMots) relisteMots(true); };
  const versApprendre = el('button', { classe: 'btn', clic: change(() => apprendre(w), 'Ajouté à tes mots.') }, 'À apprendre');
  const actions = !e ? [versApprendre, el('button', { classe: 'btn vide', clic: change(() => connu(w), 'Noté comme connu.') }, 'Je connais')]
    : e.k ? [versApprendre, el('button', { classe: 'btn vide', clic: change(() => retire(w), 'Remis dans la pioche.') }, 'Remettre')]
      : [el('button', { classe: 'btn', clic: change(() => { e.p = (e.p || 0) + 1; }, 'Bien joué !') }, "Je l'ai placé !"), el('button', { classe: 'btn vide', clic: change(() => retire(w), 'Retiré de tes mots.') }, 'Retirer')];
  const info = e && !e.k ? `Prochaine révision ${quand(e.d)}.${e.p ? ` Placé ${e.p} fois en vrai.` : ''}` : e ? 'Tu connaissais déjà ce mot.' : `Thème : ${THEMES[w.th]}.`;
  const fermer = el('button', { classe: 'croix', 'aria-label': 'Fermer', clic: () => { fermeFiche(); } }, icone('croix'));
  const nouvelle = fiche.hidden;
  fiche.replaceChildren(affiche(w, { droite: fermer, info, actions: [...actions, boutonSon(w)], entre: nouvelle }));
  fiche.hidden = false;
  couleurs(PALETTES[w.th]);
  ajuste();
  fermer.focus({ preventScroll: true });
}
function fermeFiche() {
  if (fiche.hidden) return;
  fiche.hidden = true; fiche.replaceChildren();
  if (avantFiche) { couleurs(avantFiche.p); if (avantFiche.foyer?.isConnected) avantFiche.foyer.focus({ preventScroll: true }); avantFiche = null; }
  if (ficheChangee) { ficheChangee = false; if (courante === 'jour' && S.pret) vueJour(); }
}
addEventListener('keydown', (e) => { if (e.key === 'Escape') fermeFiche(); });

/* ---------- Notifications : un mot dans la journée ----------
   Le service (dossier service-notifications) ne fait que réveiller le téléphone à l'heure dite.
   Il ne reçoit aucun mot ni aucun progrès : c'est sw.js qui choisit le mot dans la file préparée ici. */
const SERVICE = typeof SERVICE_NOTIFS === 'string' ? SERVICE_NOTIFS.trim().replace(/\/+$/, '') : '';
const FILE_NOTIFS = 'bagou-notifs';
const notifsPossibles = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
let clePublique = null, attente = 0;

function creneaux({ nb, de, a }) {
  /* Anciennes sauvegardes seulement : heures réparties sur une plage, arrondies à la demi-heure. */
  const pas = (a - de) * 60 / nb;
  return [...new Set(Array.from({ length: nb }, (_, i) => Math.round((de * 60 + pas * (i + .5)) / 30) * 30))]
    .map((m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`);
}
function candidatsNotif() {
  const { th } = S.notif, recus = new Set(histoRecent().filter((h) => h.o === 'notif').map((h) => h.m));
  return {
    miens: enCours().filter((w) => th === '' || w.th === th),
    neufs: W.filter((w) => !etat(w) && !recus.has(w.mot) && S.regl.niv.includes(w.niv) && (th === '' ? S.regl.th.includes(w.th) : w.th === th))
  };
}
async function prepareFile() {
  /* Les prochains mots à recevoir, selon le choix fait dans les réglages. En mélange : un à toi, un nouveau. */
  if (!('caches' in window)) return;
  let { miens, neufs } = candidatsNotif();
  if (S.notif.mots === 'miens' && miens.length) neufs = [];
  if (S.notif.mots === 'neufs' && neufs.length) miens = [];
  miens = melange(miens).sort((x, y) => etat(x).b - etat(y).b).slice(0, 30);
  const reste = new Set(neufs), poids = interets();
  neufs = [];
  while (reste.size && neufs.length < 60 - miens.length) { const w = tire([...reste], poids); reste.delete(w); neufs.push(w); }
  if (!miens.length && !neufs.length) neufs = melange(W).slice(0, 40);
  const mots = [];
  while (miens.length || neufs.length) { if (miens.length) mots.push(miens.shift()); if (neufs.length) mots.push(neufs.shift()); }
  const c = await caches.open(FILE_NOTIFS);
  await c.put('file', new Response(JSON.stringify({ i: 0, mots: mots.map((w) => [w.mot, w.def, w.ex.replace(/[{}]/g, '')]) }), { headers: { 'Content-Type': 'application/json' } }));
}
function rafraichitFile() {
  if (!S.notif.actif) return;
  clearTimeout(attente);
  attente = setTimeout(() => prepareFile().catch(() => {}), 800);
}
async function appel(chemin, corps) {
  const r = await fetch(SERVICE + chemin, corps ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps) } : { cache: 'no-store' });
  if (!r.ok) throw new Error(`service ${r.status}`);
  return r;
}
const enOctets = (s) => Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0));
async function abonne() {
  /* « ready » attend sans fin si le navigateur refuse sw.js : on abandonne au bout de 10 secondes. */
  const reg = await Promise.race([navigator.serviceWorker.ready, new Promise((_, non) => setTimeout(() => non(new Error('pas prêt')), 10000))]);
  clePublique ??= await (await appel('/cle')).text();
  let abo = await reg.pushManager.getSubscription();
  abo ??= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: enOctets(clePublique) });
  await appel('/abonner', { endpoint: abo.endpoint, fuseau: Intl.DateTimeFormat().resolvedOptions().timeZone, heures: S.notif.heures });
  return abo;
}
async function active() {
  /* La demande d'autorisation doit partir directement de l'appui sur le bouton. */
  const accord = await Notification.requestPermission();
  if (accord !== 'granted') throw new Error('refus');
  await abonne();
  S.notif.actif = true; garde();
  await prepareFile();
}
async function desactive() {
  S.notif.actif = false; garde();
  const reg = await navigator.serviceWorker.getRegistration(), abo = await reg?.pushManager.getSubscription();
  if (!abo) return;
  const adresse = abo.endpoint;
  await abo.unsubscribe(); /* à partir d'ici plus rien n'arrive, même si le service ne répond pas */
  await appel('/desabonner', { endpoint: adresse }).catch(() => {});
}
async function verifieNotifs() {
  if (!S.notif.actif) return;
  if (!SERVICE || !notifsPossibles || Notification.permission !== 'granted') { S.notif.actif = false; garde(); return; }
  await abonne(); /* remet l'abonnement en place si le téléphone l'a perdu */
  await prepareFile();
}
const nomHeure = (h) => h.replace(':00', '\u00a0h').replace(/:(\d+)/, '\u00a0h\u00a0$1').replace(/^0/, '');
const MOTS_NOTIF = { mix: 'Un mélange', miens: 'Mes mots à apprendre', neufs: 'Des mots nouveaux' };
function blocNotifs() {
  const bloc = el('div', { classe: 'bloc', id: 'bloc-notifs' });
  const message = el('p', { classe: 'message', role: 'status' });
  const N = S.notif;
  let occupe = false;
  const pourquoiPas = () => (!SERVICE ? "Le service d'envoi n'est pas encore branché sur cette version de l'appli."
    : surIphone && !installee ? "Installe d'abord Bagou : touche Partager, puis « Sur l'écran d'accueil », et ouvre l'appli depuis son icône."
      : !notifsPossibles ? 'Ce navigateur ne sait pas recevoir de notifications. Sur iPhone, il faut iOS 16.4 ou plus récent.'
        : Notification.permission === 'denied' && !N.actif ? "Les notifications sont bloquées pour Bagou. Réautorise-les dans les réglages du téléphone, rubrique Notifications." : '');
  const essaie = async (f, ok) => {
    if (occupe) return false;
    occupe = true; dessine(); message.textContent = 'Un instant…';
    let bon = true;
    try { await f(); message.textContent = insecable(ok); }
    catch (e) {
      bon = false;
      message.textContent = e.message === 'refus' ? "Tu n'as pas donné l'autorisation, rien n'est activé." : e.message === 'pas prêt' ? "L'appli n'a pas fini de s'installer. Ferme-la, rouvre-la et réessaie." : 'Le service ne répond pas. Vérifie ta connexion et réessaie.';
    }
    occupe = false; dessine();
    return bon;
  };
  /* Les heures sont connues du service : on le prévient, et on revient en arrière s'il ne répond pas. */
  const changeHeures = async (heures) => {
    if (occupe) return;
    const avant = N.heures;
    N.heures = heures.sort();
    if (N.actif && !(await essaie(abonne, 'Heures mises à jour.'))) { N.heures = avant; dessine(); }
    garde(); dessine();
  };
  /* Le choix des mots, lui, reste sur le téléphone. */
  const changeMots = (f) => { f(); garde(); message.textContent = N.actif ? "C'est noté pour les prochaines." : ''; dessine(); };
  const combien = () => {
    const { miens, neufs } = candidatsNotif();
    if (N.mots !== 'neufs' && !miens.length && N.mots === 'miens') return "Tu n'as pas encore de mot à apprendre dans ce choix : en attendant, tu recevras des mots nouveaux.";
    if (N.mots === 'neufs' && !neufs.length) return 'Tu as déjà tout vu dans ce choix : tu recevras des mots pris ailleurs.';
    return '';
  };
  const dessine = () => {
    const non = pourquoiPas(), h = N.heures.map(nomHeure);
    bloc.replaceChildren(
      el('h2', {}, 'Des mots dans la journée'),
      el('button', { id: 'notifs', classe: 'interrupteur', role: 'switch', 'aria-checked': String(N.actif), disabled: occupe || (!!non && !N.actif), clic: () => (N.actif ? essaie(desactive, "C'est coupé, tu ne recevras plus rien.") : essaie(active, "C'est activé.")) },
        el('span', {}, 'Notifications'), el('i', { 'aria-hidden': 'true' })),
      el('p', {}, non && !N.actif ? non : N.actif ? `Chaque jour à ${h.length > 1 ? h.slice(0, -1).join(', ') + ' et ' + h.at(-1) : h[0]}.` : 'Un mot arrive sur ton écran, avec sa définition et un exemple. Tu coupes quand tu veux.'));
    if (non && !N.actif) return;
    const libres = Array.from({ length: 48 }, (_, i) => `${String(i >> 1).padStart(2, '0')}:${i % 2 ? '30' : '00'}`).filter((x) => !N.heures.includes(x));
    const ajout = el('select', { id: 'notif-heure', classe: 'ajout-heure', 'aria-label': 'Ajouter une heure', disabled: occupe }, el('option', { value: '' }, '+ Ajouter'), libres.map((x) => el('option', { value: x }, nomHeure(x))));
    ajout.addEventListener('change', () => { if (ajout.value) changeHeures([...N.heures, ajout.value]); });
    const theme = el('select', { id: 'notif-theme', classe: 'choix-theme', 'aria-label': 'Thème des mots reçus' }, [['', 'Tous les thèmes'], ...THEMES.map((t, i) => [String(i), t])].map(([v, t]) => el('option', { value: v }, t)));
    theme.value = String(N.th);
    theme.addEventListener('change', () => changeMots(() => { N.th = theme.value === '' ? '' : +theme.value; }));
    const info = combien();
    bloc.append(
      el('h3', {}, 'À quelle heure ?'),
      el('div', { classe: 'choix heures' }, N.heures.map((x) => el('button', { 'aria-pressed': 'true', 'aria-label': `Retirer ${nomHeure(x)}`, disabled: occupe || N.heures.length < 2, clic: () => changeHeures(N.heures.filter((y) => y !== x)) }, nomHeure(x), N.heures.length > 1 && el('span', { 'aria-hidden': 'true' }, '×'))),
        N.heures.length < 6 && ajout),
      el('p', { classe: 'petit' }, N.heures.length > 1 ? "Touche une heure pour l'enlever. Six par jour au maximum." : 'Ajoute-en une autre pour pouvoir enlever celle-ci. Six par jour au maximum.'),
      el('h3', {}, 'Quels mots ?'),
      boutonsChoix(Object.entries(MOTS_NOTIF), (v) => N.mots === v, (v) => changeMots(() => { N.mots = v; })), theme,
      info && el('p', { classe: 'petit' }, info) || '',
      N.actif && el('button', { classe: 'btn vide', disabled: occupe, clic: () => essaie(async () => {
        const abo = await abonne(); await prepareFile(); await appel('/essai', { endpoint: abo.endpoint });
      }, 'Essai envoyé, il arrive dans quelques secondes.') }, 'Envoyer un essai') || '', message);
  };
  dessine();
  /* La clé est demandée d'avance pour que l'activation suive aussitôt l'appui. */
  if (SERVICE && notifsPossibles && !clePublique) appel('/cle').then((r) => r.text()).then((t) => { clePublique = t; }).catch(() => {});
  return bloc;
}

/* ---------- Réglages et progrès ---------- */
function vueReglages() {
  couleurs(PAGE);
  const miens = enCours(), places = miens.reduce((n, w) => n + (etat(w).p || 0), 0);
  const chiffre = (n, t, bg, fg) => el('div', { style: { '--bg': bg, '--fg': fg } }, el('b', {}, String(n)), el('span', {}, t));
  const message = el('p', { classe: 'message', role: 'status' });
  const zone = el('textarea', { id: 'sauvegarde', 'aria-label': 'Sauvegarde à copier ou à coller', placeholder: 'Colle ici une sauvegarde pour la reprendre', autocomplete: 'off', autocorrect: 'off', spellcheck: 'false' });
  const copie = async () => {
    zone.value = JSON.stringify(S);
    try { await navigator.clipboard.writeText(zone.value); message.textContent = 'Sauvegarde copiée. Colle-la dans une note ou un message.'; }
    catch { zone.focus(); zone.select(); message.textContent = 'Le texte est sélectionné, il reste à le copier.'; }
  };
  const reprend = () => {
    let s = null;
    try { s = nettoie(JSON.parse(zone.value)); } catch { /* texte illisible */ }
    if (!s) { message.textContent = "Ce texte n'est pas une sauvegarde Bagou. Rien n'a été changé."; return; }
    s.notif.actif = S.notif.actif; /* l'autorisation dépend du téléphone, pas de la sauvegarde */
    S = s; S.pret = true; garde(); vueReglages();
    annonce('Sauvegarde reprise.');
  };
  let sur = false;
  const efface = el('button', { classe: 'btn rouge', clic: () => {
    if (!sur) { sur = true; efface.textContent = 'Toucher encore pour tout effacer'; setTimeout(() => { sur = false; efface.textContent = 'Tout effacer'; }, 4000); return; }
    desactive().catch(() => {});
    S = neuf(); garde(); courante = 'jour'; vueAccueil();
  } }, 'Tout effacer');
  montre(el('section', { classe: 'page' },
    el('div', { classe: 'entete' }, el('div', {}, el('h1', { classe: 'gros' }, 'Réglages'), el('button', { classe: 'croix', 'aria-label': 'Fermer les réglages', clic: () => va('mots') }, icone('croix')))),
    el('div', { classe: 'defile' },
      el('div', { classe: 'chiffres' },
        chiffre(serie(), serie() > 1 ? "jours d'affilée" : "jour d'affilée", '#2a0b1c', '#ffd0e0'), chiffre(miens.length, 'mots choisis', '#ffc928', '#1b1035'),
        chiffre(miens.filter((w) => etat(w).b >= ACQUIS).length, 'bien acquis', '#ffb3d1', '#1b1035'), chiffre(places, 'placés en vrai', '#ff6a3d', '#2a0b1c')),
      !stockage && el('div', { classe: 'bloc' }, el('p', { classe: 'message' }, "Ce navigateur bloque l'enregistrement : tes progrès seront perdus en fermant la page.")),
      blocNotifs(),
      el('div', { classe: 'bloc' }, el('h2', {}, 'Quels mots ?'), choixNiveaux()),
      el('div', { classe: 'bloc' }, el('h2', {}, 'Combien par jour ?'), choixRythme()),
      el('div', { classe: 'bloc' }, el('h2', {}, 'Quels thèmes ?'), boutonsChoix(THEMES.map((t, i) => [i, t]), (v) => S.regl.th.includes(v), (v) => { S.regl.th = bascule(S.regl.th, v); })),
      surIphone && !installee && el('div', { classe: 'bloc' }, el('h2', {}, "Sur l'écran d'accueil"), el('p', {}, "Touche Partager, puis « Sur l'écran d'accueil ». Bagou s'ouvrira alors en plein écran, même sans réseau. Pense à y reprendre ta sauvegarde si tu as déjà commencé ici.")),
      el('div', { classe: 'bloc' }, el('h2', {}, 'Sauvegarde'), el('p', {}, 'Tes progrès restent sur ce téléphone. Copie-les pour les garder ailleurs ou changer de téléphone.'), zone, message,
        el('button', { classe: 'btn', clic: copie }, 'Copier ma sauvegarde'), el('button', { classe: 'btn vide', clic: reprend }, 'Reprendre la sauvegarde collée')),
      el('div', { classe: 'bloc' }, el('h2', {}, 'Repartir de zéro'), efface))));
}

/* ---------- Démarrage ---------- */
document.fonts?.addEventListener?.('loadingdone', ajuste);
document.fonts?.ready.then(ajuste);
/* Appli rouverte le lendemain sans avoir été fermée : on passe au nouveau jour. */
document.addEventListener('visibilitychange', () => { if (!document.hidden) recupereRecus().catch(() => {}); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && S.pret && S.jour && S.jour.j !== aujourdhui() && !onglets.hidden) va(courante); });
/* Ouverture depuis une notification : on affiche directement le mot. */
function motDemande(m) { const w = PAR_MOT.get(m); if (w && S.pret) { fermeFiche(); ouvre(w); } }
if (S.pret) va('jour'); else vueAccueil();
recupereRecus().catch(() => {});
const demande = new URLSearchParams(location.search).get('mot');
if (demande) { try { history.replaceState(null, '', location.pathname); } catch { /* sans importance */ } motDemande(demande); }

if ('serviceWorker' in navigator && location.protocol.startsWith('http') && window.top === window) {
  /* Mises à jour : on regarde à chaque retour dans l'appli (une fois par quart d'heure au plus). La nouvelle version
     s'affiche tout de suite si on vient d'ouvrir, sinon dès que l'appli passe en arrière-plan, jamais en plein quiz. */
  const dejaInstallee = !!navigator.serviceWorker.controller, ouverte = Date.now();
  let derniere = Date.now(), prete = false;
  const tranquille = () => !onglets.hidden && fiche.hidden && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '');
  const recharge = () => { if (prete && tranquille() && (document.hidden || Date.now() - ouverte < 8000)) { prete = false; location.reload(); } };
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (dejaInstallee) { prete = true; recharge(); } });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return recharge();
    if (Date.now() - derniere < 9e5) return;
    derniere = Date.now();
    navigator.serviceWorker.getRegistration().then((r) => r?.update()).catch(() => {});
  });
  navigator.serviceWorker.register('sw.js').then(verifieNotifs).catch(() => {});
  navigator.serviceWorker.addEventListener('message', (e) => { if (e.data && e.data.mot) { motDemande(e.data.mot); recupereRecus().catch(() => {}); } });
}
}
