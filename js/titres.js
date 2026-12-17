// Le titre seul, en anglais, animé comme les poissons : le curseur est une tête sombre, chaque lettre passe par une étincelle avant
// sa couleur, des carrés pâles restent un instant derrière, posés sur la grille de l'arrière-plan, et un poisson traverse parfois
// le titre. Les couleurs, elles, n'ont rien à voir avec le bleu des poissons : ce sont celles d'un thème d'éditeur de code.

const r = JSON.parse(localStorage.getItem('hero-poissons') || '{}');
const HALO = r.halo ?? 1, CASE = r.carre ?? 14, CHIFFRES = (r.style ?? 'sillage') !== 'sans';

// Les propositions : chaque ligne est une suite de morceaux [texte, rôle]. « lire » est la phrase pour les lecteurs d'écran et le référencement.
// Les rôles : t texte, k mot-clé, f fonction, v variable, a argument, s chaîne, p ponctuation, c commentaire, x le point-virgule.
const TITRES = {
  1: { nom: 'la question au terminal', lire: 'Got a project?', lignes: [[['> ', 'r-k'], ['Got a project?', 'r-t']]] },
  2: { nom: 'la condition', lire: 'If you have an idea, we code it.', lignes: [
    [['if', 'r-k gras'], [' (', 'r-p'], ['you have an idea', 'r-t'], [') {', 'r-p']],
    [['  ', 'r-t'], ['we', 'r-v'], [' code', 'r-f'], [' it', 'r-a'], [';', 'r-x']],
    [['}', 'r-p']]] },
  3: { nom: 'la fonction build()', lire: 'We build your website, your app, your store, your software, your idea.', mots: ['your website', 'your app', 'your store', 'your software', 'your idea'],
    lignes: [[['build', 'r-f gras'], ['(', 'r-p'], ['"', 'r-s'], [null, 'r-s'], ['"', 'r-s'], [')', 'r-p'], [';', 'r-x']]] },
  4: { nom: 'le commentaire et l’appel', lire: 'You imagine it. We code it.', lignes: [[['// you imagine it.', 'r-c']], [['we', 'r-v gras'], ['.', 'r-p'], ['code', 'r-f'], ['(', 'r-p'], ['it', 'r-a'], [')', 'r-p'], [';', 'r-x']]] },
  5: { nom: 'éditorial', sans: true, lire: 'You imagine it. We code it.', lignes: [[['You imagine it.', 'r-t']], [['We code it', 'r-t']]] },
};
// Les thèmes, d'après de vrais thèmes d'éditeur pour fond clair, sans bleu. Pour chacun : les couleurs des rôles, le curseur,
// la tête sombre, la lueur du halo, l'étincelle (du plus vif au plus sombre) et les carrés pâles de la traînée.
const THEMES = {
  github: { nom: 'GitHub (d’après GitHub Light, sans ses bleus)', roles: { t: '#24292f', k: '#cf222e', f: '#8250df', v: '#953800', a: '#116329', s: '#116329', p: '#57606a', c: '#6e7781', x: '#cf222e' },
    curseur: '#24292f', tete: '#1f2328', lueur: '#8250df', ombre: '#24292f', etincelle: ['#d4a72c', '#fb8f44', '#e16f24', '#cf222e'], trainee: ['#f6f8fa', '#eaeef2', '#fbefff', '#fff1e5'] },
  rose: { nom: 'Rosé (d’après Rosé Pine Dawn)', roles: { t: '#575279', k: '#907aa9', f: '#b4637a', v: '#575279', a: '#c26f6a', s: '#b4637a', p: '#9893a5', c: '#9893a5', x: '#ea9d34' },
    curseur: '#d7827e', tete: '#3b3560', lueur: '#d7827e', ombre: '#575279', etincelle: ['#f6c177', '#ea9d34', '#d7827e', '#b4637a'], trainee: ['#f2e9e1', '#ebdcd6', '#f0d5d2', '#e6dcef'] },
  vitesse: { nom: 'Vitesse (d’après Vitesse Light)', roles: { t: '#393a34', k: '#1e754f', f: '#59873a', v: '#b07d48', a: '#b56959', s: '#b56959', p: '#8f8f8f', c: '#8a978a', x: '#b56959' },
    curseur: '#1e754f', tete: '#1f2a24', lueur: '#59873a', ombre: '#393a34', etincelle: ['#e3c26a', '#d4a72c', '#c98a4b', '#b56959'], trainee: ['#eef3ec', '#e3ecdf', '#f3ebe2', '#e8efe2'] },
  gruvbox: { nom: 'Gruvbox (d’après Gruvbox Light)', roles: { t: '#3c3836', k: '#9d0006', f: '#79740e', v: '#af3a03', a: '#8f3f71', s: '#79740e', p: '#7c6f64', c: '#928374', x: '#b57614' },
    curseur: '#af3a03', tete: '#282828', lueur: '#d79921', ombre: '#3c3836', etincelle: ['#fabd2f', '#d79921', '#d65d0e', '#9d0006'], trainee: ['#f2e5bc', '#ebdbb2', '#f4e3c3', '#efe0b9'] },
  latte: { nom: 'Latte (d’après Catppuccin Latte)', roles: { t: '#4c4f69', k: '#8839ef', f: '#fe640b', v: '#4c4f69', a: '#d20f39', s: '#40a02b', p: '#7c7f93', c: '#8c8fa1', x: '#40a02b' },
    curseur: '#8839ef', tete: '#303446', lueur: '#8839ef', ombre: '#4c4f69', etincelle: ['#df8e1d', '#fe640b', '#e64553', '#d20f39'], trainee: ['#efe6fd', '#f5e3ea', '#fbe6d8', '#e9e2f7'] },
};
const POLICES = [['JetBrains Mono', '"JetBrains Mono"'], ['Geist Mono', '"Geist Mono"'], ['IBM Plex Mono', '"IBM Plex Mono"'], ['Space Mono', '"Space Mono"']];

