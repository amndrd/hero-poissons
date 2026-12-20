// Le titre en vrai texte blanc, net, posé sur le fond en pixels (fonds.html).
// Il est dessiné dans son propre canvas, par-dessus : la police, le traitement (halo, profondeur, lumière, ombre en carrés, lettres découpées), la taille.
// En apparaissant, il sort des pixels : chaque case devient d'abord un carré blanc, comme le titre en pixels, puis montre la lettre nette.
// Sous la souris, les lettres peuvent redevenir des carrés. Il dit aussi au rendu où calmer le fond derrière lui (calme) et où sont les lettres découpées.
import { PHRASES } from './lettres.js';
import { panneau, suivant, touche, charger, cleAppareil, surTelephone } from './panneau.js';
import { etroit } from './scene.js';

const CLE = cleAppareil('hero-titre-texte'); // ceux de l'ordinateur ou ceux du téléphone
export const POLICES = {
  geist: { nom: 'Geist', famille: '"Geist"', graisses: [300, 800], graisse: 550, echelle: 1, interligne: 1.04, approche: -0.035 },
  instrument: { nom: 'Instrument Serif', famille: '"Instrument Serif"', graisses: [400, 400], graisse: 400, echelle: 1.22, interligne: 0.98, approche: -0.01 },
  cormorant: { nom: 'Cormorant Garamond', famille: '"Cormorant Garamond"', graisses: [300, 700], graisse: 500, echelle: 1.2, interligne: 0.98, approche: -0.01 },
  bricolage: { nom: 'Bricolage Grotesque', famille: '"Bricolage Grotesque"', graisses: [200, 800], graisse: 600, echelle: 1.02, interligne: 1.02, approche: -0.012 },
  unbounded: { nom: 'Unbounded, large', famille: '"Unbounded"', graisses: [200, 900], graisse: 500, echelle: 0.78, interligne: 1.12, approche: -0.02 },
  mono: { nom: 'Geist Mono', famille: '"Geist Mono"', graisses: [300, 800], graisse: 500, echelle: 0.86, interligne: 1.1, approche: -0.05 },
};
export const TRAITEMENTS = [
  ['net', 'Net : blanc pur'],
  ['halo', 'Halo : une lueur douce'],
  ['profondeur', 'Profondeur : des lettres en relief'],
  ['lumiere', 'Lumière : éclairé d’en haut'],
  ['ombre', 'Ombre en carrés sur le mur'],
  ['decoupe', 'Découpé : les lettres montrent le fond net'],
];
const APPARITIONS = [['pixels', 'Il sort des pixels'], ['fondu', 'Fondu'], ['aucune', 'Aucune : déjà là']];
// Les réglages choisis par l'utilisateur le 19 décembre 2026 au soir, confirmés le 20.
export const TEXTE = {
  phrase: 0,
  police: 'geist',
  graisse: 450,
  traitement: 'net',
  taille: 0.95,     // 1 : environ 7 % de la largeur de l'écran
  apparition: 'pixels',
  duree: 2.2,       // secondes
  survol: false,    // sous la souris, les lettres redeviennent des carrés (essayé le 20 décembre, finalement non)
  calme: 0.3,       // derrière le titre, le fond s'assombrit
  hauteur: 0.5,     // milieu du titre, en part de la hauteur (sur un téléphone, il descend dans le bas de l'écran)
};
// Sur le téléphone (réglages du 20 décembre) : le titre apparaît en fondu.
export const TEXTE_TEL = { ...TEXTE, apparition: 'fondu' };
const DEFAUTS = surTelephone() ? TEXTE_TEL : TEXTE;
const HAUT_TEL = 0.73;

