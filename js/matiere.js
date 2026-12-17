// La matière : les grains d'une forme. Ils sortent du blanc, se tiennent à leur place, puis repartent avec les poissons.
// Une forme donne : n, rang, tx, ty (où va chaque grain), teinte, force. Rien ici n'est propre à la méduse.
const ABSENT = 0, TENU = 1, LACHE = 2, NAIT = 3;
export const lisse = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
// Un nombre fixe par case, de 0 à 1, sans motif visible.
export const hasardCase = k => { k = Math.imul(k ^ (k >>> 7) ^ 0x5bd1e995, 0x2c1b3c6d); k = Math.imul(k ^ (k >>> 12), 0x297a2d39); return ((k ^ (k >>> 15)) >>> 0) / 4294967296; };

export class Matiere {
  constructor(forme, W, H) {
    this.forme = forme; const n = forme.n;
    for (const k of ['x', 'y', 'vx', 'vy', 'age', 'vie', 'px', 'py', 'retard', 'dx', 'dy', 'vu']) this[k] = new Float32Array(n);
    this.etat = new Uint8Array(n); this.guide = new Uint8Array(n);
    this.hasard = Float32Array.from({ length: n }, () => Math.random()); this.naissance = null;
    this.somme = new Float32Array(W * H); this.sommeT = new Float32Array(W * H); this.W = W; this.H = H;
  }
  // Tout est déjà en place (changement de taille d'écran pendant que la forme est là).
  remplir() {
    const f = this.forme; this.etat.fill(TENU); this.age.fill(9); this.naissance = null;
    this.x.set(f.tx); this.y.set(f.ty); this.px.set(f.tx); this.py.set(f.ty);
  }
  // La naissance : d'où vient chaque grain, et quand on commence à le voir.
  preparer(naissance, R) {
    this.naissance = naissance; this.a = 0; this.etat.fill(NAIT); this.age.fill(9); this.vu.fill(0);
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
    if (avance >= 1) { this.etat.fill(TENU); this.naissance = null; }
  }
  // La forme se défait : chaque grain part avec le poisson qui sort de son côté (caps : la direction de chacun).
  lacher(avance, caps) {
    const f = this.forme;
    for (let i = 0; i < f.n; i++) if (this.etat[i] !== LACHE && (1 - f.rang[i]) * 0.3 + this.hasard[i] * 0.7 <= avance) {
      if (this.etat[i] === ABSENT) { this.vie[i] = 0; this.etat[i] = LACHE; continue; }
      let mieux = -1e9;
      caps.forEach((a, k) => { const d = Math.cos(a) * (this.x[i] - f.x) + Math.sin(a) * (this.y[i] - f.y - f.R * 0.4) + this.hasard[(i * 3 + k) % f.n] * f.R * 0.8; if (d > mieux) { mieux = d; this.guide[i] = k; } });
      this.etat[i] = LACHE; this.age[i] = 0; this.vie[i] = 0.35 + this.hasard[(i * 7) % f.n] * 0.75;
    }
  }
  avancer(dt, eau, poissons) {
    const f = this.forme, { x, y, vx, vy, age, px, py } = this;
    for (let i = 0; i < f.n; i++) {
      if (this.etat[i] === ABSENT || this.etat[i] === NAIT) continue;
      age[i] += dt;
      if (this.etat[i] === TENU) {
        // Un ressort qui se raidit : le grain arrive en courbe, se pose sans rebond, puis suit le corps de très près.
        const w = Math.min(26, 3.2 + age[i] * age[i] * 13), cx = (f.tx[i] - px[i]) / dt, cy = (f.ty[i] - py[i]) / dt;
        vx[i] += (w * w * (f.tx[i] - x[i]) - 2 * w * (vx[i] - cx)) * dt; vy[i] += (w * w * (f.ty[i] - y[i]) - 2 * w * (vy[i] - cy)) * dt;
        px[i] = f.tx[i]; py[i] = f.ty[i];
      } else {
        if (age[i] >= this.vie[i]) continue;
        const p = poissons[this.guide[i]] || poissons[0], k = Math.min(p.chemin.length - 2, 16), m = Math.min(1, age[i] * 4);
        const [ex, ey] = eau.vitesse(x[i], y[i]);
        vx[i] += (((p.chemin[k] - x[i]) * 14 + p.vx * 1.2) * m + (ex * 1.5 - vx[i]) * 4) * dt;
        vy[i] += (((p.chemin[k + 1] - y[i]) * 14 + p.vy * 1.2) * m + (ey * 1.5 - vy[i]) * 4) * dt;
      }
      x[i] += vx[i] * dt; y[i] += vy[i] * dt;
    }
  }
  // Dépose les grains dans la grille. f(case, quantité, part de couleur)
  peindre(f) {
    const { W, H, somme, sommeT, x, y, forme, vu } = this, nait = this.naissance, eclat = nait ? nait.eclat : 0; somme.fill(0); sommeT.fill(0);
    for (let i = 0; i < forme.n; i++) {
      if (this.etat[i] === ABSENT) continue;
      let w = forme.force[i], t = forme.teinte[i];
      if (this.etat[i] === NAIT) { if (!nait.cases) { w *= nait.poissons ? Math.min(1, vu[i] * 8) : vu[i]; t = Math.min(1, t + (1 - vu[i]) * eclat); } if (w < 0.005) continue; }
      if (this.etat[i] === LACHE) { if (this.age[i] >= this.vie[i]) continue; const r = 1 - this.age[i] / this.vie[i]; w *= r * (1 + 1.6 * Math.min(1, this.age[i] * 4)); }
      const gx = x[i] - 0.5, gy = y[i] - 0.5, a = Math.floor(gx), b = Math.floor(gy);
      if (a < 0 || b < 0 || a >= W - 1 || b >= H - 1) continue;
      const u = gx - a, v = gy - b, k = b * W + a;
      let q = w * (1 - u) * (1 - v); somme[k] += q; sommeT[k] += q * t;
      q = w * u * (1 - v); somme[k + 1] += q; sommeT[k + 1] += q * t;
      q = w * (1 - u) * v; somme[k + W] += q; sommeT[k + W] += q * t;
      q = w * u * v; somme[k + W + 1] += q; sommeT[k + W + 1] += q * t;
    }
    for (let k = 0; k < somme.length; k++) if (somme[k] > 0.05) {
      let v = 1 - Math.exp(-somme[k] * 0.085), c = sommeT[k] / somme[k];
      if (nait && nait.cases) {                // la case s'allume à son tour : son chiffre, puis son carré
        const s = lisse((this.a * 1.32 - hasardCase(k)) / 0.32);
        if (s < 0.02) continue;
        v *= s; c = Math.min(1, c + (1 - s) * eclat);
      }
      f(k, v, c);
    }
  }
}