const params = new URLSearchParams(location.search), fige = params.has('fige'), calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
const titre = document.querySelector('.titre'), hero = document.querySelector('.hero'), nom = document.querySelector('.choix .nom');
document.documentElement.style.setProperty('--halo', HALO);
let police = Number(params.get('police') || 0), courant = Number(params.get('v') || 2), theme = THEMES[params.get('theme')] ? params.get('theme') : 'rose';

// --- Les couleurs -------------------------------------------------------------------------------------------------------------
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const melange = (A, B, t) => A.map((x, k) => Math.round(x + (B[k] - x) * t));
const css = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
// L'étincelle du thème, puis sa tête sombre, puis la couleur de la lettre.
function teinte(f, fin, depart) {
  const T = THEMES[theme], arrets = [[0, depart], [0.14, rgb(T.etincelle[2])], [0.3, rgb(T.etincelle[3])], [0.52, rgb(T.tete)], [1, fin]];
  let i = 1; while (i < arrets.length - 1 && f > arrets[i][0]) i++;
  const [a, A] = arrets[i - 1], [b, B] = arrets[i]; return melange(A, B, Math.min(1, Math.max(0, (f - a) / (b - a))));
}

// --- Les lettres ----------------------------------------------------------------------------------------------------------------
const TETE = 70, VIE = 620;          // ms : le carré de tête, puis l'étincelle jusqu'à la couleur posée
let lettres = [], curseur, mot, poussiere, aura;
function lettre(ch, classes) {
  const el = document.createElement('span'); el.className = 'l cache ' + classes; el.textContent = ch;
  const l = { el, ch, naissance: Infinity, vue: false, fin: null, depart: rgb(THEMES[theme].etincelle[0]), force: 1, etat: 'cache' }; lettres.push(l); return l;
}
function construire(v) {
  const t = TITRES[v]; lettres = []; titre.textContent = ''; titre.classList.toggle('sans', !!t.sans); titre.dataset.v = v; titre.setAttribute('aria-label', t.lire);
  poussiere = document.createElement('span'); poussiere.className = 'poussiere'; poussiere.setAttribute('aria-hidden', 'true'); titre.append(poussiere);
  aura = document.createElement('span'); aura.className = 'aura'; aura.setAttribute('aria-hidden', 'true'); titre.append(aura);
  curseur = document.createElement('span'); curseur.className = 'curseur'; curseur.setAttribute('aria-hidden', 'true');
  mot = null;
  for (const ligne of t.lignes) {
    const L = document.createElement('span'); L.className = 'ligne'; L.setAttribute('aria-hidden', 'true');
    for (const [texte, classes] of ligne) {
      if (texte === null) { mot = document.createElement('span'); mot.className = 'mot ' + classes; mot.dataset.classes = classes; L.append(mot); continue; }
      for (const ch of texte) L.append(lettre(ch, classes).el);
    }
    titre.append(L);
  }
  titre.querySelector('.ligne').prepend(curseur);
}
// Une lettre naît maintenant : le curseur passe juste après elle, et quelques carrés restent derrière.
function naitre(l, maintenant) {
  l.naissance = maintenant; l.el.after(curseur); curseur.classList.remove('eteint');
  const T = THEMES[theme]; l.depart = melange(rgb(T.etincelle[0]), rgb(T.etincelle[1]), Math.random()); l.force = 0.6 + Math.random() * 0.4;
  if (CHIFFRES) l.el.dataset.chiffre = String(Math.random() * 10 | 0);
}

