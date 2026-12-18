// Un titre simple, sans habit de code, en quatre façons de le faire vivre (touches 1 à 4) et plusieurs phrases (touche T).
// 1 : il apparaît doucement, mot après mot, puis reste calme.
// 2 : il naît des carrés, comme les méduses : un passage de gauche à droite dépose les lettres en carrés sur la grille du fond,
//     puis les vraies lettres apparaissent. De temps en temps, un passage refait une ligne en carrés.
// 3 : le dernier mot change (website, app, online store…) : l'ancien part en carrés, le nouveau naît des carrés.
// 4 : il est noir sur le blanc ; là où un poisson passe derrière, les lettres prennent la couleur inverse.
// Tout est réglé sur une seule horloge (setTimeout et performance.now), pour pouvoir le filmer image par image.

const r = (() => { try { return JSON.parse(localStorage.getItem('hero-poissons')) || {}; } catch { return {}; } })();
const PHRASES = [
  { lire: 'You imagine it. We build it.', lignes: ['You imagine it.', 'We build it.'] },
  { lire: "Got an idea? We'll build it.", lignes: ['Got an idea?', 'We’ll build it.'] },
  { lire: 'Ideas, made real.', lignes: ['Ideas,', 'made real.'] },
  { lire: 'From idea to launch.', lignes: ['From idea', 'to launch.'] },
  { lire: "Let's build your project.", lignes: ['Let’s build', 'your project.'] },
  { lire: 'You imagine it. We code it.', lignes: ['You imagine it.', 'We code it.'] },
];
const MOTS = ['website', 'app', 'online store', 'software', 'idea'];
const RENDUS = {
  1: { nom: 'entrée douce', phrase: 0 },
  2: { nom: 'né des carrés', phrase: 1 },
  3: { nom: 'le mot qui change', phrase: null },
  4: { nom: 'à travers l’eau', phrase: 2 },
};
// Les teintes des carrés : du noir (la tête) aux gris, selon la part de la case couverte par la lettre. Pas de bleu.
const TETE = [0, 0, 6], ENCRE = [[0.6, [16, 16, 24]], [0.34, [74, 74, 85]], [0, [169, 169, 179]]];
const ACCENT = [[0.6, [255, 90, 31]], [0.34, [255, 140, 96]], [0, [255, 196, 170]]];
const TRACES = ['#ebebf0', '#dcdce3', '#cacad3'];

const hero = document.querySelector('.hero'), titre = document.querySelector('.titre'), toile = document.getElementById('encre');
const ctx = toile.getContext('2d'), choix = document.querySelector('.choix'), nom = choix.querySelector('.nom');
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
const params = new URLSearchParams(location.search);
let courant = Number(params.get('v')) || 2, phraseChoisie = params.has('t') ? Number(params.get('t')) : null;
let cars = [], grains = [], traces = [], tetes = [], mots = [], depart = 0, prochainPassage = Infinity, prochainMot = Infinity, indiceMot = 0;
let CASE = 8;

const maintenant = () => performance.now();
const hasard = (a, b) => a + Math.random() * (b - a);
const melange = (a, b, k) => a.map((x, i) => Math.round(x + (b[i] - x) * k));
const teinte = (part, accent) => (accent ? ACCENT : ENCRE).find(([s]) => part >= s)[1];

// --- Construire le titre : lignes, mots, lettres -------------------------------------------------------------------------------
function construire(lignes, serifDerniere) {
  titre.textContent = ''; cars = []; mots = [];
  lignes.forEach((texte, n) => {
    const ligne = document.createElement('span'); ligne.className = 'ligne'; titre.append(ligne);
    const morceaux = texte.split(/( )/);
    morceaux.forEach((m, k) => {
      if (m === ' ') { ligne.append(' '); return; }
      const mot = document.createElement('span'); mot.className = 'mot'; mot.style.setProperty('--i', mots.length);
      if (serifDerniere && n === lignes.length - 1) mot.classList.add('serif');
      ligne.append(mot); mots.push({ el: mot, ligne: n });
      remplir(mot, m, n, n === lignes.length - 1 && k === morceaux.length - 1);
    });
  });
}
function remplir(mot, texte, ligne, dernier) {
  [...texte].forEach((ch, i) => {
    const el = document.createElement('span'); el.className = 'c'; el.textContent = ch;
    if (dernier && i === texte.length - 1 && /[.?!]/.test(ch)) el.classList.add('point');
    mot.append(el); cars.push({ el, ligne, mot, v0: 1, etapes: [], cases: [], rgb: getComputedStyle(el).color.match(/[\d.]+/g).slice(0, 3).join(' ') });
  });
}

