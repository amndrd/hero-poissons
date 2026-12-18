// Le papillon, fait de la même matière que les poissons : ni contour, ni remplissage. Chaque aile est un éventail de traits qui filent du corps
// vers le bord, sombres devant, défaits derrière. On ne le voit que parce que ça bouge. Il vole par rafales de battements, puis il plane.
import { Forme, TAU, lisse } from './forme.js';
import { hasardCase } from './matiere.js';

// Le dessin d'une aile, vue à plat, en unités de dessin (500 de large). Tête à gauche. Elle est tendue entre son bord d'attaque,
// son bord arrière, et les points où finissent ses traits.
const AVANT = {
  attaque: [[133, 302], [150, 246], [186, 178], [228, 116], [272, 72], [320, 42], [362, 26], [390, 26]],
  arriere: [[133, 302], [180, 322], [262, 296], [330, 258], [378, 226]],
  bouts: [[0, 390, 26], [0.2, 398, 60], [0.4, 391, 104], [0.6, 383, 148], [0.8, 381, 190], [1, 378, 226]],
  longue: 1.16, retombe: 0,
};
const ARRIERE = {
  attaque: [[150, 318], [182, 262], [232, 218], [292, 194], [344, 200], [372, 218]],
  arriere: [[150, 318], [236, 348], [296, 362], [326, 380]],
  bouts: [[0, 372, 218], [0.14, 396, 246], [0.28, 414, 280], [0.42, 432, 308], [0.5, 508, 358], [0.58, 416, 340], [0.72, 392, 364], [0.86, 352, 390], [1, 326, 380]],
  longue: 1, retombe: 0.3,
};
const BASE = [142, 312], AXE = [0.77, 0.638], HAUT = [0.638, -0.77]; // l'articulation, la direction de la queue, celle des ailes dressées
// Un point sur une ligne brisée, de 0 à 1 selon la longueur parcourue.
function sur(l, u) {
  const d = l.slice(1).map((p, i) => Math.hypot(p[0] - l[i][0], p[1] - l[i][1])); let reste = Math.min(0.9999, Math.max(0, u)) * d.reduce((a, b) => a + b, 0), i = 0;
  while (reste > d[i]) reste -= d[i++];
  const t = reste / d[i]; return [l[i][0] + (l[i + 1][0] - l[i][0]) * t, l[i][1] + (l[i + 1][1] - l[i][1]) * t];
}
function bout(l, s) { let i = 1; while (i < l.length - 1 && s > l[i][0]) i++; const [a, x, y] = l[i - 1], [b, X, Y] = l[i], t = (s - a) / (b - a); return [x + (X - x) * t, y + (Y - y) * t]; }
// s : d'un trait à l'autre, du bord d'attaque (0) au bord arrière (1). u : le long du trait, du corps (0) au bord (1).
function surAile(A, s, u) {
  const c = sur(A.attaque, u), i = sur(A.arriere, u), m = bout(A.bouts, s), a = bout(A.bouts, 0), b = bout(A.bouts, 1), w = Math.pow(u, 1.6);
  return [0, 1].map(k => (1 - s) * c[k] + s * i[k] + w * (m[k] - (1 - s) * a[k] - s * b[k]));
}
const hasard2 = (a, b) => hasardCase((a * 7919 + b * 104729) | 0);
// La trace d'un trait, en cases derrière sa tête : les tons d'un poisson et de ce qu'il laisse.
const ton = d => (d < 0 ? 0 : d < 4 ? 0.97 - d * 0.03 : d < 8 ? 0.85 - (d - 4) * 0.075 : d < 17 ? 0.55 - (d - 8) * 0.045 : 0);
const TRONC = 4; // les groupes : 0 et 1 = ailes du fond (arrière, avant), 2 et 3 = ailes de devant, 4 = le corps

