// Le titre en pixels. Ses lettres sont des carrés de la grille du fond : noirs sur la page blanche, blancs sur la page noire.
// Le panneau « Titre » règle la phrase, la police, la taille, la place, le dessin des carrés, l'apparition, ce que fait le titre ensuite et son halo.
// main.js l'appelle à la fin de chaque image : il efface un peu le fond autour des lettres, puis se peint par-dessus.
// Son halo passe par une texture à lui (rendu.js), pour rester gris quelle que soit la forme à l'écran.
import { ACCENTS } from './reglages.js';
import { hasardCase } from './matiere.js';
import { lisse } from './forme.js';

// L'octet d'accent d'une case du titre : 128 (le titre), 64 (chiffre seul) ou 32 (chiffre sur le carré), 16 (sans ligne), puis le rang de l'encre.
const LETTRE = 128, CHIFFRE_SEUL = 64, CHIFFRE = 32, SANS_LIGNE = 16, ENCRE = ACCENTS.length;
const CLE = 'hero-titre';

export const PHRASES = [
  'You imagine it. We build it.',
  'Got an idea? We’ll build it.',
  'Ideas, made real.',
  'From idea to launch.',
  'Let’s build your project.',
  'You imagine it. We code it.',
];
// Sur un téléphone, les majuscules ne font que 5 carrés : à cette taille, les gris des bords adoucis brouillent les lettres.
// Sur un téléphone seulement (moins de 60 carrés de large), jusqu'à NET.taille carrés, chaque carré du titre est dessiné en 4 demi-carrés (voir rendu.js), chacun plein ou vide (au-dessus de seuil) :
// la police est tracée deux fois plus finement, à la même taille. plus : de la graisse en plus, si besoin.
const NET = { taille: 6, plus: 0, seuil: 0.45 };
const HAUT_TEL = 0.73; // sur un téléphone, le milieu du titre, en part de la hauteur de l'écran
const POLICES = {
  geist: { nom: 'Geist', famille: '"Geist", system-ui, sans-serif', graisses: [300, 800], espace: 0.01 },
  mono: { nom: 'Geist Mono', famille: '"Geist Mono", ui-monospace, monospace', graisses: [300, 800], espace: 0 },
  serif: { nom: 'Instrument Serif', famille: '"Instrument Serif", Georgia, serif', graisses: [400, 400], espace: 0.01, interligne: 0.96, seuil: 0.3 }, // ses traits fins disparaissent sous 0,5
  pixel: { nom: 'Pixelify Sans (police pixel)', famille: '"Pixelify Sans", monospace', graisses: [400, 700], espace: 0.01 },
};
const DESSINS = [
  ['plein', 'Carrés pleins'], ['doux', 'Bords adoucis en gris'], ['matiere', 'Gris variés, comme les poissons'], ['degrade', 'Dégradé de haut en bas'],
  ['chiffres', 'Chiffres dans les carrés'], ['signes', 'Chiffres seuls'], ['contour', 'Contour seulement (grande taille)'],
];
export const APPARITIONS = [
  ['allumage', 'Les carrés s’allument un à un'],
  ['balayage', 'Un balayage de gauche à droite'],
  ['onde', 'Une onde depuis le centre'],
  ['lettre', 'Lettre par lettre, comme au clavier'],
  ['pluie', 'Les carrés tombent en place'],
  ['decodage', 'Décodage : des chiffres qui se figent'],
  ['fondu', 'Fondu : d’abord pâle, puis plein'],
];
const VIES = [['calme', 'Rien : il reste calme'], ['scintille', 'Quelques carrés scintillent'], ['reflet', 'Un reflet passe de temps en temps'], ['respire', 'Il respire : l’opacité monte et descend'], ['chiffres', 'Des chiffres passent par endroits']];