// --- Les lettres en carrés : quelle case de la grille du fond chaque lettre couvre, et à quel point -----------------------------
function rasteriser(liste) {
  const o = hero.getBoundingClientRect(), S = 2;
  for (const c of liste) {
    const b = c.el.getBoundingClientRect(), cs = getComputedStyle(c.el);
    c.cx = b.left - o.left + b.width / 2;
    if (!c.el.textContent.trim()) { c.cases = []; continue; }
    const gx = Math.floor((b.left - o.left) / CASE) - 2, gy = Math.floor((b.top - o.top) / CASE) - 1;
    const nx = Math.ceil(b.width / CASE) + 5, ny = Math.ceil(b.height / CASE) + 3;
    const off = new OffscreenCanvas(nx * CASE * S, ny * CASE * S), g = off.getContext('2d');
    g.scale(S, S); g.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; g.fillStyle = '#000';
    const asc = g.measureText(c.el.textContent).fontBoundingBoxAscent;
    g.fillText(c.el.textContent, b.left - o.left - gx * CASE, b.top - o.top - gy * CASE + asc);
    const px = g.getImageData(0, 0, off.width, off.height).data, W = off.width, pas = CASE * S;
    const accent = c.el.classList.contains('point');
    c.cases = [];
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      let s = 0, n = 0;
      for (let y = j * pas + 1; y < (j + 1) * pas; y += 3) for (let x = i * pas + 1; x < (i + 1) * pas; x += 3) { s += px[(y * W + x) * 4 + 3]; n++; }
      const part = s / n / 255;
      if (part > 0.16) c.cases.push({ x: (gx + i) * CASE, y: (gy + j) * CASE, couleur: teinte(part, accent) });
    }
  }
}

// --- L'opacité de chaque lettre suit une petite liste d'étapes ----------------------------------------------------------------
function opacite(c, t) {
  let v = c.v0;
  while (c.etapes.length && t >= c.etapes[0].t0 + c.etapes[0].duree && c.etapes.length > 1) { v = c.v0 = c.etapes[0].a; c.etapes.shift(); }
  for (const e of c.etapes) { if (t < e.t0) break; v = v + (e.a - v) * Math.min(1, (t - e.t0) / e.duree); }
  return v;
}

// Un passage de gauche à droite : chaque lettre touchée devient des carrés, puis redevient une lettre (ou disparaît).
// mode 'naitre' : les lettres arrivent ; 'passer' : elles se défont puis reviennent ; 'partir' : elles s'en vont en carrés.
function passage(liste, t0, vitesse, mode) {
  if (!liste.length) return t0;
  const x0 = Math.min(...liste.map(c => c.cx)), x1 = Math.max(...liste.map(c => c.cx));
  let fin = t0;
  for (const c of liste) {
    const tc = t0 + (c.cx - x0) / vitesse * 1000;
    if (mode !== 'naitre') c.etapes.push({ t0: tc, duree: 70, a: 0 });
    const tient = mode === 'partir' ? 0 : mode === 'passer' ? hasard(380, 620) : hasard(420, 560);
    for (const k of c.cases) {
      const ne = tc + hasard(0, 90), g = { x: k.x, y: k.y, couleur: k.couleur, ne, glisse: hasard(260, 420) };
      if (mode === 'partir') { g.dx = 0; g.fuite = hasard(1, 4) * CASE; g.efface = ne + hasard(60, 360); g.fondu = hasard(220, 420); }
      else { g.dx = -hasard(1, 5) * CASE * (mode === 'passer' ? 0.5 : 1); g.efface = tc + tient + 230; g.fondu = 360; }
      grains.push(g);
    }
    if (mode !== 'partir') c.etapes.push({ t0: tc + tient, duree: 260, a: 1 });
    fin = Math.max(fin, tc + tient + 600);
  }
  const b = liste[0].el.getBoundingClientRect(), o = hero.getBoundingClientRect();
  tetes.push({ x0: x0 - CASE * 3, x1: x1 + CASE * 2, y: b.top - o.top, h: b.height, t0, vitesse });
  return fin;
}