export class TitreTexte {
  constructor(canvas, h1, rendu, form, bouton) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.h1 = h1; this.rendu = rendu; this.r = charger(CLE, DEFAUTS);
    this.calme = matchMedia('(prefers-reduced-motion: reduce)');
    this.souris = null; this.debut = null; this.version = 0; this.cases = null;
    addEventListener('pointermove', e => { if (e.pointerType !== 'touch') this.souris = [e.clientX, e.clientY]; });
    document.documentElement.addEventListener('pointerleave', () => { this.souris = null; });
    this.monter(form, bouton);
    window.heroTexte = this; // pour les essais et les vidéos
  }
  police() { return POLICES[this.r.police] || POLICES.geist; }
  fonte(px) { const p = this.police(), [a, b] = p.graisses; return `${Math.min(b, Math.max(a, this.r.graisse))} ${px}px ${p.famille}`; }
  rejouer() { this.debut = null; }
  installer(W, H, casePx) {
    this.W = W; this.H = H; this.casePx = casePx;
    this.calmeCases = new Float32Array(W * H); this.calmeVoile = null; this.revele = new Uint8Array(W * H); this.voile = 0;
    this.preparer();
  }
  async preparer() {
    const n = ++this.version, phrase = PHRASES[this.r.phrase] ?? PHRASES[0];
    this.h1.textContent = phrase;
    try { await document.fonts.load(this.fonte(48), phrase); } catch {}
    if (n === this.version && this.W) this.composer(phrase);
  }
  // Tout de suite, sans attendre la police (elle doit être déjà chargée) : pour les vidéos.
  refaire() { this.version++; const phrase = PHRASES[this.r.phrase] ?? PHRASES[0]; this.h1.textContent = phrase; this.composer(phrase); }

  // La mise en page, le dessin net du titre, et ses cases.
  composer(phrase) {
    const { W, H, r } = this, rendu = this.rendu, px = rendu.px, dpr = px / this.casePx, c = this.canvas, p = this.police();
    c.width = rendu.canvas.width; c.height = rendu.canvas.height;
    const L = c.width, Hh = c.height, tel = etroit(W);
    // La taille : environ 7 % de la largeur ; plus petite si la ligne la plus longue dépasse la place laissée aux méduses.
    const mots = phrase.split(' '), ctx = this.ctx;
    let fs = (tel ? L * 0.11 : Math.min(L * 0.068, Hh * 0.15)) * r.taille * p.echelle;
    const mesurer = (texte, f) => { ctx.font = this.fonte(f); ctx.letterSpacing = `${p.approche * f}px`; return ctx.measureText(texte).width; };
    const lignes = couper(mots, 2, t => mesurer(t, 100)); // deux lignes, même sur un téléphone : la taille s'adapte à la largeur
    const place = tel ? L - 6 * px : L * 0.56;
    fs = Math.min(fs, fs * place / Math.max(...lignes.map(l => mesurer(l, fs))));
    fs = Math.max(12 * dpr, Math.round(fs));
    ctx.font = this.fonte(fs); ctx.letterSpacing = `${p.approche * fs}px`;
    const m = ctx.measureText('H'), cap = m.actualBoundingBoxAscent, pas = Math.round(fs * p.interligne);
    const bloc = cap + (lignes.length - 1) * pas;
    // À gauche, sur une colonne de la grille ; le haut des majuscules sur une rangée.
    const x0 = Math.round((tel ? 3 : Math.round(L * 0.07 / px)) * px);
    const haut = Math.round((Hh * (tel ? HAUT_TEL : r.hauteur) - bloc / 2) / px) * px;
    const lignesPos = lignes.map((texte, k) => ({ texte, x: x0, y: haut + cap + k * pas, w: mesurer(texte, fs) }));
    ctx.font = this.fonte(fs); ctx.letterSpacing = `${p.approche * fs}px`;
    this.fs = fs; this.lignes = lignesPos;

    // Le dessin net, avec son traitement, et la forme seule des lettres (pour les cases et le découpage).
    const net = this.net ||= document.createElement('canvas'), forme = this.forme ||= document.createElement('canvas');
    for (const k of [net, forme]) { k.width = L; k.height = Hh; }
    const n = net.getContext('2d'), f = forme.getContext('2d');
    for (const g of [n, f]) { g.font = ctx.font; g.letterSpacing = ctx.letterSpacing; g.textBaseline = 'alphabetic'; }
    f.fillStyle = '#fff'; for (const l of lignesPos) f.fillText(l.texte, l.x, l.y);
    dessinerTraitement(n, r.traitement, lignesPos, fs, cap, dpr);

    // Les cases : la part de chaque case couverte par les lettres.
    const img = f.getImageData(0, 0, L, Hh).data, couv = new Float32Array(W * H);
    let i0 = W, i1 = 0, j0 = H, j1 = 0;
    for (let y = 0; y < Hh; y++) { const j = y / px | 0; for (let x = 0; x < L; x++) { const a = img[(y * L + x) * 4 + 3]; if (a) { const i = x / px | 0; couv[j * W + i] += a; if (i < i0) i0 = i; if (i > i1) i1 = i; if (j < j0) j0 = j; if (j > j1) j1 = j; } } }
    for (let k = 0; k < couv.length; k++) couv[k] /= 255 * px * px;
    // La zone : les lettres et ce qui les entoure (le halo, le relief).
    const marge = Math.ceil((r.traitement === 'halo' ? 0.55 : 0.18) * fs / px) + 1;
    const zone = this.zoneTitre = { i0: Math.max(0, i0 - marge), i1: Math.min(W - 1, i1 + marge), j0: Math.max(0, j0 - marge), j1: Math.min(H - 1, j1 + marge) }; // aussi pour lumiere.js
    const ks = [], tOn = [], tNet = [], valeur = [];
    for (let j = zone.j0; j <= zone.j1; j++) for (let i = zone.i0; i <= zone.i1; i++) {
      const k = j * W + i, h = hasard(k), h2 = hasard(k ^ 0x9e37), u = (i - zone.i0) / Math.max(1, zone.i1 - zone.i0);
      const lettre = couv[k] > 0.06, debut = 0.5 * u + 0.18 * h;
      ks.push(k); valeur.push(lettre ? lisse((couv[k] - 0.08) / 0.45) : 0);
      tOn.push(debut); tNet.push(lettre ? debut + 0.26 + 0.26 * h2 : debut + 0.34);
    }
    this.cases = { ks, tOn, tNet, valeur, couv, zone, pix: new Float32Array(ks.length), fin: Math.max(...tNet) };
    // Derrière le titre, le fond se calme ; avec l'ombre en carrés, une ombre décalée tombe sur le mur.
    const calmeC = this.calmeCases; calmeC.fill(0);
    const flou = Float32Array.from(couv, v => Math.min(1, v * 1.6)); etaler(flou, W, H, 3);
    for (let k = 0; k < flou.length; k++) calmeC[k] = Math.min(1, flou[k] * 1.5) * r.calme;
    if (r.traitement === 'ombre') {
      const d = Math.max(1, Math.round(fs * 0.07 / px));
      for (let j = 0; j < H - d; j++) for (let i = 0; i < W - d; i++) if (couv[j * W + i] > 0.3) calmeC[(j + d) * W + i + d] = Math.max(calmeC[(j + d) * W + i + d], 0.92);
    }
    this.rendu.masque(r.traitement === 'decoupe' ? forme : null);
    this.sale = true;
  }

  // Une image : quelles cases sont des carrés, lesquelles montrent la lettre nette ; puis le dessin.
  // Renvoie ce que le rendu doit savoir : le calme derrière le titre, et les cases où les lettres découpées sont ouvertes.
  peindre(temps, dt) {
    const C = this.cases; if (!C) return {};
    const { r, ctx, W } = this, px = this.rendu.px, trait = Math.max(1, Math.round(px / 14)), calme = this.calme.matches;
    if (this.debut === null) this.debut = temps;
    const D = calme || r.apparition === 'aucune' ? 0.001 : r.duree, a = (temps - this.debut) / D;
    // La souris, en cases.
    const s = this.souris && r.survol && !calme ? [this.souris[0] / this.casePx, this.souris[1] / this.casePx] : null;
    const pixels = r.apparition === 'pixels' && !calme;
    let changement = this.sale || a < C.fin + 0.05 || s || this.encore; this.encore = false;
    // Le fond ne s'assombrit derrière le titre qu'à mesure qu'il apparaît : pas d'ombre de lettres avant les lettres.
    this.voile = r.apparition === 'fondu' ? lisse(a) : pixels ? lisse(a / C.fin) : 1;
    if (!changement) return this.sortie();
    this.sale = false;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.globalAlpha = r.apparition === 'fondu' ? lisse(a) : 1;
    if (r.apparition === 'fondu' && a < 1) ctx.translate(0, Math.round((1 - lisse(a)) * px * 1.5));
    const nets = [], carres = [], etincelles = [];
    for (let q = 0; q < C.ks.length; q++) {
      const k = C.ks[q], i = k % W, j = k / W | 0;
      // Sous la souris, la case redevient un carré ; elle revient à la lettre quand la souris s'éloigne.
      let cible = 0;
      if (s) { const d = Math.hypot(i + 0.5 - s[0], j + 0.5 - s[1]); cible = d < 4.2 * (0.7 + 0.6 * hasard(k + 3)) ? 1 : 0; }
      C.pix[q] += (cible - C.pix[q]) * Math.min(1, dt * (cible > C.pix[q] ? 14 : 2.2 + 3 * hasard(k + 9)));
      if (C.pix[q] > 0.02) this.encore = true;
      const sortie = !pixels || a >= C.tNet[q], entree = !pixels || a >= C.tOn[q];
      const carre = entree && (!sortie || C.pix[q] > 0.5);
      if (carre) { if (C.valeur[q] > 0.02) carres.push(q); if (pixels && a - C.tOn[q] < 0.06) etincelles.push(q); }
      else if (sortie) nets.push(q);
      this.revele[k] = sortie && !carre ? 255 : 0;
    }
    // La lettre nette, dans les cases qui la montrent.
    if (nets.length === C.ks.length) ctx.drawImage(this.net, 0, 0);
    else if (nets.length) {
      ctx.save(); ctx.beginPath();
      for (const q of nets) { const k = C.ks[q]; ctx.rect((k % W) * px, (k / W | 0) * px, px, px); }
      ctx.clip(); ctx.drawImage(this.net, 0, 0); ctx.restore();
    }
    // Les carrés, comme ceux du fond : un trait sombre en haut et à gauche.
    for (const q of carres) {
      const k = C.ks[q], v = C.valeur[q];
      ctx.fillStyle = etincelles.includes(q) ? '#d8fff0' : `rgba(255,255,255,${v})`;
      ctx.fillRect((k % W) * px + trait, (k / W | 0) * px + trait, px - trait, px - trait);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
    return this.sortie();
  }
  sortie() {
    let calme = this.calmeCases;
    if (this.voile < 1) { calme = this.calmeVoile ||= new Float32Array(calme.length); for (let k = 0; k < calme.length; k++) calme[k] = this.calmeCases[k] * this.voile; }
    return { calme, revele: this.r.traitement === 'decoupe' ? this.revele : null, decoupe: this.r.traitement === 'decoupe' ? 1 : 0 };
  }

  monter(form, bouton) {
    if (!form) return;
    const r = this.r;
    const refaire = ['phrase', 'police', 'graisse', 'traitement', 'taille', 'calme', 'hauteur'];
    this.ui = panneau(form, bouton, r, CLE, {
      listes: [
        ['police', 'Police', Object.entries(POLICES).map(([cle, p]) => [cle, p.nom])],
        ['traitement', 'Traitement', TRAITEMENTS],
        ['apparition', 'Apparition', APPARITIONS],
        ['phrase', 'Phrase', PHRASES.map((p, i) => [String(i), p])],
      ],
      cases: [['survol', 'Sous la souris, les lettres redeviennent des carrés']],
      curseurs: [
        ['taille', 'Taille', 0.5, 1.8, 0.05, v => '× ' + v.toFixed(2)],
        ['graisse', 'Graisse', 200, 900, 50, v => v],
        ['calme', 'Le fond s’assombrit derrière', 0, 1, 0.05, v => Math.round(v * 100) + ' %'],
        ['duree', 'Durée de l’apparition', 0.6, 5, 0.1, v => v.toFixed(1) + ' s'],
      ],
    }, cle => {
      if (cle === 'police') { r.graisse = this.police().graisse; this.ui.afficher(); this.ui.sauver(); }
      if (refaire.includes(cle)) this.preparer();
      if (['apparition', 'duree', 'phrase', 'police', 'traitement'].includes(cle)) this.rejouer();
    });
    this.ui.bouton('Rejouer l’apparition (R)', () => this.rejouer(), true);
    this.ui.bouton('Réinitialiser', () => { Object.assign(r, DEFAUTS); this.ui.afficher(); this.ui.sauver(); this.preparer(); this.rejouer(); });
    this.ui.copier();
    // R : rejouer ; P : la police suivante ; T : le traitement suivant.
    touche(k => {
      if (k === 'r') return this.rejouer();
      if (k === 'h') { form.hidden = true; bouton.hidden = !bouton.hidden; return; }
      if (k === 'p') { r.police = suivant(Object.keys(POLICES).map(c => [c]), r.police); r.graisse = this.police().graisse; }
      else if (k === 't') r.traitement = suivant(TRAITEMENTS, r.traitement);
      else return;
      this.ui.afficher(); this.ui.sauver(); this.preparer(); this.rejouer();
    });
  }
}