// Les réglages choisis par l'utilisateur le 18 décembre 2026, après avoir tout essayé.
export const TITRE = {
  phrase: 0,
  police: 'geist',
  graisse: 550,
  taille: 9,          // hauteur des majuscules, en carrés (plus petit si la phrase ne tient pas dans l'écran)
  lignes: 2,          // la phrase est coupée en autant de lignes, aux endroits qui l'équilibrent le mieux
  position: 'gauche', // gauche | centre
  hauteur: 0.5,       // milieu du titre, en part de la hauteur (sur un téléphone, il descend dans le bas de l'écran)
  dessin: 'doux',
  grille: true,       // la fine ligne claire entre les carrés, comme sur les poissons
  opacite: 1,
  halo: 0.4,
  ombre: false,       // une ombre portée d'un carré, en gris pâle
  detour: true,       // le fond s'efface autour des lettres : les formes passent dessous
  contourne: true,    // les poissons contournent le titre au lieu de passer derrière
  entreMots: true,    // de temps en temps, un poisson passe entre les mots (par un couloir sans lettre)
  apparition: 'balayage',
  duree: 2.4,         // secondes
  eclat: true,        // chaque carré passe par une étincelle en s'allumant
  vie: 'scintille',
  boucle: false,      // apparaît, reste 7 s, disparaît, recommence : pour comparer les apparitions
};
const TENIR = 7, PAUSE = 1.2;

// Ce que renvoie etat() pour une case : V (0 à 1), E (étincelle), DY (décalage vertical, en cases), M (chiffre), F (vitesse des chiffres).
let V = 0, E = 0, DY = 0, M = 0, F = 0;
function allumer(s, e) { if (s < 0) return; V = lisse(s / 0.06); E = Math.exp(-s / e); }

export class Lettres {
  constructor(theme, h1) {
    this.theme = theme; this.h1 = h1; this.r = charger();
    this.calme = matchMedia('(prefers-reduced-motion: reduce)');
    this.toile = document.createElement('canvas');
    this.cases = null; this.debut = null; this.dernier = 0; this.version = 0;
    this.etincelles = []; this.passages = [];
    this.monter();
    window.heroTitre = this; // pour les essais et les vidéos
  }
  installer(W, H) {
    if (W !== this.W || H !== this.H) {
      this.W = W; this.H = H; this.cases = null;
      for (const k of ['halo', 'tampon']) this[k] = new Float32Array(W * H);
      this.ecrites = new Int32Array(W * H); this.marque = new Uint32Array(W * H); this.nEcrites = 0; this.image = 0;
    }
    this.preparer();
  }
  rejouer() { this.debut = null; this.etincelles = []; this.passages = []; }
  // Tout de suite, sans attendre la police (elle doit être déjà chargée) : pour les vidéos.
  refaire() { this.version++; const phrase = PHRASES[this.r.phrase] ?? PHRASES[0]; this.h1.textContent = phrase; this.rasteriser(phrase); }
  police() { return POLICES[this.r.police] || POLICES.geist; }
  fonte(px) {
    const p = this.police(), [a, b] = p.graisses;
    return `${Math.round(Math.min(b, Math.max(a, this.r.graisse + (this.plus || 0))))} ${px}px ${p.famille}`;
  }
  couleurHalo() { return this.theme.haloTexte.map(v => v * this.r.halo); }
  // Ce que les poissons contournent : un rectangle par ligne, au plus près des lettres (2 cases de marge) ; le titre fait ainsi un escalier.
  // Trop près d'un bord, le rectangle va jusqu'au bord : aucun poisson ne se faufile dans la fente.
  obstacles() {
    const C = this.cases; if (!C || !this.present || !this.r.contourne || this.calme.matches) return [];
    const m = 2, bord = 10, { W, H } = this;
    return C.lb.filter(Boolean).map(b => {
      let x0 = b.x0 - m, y0 = b.y0 - m, x1 = b.x1 + m, y1 = b.y1 + m;
      if (x0 < bord) x0 = -60; if (y0 < bord) y0 = -60; if (x1 > W - bord) x1 = W + 60; if (y1 > H - bord) y1 = H + 60;
      return { x0, y0, x1, y1 };
    });
  }
  // Les couloirs sans lettre, de haut en bas du titre, par où un poisson passe parfois entre les mots (scene.js).
  couloirs() { return this.r.entreMots && this.obstacles().length ? this.cases.couloirs.filter(c => c.largeur >= 2) : []; } // assez large pour qu'on voie le poisson entre les lettres

  // Attend la police, puis met le titre en carrés.
  async preparer() {
    const n = ++this.version, phrase = PHRASES[this.r.phrase] ?? PHRASES[0];
    this.h1.textContent = phrase;
    try { await document.fonts.load(this.fonte(48), phrase); } catch {}
    if (n === this.version && this.W) this.rasteriser(phrase);
  }