// --- Montrer une proposition ---------------------------------------------------------------------------------------------
function phraseDe(v) { return PHRASES[phraseChoisie ?? RENDUS[v].phrase]; }
function montrer(v) {
  courant = v; const t = maintenant(); depart = t; grains = []; traces = []; tetes = [];
  CASE = Math.max(2, Math.round((r.carre ?? 14) * devicePixelRatio)) / devicePixelRatio;
  titre.classList.toggle('eau', v === 4);
  if (v === 3) { indiceMot = 0; construire(['We build your', MOTS[0] + '.'], true); titre.setAttribute('aria-label', 'We build your website, your app, your online store, your software.'); }
  else { const p = phraseDe(v); construire(p.lignes, false); titre.setAttribute('aria-label', p.lire); }
  for (const c of cars) c.el.setAttribute('aria-hidden', 'true');
  rasteriser(cars);
  prochainPassage = prochainMot = Infinity;
  if (calme) { for (const c of cars) c.v0 = 1; }
  else if (v === 1 || v === 4) { for (const c of cars) c.v0 = 1; }
  else {
    for (const c of cars) { c.v0 = 0; c.etapes = []; }
    let fin = t;
    for (const n of [...new Set(cars.map(c => c.ligne))]) fin = Math.max(fin, passage(cars.filter(c => c.ligne === n), t + 250 + n * 320, 1100, 'naitre'));
    if (v === 2) prochainPassage = fin + hasard(6000, 9000);
    if (v === 3) { prochainMot = fin + 1600; prochainPassage = fin + hasard(9000, 12000); }
  }
  for (const b of choix.querySelectorAll('[data-v]')) b.setAttribute('aria-pressed', String(Number(b.dataset.v) === v));
  nom.textContent = v + ' · ' + RENDUS[v].nom + (v === 3 ? '' : ' · « ' + phraseDe(v).lire + ' »');
  history.replaceState(null, '', '?v=' + v + (phraseChoisie !== null ? '&t=' + phraseChoisie : ''));
}

// Rendu 3 : le dernier mot part en carrés, le suivant naît des carrés.
function changerMot(t) {
  const anciens = cars.filter(c => c.ligne === 1);
  const fin = passage(anciens, t, 1500, 'partir');
  setTimeout(() => {
    const mot = mots.find(m => m.ligne === 1).el; cars = cars.filter(c => c.ligne !== 1); mot.textContent = '';
    indiceMot = (indiceMot + 1) % MOTS.length; remplir(mot, MOTS[indiceMot] + '.', 1, true);
    const nouveaux = cars.filter(c => c.ligne === 1);
    for (const c of nouveaux) { c.v0 = 0; c.el.setAttribute('aria-hidden', 'true'); }
    rasteriser(nouveaux);
    prochainMot = passage(nouveaux, maintenant(), 1300, 'naitre') + 1700;
  }, 330);
  return fin;
}