// Le dessin net du titre, selon son traitement. dpr : pixels de l'écran par pixel CSS.
function dessinerTraitement(g, traitement, lignes, fs, cap, dpr) {
  const texte = (style, dx = 0, dy = 0) => { g.fillStyle = style; for (const l of lignes) g.fillText(l.texte, l.x + dx, l.y + dy); };
  g.save();
  switch (traitement) {
    case 'halo':
      g.shadowColor = 'rgba(200, 235, 255, 0.30)'; g.shadowBlur = fs * 0.8; texte('#fff');
      g.shadowColor = 'rgba(255, 255, 255, 0.55)'; g.shadowBlur = fs * 0.16; texte('#fff');
      g.shadowColor = 'transparent'; texte('#fff');
      break;
    case 'profondeur': {
      // Les flancs des lettres, du fond vers l'avant, éclairés d'en haut à gauche ; une ombre douce dessous.
      const n = Math.max(4, Math.round(fs * 0.075)), dx = 0.55, dy = 0.85;
      g.shadowColor = 'rgba(0, 0, 0, 0.75)'; g.shadowBlur = fs * 0.25; g.shadowOffsetY = fs * 0.06;
      texte('#16181b', n * dx, n * dy); g.shadowColor = 'transparent';
      for (let k = n; k >= 1; k--) { const t = 1 - k / n; texte(`rgb(${30 + 70 * t}, ${33 + 72 * t}, ${38 + 76 * t})`, k * dx, k * dy); }
      texte('#fff');
      break;
    }
    case 'lumiere':
      g.shadowColor = 'rgba(255, 255, 255, 0.16)'; g.shadowBlur = fs * 0.35; texte('#fff'); g.shadowColor = 'transparent';
      for (const l of lignes) { const d = g.createLinearGradient(0, l.y - cap, 0, l.y + fs * 0.12); d.addColorStop(0, '#ffffff'); d.addColorStop(0.55, '#e6eaee'); d.addColorStop(1, '#7f8994'); g.fillStyle = d; g.fillText(l.texte, l.x, l.y); }
      break;
    case 'decoupe':
      g.lineWidth = Math.max(1, 1.1 * dpr); g.strokeStyle = 'rgba(255, 255, 255, 0.85)'; g.lineJoin = 'round';
      g.fillStyle = 'rgba(255, 255, 255, 0.05)';
      for (const l of lignes) { g.fillText(l.texte, l.x, l.y); g.strokeText(l.texte, l.x, l.y); }
      break;
    default: texte('#fff');
  }
  g.restore();
}