  // La phrase est dessinée dans une toile quatre fois plus fine que la grille ; chaque case garde la part couverte par les lettres.
  rasteriser(phrase) {
    const { W, H, r } = this, p = this.police(), g = this.toile.getContext('2d', { willReadFrequently: true }); this.plus = 0;
    const mesurer = (texte, px) => {
      g.font = this.fonte(px); const e = p.espace * px, chars = [...texte], debuts = [], fins = [];
      for (let i = 0; i < chars.length; i++) { const x = g.measureText(chars.slice(0, i).join('')).width + e * i; debuts.push(x); fins.push(x + g.measureText(chars[i]).width); }
      return { chars, debuts, fins, largeur: fins.length ? fins[fins.length - 1] : 0 };
    };
    g.font = this.fonte(100); const capRatio = g.measureText('H').actualBoundingBoxAscent / 100;
    const enEm = texte => mesurer(texte, 100).largeur / 100, mots = phrase.split(' ');
    // Taille et coupure : la taille voulue, réduite si la plus longue ligne ne tient pas ; trop petite, on ajoute une ligne.
    const etroit = W < 60, marge = etroit ? 3 : Math.round(W * 0.07), dispo = W - 2 * marge;
    let n = Math.max(1, Math.round(r.lignes)), lignes, cap;
    for (;;) {
      lignes = couper(mots, n, enEm);
      cap = Math.min(r.taille, dispo / Math.max(...lignes.map(enEm)) * capRatio);
      if (cap >= (etroit ? 5 : 6) || n >= mots.length) break; n++;
    }
    // Petit : en demi-carrés (fin = 2), au demi-carré près pour la taille, l'interligne et la hauteur.
    const fin = etroit && Math.floor(cap) <= NET.taille && (r.dessin === 'doux' || r.dessin === 'plein') ? 2 : 1, S = 4 * fin; // seulement sur un téléphone
    cap = Math.max(3, Math.floor(cap * fin) / fin); if (fin > 1) this.plus = NET.plus;
    const em = cap / capRatio, pas = Math.round(em * (p.interligne ?? 1.06) * fin) / fin, bloc = cap + (lignes.length - 1) * pas;
    const haut = Math.max(2, Math.min(H - bloc - Math.ceil(em * 0.3) - 2, Math.round((H * (etroit ? HAUT_TEL : r.hauteur) - bloc / 2) * fin) / fin));

    this.toile.width = W * S; this.toile.height = H * S;
    g.clearRect(0, 0, W * S, H * S); g.fillStyle = '#000'; g.textBaseline = 'alphabetic';
    const lettres = [];
    lignes.forEach((texte, l) => {
      const m = mesurer(texte, em * S), large = m.largeur / S, x = r.position === 'centre' ? Math.round((W - large) / 2) : marge, base = haut + cap + l * pas;
      m.chars.forEach((ch, i) => { g.fillText(ch, x * S + m.debuts[i], base * S); if (ch !== ' ') lettres.push({ ligne: l, x0: x + m.debuts[i] / S, x1: x + m.fins[i] / S, base }); });
    });
    const px = g.getImageData(0, 0, W * S, H * S).data, cov = new Float32Array(W * H), masque = fin > 1 ? new Uint8Array(W * H) : null, D = S / 2;
    for (let j = Math.max(0, Math.floor(haut) - 3); j < Math.min(H, Math.ceil(haut + bloc + em * 0.4) + 3); j++) for (let i = 0; i < W; i++) {
      let s = 0; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) s += px[((j * S + y) * W * S + i * S + x) * 4 + 3];
      cov[j * W + i] = s / (S * S * 255);
      if (masque) for (let b = 0; b < 4; b++) { // les 4 demi-carrés : en haut à gauche, en haut à droite, en bas à gauche, en bas à droite
        const ox = (b & 1) * D, oy = (b >> 1) * D; let t = 0;
        for (let y = 0; y < D; y++) for (let x = 0; x < D; x++) t += px[((j * S + oy + y) * W * S + i * S + ox + x) * 4 + 3];
        if (t / (D * D * 255) >= NET.seuil) masque[j * W + i] |= 1 << b;
      }
    }