// --- L'horloge ---------------------------------------------------------------------------------------------------------------
function boucle() {
  const t = maintenant();
  // 1 et 4 : chaque mot monte et se précise, l'un après l'autre
  if (courant === 1 || courant === 4) mots.forEach(({ el }, i) => {
    const p = calme ? 1 : Math.min(1, Math.max(0, (t - depart - 200 - i * 90) / 1100)), e = 1 - (1 - p) ** 4;
    el.style.opacity = e.toFixed(3);
    el.style.transform = p < 1 ? `translateY(${((1 - e) * 0.35).toFixed(3)}em)` : '';
    el.style.filter = p < 1 ? `blur(${((1 - e) * 10).toFixed(2)}px)` : '';
  });
  else for (const { el } of mots) { el.style.opacity = ''; el.style.transform = ''; el.style.filter = ''; }
  // la couleur avec une transparence, plutôt que l'opacité : Chrome effaçait parfois un bout de la ligne du dessus
  for (const c of cars) { const o = opacite(c, t); c.el.style.color = o >= 1 ? '' : `rgb(${c.rgb} / ${o.toFixed(3)})`; }
  // les passages réguliers, et le mot qui change
  if (t >= prochainPassage) {
    const lignes = courant === 3 ? [0] : [...new Set(cars.map(c => c.ligne))];
    const n = lignes[Math.floor(Math.random() * lignes.length)];
    prochainPassage = passage(cars.filter(c => c.ligne === n), t, hasard(800, 1000), 'passer') + hasard(7000, 11000);
  }
  if (t >= prochainMot) { prochainMot = Infinity; changerMot(t); }
  dessiner(t);
  setTimeout(boucle, 16);
}

function dessiner(t) {
  const dpr = devicePixelRatio, w = Math.round(toile.clientWidth * dpr), h = Math.round(toile.clientHeight * dpr);
  if (toile.width !== w || toile.height !== h) { toile.width = w; toile.height = h; }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
  // la traînée pâle derrière chaque passage, posée sur la grille
  tetes = tetes.filter(e => {
    const x = e.x0 + (t - e.t0) * e.vitesse / 1000;
    if (t < e.t0) return true;
    if (x > e.x1) return false;
    for (let k = 0; k < 2; k++) if (Math.random() < 0.6) traces.push({
      x: Math.round((x - hasard(0, 6) * CASE) / CASE) * CASE, y: Math.round((e.y + hasard(-0.2, 1.1) * e.h) / CASE) * CASE,
      couleur: TRACES[Math.random() * TRACES.length | 0], ne: t, vie: hasard(300, 900) * (r.trainee ?? 1) });
    return true;
  });
  traces = traces.filter(g => t - g.ne < g.vie);
  for (const g of traces) { ctx.globalAlpha = 1 - (t - g.ne) / g.vie; ctx.fillStyle = g.couleur; ctx.fillRect(g.x, g.y, CASE, CASE); }
  // les carrés des lettres : ils arrivent noirs comme une tête de poisson, glissent à leur place et prennent leur teinte
  grains = grains.filter(g => t < g.efface + g.fondu);
  for (const g of grains) {
    const age = t - g.ne; if (age < 0) continue;
    const k = Math.min(1, age / g.glisse), e = 1 - (1 - k) ** 3;
    const a = t < g.efface ? 1 : 1 - (t - g.efface) / g.fondu;
    const x = g.x + g.dx * (1 - e) + (g.fuite && t > g.efface ? g.fuite * (t - g.efface) / g.fondu : 0);
    const [R, G, B] = melange(TETE, g.couleur, Math.min(1, age / (g.glisse * 1.4)));
    ctx.globalAlpha = Math.max(0, a); ctx.fillStyle = `rgb(${R},${G},${B})`;
    ctx.fillRect(Math.round(x / CASE) * CASE, g.y, CASE, CASE);
  }
  ctx.globalAlpha = 1;
}

// --- Les commandes de comparaison -----------------------------------------------------------------------------------------
choix.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.v) montrer(Number(b.dataset.v));
  else if (b.classList.contains('phrase')) changerPhrase();
});
function changerPhrase() { phraseChoisie = ((phraseChoisie ?? RENDUS[courant].phrase ?? -1) + 1) % PHRASES.length; montrer(courant === 3 ? 1 : courant); }
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (RENDUS[e.key]) montrer(Number(e.key));
  else if (e.key === 't') changerPhrase();
  else if (e.key === 'h') { choix.hidden = !choix.hidden; document.getElementById('ouvrir').hidden = choix.hidden; }
});
let attente; addEventListener('resize', () => { clearTimeout(attente); attente = setTimeout(() => montrer(courant), 200); });

await Promise.all([document.fonts.load('600 40px Geist'), document.fonts.load('italic 400 40px "Instrument Serif"')]);
await document.fonts.ready;
montrer(courant);
boucle();
