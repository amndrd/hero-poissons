// Le papillon : un machaon vu de profil, les ailes dressées. Quatre vraies ailes, articulées sur le corps, qui s'ouvrent et se ferment en volume.
// Le dessin est posé à plat, en unités de dessin (500 de large), puis chaque grain suit son aile. Repères : tête à gauche, queue à droite.
import { Forme, TAU, lisse, semis } from './forme.js';

// Une ligne brisée arrondie, qui passe par tous ses points (Catmull-Rom).
function courbe(points, ferme = false, pas = 6) {
  const n = points.length, la = [], q = i => points[ferme ? (i + n) % n : Math.min(n - 1, Math.max(0, i))];
  for (let i = 0; i < (ferme ? n : n - 1); i++) {
    const [a, b, c, d] = [q(i - 1), q(i), q(i + 1), q(i + 2)];
    for (let k = 0; k < pas; k++) {
      const t = k / pas, f = j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t);
      la.push([f(0), f(1)]);
    }
  }
  if (!ferme) la.push(points[n - 1]);
  return la;
}
// La distance à une ligne brisée.
function loin(l, x, y) {
  let m = 1e9;
  for (let i = 1; i < l.length; i++) {
    const [ax, ay] = l[i - 1], dx = l[i][0] - ax, dy = l[i][1] - ay, t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    m = Math.min(m, Math.hypot(x - ax - dx * t, y - ay - dy * t));
  }
  return m;
}
function dedans(p, x, y) {
  let d = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) d = !d;
  return d;
}

// L'aile avant. Les nervures suivent l'anatomie : une grande cellule au milieu, et les autres qui en partent vers le bord.
const AVANT = {
  costa: courbe([[133, 302], [150, 246], [186, 178], [228, 116], [272, 72], [320, 42], [362, 26], [390, 26]]),
  marge: courbe([[390, 26], [397, 58], [390, 104], [382, 148], [380, 190], [378, 226]]),
  interne: courbe([[378, 226], [330, 258], [262, 296], [180, 326], [133, 302]]),
  nervures: [
    [[138, 300], [196, 196], [262, 122]], [[140, 302], [206, 240], [276, 190]], [[262, 122], [278, 154], [276, 190]],
    [[262, 122], [318, 84], [374, 58]], [[270, 138], [334, 112], [391, 94]], [[277, 168], [334, 152], [387, 140]],
    [[276, 190], [330, 186], [383, 186]], [[146, 304], [240, 262], [366, 232]],
  ].map(l => courbe(l)),
};
// L'aile arrière : un bord festonné et une queue.
const ARRIERE = {
  costa: courbe([[150, 318], [182, 262], [232, 218], [292, 194], [344, 200], [372, 218]]),
  marge: courbe([[372, 218], [396, 240], [390, 258], [414, 276], [408, 292], [436, 300], [470, 318], [500, 344], [508, 356], [498, 360], [470, 344], [436, 328], [416, 330], [414, 350], [394, 354], [388, 376], [366, 374], [350, 390], [326, 380]], false, 4),
  interne: courbe([[326, 380], [296, 362], [236, 348], [150, 318]]),
  nervures: [
    [[156, 314], [214, 264], [268, 250]], [[158, 318], [226, 318], [288, 308]], [[268, 250], [290, 278], [288, 308]],
    [[250, 252], [310, 226], [372, 220]], [[276, 260], [340, 252], [393, 256]],
    [[290, 284], [360, 292], [436, 312]], [[288, 308], [350, 326], [410, 344]], [[250, 316], [310, 340], [350, 384]],
  ].map(l => courbe(l)),
  oeil: [346, 364],
};
for (const a of [AVANT, ARRIERE]) a.bord = [...a.costa, ...a.marge.slice(1), ...a.interne.slice(1, -1)];
// Le corps, de la tête au bout de l'abdomen : [x, y, demi-largeur].
const CORPS = [[100, 302, 11], [114, 305, 15], [126, 311, 13], [142, 320, 17], [160, 333, 16], [180, 350, 13], [202, 370, 12], [222, 390, 9], [236, 406, 3]];
const ANTENNES = [courbe([[104, 294], [84, 262], [58, 238], [30, 226], [20, 232]]), courbe([[110, 292], [100, 256], [80, 224], [56, 202], [44, 204]])];

// L'axe autour duquel battent les ailes, la direction où elles se dressent, et où part sur l'écran ce qui vient vers nous.
const LONGUE = 1.16, BASE = [142, 312], AXE = [0.77, 0.638], HAUT = [0.638, -0.77], VERS = [0.66, 0.24], CENTRE = [272, 214], PENCHE = 0.05, TOMBE = 0.15;
// En allant du fond vers l'avant.
const FOND_ARRIERE = 0, FOND_AVANT = 1, TRONC = 2, AVANT_AVANT = 3, AVANT_ARRIERE = 4;