// --- La traînée : des carrés posés sur la grille de l'arrière-plan --------------------------------------------------------------
let grains = [];
function semer(l, n) {
  if (l.ch === ' ' || calme) return;
  const h = titre.getBoundingClientRect(), b = l.el.getBoundingClientRect(), o = hero.getBoundingClientRect();
  for (let k = 0; k < n && grains.length < 90; k++) {
    // derrière la tête et un peu autour, aligné sur les carrés du fond
    const x = b.left - o.left - Math.random() * b.width * 2.2, y = b.top - o.top + (Math.random() * 1.5 - 0.25) * b.height;
    const gx = Math.round(x / CASE) * CASE, gy = Math.round(y / CASE) * CASE, el = document.createElement('i');
    Object.assign(el.style, { width: CASE + 'px', height: CASE + 'px', left: gx - (h.left - o.left) + 'px', top: gy - (h.top - o.top) + 'px' });
    const T = THEMES[theme]; el.style.background = T.trainee[Math.random() * T.trainee.length | 0]; poussiere.append(el);
    grains.push({ el, ne: maintenant(), vie: 350 + Math.random() * 800 * (r.trainee ?? 1), x: gx - (h.left - o.left), saut: 0 });
  }
}

// --- L'horloge : tout se règle sur une seule boucle --------------------------------------------------------------------------
const maintenant = () => performance.now();
let prochaineVague = 0, actif = -1e9; // actif : le dernier moment où le curseur a effacé
function boucle() {
  const t = maintenant();
  for (const l of lettres) {
    const age = t - l.naissance;
    let etat = age < 0 ? (l.vue ? 'pose' : 'cache') : age < TETE * l.tete ? 'case' : age < TETE * l.tete + VIE ? 'vif' : 'pose';
    if (l.ch === ' ' && etat !== 'cache') etat = 'pose';
    if (etat !== l.etat) {
      l.el.classList.toggle('cache', etat === 'cache'); l.el.classList.toggle('case', etat === 'case'); l.el.classList.toggle('vif', etat === 'vif');
      if (etat === 'pose') { l.el.style.color = ''; l.el.style.removeProperty('--lueur'); }
      l.etat = etat;
    }
    if (age >= 0 && !l.vue) { l.vue = true; semer(l, Math.random() < 0.4 ? 1 : 2); }
    if (etat === 'case') l.el.style.setProperty('--fond-case', THEMES[theme].tete);
    if (etat === 'vif') {
      l.fin ??= rgb(getComputedStyle(l.el).color.match(/\d+/g).slice(0, 3).map(Number).map(x => x.toString(16).padStart(2, '0')).join('').replace(/^/, '#'));
      const f = (age - TETE * l.tete) / VIE, c = teinte(f, l.fin, l.depart);
      l.el.style.color = css(c); l.el.style.setProperty('--lueur', css(c, Math.max(0, 0.85 - f * 1.6) * l.force));
    }
  }
  // les carrés de la traînée pâlissent, et parfois glissent d'une case, emportés par l'eau
  grains = grains.filter(g => {
    const a = (t - g.ne) / g.vie; if (a >= 1) { g.el.remove(); return false; }
    g.el.style.opacity = String(Math.pow(1 - a, 0.8));
    if (t - g.ne > (g.saut + 1) * 160 && Math.random() < 0.35) { g.saut++; g.x -= CASE; g.el.style.left = g.x + 'px'; }
    return true;
  });
  // le halo respire, comme l'ombrelle d'une méduse
  aura.style.opacity = (0.55 + 0.45 * Math.sin(t / 4500 * 2 * Math.PI)).toFixed(3);
  // le curseur clignote quand rien ne s'écrit
  const derniere = Math.max(actif, ...lettres.map(l => (Number.isFinite(l.naissance) && l.etat !== 'case' && l.tete === 0 ? l.naissance : -1e9)));
  // pendant la frappe, le curseur est la tête sombre du poisson ; au repos, il reprend la couleur du thème et clignote
  curseur.classList.toggle('tete', t - derniere < 420);
  curseur.classList.toggle('eteint', t - derniere > 600 && Math.floor((t - derniere) / 530) % 2 === 1);
  // de temps en temps, un poisson traverse le titre
  if (!calme && !fige && pret && t > prochaineVague) { traverser(t); prochaineVague = t + 6000 + Math.random() * 5000; }
  setTimeout(boucle, 16);
}
// Un poisson passe dans le titre : une tête court le long d'une ligne, rallume quelques lettres en étincelle, laisse sa traînée.
function traverser(t) {
  const lignes = [...titre.querySelectorAll('.ligne')], L = lignes[Math.random() * lignes.length | 0], dans = lettres.filter(l => L.contains(l.el) && l.ch !== ' ');
  dans.forEach((l, i) => { if (Math.random() < 0.6) { l.naissance = t + i * 34; l.tete = !titre.classList.contains('sans') && Math.random() < 0.25 ? 1 : 0; l.vue = false; l.etat = ''; } });
  // la lettre ne redevient pas invisible : on la marque comme vue au moment où la tête arrive
  dans.forEach(l => { if (l.naissance > t) l.vue = true; });
}

