// La matière : les grains d'une forme. Ils sortent du blanc ou des poissons, se tiennent à leur place, puis s'effacent.
// Une forme donne : n, rang, tx, ty (où va chaque grain), teinte, force. Rien ici n'est propre à une forme.
import { lisse } from './forme.js';
// Un nombre fixe par case, de 0 à 1, sans motif visible.
export const hasardCase = k => { k = Math.imul(k ^ (k >>> 7) ^ 0x5bd1e995, 0x2c1b3c6d); k = Math.imul(k ^ (k >>> 12), 0x297a2d39); return ((k ^ (k >>> 15)) >>> 0) / 4294967296; };

// Reçoit des grains (posés à cheval sur quatre cases) et rend ce que contient chaque case.
// Une case peut recevoir des grains de plusieurs couleurs (la fleur : rose et vert) : elle prend celle qui y a le plus de matière.
const NA = 6; // couleurs possibles dans une même forme, au plus
export class Depot {
  constructor(W, H) { this.W = W; this.H = H; [this.somme, this.couleur] = Array.from({ length: 2 }, () => new Float32Array(W * H)); this.accent = new Float32Array(W * H * NA); }
  vider() { this.somme.fill(0); this.couleur.fill(0); this.accent.fill(0); }
  // net : de 0 (à cheval sur quatre cases) à 1 (tout dans sa case, pour un dessin précis)
  poser(x, y, w, t, accent, net = 0) {
    const { W, H } = this, gx = x - 0.5, gy = y - 0.5, a = Math.floor(gx), b = Math.floor(gy);
    if (w < 0.005 || a < 0 || b < 0 || a >= W - 1 || b >= H - 1) return;
    let u = gx - a, v = gy - b; const k = b * W + a;
    if (net) { u += ((u >= 0.5) - u) * net; v += ((v >= 0.5) - v) * net; }
    this.ajouter(k, w * (1 - u) * (1 - v), t, accent); this.ajouter(k + 1, w * u * (1 - v), t, accent);
    this.ajouter(k + W, w * (1 - u) * v, t, accent); this.ajouter(k + W + 1, w * u * v, t, accent);
  }
  ajouter(k, q, t, accent) { this.somme[k] += q; this.couleur[k] += q * t; this.accent[k * NA + accent] += q * t + 1e-6; }
  // f(case, quantité, part de couleur, accent)
  lire(f) {
    const { somme, couleur, accent } = this;
    for (let k = 0; k < somme.length; k++) if (somme[k] > 0.05) {
      let a = 0; for (let j = 1, o = k * NA; j < NA; j++) if (accent[o + j] > accent[o + a]) a = j;
      f(k, 1 - Math.exp(-somme[k] * 0.085), couleur[k] / somme[k], a);
    }
  }
}