export class Papillon extends Forme {
  constructor(W, H, r, echelle, place, hauteur) {
    const serre = W < 50, large = Math.min(W * (serre ? 0.82 : 0.52), H * 0.86) * (serre ? 1 : r.tailleForme / 0.55 * 0.83) * echelle; super(large * 0.2);
    this.W = W; this.H = H; this.u = large / 480; // une unité de dessin, en cases
    this.accent = 1; this.bas = 0; this.ampleur = 2.3; this.net = true;
    const m = large * 0.5 + 1; this.ancreX = serre ? W * 0.5 : Math.min(W - m, Math.max(m, W * place)); this.ancreY = H * hauteur;
    this.x = this.ancreX; this.y = this.ancreY; this.cycle = Math.random(); this.angle = 0.4; this.traine = 0.4;
    const c = 1 / this.u, g = []; // c : le côté d'une case, en unités de dessin
    this.dense = 9; // grains par case
    this.aile(g, AVANT, FOND_AVANT, c); this.aile(g, ARRIERE, FOND_ARRIERE, c); this.corps(g, c); this.aile(g, AVANT, AVANT_AVANT, c); this.aile(g, ARRIERE, AVANT_ARRIERE, c);
    this.garnir(g); this.vus = Array.from({ length: 5 }, () => new Float32Array(W * H)); this.tons = new Float32Array(W * H * 5); this.parts = new Float32Array(W * H * 5); this.ou = new Int32Array(this.n); this.placer();
  }
  // Remplit une aile. Chaque grain sait son ton (0 = blanc, 1 = noir) et sa part de couleur.
  aile(g, A, couche, c) {
    const xs = A.bord.map(p => p[0]), ys = A.bord.map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), pas = c / Math.sqrt(this.dense), arriere = A === ARRIERE;
    for (let j = 0, y = y0; y < Math.max(...ys); y += pas, j++) for (let x = x0 + (j % 2) * pas / 2; x < Math.max(...xs); x += pas) {
      if (!dedans(A.bord, x, y)) continue;
      this.grain(g, x, y, couche, ...(arriere ? this.tonArriere(x, y, c) : this.tonAvant(x, y, c)));
    }
  }
  grain(g, x, y, couche, ton, part) {
    let dx = x - BASE[0], dy = y - BASE[1]; const aile = couche !== TRONC;
    if (couche === FOND_ARRIERE || couche === AVANT_ARRIERE) [dx, dy] = [dx * Math.cos(TOMBE) - dy * Math.sin(TOMBE), dx * Math.sin(TOMBE) + dy * Math.cos(TOMBE)]; // l'aile arrière retombe
    // Une aile se range par son axe et sa hauteur ; le corps garde sa place sur le dessin.
    g.push([aile ? dx * AXE[0] + dy * AXE[1] : x, aile ? (dx * HAUT[0] + dy * HAUT[1]) * (couche === FOND_AVANT || couche === AVANT_AVANT ? LONGUE : 1) : y, -Math.log(1 - Math.min(0.97, ton)) / 0.085, part, Math.min(1, Math.hypot(dx, dy) / 340), couche]);
  }
  tonAvant(x, y, c) {
    const bord = loin(AVANT.marge, x, y), costa = loin(AVANT.costa, x, y), racine = Math.hypot(x - 138, y - 302);
    let nerf = 1e9; for (const l of AVANT.nervures) nerf = Math.min(nerf, loin(l, x, y));
    if (costa < 0.62 * c || bord < 0.85 * c) return [0.9, 0];
    if (bord < 2.2 * c && costa > 1.6 * c) return nerf < 0.5 * c ? [0.88, 0] : [0.5, 1]; // une tache orange entre deux nervures
    if (bord < 2.7 * c) return [0.7, 0];
    if (nerf < 0.25 * c) return [0.84, 0];
    return [0.33 + 0.12 * lisse(1 - costa / (3.2 * c)) - 0.06 * lisse(1 - racine / 120), 0];
  }
  tonArriere(x, y, c) {
    const bord = loin(ARRIERE.marge, x, y), costa = loin(ARRIERE.costa, x, y), [ox, oy] = ARRIERE.oeil, o = Math.hypot(x - ox, y - oy), racine = Math.hypot(x - 156, y - 316);
    let nerf = 1e9; for (const l of ARRIERE.nervures) nerf = Math.min(nerf, loin(l, x, y));
    if (x > 428) return [0.88, 0]; // la queue
    if (o < 1.15 * c) return [0.55, 1];
    if (bord < 0.85 * c) return [0.9, 0];
    if (costa < 0.45 * c) return [0.84, 0];
    if (bord < 2.1 * c) return nerf < 0.45 * c ? [0.86, 0] : [0.5, 1];
    if (bord < 2.5 * c) return [0.66, 0];
    if (nerf < 0.22 * c) return [0.78, 0];
    return [0.33 - 0.15 * lisse(1 - racine / 190) - 0.07 * lisse((y - x * 0.25 - 240) / 60), 0]; // vers le corps, l'aile devient transparente
  }
  corps(g, c) {
    const pas = c / Math.sqrt(this.dense);
    for (let y = 270; y < 425; y += pas) for (let x = 90; x < 255; x += pas) for (let i = 1, la = false; i < CORPS.length && !la; i++) {
      const [ax, ay, ar] = CORPS[i - 1], [bx, by, br] = CORPS[i], dx = bx - ax, dy = by - ay, t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
      const d = ((x - ax) * -dy + (y - ay) * dx) / Math.hypot(dx, dy), rr = ar + (br - ar) * t, e = Math.hypot(x - ax - dx * t, y - ay - dy * t) / rr;
      if (e < 1) { la = true; this.grain(g, x, y, TRONC, 0.94 - 0.4 * lisse((d / rr - 0.15) / 0.5) * (i > 3 ? 1 : 0.4), 0); }
    }
    for (const l of ANTENNES) for (let i = 0; i < l.length; i++) for (let k = 0; k < 3; k++) {
      const [x, y] = l[i], [u, v] = semis(i * 3 + k), bout = i > l.length - 5; this.grain(g, x + (u - 0.5) * c * 0.2, y + (v - 0.5) * c * 0.2, TRONC, bout ? 0.85 : 0.3, 0);
    }
  }
  avancer(dt, eau) {
    this.respirer(dt); const { t } = this;
    // Un battement : les ailes s'ouvrent doucement, se referment plus vite, puis se reposent un instant.
    this.cycle += dt * (0.42 + 0.1 * Math.sin(t * 0.37));
    const s = this.cycle % 1, ouvert = s < 0.5 ? lisse(s / 0.5) : 1 - lisse((s - 0.5) / 0.36), avant = this.angle;
    this.angle = 0.1 + 0.3 * ouvert; this.traine += (this.angle - this.traine) * Math.min(1, dt * 9);
    const pousse = avant - this.angle; // quand les ailes se referment, le corps monte
    this.leve = (this.leve ?? 0) + ((pousse / dt) * 0.9 - (this.leve ?? 0)) * Math.min(1, dt * 5);
    this.x = this.ancreX + Math.sin(t * 0.43) * this.R * 0.1; this.y = this.ancreY + Math.sin(t * 0.61 + 1) * this.R * 0.1 - this.leve * this.R * 0.11;
    this.penche = PENCHE + 0.045 * Math.sin(t * 0.5) + this.leve * 0.02;
    if (pousse > 0) eau.pousser(this.x + this.R, this.y - this.R, 10 * pousse / dt * 0.3, 14 * pousse / dt * 0.3, this.R * 0.6, 0.06);
    this.placer();
  }
  placer() {
    const { tx, ty, a, b, poids, couleur, sorte, vus, ou, W, H } = this, u = this.u * this.gonfle, c = Math.cos(this.penche ?? PENCHE), s = Math.sin(this.penche ?? PENCHE);
    for (const v of vus) v.fill(0);
    this.tons.fill(0); this.parts.fill(0);
    for (let i = 0; i < this.n; i++) {
      const q = sorte[i]; let X = a[i], Y = b[i];
      if (q !== TRONC) {
        // La pointe suit la base avec un léger retard : l'aile est souple.
        const o = Y, mou = Math.min(1, Math.max(0, o / 330)), sens = q < TRONC ? -1 : 1, an = this.angle + (this.traine - this.angle) * mou * 1.3 + (q === AVANT_ARRIERE || q === FOND_ARRIERE ? 0.03 : 0);
        const l = o * Math.cos(an), z = sens * o * Math.sin(an);
        X = BASE[0] + a[i] * AXE[0] + l * HAUT[0] + z * VERS[0]; Y = BASE[1] + a[i] * AXE[1] + l * HAUT[1] + z * VERS[1];
      }
      X -= CENTRE[0]; Y -= CENTRE[1];
      const x = tx[i] = this.x + (c * X - s * Y) * u, y = ty[i] = this.y + (s * X + c * Y) * u, k = x >= 0 && y >= 0 && x < W && y < H ? (y | 0) * W + (x | 0) : -1;
      ou[i] = k; if (k >= 0) { vus[q][k]++; this.tons[q * W * H + k] += poids[i]; this.parts[q * W * H + k] += poids[i] * couleur[i]; }
    }
    // Ce qui est devant cache ce qui est derrière ; dans une case, les grains d'une même aile se partagent son ton.
    const plein = this.dense * 0.62, devant = (d, k) => Math.min(1, vus[d][k] / (d === TRONC ? 3 : plein));
    for (let i = 0; i < this.n; i++) {
      const k = ou[i], q = sorte[i]; if (k < 0) { this.force[i] = 0; continue; }
      const n = vus[q][k]; let part = Math.min(1, n / (q === TRONC ? 3 : plein)) / n;
      for (let d = q + 1; d < 5; d++) part *= 1 - devant(d, k);
      if (q < TRONC && part > 0) for (const d of [AVANT_AVANT, AVANT_ARRIERE]) part *= 1 - Math.max(devant(d, k + 1) || 0, devant(d, k - 1) || 0, devant(d, k + W) || 0); // un liseré blanc détache les ailes du fond
      const ici = q * W * H + k; this.force[i] = this.tons[ici] / n * part;
      this.teinte[i] = lisse((this.parts[ici] / this.tons[ici] - 0.16) / 0.2); // une case est bleue ou orange, jamais brune
    }
  }
}