// --- L'écriture --------------------------------------------------------------------------------------------------------------
let minuteries = [], tour = 0, pret = false;
const attendre = ms => new Promise(ok => minuteries.push(setTimeout(ok, ms)));
async function taper(liste, min, max, encore) { for (const l of liste) { if (!encore()) return; l.tete = 0; // la tête, c'est le curseur lui-même
    naitre(l, maintenant()); await attendre(l.ch === ' ' ? min * 0.6 : min + Math.random() * (max - min)); } }
async function ecrire(v) {
  minuteries.forEach(clearTimeout); minuteries = []; pret = false; const mien = ++tour, encore = () => mien === tour;
  const t = TITRES[v];
  if (fige || calme) {
    if (mot) for (const ch of t.mots[0]) { const l = lettre(ch, mot.dataset.classes); mot.append(l.el); }
    lettres.forEach(l => { l.naissance = -1e9; l.vue = true; l.tete = 1; }); (mot ? mot : titre.lastElementChild).append(curseur); pret = true; return;
  }
  await attendre(500);
  const lignes = [...titre.querySelectorAll('.ligne')];
  const vitesses = { 1: [70, 130], 2: [45, 95], 3: [55, 100], 4: [40, 90], 5: [35, 70] }[v];
  for (const L of lignes) {
    if (!encore()) return;
    // la proposition 3 : le mot entre guillemets s'écrit à sa place, puis la fin de la ligne
    const avant = lettres.filter(l => L.contains(l.el) && (!mot || !(mot.compareDocumentPosition(l.el) & Node.DOCUMENT_POSITION_FOLLOWING)));
    await taper(v === 4 && L === lignes[0] ? avant : avant, ...(v === 4 && L === lignes[0] ? [22, 45] : vitesses), encore);
    if (mot && L.contains(mot)) {
      await taper(ajouterMot(t.mots[0]), ...vitesses, encore);
      const apres = lettres.filter(l => L.contains(l.el) && !mot.contains(l.el) && mot.compareDocumentPosition(l.el) & Node.DOCUMENT_POSITION_FOLLOWING);
      await taper(apres, 30, 60, encore);
    }
    await attendre(260);
  }
  pret = true; prochaineVague = maintenant() + 3500;
  if (mot) for (let k = 1; encore(); k = (k + 1) % t.mots.length) {
    await attendre(2400); if (!encore()) return;
    // le mot s'efface lettre par lettre ; chaque lettre retourne en carrés pâles
    for (const l of [...lettres.filter(l => mot.contains(l.el))].reverse()) { if (!encore()) return; semer(l, 2); l.el.remove(); lettres.splice(lettres.indexOf(l), 1); mot.append(curseur); actif = maintenant(); await attendre(26); }
    actif = maintenant() + 240; await attendre(240); if (!encore()) return;
    await taper(ajouterMot(t.mots[k]), ...vitesses, encore); mot.parentElement.append(curseur); // au repos, le curseur attend en fin de ligne
  }
}
function ajouterMot(texte) { return [...texte].map(ch => { const l = lettre(ch, mot.dataset.classes); mot.append(l.el); return l; }); }

