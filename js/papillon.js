// Le papillon : quatre ailes bordées de noir qui battent, un corps, deux antennes. Il volette autour de sa place.
import { Forme, TAU, lisse, rayon, contour, arrondir } from './forme.js';
// Les ailes de droite, corps à gauche, en nombre de R. L'autre côté est le miroir.
const HAUTE = contour(arrondir([[0.03, -0.1], [0.28, -0.56], [0.66, -0.94], [1.04, -0.98], [1.06, -0.62], [0.84, -0.3], [0.56, -0.08], [0.28, 0.02], [0.03, 0.04]]));
const BASSE = contour(arrondir([[0.03, 0.02], [0.32, 0.1], [0.66, 0.24], [0.84, 0.44], [0.72, 0.7], [0.46, 0.96], [0.3, 0.8], [0.16, 0.44], [0.03, 0.2]]));

export class Papillon extends Forme {
  constructor(W, H, r, echelle, place, hauteur) {
    super(rayon(W, H, r, echelle) * 1.22); const R = this.R, marge = R * 1.35 + 1;
    this.accent = 2; this.bas = 0; this.ampleur = 1.7;
    this.ancreX = Math.min(W - marge, Math.max(marge, W * place)); this.ancreY = Math.min(H - marge, Math.max(marge, H * hauteur));
    this.phase = Math.random(); this.graine = Math.random() * TAU; this.penche = 0;
    const g = [], bord = Math.max(0.1, 0.62 / R);
    for (const [aile, k] of [[HAUTE, 0], [BASSE, 1]]) for (const [x, y, d] of aile(11 * R * R)) {
      const b = 1 - lisse((d - bord * 0.55) / (bord * 0.7)), loin = Math.hypot(x, y);
      const tache = b > 0.5 && k === 0 && x > 0.75 && y < -0.5 ? 0.5 : 1; // le bout des ailes, un peu plus clair
      const p = (0.4 + 2.5 * b * tache * Math.min(1, R / 6.5)) * (1 + 0.3 * lisse((0.3 - loin) / 0.2)), c = 1;
      g.push([x, y, p, c, 0.15 + 0.5 * loin, k], [-x, y, p, c, 0.15 + 0.5 * loin, k]);
    }
    for (let i = 0, n = Math.round(15 * R); i < n; i++) { const u = (i + 0.5) / n; g.push([((i * 0.618034) % 1 - 0.5) * Math.max(0.17, 1.2 / R) * Math.sin(Math.PI * (0.12 + 0.8 * u)), -0.42 + u, 1.5, 0.05, 0, 2]); }
    for (const c of [-1, 1]) for (let i = 0, n = Math.round(4.5 * R); i < n; i++) { const u = (i + 0.5) / n; g.push([c * (0.03 + 0.3 * Math.pow(u, 1.4)), -0.42 - 0.5 * Math.sin(u * 1.45), 0.75, 0.15, 0.5 + 0.5 * u, 2]); }
    this.x = this.ancreX; this.y = this.ancreY; this.garnir(g); this.voler(); this.placer();
  }
  voler() {
    const { t, graine: q, Rmax: R } = this, ox = this.x;
    this.x = this.ancreX + (Math.sin(t * 0.55 + q) * 0.34 + Math.sin(t * 1.27 + q * 2) * 0.12) * R;
    this.y = this.ancreY + (Math.sin(t * 0.81 + q * 3) * 0.26 + Math.cos(this.phase * TAU) * 0.07) * R; return this.x - ox;
  }
  avancer(dt, eau) {
    this.respirer(dt);
    // Quelques battements vifs, puis il plane un instant, ailes ouvertes.
    const elan = 0.5 + 0.5 * Math.sin(this.t * 0.95 + this.graine); this.ample = 0.35 + 0.65 * lisse(elan * 1.6 - 0.2); this.phase += dt * (0.75 + 0.75 * elan);
    const vx = this.voler() / dt; this.penche += (0.22 * Math.sin(this.t * 0.6 + this.graine) + vx * 0.03 - this.penche) * dt * 2;
    if (Math.sin(this.phase * TAU) > 0.6) eau.pousser(this.x, this.y + this.R * 0.4, 0, this.R * 2.2, this.R * 0.7, 0.05);
    this.placer();
  }
  placer() {
    const { tx, ty, a, b, R } = this, c = Math.cos(this.penche), s = Math.sin(this.penche), ample = this.ample ?? 0.5;
    for (let i = 0; i < this.n; i++) {
      let x = a[i], y = b[i]; const k = this.sorte[i];
      if (k < 2) {                             // l'aile se relève : on la voit plus étroite, et un peu plus haute. Le bout suit avec un léger retard.
        const l = Math.abs(x), leve = 0.12 + 1.02 * ample * (0.5 - 0.5 * Math.cos((this.phase - l * 0.1 - k * 0.06) * TAU));
        x *= Math.cos(leve); y -= l * Math.sin(leve) * 0.2;
        this.force[i] = this.poids[i] * (0.6 + 0.4 * Math.cos(leve)); // repliée, elle ne devient pas noire
      }
      tx[i] = this.x + (x * c - y * s) * R; ty[i] = this.y + (x * s + y * c) * R;
    }
  }
}