export class Papillon extends Forme {
  constructor(W, H, r, echelle, place, hauteur) {
    // Jamais plus de 64 % de la hauteur : en volant, il monte et descend, et il doit rester dans le cadre.
    const serre = W < 50, large = Math.min(Math.min(W * (serre ? 0.82 : 0.52), H * 0.86) * (serre ? 1 : r.tailleForme / 0.55 * 0.8) * echelle, H * 0.64); super(large * 0.2);
    this.W = W; this.H = H; this.u = large / 480; // une unité de dessin, en cases
    this.accent = 1; this.bas = 0; this.ampleur = 2.2; this.net = true;
    const m = large * 0.5 + 1; this.ancreX = serre ? W * 0.5 : Math.min(W - m, Math.max(m, W * place)); this.ancreY = H * hauteur;
    // Le vol.
    Object.assign(this, { ox: 0, oy: 0, vx: 0, vy: 0, cibleX: 0, cibleY: 0, phase: 0, rafale: 0, plane: 0.8, ampl: 0, angle: 0.45, vAngle: 0, tangage: 0.72, lacet: 0.42, roulis: 0, flux: 0 });
    this.passe = new Float32Array(64).fill(this.angle); this.tete = 0; // l'angle des ailes au cours des derniers instants
    this.tisser(1 / this.u);
    this.ton = new Float32Array(W * H); this.nb = new Float32Array(W * H); this.col = new Float32Array(W * H); this.ou = new Int32Array(this.n);
    this.av = new Float32Array(this.n * 2); this.vif = new Float32Array(this.n); this.x = this.ancreX; this.y = this.ancreY; this.placer(); this.av.fill(NaN);
  }
  // Tisse les traits. Un grain : sa place dans l'aile à plat, son trait, et sa distance au corps en cases.
  tisser(c) {
    const g = [], infos = [], grand = Math.max(0.8, Math.min(2.2, this.Rmax / 7));
    this.traits = [];
    [[ARRIERE, 0], [AVANT, 1], [ARRIERE, 2], [AVANT, 3]].forEach(([A, q]) => {
      const arr = A === ARRIERE, n = Math.round((arr ? 5 : 5) * grand ** 0.8);
      for (let k = 0; k < n; k++) {
        const s = arr ? 0.1 + 0.8 * k / (n - 1) : 0.82 * k / (n - 1), pts = []; for (let i = 0; i <= 40; i++) pts.push(surAile(A, s, i / 40));
        let L = 0; const cumul = [0]; for (let i = 1; i <= 40; i++) cumul.push(L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]) / c);
        const trait = { q, s, L, chef: !arr && k === 0, decal: Math.random() * 40, ecart: L * 0.85 + 7 + Math.random() * 5, allure: 0.85 + Math.random() * 0.3, t: this.traits.length }; this.traits.push(trait);
        const debut = trait.chef ? 0.03 : arr ? 0.3 + 0.14 * (k % 2) : 0.26 + 0.16 * (k % 2); // les traits ne partent pas tous du corps, sinon il serait trop sombre
        for (let l = debut * L; l < L; l += 0.34) {
          let i = 1; while (cumul[i] < l) i++; const f = (l - cumul[i - 1]) / (cumul[i] - cumul[i - 1]), u = l / L;
          const large = (trait.chef ? 0.95 : 0.62) * (0.55 + 0.6 * Math.sin(Math.PI * Math.min(1, u * 1.1))), e = Math.random() * 2 - 1, a = Math.random() * TAU;
          let dx = pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f + Math.cos(a) * e * large * c - BASE[0], dy = pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f + Math.sin(a) * e * large * c - BASE[1];
          if (arr) [dx, dy] = [dx * Math.cos(A.retombe) - dy * Math.sin(A.retombe), dx * Math.sin(A.retombe) + dy * Math.cos(A.retombe)];
          g.push([dx * AXE[0] + dy * AXE[1], (dx * HAUT[0] + dy * HAUT[1]) * A.longue, 1, 0, u, q]); infos.push(trait.t, l);
        }
      }
      // La membrane : des grains répartis sur toute l'aile, entre les traits.
      const voile = { q, s: 0.5, L: 1, voile: true, t: this.traits.length }; this.traits.push(voile);
      const bord = []; for (let i = 0; i <= 20; i++) bord.push(sur(A.attaque, i / 20)); for (let i = 1; i <= 24; i++) bord.push(bout(A.bouts, i / 24)); for (let i = 19; i > 0; i--) bord.push(sur(A.arriere, i / 20));
      let aire = 0; bord.forEach((p, i) => { const o = bord[(i + 1) % bord.length]; aire += p[0] * o[1] - o[0] * p[1]; });
      for (let i = 0, n = Math.round(Math.abs(aire) / 2 / (c * c) * 3); i < n; i++) {
        const S = (i * 0.7548776662) % 1, U = Math.sqrt(0.02 + 0.98 * ((i * 0.569840291) % 1)), [px, py] = surAile(A, S, U); let dx = px - BASE[0], dy = py - BASE[1];
        if (arr) [dx, dy] = [dx * Math.cos(A.retombe) - dy * Math.sin(A.retombe), dx * Math.sin(A.retombe) + dy * Math.cos(A.retombe)];
        // ce que la membrane garde de matière à cet endroit : plus près du bord d'attaque, moins vers l'arrière et le corps
        g.push([dx * AXE[0] + dy * AXE[1], (dx * HAUT[0] + dy * HAUT[1]) * A.longue, (0.9 - 0.5 * S) * lisse((U - 0.12) / 0.35) * (1 - 0.45 * lisse((U - 0.75) / 0.25)), S, U, q]); infos.push(voile.t, U);
      }
    });
    // Le corps : un seul trait, comme un poisson.
    const L = 130 / c; this.traits.push({ q: TRONC, s: 0, L, chef: true, t: this.traits.length });
    for (let l = 0; l < L; l += 0.3) { const u = l / L, e = (Math.random() * 2 - 1) * (0.75 - 0.5 * u); g.push([(-42 + u * 130), e * c + 3, 1, 0, u * 0.3, TRONC]); infos.push(this.traits.length - 1, l); }
    this.garnir(g); this.trait = new Uint16Array(this.n); this.long = new Float32Array(this.n);
    for (let i = 0; i < this.n; i++) { this.trait[i] = infos[i * 2]; this.long[i] = infos[i * 2 + 1]; }
  }

  // Le vol : une rafale de battements qui le fait monter, puis un plané où il redescend, les ailes en V.
  voler(dt) {
    const { t } = this;
    if (this.rafale > 0) {
      this.phase += dt * 2.5; this.ampl += (1 - this.ampl) * Math.min(1, dt * 9);
      if (this.phase >= this.rafale) { this.rafale = 0; this.plane = 0.7 + Math.random() * 1.1; }
    } else {
      this.ampl += (0 - this.ampl) * Math.min(1, dt * 5);
      if ((this.plane -= dt) < 0) { this.phase = 0; this.rafale = 2 + (Math.random() * 3 | 0); this.cibleX = (Math.random() - 0.5) * this.R * 1.1; this.cibleY = (Math.random() - 0.4) * this.R * 0.5; }
    }
    // L'aile descend vite et remonte plus lentement ; en plané, elle respire à peine.
    const b = this.phase % 1, course = b < 0.42 ? -Math.cos(Math.PI * b / 0.42) : Math.cos(Math.PI * (b - 0.42) / 0.58);
    const voulu = 0.46 + 0.07 * Math.sin(t * 1.7) + this.ampl * (0.1 + 0.44 * course), avant = this.angle;
    this.angle += (voulu - this.angle) * Math.min(1, dt * 26); this.vAngle += ((this.angle - avant) / dt - this.vAngle) * Math.min(1, dt * 20);
    this.tete = (this.tete + dt * 100) % 64; // cent mesures par seconde
    const k = this.tete | 0; for (let j = (this.k0 ?? k), n = 0; j !== (k + 1) % 64 && n < 64; j = (j + 1) % 64, n++) this.passe[j] = this.angle; this.k0 = k;
    // L'air le porte quand l'aile descend ; entre deux, il retombe et dérive.
    const R = this.R, porte = Math.max(0, this.vAngle);
    this.vy += (R * 1.7 - porte * R * 1.75 - this.vy * 2 - (this.oy - this.cibleY) * 7) * dt; this.vx += (R * 0.3 - porte * R * 0.45 - this.vx * 1.5 - (this.ox - this.cibleX) * 3) * dt;
    this.ox += this.vx * dt; this.oy += this.vy * dt;
    // Le corps se cabre en montant, s'incline en virant, et tourne lentement sur lui-même.
    this.tangage += (0.72 - this.vy / R * 0.16 - this.tangage) * Math.min(1, dt * 5); this.roulis += (this.vx / R * 0.22 - this.roulis) * Math.min(1, dt * 4);
    this.lacet = 0.44 + 0.14 * Math.sin(t * 0.47) + 0.06 * Math.sin(t * 1.1);
    this.flux += dt * (17 + 16 * Math.min(1.4, Math.abs(this.vAngle) / 5)); // les traits filent plus vite quand les ailes battent
  }
  avancer(dt, eau) {
    this.respirer(dt); this.voler(dt); this.x = this.ancreX + this.ox; this.y = this.ancreY + this.oy;
    if (this.vAngle > 1) eau.pousser(this.x + this.R * 0.8, this.y, this.vAngle * 1.5, this.vAngle * 2.4, this.R, 0.12);
    this.placer(dt);
  }
  placer(dt = 0) {
    const { tx, ty, a, b, poids, couleur, sorte, trait, long, traits, ou, av, vif, W, H, passe } = this, u = this.u * this.gonfle;
    const cp = Math.cos(this.tangage), sp = Math.sin(this.tangage), cl = Math.cos(this.lacet), sl = Math.sin(this.lacet), ce = 0.96, se = 0.28, CX = 92, CY = 84, air = 0.92 - 0.35 * Math.min(1, Math.abs(this.vAngle) / 6); // quand les ailes battent, la membrane s'étire et s'éclaircit
    this.ton.fill(0); this.nb.fill(0); this.col.fill(0);
    for (const s of traits) if (s.ecart) { const p = this.flux * s.allure + s.decal; s.tour = Math.floor(p / s.ecart); s.nez = p - s.tour * s.ecart; s.force = hasard2(s.t, s.tour); s.avant = hasard2(s.t, s.tour - 1); }
    for (let i = 0; i < this.n; i++) {
      const q = sorte[i], s = traits[trait[i]], l = long[i]; let A = a[i], O = b[i], Z = 0, d, v, tour;
      if (q === TRONC) { O += Math.sin(this.flux * 0.5 - l * 0.5) * 2.5; d = l * 0.8; v = ton(d) * 0.98; tour = 0; }
      else {
        // L'aile est souple : le bout et l'arrière refont, un peu plus tard, le geste du bord d'attaque.
        const devant = q > 1, retard = 5 + 100 * (0.05 * (s.voile ? couleur[i] : s.s) + 0.075 * l / s.L + (q % 2 ? 0 : 0.035)), j = this.tete - retard + 128, j0 = Math.floor(j), f = j - j0;
        const an = passe[j0 % 64] * (1 - f) + passe[(j0 + 1) % 64] * f + (devant ? this.roulis : -this.roulis);
        Z = (devant ? 1 : -1) * O * Math.sin(an); O *= Math.cos(an);
        // Derrière la tête du trait, puis derrière celle du trait d'avant.
        if (!s.voile) {
        d = s.nez - l; let fort = s.force; tour = s.tour; if (d < 0) { d += s.ecart; fort = s.avant; tour--; }
        v = ton(d) * (0.72 + 0.28 * fort) * (devant ? 1 : 0.86) * (s.chef ? 1 : (0.6 + 0.4 * lisse((l / s.L - 0.25) / 0.3)) * (1 - 0.45 * lisse((l / s.L - 0.6) / 0.4)));
        if (s.chef) v = Math.max(v, (devant ? 0.92 : 0.8) * (1 - 0.5 * (l / s.L) ** 1.5));
        else if (v < 0.17) v = 0.17;
        }
      }
      const X = -A * cp - O * sp, Y = -A * sp + O * cp;
      const x = tx[i] = this.x + (-X * cl + Z * sl - CX) * u, y = ty[i] = this.y - (Y * ce - (X * sl + Z * cl) * se - CY) * u;
      const k = x >= 0 && y >= 0 && x < W && y < H ? (y | 0) * W + (x | 0) : -1; ou[i] = k; vif[i] = 0; if (k < 0) continue;
      if (s.voile) {                                     // chaque case de la membrane s'allume et s'éteint à son rythme
        const n = hasard2(k, Math.floor(this.flux * 0.16 + hasard2(k, 5) * 9) * 13 + q), p = poids[i] * air * (q > 1 ? 1 : 0.75); if (n > p) continue;
        const w = n / p, v = w < 0.12 ? 0.58 : w < 0.5 ? 0.46 - 0.2 * w : 0.2; vif[i] = v; this.nb[k]++; if (v > this.ton[k]) { this.ton[k] = v; this.col[k] = 0; } continue;
      }
      // Plus on est loin derrière la tête, plus la matière est trouée.
      const tenue = q === TRONC || (s.chef && l < s.L * 0.8) ? 1 : v > 0.8 ? 1 : v > 0.18 ? 0.35 + v * 0.8 : 0.3;
      if (hasard2(k, tour * 31 + s.t) > tenue) continue;
      vif[i] = v; this.nb[k]++; if (v > this.ton[k]) { this.ton[k] = v; this.col[k] = q !== TRONC && d < 1.6 && l > s.L * 0.62 && s.force > 0.4 ? 1 : 0; }
    }
    for (let i = 0; i < this.n; i++) {
      const k = ou[i]; if (k < 0 || !vif[i]) { this.force[i] = 0; continue; }
      this.force[i] = -Math.log(1 - (this.col[k] ? 0.55 : this.ton[k])) / 0.085 / this.nb[k]; this.teinte[i] = 1; // tout le papillon prend sa couleur ; les éclats restent des points vifs
    }
  }
  // Les gouttes que les ailes laissent derrière elles, comme les poissons, mais à la couleur du papillon.
  semer(goutte, quantite) {
    const { tx, ty, av, vif, n } = this;
    for (let i = 0; i < n; i++) {
      const dx = tx[i] - av[i * 2], dy = ty[i] - av[i * 2 + 1], pas = Math.hypot(dx, dy); av[i * 2] = tx[i]; av[i * 2 + 1] = ty[i];
      if (vif[i] > 0.4 && pas < 4 && Math.random() < pas * 0.16 * quantite) goutte(tx[i] - dx + Math.random() - 0.5, ty[i] - dy + Math.random() - 0.5, 0.3 + Math.random() * 0.4, 0.04 - 0.07 * Math.log(1 - Math.random() * 0.97), 1, this.accent);
    }
  }
}
