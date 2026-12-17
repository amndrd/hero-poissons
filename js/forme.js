// Ce que toutes les formes ont en commun. Une forme ne dessine rien : elle dit où doit se trouver chaque grain de matière (tx, ty), à tout instant.
// À fournir : n grains avec rang (0 = le premier à naître), teinte (part de sa couleur), force (poids) ; x, y, R ; avancer(dt, eau).
// accent : sa couleur, voir ACCENTS. bas, ampleur : où est son milieu et jusqu'où elle s'étend, en nombre de R, pour que les poissons la contournent.
export const TAU = Math.PI * 2;
export const lisse = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
export const rayon = (W, H, r, echelle) => Math.max(3.5, Math.min(H * 0.225, W * 0.42) * r.tailleForme * echelle);
// Une suite de points bien répartis dans le carré, toujours la même.
export const semis = i => [(0.5 + i * 0.7548776662) % 1, (0.5 + i * 0.5698402910) % 1];

export class Forme {
  constructor(R) {
    this.R = this.Rmax = R; this.gonfle = 1; this.vGonfle = 0; this.voulu = 1; // taille actuelle, de 0 à 1, et taille voulue
    this.t = Math.random() * 10; this.bas = 0; this.ampleur = 2;
  }
  // grains : [a, b, poids, couleur, rang, sorte]
  garnir(g) {
    const n = this.n = g.length, col = k => Float32Array.from(g, q => q[k] ?? 0);
    this.a = col(0); this.b = col(1); this.poids = col(2); this.couleur = col(3); this.rang = col(4); this.sorte = Uint8Array.from(g, q => q[5] ?? 0);
    this.tx = new Float32Array(n); this.ty = new Float32Array(n); this.teinte = Float32Array.from(this.couleur); this.force = Float32Array.from(this.poids);
  }
  bourgeon(taille) { this.gonfle = this.voulu = taille; this.R = this.Rmax * taille; this.placer(); }
  // Elle gonfle et rétrécit comme une bulle, avec un très léger rebond.
  respirer(dt) {
    this.vGonfle += ((this.voulu - this.gonfle) * 70 - this.vGonfle * 12) * dt; this.gonfle = Math.max(0.12, this.gonfle + this.vGonfle * dt);
    this.R = this.Rmax * this.gonfle; this.t += dt;
  }
  reperes() { return []; }
}

// Un contour fermé : dedans ou dehors, et à quelle distance du bord.
export function contour(points) {
  const cote = (x, y) => {
    let dedans = false, d = 1e9;
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
      const [ax, ay] = points[j], [bx, by] = points[i], dx = bx - ax, dy = by - ay;
      if ((ay > y) !== (by > y) && x < dx * (y - ay) / (dy || 1e-9) + ax) dedans = !dedans;
      const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))); d = Math.min(d, Math.hypot(x - ax - dx * t, y - ay - dy * t));
    }
    return dedans ? d : -d;
  };
  const xs = points.map(p => p[0]), ys = points.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  // Des points répartis à l'intérieur : densite = points par unité de surface.
  return densite => {
    const la = [], n = Math.round(densite * (x1 - x0) * (y1 - y0));
    for (let i = 0; i < n; i++) { const [u, v] = semis(i), x = x0 + u * (x1 - x0), y = y0 + v * (y1 - y0), d = cote(x, y); if (d > 0) la.push([x, y, d]); }
    return la;
  };
}
// Arrondit un contour : deux passes de coupe des coins.
export const arrondir = (points, fois = 2) => fois ? arrondir(points.flatMap(([x, y], i) => { const [a, b] = points[(i + 1) % points.length]; return [[x * 0.75 + a * 0.25, y * 0.75 + b * 0.25], [x * 0.25 + a * 0.75, y * 0.25 + b * 0.75]]; }), fois - 1) : points;