    // Les cases du titre, et leur valeur selon le dessin.
    const d = fin > 1 ? 'plein' : r.dessin, seuil = d === 'doux' ? 0.1 : d === 'signes' ? 0.38 : p.seuil ?? 0.5, plein = k => cov[k] >= seuil;
    const drapeau = LETTRE | ENCRE | (r.grille ? 0 : SANS_LIGNE) | (d === 'chiffres' ? CHIFFRE : d === 'signes' ? CHIFFRE_SEUL : 0);
    const liste = [];
    for (let k = 0; k < W * H; k++) if (masque ? masque[k] : cov[k] >= seuil) {
      const i = k % W, j = k / W | 0, bord = !(i > 0 && plein(k - 1) && i < W - 1 && plein(k + 1) && j > 0 && plein(k - W) && j < H - 1 && plein(k + W));
      // degrade : de la tête des majuscules (noir) à la ligne de base (gris foncé), ligne par ligne
      const dans = ((j - haut) % pas + pas) % pas / Math.max(1, cap);
      const base = d === 'doux' ? lisse((cov[k] - 0.1) / 0.75) : d === 'contour' ? (bord ? 1 : 0.13) : d === 'matiere' ? 0.6 + 0.4 * hasardCase(k * 3 + 1) : d === 'degrade' ? 1 - 0.42 * Math.min(1.2, Math.max(0, dans)) : 1;
      liste.push({ k, i, j, base });
    }
    const N = liste.length, C = { N, nL: Math.max(1, lettres.length), lettres, cap, lb: [] };
    for (const [nom, T] of [['k', Int32Array], ['i', Int16Array], ['j', Int16Array], ['base', Float32Array], ['h', Float32Array], ['h2', Float32Array], ['xn', Float32Array], ['yn', Float32Array], ['dn', Float32Array], ['ln', Int16Array], ['pr', Float32Array], ['dy', Int16Array], ['E', Float32Array], ['M', Uint8Array], ['F', Float32Array]]) C[nom] = new T(N);
    C.drapeau = drapeau;
    let i0 = W, i1 = 0, j0 = H, j1 = 0;
    for (const c of liste) { i0 = Math.min(i0, c.i); i1 = Math.max(i1, c.i); j0 = Math.min(j0, c.j); j1 = Math.max(j1, c.j); }
    C.boite = { x0: i0, y0: j0, x1: i1 + 1, y1: j1 + 1 };
    // Les colonnes sans aucune case de lettre, d'un bout à l'autre du titre : les couloirs entre les mots.
    const pleine = new Uint8Array(W); for (const c of liste) pleine[c.i] = 1;
    C.couloirs = [];
    for (let i = i0 + 1; i < i1; i++) if (!pleine[i]) { let f = i; while (f + 1 < i1 && !pleine[f + 1]) f++; C.couloirs.push({ x: (i + f + 1) / 2, largeur: f - i + 1, y0: j0, y1: j1 + 1 }); i = f; }
    const cx = (i0 + i1) / 2, cy = (j0 + j1) / 2, rayon = Math.hypot(i1 - cx, (j1 - cy) * 1.6) || 1;
    liste.forEach((c, n) => {
      C.k[n] = c.k; C.i[n] = c.i; C.j[n] = c.j; C.base[n] = c.base; C.h[n] = hasardCase(c.k); C.h2[n] = hasardCase(c.k ^ 0x9e3779b);
      C.xn[n] = (c.i - i0) / Math.max(1, i1 - i0); C.yn[n] = (c.j - j0) / Math.max(1, j1 - j0); C.dn[n] = Math.hypot(c.i - cx, (c.j - cy) * 1.6) / rayon;
      // la lettre : sur la ligne la plus proche, celle dont la largeur contient la case
      let l = 0; for (let q = 1; q < lignes.length; q++) if (Math.abs(c.j - (haut + cap / 2 + q * pas)) < Math.abs(c.j - (haut + cap / 2 + l * pas))) l = q;
      let best = 0, ecart = Infinity;
      lettres.forEach((a, q) => { if (a.ligne !== l) return; const e = c.i + 0.5 < a.x0 ? a.x0 - c.i - 0.5 : c.i + 0.5 >= a.x1 ? c.i + 0.5 - a.x1 : 0; if (e < ecart) { ecart = e; best = q; } });
      C.ln[n] = best;
      const b = C.lb[l] ??= { x0: c.i, y0: c.j, x1: c.i + 1, y1: c.j + 1 }; // le rectangle de chaque ligne
      b.x0 = Math.min(b.x0, c.i); b.y0 = Math.min(b.y0, c.j); b.x1 = Math.max(b.x1, c.i + 1); b.y1 = Math.max(b.y1, c.j + 1);
    });