// --- Les outils de comparaison (cachés, touche H) ----------------------------------------------------------------------------
function montrer(v) {
  courant = v; construire(v); grains.forEach(g => g.el.remove()); grains = [];
  document.querySelectorAll('.choix [data-v]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === String(v))));
  nom.textContent = v + ' · ' + TITRES[v].nom + ' · ' + THEMES[theme].nom + ' · ' + POLICES[police][0];
  history.replaceState(null, '', '?v=' + v + '&theme=' + theme + (police ? '&police=' + police : '') + (fige ? '&fige' : ''));
  ecrire(v);
}
function appliquerTheme() {
  const T = THEMES[theme], st = document.documentElement.style, trio = h => rgb(h).join(' ');
  for (const [role, c] of Object.entries(T.roles)) st.setProperty('--' + role, c);
  st.setProperty('--curseur', T.curseur); st.setProperty('--tete', T.tete); st.setProperty('--lueur-rgb', trio(T.lueur)); st.setProperty('--ombre-rgb', trio(T.ombre));
}
function changerTheme() { const n = Object.keys(THEMES); theme = n[(n.indexOf(theme) + 1) % n.length]; appliquerTheme(); montrer(courant); }
function changerPolice() { police = (police + 1) % POLICES.length; document.documentElement.style.setProperty('--mono', POLICES[police][1] + ', ui-monospace, monospace'); montrer(courant); }
document.documentElement.style.setProperty('--mono', POLICES[police][1] + ', ui-monospace, monospace');
document.querySelectorAll('.choix [data-v]').forEach(b => b.addEventListener('click', () => montrer(Number(b.dataset.v))));
document.querySelector('.choix .police').addEventListener('click', changerPolice);
document.querySelector('.choix .theme').addEventListener('click', changerTheme);
appliquerTheme();
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey) return;
  if (e.key >= '1' && e.key <= '5') montrer(Number(e.key));
  else if (e.key === 'f') changerPolice();
  else if (e.key === 'c') changerTheme();
  else if (e.key === 'h') document.querySelector('.choix').hidden = document.getElementById('ouvrir').hidden;
});
await document.fonts.ready;
montrer(courant); boucle();
