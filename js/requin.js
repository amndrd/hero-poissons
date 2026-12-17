// Le requin, vu de dessus : un corps en fuseau qui ondule, deux grandes nageoires, l'aileron, la queue. Il nage lentement sur place.
import { Forme, TAU, lisse, rayon, contour, arrondir } from './forme.js';
// Tout est repéré par s (0 au museau, 1 à la base de la queue) et par l'écart au milieu, en part de la longueur.
const FUSEAU = [[0, 0.004], [0.03, 0.034], [0.1, 0.064], [0.2, 0.088], [0.33, 0.1], [0.46, 0.094], [0.6, 0.068], [0.75, 0.04], [0.9, 0.021], [1, 0.017]];
const large = s => { let i = 1; while (i < FUSEAU.length - 1 && s > FUSEAU[i][0]) i++; const [a, x] = FUSEAU[i - 1], [b, y] = FUSEAU[i]; return x + (y - x) * Math.min(1, Math.max(0, (s - a) / (b - a))); };
const NAGEOIRE = contour(arrondir([[0.24, 0.06], [0.33, 0.2], [0.43, 0.31], [0.47, 0.3], [0.43, 0.17], [0.4, 0.07]], 1)), VENTRALE = contour([[0.63, 0.04], [0.71, 0.115], [0.74, 0.11], [0.71, 0.03]]);
const QUEUE = [contour(arrondir([[0.96, -0.012], [1.06, -0.1], [1.15, -0.19], [1.18, -0.18], [1.12, -0.06], [1.07, 0.012]], 1)), contour(arrondir([[0.96, 0.012], [1.05, 0.07], [1.11, 0.125], [1.135, 0.115], [1.09, 0.04], [1.07, -0.012]], 1))];
const AILERON = contour([[0.38, -0.012], [0.5, -0.07], [0.54, -0.066], [0.53, 0.014]]);

export class Requin extends Forme {
  constructor(W, H, r, echelle, place, hauteur) {
    const serre = W < 50; // téléphone : au milieu de l'écran, presque debout
    const L = Math.min(rayon(W, H, r, echelle) * 4.9, W * (serre ? 0.88 : 0.5), H * 0.85); super(L / 5);
    this.accent = 3; this.bas = 0; this.ampleur = 2.6; this.L = L; this.cap0 = serre ? -1.9 : -2.5; this.phase = Math.random() * TAU; this.avance = 0; this.elan = 0;
    const mx = L * 0.5 * Math.abs(Math.cos(this.cap0)) + 2; this.ancreX = serre ? W * 0.46 : Math.min(W - mx, Math.max(mx, W * place)); this.ancreY = H * hauteur;
    const g = [], dens = 12.5 * L * L;
    for (let i = 0, n = Math.round(dens * 0.2); i < n; i++) {
      const s = (i + 0.5) / n, v = ((i * 0.618034) % 1) * 2 - 1, l = large(s), dos = 1 - Math.abs(v);
      // Le dos est sombre, les flancs clairs : c'est ce qui lui donne du volume.
      g.push([s, v * l, l / 0.1 * (0.5 + 0.85 * lisse(dos * 1.3)), 0.98 - 0.75 * lisse(dos * 1.25), 0.75 * s, 0]);
    }
    for (const c of [-1, 1]) for (const [s, w, d] of NAGEOIRE(dens)) g.push([s, w * c, 0.75 + 0.5 * lisse(1 - d / 0.02), 0.9 - 0.45 * lisse((w - 0.2) / 0.1), 0.35 + w, 1]);
    for (const c of [-1, 1]) for (const [s, w] of VENTRALE(dens)) g.push([s, w * c, 0.75, 0.9, 0.6, 1]);
    for (const lobe of QUEUE) for (const [s, w] of lobe(dens)) g.push([s, w, 0.95, 0.75, 0.95, 2]);
    for (const [s, w] of AILERON(dens)) g.push([s, w, 1.4, 0, 0.4, 0]);
    for (const c of [-1, 1]) for (let i = 0; i < 14; i++) g.push([0.085 + (i % 3) * 0.006, c * 0.05, 1, 0, 0.05, 0]); // les yeux
    this.x = this.ancreX; this.y = this.ancreY; this.cap = this.cap0; this.garnir(g); this.placer();
  }
  avancer(dt, eau) {
    this.respirer(dt); this.phase += dt * (4.2 + this.elan * 0.25); this.avance += this.elan * dt;
    this.cap = this.cap0 + 0.12 * Math.sin(this.t * 0.45); const c = Math.cos(this.cap), s = Math.sin(this.cap), d = this.avance + Math.sin(this.t * 0.4) * this.L * 0.07;
    this.x = this.ancreX + c * d - s * Math.sin(this.t * 0.31) * this.L * 0.05; this.y = this.ancreY + s * d + c * Math.sin(this.t * 0.31) * this.L * 0.05;
    const k = this.L * 0.62; eau.pousser(this.x - c * k, this.y - s * k, -s * Math.cos(this.phase) * 22, c * Math.cos(this.phase) * 22, 3, 0.12);
    this.placer();
  }
  placer() {
    const { tx, ty, a, b, phase } = this, L = this.L * this.gonfle, c = Math.cos(this.cap), s = Math.sin(this.cap), fouet = 0.72 + 0.28 * Math.cos(phase - 5.2);
    const onde = (this.t * 0.4) % 1 * 1.7 - 0.3;
    for (let i = 0; i < this.n; i++) {
      const u = a[i], q = this.sorte[i], A = 0.012 + 0.085 * u * u, o = A * Math.sin(phase - u * 5.2), pente = 0.17 * u * Math.sin(phase - u * 5.2) - 5.2 * A * Math.cos(phase - u * 5.2);
      const w = b[i] * (q === 2 ? fouet : 1), n = Math.hypot(1, pente), X = (0.46 - u - w * -pente / n) * L, Y = (o + w / n) * L; // X vers le museau, Y vers le flanc
      tx[i] = this.x + c * X - s * Y; ty[i] = this.y + s * X + c * Y;
      const e = (u - onde) / 0.14; this.teinte[i] = Math.min(1, this.couleur[i] + 0.35 * Math.exp(-e * e));
    }
  }
}
