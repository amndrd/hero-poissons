// La matière : les grains d'une forme. Ils sortent du blanc ou des poissons, se tiennent à leur place, puis redeviennent des poissons.
// Une forme donne : n, rang, tx, ty (où va chaque grain), teinte, force. Rien ici n'est propre à la méduse.
const ABSENT = 0, TENU = 1, NAIT = 2;
export const lisse = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
// Un nombre fixe par case, de 0 à 1, sans motif visible.
export const hasardCase = k => { k = Math.imul(k ^ (k >>> 7) ^ 0x5bd1e995, 0x2c1b3c6d); k = Math.imul(k ^ (k >>> 12), 0x297a2d39); return ((k ^ (k >>> 15)) >>> 0) / 4294967296; };

export class Matiere {
  constructor(forme, W, H) {
    this.forme = forme; const n = forme.n;
    for (const k of ['x', 'y', 'vx', 'vy', 'age', 'px', 'py', 'retard', 'dx', 'dy', 'vu', 'u']) this[k] = new Float32Array(n);
    this.etat = new Uint8Array(n); this.hote = new Uint8Array(n);
    this.hasard = Float32Array.from({ length: n }, () => Math.random()); this.naissance = null;
    this.somme = new Float32Array(W * H); this.sommeT = new Float32Array(W * H); this.W = W; this.H = H;
  }
  // Tout est déjà en place (changement de taille d'écran pendant que la forme est là).
  remplir() {
    const f = this.forme; this.etat.fill(TENU); this.age.fill(9); this.naissance = null;
    this.x.set(f.tx); this.y.set(f.ty); this.px.set(f.tx); this.py.set(f.ty);
  }
  // La naissance : d'où vient chaque grain, et quand on commence à le voir.
  preparer(naissance, R, vu = 0) {
    this.naissance = naissance; this.a = 0; this.etat.fill(NAIT); this.age.fill(9); this.vu.fill(vu);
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
  // La fin : chaque grain va dans la moitié de boule de son côté. cotes : la direction de chaque moitié, vue du centre.
  partager(cotes) {
    const f = this.forme;
    for (let i = 0; i < f.n; i++) {
      const la = cotes.map(a => (f.tx[i] - f.x) * Math.cos(a) + (f.ty[i] - f.y) * Math.sin(a) + (this.hasard[i] - 0.5) * f.R * 0.5), k = la.indexOf(Math.max(...la));
      const d = Math.sqrt(Math.random()), a = cotes.length > 1 ? (Math.random() - 0.5) * Math.PI : Math.random() * 2 * Math.PI;
      this.hote[i] = k; this.dx[i] = d * Math.cos(a); this.dy[i] = d * Math.sin(a); // sa place dans la moitié : vers l'extérieur, et le long du corps
      this.u[i] = Math.min(1, Math.max(0, 0.5 - this.dy[i] * 0.5 + (Math.random() - 0.5) * 0.25));
    }
  }
  // avance : de 0 (la forme est là) à 1 (tout est en boule). separe : de 0 (une boule) à 1 (deux poissons).
  // Le but de chaque grain est attaché au corps de son poisson : il ne peut pas traîner derrière.
  rejoindre(avance, separe, boule, corps) {
    const f = this.forme, { x, y, vu, retard, u, hote, hasard, dx, dy } = this, { part } = this.naissance;
    this.reste = 1 - lisse((separe - 0.75) / 0.25);
    for (let i = 0; i < f.n; i++) {
      const p = corps[hote[i]], c = p.squelette, k = Math.round(u[i] * (c.length / 2 - 1)) * 2, ca = Math.cos(p.cote), sa = Math.sin(p.cote), ex = dx[i] * boule.R + p.ecart, ey = dy[i] * boule.R * p.sens;
      const bx = boule.x + ca * ex - sa * ey, by = boule.y + sa * ex + ca * ey, m = lisse(separe * 1.3 - hasard[i] * 0.3);
      const X = bx + (c[k] + (hasard[i] - 0.5) * 0.9 - bx) * m, Y = by + (c[k + 1] + (hasard[i] * 7 % 1 - 0.5) * 0.9 - by) * m;
      const s = 1 - lisse((avance - retard[i] * (1 - part)) / part), va = 1 - s, arc = Math.sin(Math.PI * va) * Math.sin(i) * 0.12, gx = X - f.tx[i], gy = Y - f.ty[i];
      x[i] = f.tx[i] + gx * va - gy * arc; y[i] = f.ty[i] + gy * va + gx * arc; vu[i] = s;
    }
  }
  avancer(dt) {
    const f = this.forme, { x, y, vx, vy, age, px, py } = this;
    for (let i = 0; i < f.n; i++) {
      if (this.etat[i] !== TENU) continue;
      // Un ressort raide : le grain suit le corps de très près, sans trembler.
      age[i] += dt;
      const w = Math.min(26, 3.2 + age[i] * age[i] * 13), cx = (f.tx[i] - px[i]) / dt, cy = (f.ty[i] - py[i]) / dt;
      vx[i] += (w * w * (f.tx[i] - x[i]) - 2 * w * (vx[i] - cx)) * dt; vy[i] += (w * w * (f.ty[i] - y[i]) - 2 * w * (vy[i] - cy)) * dt;
      px[i] = f.tx[i]; py[i] = f.ty[i]; x[i] += vx[i] * dt; y[i] += vy[i] * dt;
    }
  }
  // Dépose les grains dans la grille. f(case, quantité, part de couleur)
  peindre(f) {
    const { W, H, somme, sommeT, x, y, forme, vu } = this, nait = this.naissance, eclat = nait ? nait.eclat : 0; somme.fill(0); sommeT.fill(0);
    for (let i = 0; i < forme.n; i++) {
      if (this.etat[i] === ABSENT) continue;
      let w = forme.force[i], t = forme.teinte[i];
      if (this.etat[i] === NAIT) { if (!nait.cases) { w *= nait.fonte ? this.reste : nait.poissons ? Math.min(1, vu[i] * 8) : vu[i]; t = nait.fonte ? t * lisse((vu[i] - 0.2) / 0.6) : Math.min(1, t + (1 - vu[i]) * eclat); } if (w < 0.005) continue; }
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