export class Matiere {
  constructor(forme) {
    this.forme = forme; const n = forme.n;
    for (const k of ['x', 'y', 'vx', 'vy', 'age', 'px', 'py', 'retard', 'dx', 'dy', 'vu']) this[k] = new Float32Array(n);
    this.hasard = Float32Array.from({ length: n }, () => Math.random()); this.naissance = null; this.efface = 0;
    this.sortie = null; // la naissance à rejouer à l'envers pour retourner au blanc (sinon tout pâlit ensemble)
  }
  // Tout est déjà en place.
  remplir() {
    const f = this.forme; this.age.fill(9); this.naissance = null; this.vx.fill(0); this.vy.fill(0);
    this.x.set(f.tx); this.y.set(f.ty); this.px.set(f.tx); this.py.set(f.ty);
  }
  // La naissance : d'où vient chaque grain, et quand on commence à le voir.
  preparer(naissance, R) {
    this.naissance = naissance; this.a = 0; this.age.fill(9); this.vu.fill(0);
    for (let i = 0; i < this.forme.n; i++) [this.retard[i], this.dx[i], this.dy[i]] = naissance.grain(this.forme.rang[i], this.hasard[i], R);
  }
  // avance : de 0 (rien que le blanc) à 1 (la forme est là).
  naitre(avance, dt, groupe) {
    const f = this.forme, { x, y, vx, vy, px, py, retard, dx, dy, vu } = this, { part, cases, poissons } = this.naissance; this.a = avance;
    for (let i = 0; i < f.n; i++) {
      const s = cases ? 1 : lisse((avance - retard[i] * (1 - part)) / part), reste = (1 - s) * (1 - s);
      if (poissons && s > 0 && !vu[i]) {       // le grain quitte le corps d'un des poissons
        const c = groupe[i % groupe.length].chemin, k = Math.min(c.length - 2, (Math.random() * 14 | 0) * 2);
        dx[i] = c[k] + Math.random() - 0.5 - f.tx[i]; dy[i] = c[k + 1] + Math.random() - 0.5 - f.ty[i];
      }
      const nx = f.tx[i] + dx[i] * reste + Math.sin(reste * 5 + i) * dx[i] * 0.25 * reste, ny = f.ty[i] + dy[i] * reste;
      vx[i] = (nx - x[i]) / dt; vy[i] = (ny - y[i]) / dt; x[i] = nx; y[i] = ny; px[i] = f.tx[i]; py[i] = f.ty[i]; vu[i] = s;
    }
    if (avance >= 1) this.naissance = null;
  }
  avancer(dt) {
    const f = this.forme, { x, y, vx, vy, age, px, py } = this;
    if (f.net) { x.set(f.tx); y.set(f.ty); return; } // un dessin précis : chaque grain reste exactement à sa place
    for (let i = 0; i < f.n; i++) {
      // Un ressort raide : le grain suit le corps de très près, sans trembler.
      age[i] += dt;
      const w = Math.min(26, 3.2 + age[i] * age[i] * 13), cx = (f.tx[i] - px[i]) / dt, cy = (f.ty[i] - py[i]) / dt;
      vx[i] += (w * w * (f.tx[i] - x[i]) - 2 * w * (vx[i] - cx)) * dt; vy[i] += (w * w * (f.ty[i] - y[i]) - 2 * w * (vy[i] - cy)) * dt;
      px[i] = f.tx[i]; py[i] = f.ty[i]; x[i] += vx[i] * dt; y[i] += vy[i] * dt;
    }
  }
  // Dépose les grains dans la grille, puis rend chaque case : f(case, quantité, part de couleur, accent)
  peindre(depot, f) {
    const { x, y, forme, vu, efface } = this, nait = this.naissance, eclat = nait ? nait.eclat : 0; depot.vider();
    for (let i = 0; i < forme.n; i++) {
      let w = forme.force[i], t = forme.teinte[i];
      if (nait && !nait.cases) { w *= nait.poissons ? Math.min(1, vu[i] * 8) : vu[i]; t = Math.min(1, t + (1 - vu[i]) * eclat); }
      depot.poser(x[i], y[i], w, t, forme.accents ? forme.accents[i] : forme.accent, forme.net ? 1 : 0);
    }
    const parCase = nait ? nait.cases : efface > 0;
    depot.lire((k, v, c, accent) => {
      if (parCase) {                            // la case s'allume à son tour ; à la fin, toutes pâlissent ensemble, à peine décalées : le carré, puis le chiffre, puis le blanc
        const envers = !nait && this.sortie?.cases; // les cases s'éteignent dans l'ordre inverse de leur arrivée
        const s = nait ? lisse((this.a * 1.32 - hasardCase(k)) / 0.32) : envers ? lisse(((1 - efface) * 1.32 - hasardCase(k)) / 0.32) : lisse((1 - efface) * 1.25 - hasardCase(k) * 0.25); if (s < 0.02) return;
        v *= s; c = Math.min(1, c + (1 - s) * (envers ? this.sortie.eclat : eclat));
      }
      f(k, v, c, accent);
    });
  }
}
