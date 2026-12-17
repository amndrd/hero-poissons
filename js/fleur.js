// La fleur : cinq pétales qui s'ouvrent et respirent, un cœur sombre, une tige qui se balance et deux feuilles.
import { Forme, TAU, lisse, rayon, semis } from './forme.js';
const PETALES = 5, TIGE = 2.5;

export class Fleur extends Forme {
  constructor(W, H, r, echelle, place, hauteur) {
    super(rayon(W, H, r, echelle) * 1.3); const R = this.R, marge = R * 1.2 + 1;
    this.accent = 1; this.bas = 0.9; this.ampleur = 2;
    this.ancreX = Math.min(W - marge, Math.max(marge, W * place)); this.ancreY = H * hauteur - R * 0.55;
    this.x = this.ancreX; this.y = this.ancreY; this.vent = 0; this.sens = Math.random() < 0.5 ? -1 : 1;
    const g = [], large = u => 0.3 * Math.pow(Math.sin(Math.PI * Math.pow(u, 1.75)), 0.62), fin = Math.max(0.06, 0.45 / R);
    // Les pétales : plus sombres au bord et le long de la nervure, pour qu'on les distingue.
    for (let k = 0; k < PETALES; k++) for (let i = 0, n = Math.round(6.4 * R * R); i < n; i++) {
      const [a, c] = semis(i), u = 0.14 + a * 0.86, v = (c * 2 - 1) * 0.31, l = large(u);
      if (Math.abs(v) < l) g.push([u, v, 0.62 + 0.95 * Math.exp(-((v / fin) ** 2)) * lisse((0.95 - u) / 0.5) + 0.25 * lisse((u - 0.8) / 0.2), 1, 0.12 + 0.3 * u, k]);
    }
    for (let i = 0, n = Math.round(1.6 * R * R); i < n; i++) g.push([Math.sqrt((i + 0.5) / n) * 0.17, i * 2.399963 % TAU, 1.5, 0.1, 0, 10]);
    for (let i = 0, n = Math.round(30 * R); i < n; i++) { const u = (i + 0.5) / n; g.push([u, (i * 0.618034) % 1 - 0.5, 1.5 * (1 - u * 0.75), 0.08, 0.42 + 0.58 * u, 11]); }
    for (let f = 0; f < 2; f++) for (let i = 0, n = Math.round(1.5 * R * R); i < n; i++) {
      const [u, c] = semis(i), v = c * 2 - 1; g.push([u, v * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.8)), 0.8), 1.15, 0.1, 0.65 + 0.2 * f, 12 + f]);
    }
    this.garnir(g); this.placer();
  }
  avancer(dt, eau) {
    this.respirer(dt);
    // Un poisson qui passe la fait pencher un peu.
    const [vx] = eau.vitesse(this.x, this.y + this.R); this.vent += (vx * 0.03 - this.vent) * dt * 2;
    this.x = this.ancreX + (Math.sin(this.t * 0.62) * 0.3 + Math.max(-0.4, Math.min(0.4, this.vent))) * this.R; this.y = this.ancreY + Math.sin(this.t * 0.9) * this.R * 0.07;
    this.placer();
  }
  // Un point de la tige : d'un bout fixe, en bas, jusqu'à la corolle qui se balance.
  tige(u) {
    const R = this.R, w = 1 - u, bx = this.ancreX - this.sens * R * 0.35, by = this.ancreY + R * TIGE * 0.5, cx = this.ancreX + this.sens * R * 0.1, cy = this.ancreY + R * TIGE;
    return [w * w * this.x + 2 * w * u * bx + u * u * cx, w * w * this.y + 2 * w * u * by + u * u * cy, 2 * w * (bx - this.x) + 2 * u * (cx - bx), 2 * w * (by - this.y) + 2 * u * (cy - by)];
  }
  placer() {
    const { tx, ty, a, b, R, t } = this, tour = -Math.PI / 2 + 0.14 * Math.sin(t * 0.37), onde = (t * 0.42) % 1 * 1.6 - 0.3;
    const petales = Array.from({ length: PETALES }, (_, k) => { const A = tour + k * TAU / PETALES, o = 0.3 + 0.16 * Math.sin(t * 0.8) + 0.1 * Math.sin(t * 1.3 + k * 1.9); return [Math.cos(A), Math.sin(A), Math.cos(o), Math.sin(o)]; });
    const bouts = [[0.5, 1], [0.7, -1]].map(([u, c]) => { const [x, y] = this.tige(u), A = -Math.PI / 2 + c * this.sens * (0.95 + 0.08 * Math.sin(t * 1.1 + u * 9)); return [x, y, Math.cos(A), Math.sin(A), c * this.sens]; });
    for (let i = 0; i < this.n; i++) {
      const q = this.sorte[i];
      if (q < PETALES) {                       // u le long du pétale, v en travers ; il se relève plus ou moins
        const [c, s, co, so] = petales[q], p = a[i] * co, v = b[i], leve = a[i] * a[i] * so * 0.2;
        tx[i] = this.x + (c * p - s * v) * R; ty[i] = this.y + ((s * p + c * v) * 0.94 - leve) * R;
        const e = (a[i] - onde) / 0.16; this.teinte[i] = Math.min(1, this.couleur[i] + 0.3 * Math.exp(-e * e)); this.force[i] = this.poids[i] * (1 + 0.25 * Math.exp(-e * e));
      } else if (q === 10) { tx[i] = this.x + a[i] * Math.cos(b[i]) * R; ty[i] = this.y + a[i] * Math.sin(b[i]) * R * 0.9; }
      else if (q === 11) { const [x, y, dx, dy] = this.tige(a[i]), d = Math.hypot(dx, dy) || 1, w = b[i] * 0.9; tx[i] = x - dy / d * w; ty[i] = y + dx / d * w; }
      else { const [x, y, c, s, cote] = bouts[q - 12], l = a[i] * R * 1.05, w = b[i] * R * 0.17, cou = a[i] * a[i] * R * 0.32 * cote; tx[i] = x + c * l - s * w + cou; ty[i] = y + s * l + c * w; }
    }
  }
}