// Coupe les mots en n lignes au plus, pour que la plus longue soit la plus courte possible ; on préfère couper après une phrase.
function couper(mots, n, largeur) {
  n = Math.min(n, mots.length); let mieux = [mots.join(' ')], cout = Infinity;
  const essayer = (debut, reste, lignes) => {
    if (reste === 1) {
      const l = [...lignes, mots.slice(debut).join(' ')];
      const c = Math.max(...l.map(largeur)) * (1 + 0.3 * l.slice(0, -1).filter(x => !/[.,?!]$/.test(x)).length + 0.6 * l.filter(x => /[.?!] \S/.test(x)).length * (l.length > 1));
      if (c < cout) { cout = c; mieux = l; } return;
    }
    for (let k = debut + 1; k <= mots.length - reste + 1; k++) essayer(k, reste - 1, [...lignes, mots.slice(debut, k).join(' ')]);
  };
  for (let m = 2; m <= n; m++) essayer(0, m, []);
  return mieux;
}

function etaler(v, W, H, fois) {
  const t = new Float32Array(v.length);
  for (let n = 0; n < fois; n++) {
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = j * W + i; t[k] = (v[k] * 2 + v[i ? k - 1 : k] + v[i < W - 1 ? k + 1 : k]) / 4; }
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = j * W + i; v[k] = (t[k] * 2 + t[j ? k - W : k] + t[j < H - 1 ? k + W : k]) / 4; }
  }
}
const hasard = k => { let x = Math.imul(k ^ 0x5bd1e995, 0x27d4eb2d); x ^= x >>> 15; x = Math.imul(x, 0x165667b1); return ((x ^ (x >>> 13)) >>> 0) / 4294967296; };
const lisse = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