    // Autour des lettres : la distance en cases (jusqu'à 3), pour effacer le fond et pour le bruit du décodage.
    const dist = new Uint8Array(W * H).fill(255), src = new Int32Array(W * H).fill(-1), file = [];
    for (let n = 0; n < N; n++) { dist[C.k[n]] = 0; src[C.k[n]] = n; file.push(C.k[n]); }
    for (let q = 0; q < file.length; q++) {
      const k = file[q], dd = dist[k]; if (dd >= 3) continue;
      const i = k % W, j = k / W | 0;
      for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
        const x = i + a, y = j + b; if (x < 0 || y < 0 || x >= W || y >= H) continue;
        const k2 = y * W + x; if (dist[k2] > dd + 1) { dist[k2] = dd + 1; src[k2] = src[k]; file.push(k2); }
      }
    }
    const POIDS = [1, 1, 0.72, 0.34];
    C.rk = Int32Array.from(file); C.rsrc = Int32Array.from(file, k => src[k]); C.rpoids = Float32Array.from(file, k => POIDS[dist[k]]); C.rdist = Uint8Array.from(file, k => dist[k]);
    // L'ombre portée : la case en bas à droite de chaque carré plein, si elle n'est pas déjà dans le titre.
    const ombre = new Map();
    for (let n = 0; n < N; n++) if (C.base[n] >= 0.5 && C.i[n] < W - 1 && C.j[n] < H - 1) { const k2 = C.k[n] + W + 1; if (dist[k2] !== 0 && !ombre.has(k2)) ombre.set(k2, n); }
    C.sk = Int32Array.from(ombre.keys()); C.ssrc = Int32Array.from(ombre.values());
    C.indice = new Int32Array(W * H).fill(-1); for (let n = 0; n < N; n++) C.indice[C.k[n]] = n;
    this.fins = masque && Uint8Array.from(masque, v => (v ? 16 + v : 0)); // pour rendu.js : 16 + les demi-carrés pleins
    this.cases = C;
  }

  // Où en est la case n, a secondes après le début de l'apparition.
  etat(n, a, D) {
    const C = this.cases, h = C.h[n], h2 = C.h2[n]; V = E = DY = M = F = 0;
    switch (this.r.apparition) {
      case 'balayage': return allumer(a - 0.85 * D * (C.xn[n] * 0.88 + h * 0.12), 0.2);
      case 'onde': return allumer(a - 0.85 * D * (C.dn[n] * 0.85 + h * 0.15), 0.18);
      case 'lettre': return allumer(a - (C.ln[n] + h * 0.8) * 0.9 * D / C.nL, 0.1);
      case 'pluie': {
        const s = a - 0.55 * D * (C.xn[n] * 0.45 + h * 0.55), chute = 0.3 + 0.22 * h2; if (s < 0) return;
        if (s < chute) { const u = s / chute; DY = Math.round(-(5 + h2 * 20) * (1 - u * u)); V = 0.85; return; }
        V = 1; E = Math.exp(-(s - chute) / 0.12) * 0.9; return;
      }
      case 'decodage': {
        const t0 = D * (0.35 + 0.6 * h); if (a < D * 0.4 * h2) return;
        if (a < t0) { V = 0.45 + 0.3 * h2; M = CHIFFRE_SEUL; F = 1; return; }
        return allumer(a - t0, 0.12);
      }
      case 'fondu': {
        const t1 = 0.45 * D * h, t2 = D * (0.5 + 0.42 * h2); if (a < t1) return;
        V = a < t2 ? 0.3 * lisse((a - t1) / 0.2) : 0.3 + 0.7 * lisse((a - t2) / 0.25); return;
      }
      default: return allumer(a - 0.85 * D * Math.pow(h, 0.625), 0.14);
    }
  }

  peindre(temps, champs) {
    const C = this.cases; if (!C) return;
    const { matiere, part, accent, etincelle, trace, flou, lueur, lueur2, dessus, corps } = champs, { W, H, r } = this, calme = this.calme.matches;
    const dt = Math.min(0.1, Math.max(0, temps - this.dernier)); this.dernier = temps;
    if (this.debut === null) this.debut = temps;
    for (let q = 0; q < this.nEcrites; q++) { const k = this.ecrites[q]; part[k] = 0; accent[k] = 0; trace[k] = 0; etincelle[k] = 0; }
    this.nEcrites = 0; const image = ++this.image;

    // Le moment : l'apparition (a monte), la vie (vie ≥ 0), la disparition (a redescend), la pause (rien).
    const D = calme ? 0.001 : r.duree; let a = temps - this.debut, vie = -1;
    if (r.boucle && !calme) {
      const t = a % (2 * D + TENIR + PAUSE);
      if (t >= 2 * D + TENIR) a = -1; else if (t >= D + TENIR) a = 2 * D + TENIR - t; else { a = t; if (t >= D) vie = t - D; }
    } else if (a >= D) vie = a - D;
    this.present = a >= 0;
    if (a < 0) { this.halo.fill(0); return; }
    const opac = r.opacite, eclat = r.eclat ? 1 : 0, mode = calme ? 'calme' : r.vie;

    // La vie : quelques étincelles, un reflet, la respiration, des chiffres qui passent.
    if (vie >= 0 && mode === 'scintille' && Math.random() < dt * 7) this.etincelles.push({ n: Math.random() * C.N | 0, t: temps });
    if (vie >= 0 && mode === 'chiffres' && Math.random() < dt * 1.8) { const n = Math.random() * C.N | 0; this.passages.push({ j: C.j[n], i0: C.i[n], i1: C.i[n] + 3 + (Math.random() * 7 | 0), t: temps }); }
    this.etincelles = this.etincelles.filter(e => temps - e.t < 0.7); this.passages = this.passages.filter(p => temps - p.t < 0.5);
    const souffle = vie >= 0 && mode === 'respire' ? 0.68 + 0.32 * (0.5 + 0.5 * Math.cos(vie * Math.PI * 2 / 4.5)) : 1;
    const phase = vie % 6, reflet = vie >= 0 && mode === 'reflet' && phase < 1.4 ? phase / 1.4 * 1.3 - 0.15 : null;

    for (let n = 0; n < C.N; n++) {
      this.etat(n, a, D);
      if (reflet !== null) { const e = Math.abs(C.xn[n] * 0.8 + (1 - C.yn[n]) * 0.2 - reflet); if (e < 0.07) V *= 0.4 + 0.6 * e / 0.07; } // une bande en biais, plus claire
      C.pr[n] = V * souffle; C.dy[n] = DY; C.E[n] = E * eclat; C.M[n] = M; C.F[n] = F;
    }
    for (const e of this.etincelles) if (e.n < C.N) C.E[e.n] = Math.max(C.E[e.n], Math.exp(-(temps - e.t) / 0.16));
    for (const p of this.passages) for (let i = p.i0; i < Math.min(W, p.i1); i++) { const n = C.indice[p.j * W + i]; if (n >= 0) { C.M[n] = CHIFFRE_SEUL; C.F[n] = 1; } }

    // Le fond s'efface autour des lettres, à mesure qu'elles arrivent.
    if (r.detour) for (let q = 0; q < C.rk.length; q++) {
      const k = C.rk[q], d = C.rpoids[q] * Math.min(1, C.pr[C.rsrc[q]] * 1.4) * (dessus && dessus[k] > 0.3 ? 0.1 : 1); if (d <= 0) continue; // un poisson tout près des lettres reste visible
      const f = 1 - d; matiere[k] *= f; flou[k] *= f; lueur[k] *= f; etincelle[k] *= f; part[k] *= f; trace[k] *= f; if (lueur2) lueur2[k] *= f;
    }
    const ecrire = (k, v, drapeau, e, vitesse) => {
      if (this.marque[k] === image && matiere[k] >= v) return;
      if (this.marque[k] !== image) { this.marque[k] = image; this.ecrites[this.nEcrites++] = k; }
      matiere[k] = v; part[k] = 1; corps[k] = 0; accent[k] = drapeau; etincelle[k] = e; trace[k] = vitesse;
    };
    // L'ombre portée, puis les lettres par-dessus.
    if (r.ombre) for (let q = 0; q < C.sk.length; q++) { const n = C.ssrc[q]; if (!C.dy[n] && C.pr[n] > 0.02) ecrire(C.sk[q], 0.27 * C.pr[n] * opac, LETTRE | ENCRE | SANS_LIGNE, 0, 0); }
    // Le bruit du décodage : des chiffres pâles autour des lettres, qui s'éteignent quand elles se figent.
    if (r.apparition === 'decodage' && a < D && !calme) for (let q = 0; q < C.rk.length; q++) {
      const k = C.rk[q], h = hasardCase(k + 77), h2 = hasardCase(k ^ 0x51ed); if (!C.rdist[q] || C.rdist[q] > 2 || h > 0.55) continue;
      if (a > D * 0.45 * h2 && a < D * (0.4 + 0.55 * h / 0.55)) ecrire(k, 0.3, LETTRE | ENCRE | CHIFFRE_SEUL, 0, 1);
    }
    for (let n = 0; n < C.N; n++) {
      const pr = C.pr[n]; if (pr <= 0.005) continue;
      const j = C.j[n] + C.dy[n]; if (j < 0 || j >= H) continue;
      const m = C.M[n], v = m ? pr : pr * C.base[n] * opac;
      ecrire(j * W + C.i[n], v, m ? (C.drapeau & ~(CHIFFRE | CHIFFRE_SEUL)) | m : C.drapeau, C.E[n], C.F[n]);
    }
    if (r.apparition === 'lettre' && !calme) this.curseur(a, D, opac, ecrire);

    // Le halo : les lettres, floutées sur trois cases.
    const halo = this.halo; halo.fill(0);
    if (r.halo > 0) {
      for (let q = 0; q < this.nEcrites; q++) { const k = this.ecrites[q]; halo[k] = matiere[k]; }
      etaler(halo, this.tampon, W, H, 3);
    }
  }

  // Le curseur de la frappe : il suit la dernière lettre tapée, puis clignote trois fois et s'en va.
  curseur(a, D, opac, ecrire) {
    const C = this.cases, { W, H } = this, creneau = 0.9 * D / C.nL, fin = 0.9 * D + creneau * 0.8;
    if (a > fin + 3 * 1.06) return;
    if (a > fin && Math.floor((a - fin) / 0.53) % 2) return;
    const l = C.lettres[Math.max(0, Math.min(C.nL - 1, Math.floor(a / creneau)))]; if (!l) return;
    const large = Math.max(1, Math.round(C.cap / 7)), x0 = Math.round(l.x1) + 1, y0 = l.base - C.cap - Math.round(C.cap * 0.08), y1 = l.base + Math.round(C.cap * 0.22);
    for (let y = Math.max(0, y0); y < Math.min(H, y1); y++) for (let x = x0; x < Math.min(W, x0 + large); x++) ecrire(y * W + x, opac, LETTRE | ENCRE | (this.r.grille ? 0 : SANS_LIGNE), 0, 0);
  }

  // Le panneau « Titre ».
  monter() {
    const form = document.getElementById('titre-reglages'), bouton = document.getElementById('titre-ouvrir'); if (!form) return;
    const r = this.r, maj = [];
    const changer = cle => {
      try { localStorage.setItem(CLE, JSON.stringify(r)); } catch {}
      if (['phrase', 'apparition', 'duree', 'boucle'].includes(cle)) this.rejouer();
      if (['phrase', 'police', 'graisse', 'taille', 'lignes', 'position', 'hauteur', 'dessin', 'grille'].includes(cle)) this.preparer();
    };
    const CHOIX = [
      ['phrase', 'Phrase', PHRASES.map((p, i) => [String(i), p])],
      ['apparition', 'Apparition', APPARITIONS],
      ['dessin', 'Dessin des carrés', DESSINS],
      ['vie', 'Ensuite', VIES],
      ['position', 'Position', [['gauche', 'À gauche'], ['centre', 'Au centre']]],
      ['police', 'Police', Object.entries(POLICES).map(([cle, p]) => [cle, p.nom])],
    ];
    for (const [cle, nom, options] of CHOIX) {
      const label = document.createElement('label'), select = document.createElement('select');
      for (const [valeur, texte] of options) select.append(new Option(texte, valeur));
      select.addEventListener('change', () => { r[cle] = cle === 'phrase' ? Number(select.value) : select.value; changer(cle); });
      const afficher = () => { select.value = String(r[cle]); };
      label.append(nom, select); form.append(label); maj.push(afficher); afficher();
    }
    for (const [cle, nom] of [['eclat', 'Étincelle en s’allumant'], ['contourne', 'Les poissons contournent le titre'], ['entreMots', 'Un poisson passe parfois entre les mots'], ['detour', 'Le fond s’efface autour'], ['grille', 'Lignes entre les carrés'], ['ombre', 'Ombre portée'], ['boucle', 'Rejouer en boucle']]) {
      const label = document.createElement('label'); label.className = 'case';
      const input = Object.assign(document.createElement('input'), { type: 'checkbox' });
      input.addEventListener('change', () => { r[cle] = input.checked; changer(cle); });
      const afficher = () => { input.checked = r[cle]; };
      label.append(input, nom); form.append(label); maj.push(afficher); afficher();
    }
    const CHAMPS = [
      ['taille', 'Taille (hauteur des majuscules)', 4, 26, 1, v => v + ' carrés'],
      ['lignes', 'Lignes', 1, 4, 1, v => v],
      ['hauteur', 'Hauteur à l’écran', 0.15, 0.85, 0.01, v => Math.round(v * 100) + ' %'],
      ['graisse', 'Graisse', 300, 800, 50, v => v],
      ['opacite', 'Opacité', 0.2, 1, 0.05, v => Math.round(v * 100) + ' %'],
      ['halo', 'Halo', 0, 3, 0.1, v => v ? '× ' + v.toFixed(1) : 'aucun'],
      ['duree', 'Durée de l’apparition', 0.6, 6, 0.1, v => v.toFixed(1) + ' s'],
    ];
    for (const [cle, nom, min, max, pas, ecrire] of CHAMPS) {
      const label = document.createElement('label'), texte = document.createElement('span'), sortie = document.createElement('output');
      const input = Object.assign(document.createElement('input'), { type: 'range', min, max, step: pas });
      texte.textContent = nom;
      const afficher = () => { input.value = r[cle]; sortie.textContent = ecrire(r[cle]); };
      input.addEventListener('input', () => { r[cle] = Number(input.value); sortie.textContent = ecrire(r[cle]); changer(cle); });
      label.append(texte, sortie, input); form.append(label); maj.push(afficher); afficher();
    }
    const bouton2 = (texte, f) => { const b = Object.assign(document.createElement('button'), { type: 'button', textContent: texte }); b.addEventListener('click', f); return b; };
    const sombre = document.documentElement.classList.contains('sombre');
    form.prepend(bouton2('Rejouer l’apparition (R)', () => this.rejouer()));
    const boutons = document.createElement('div'); boutons.className = 'boutons';
    const copier = bouton2('Copier', async () => {
      let ok = true; try { await navigator.clipboard.writeText(JSON.stringify(r)); } catch { ok = false; }
      copier.textContent = ok ? 'Copié' : 'Copie refusée'; setTimeout(() => { copier.textContent = 'Copier'; }, 1400);
    });
    boutons.append(
      bouton2('Réinitialiser', () => { Object.assign(r, TITRE); maj.forEach(f => f()); changer('phrase'); }), copier,
      bouton2(sombre ? 'Page claire' : 'Page sombre', () => { const u = new URL(location.href); sombre ? u.searchParams.delete('sombre') : u.searchParams.set('sombre', '1'); location.href = u; }),
    );
    form.append(boutons);
    bouton.addEventListener('click', () => { form.hidden = !form.hidden; bouton.setAttribute('aria-expanded', String(!form.hidden)); });
    addEventListener('keydown', e => {
      if (e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
      if (e.key === 'r') this.rejouer();
      if (e.key === 'h') { form.hidden = true; bouton.hidden = !bouton.hidden; bouton.setAttribute('aria-expanded', 'false'); }
    });
  }
}

function charger() {
  try { return { ...TITRE, ...JSON.parse(localStorage.getItem(CLE) || '{}') }; } catch { return { ...TITRE }; }
}

// Coupe les mots en n lignes, pour que la plus longue soit la plus courte possible. Couper ailleurs qu'après une ponctuation coûte un peu ;
// une ligne qui finit une phrase et en commence une autre (« it. We ») coûte davantage.
function couper(mots, n, largeur) {
  n = Math.min(n, mots.length); let mieux = [mots.join(' ')], cout = Infinity;
  const essayer = (debut, reste, lignes) => {
    if (reste === 1) {
      const l = [...lignes, mots.slice(debut).join(' ')];
      const c = Math.max(...l.map(largeur)) * (1 + 0.25 * l.slice(0, -1).filter(x => !/[.,?!]$/.test(x)).length + 0.6 * l.filter(x => /[.?!] \S/.test(x)).length * (l.length > 1));
      if (c < cout) { cout = c; mieux = l; } return;
    }
    for (let k = debut + 1; k <= mots.length - reste + 1; k++) essayer(k, reste - 1, [...lignes, mots.slice(debut, k).join(' ')]);
  };
  essayer(0, n, []); return mieux;
}

function etaler(v, tampon, W, H, fois) {
  for (let n = 0; n < fois; n++) {
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = j * W + i; tampon[k] = (v[k] * 2 + v[i ? k - 1 : k] + v[i < W - 1 ? k + 1 : k]) / 4; }
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = j * W + i; v[k] = (tampon[k] * 2 + tampon[j ? k - W : k] + tampon[j < H - 1 ? k + W : k]) / 4; }
  }
}
