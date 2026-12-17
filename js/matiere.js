// La matière : les grains d'une forme. Ils sortent du blanc ou des poissons, se tiennent à leur place, puis redeviennent des poissons.
// Une forme donne : n, rang, tx, ty (où va chaque grain), teinte, force. Rien ici n'est propre à la méduse.
const ABSENT = 0, TENU = 1, NAIT = 2;
export const lisse = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
// Un nombre fixe par case, de 0 à 1, sans motif visible.
export const hasardCase = k => { k = Math.imul(k ^ (k >>> 7) ^ 0x5bd1e995, 0x2c1b3c6d); k = Math.imul(k ^ (k >>> 12), 0x297a2d39); return ((k ^ (k >>> 15)) >>> 0) / 4294967296; };

export class Matiere {
  constructor(forme, W, H) {
    this.forme = forme; const n = forme.n;
    for (const k of ['x', 'y', 'vx', 'vy', 'age', 'px', 'py', 'retard', 'dx', 'dy', 'vu', 's0', 'w0', 's1', 'w1']) this[k] = new Float32Array(n);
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
    this.naissance = naissance; this.a = 0; this.reste = 1; this.etat.fill(NAIT); this.age.fill(9); this.vu.fill(vu);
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
  // La fin : la forme est coupée le long de son axe. Chaque grain garde sa place dans sa moitié, repérée le long du futur corps du poisson :
  // s = distance derrière la tête, w = écart de côté. moities : { cote (-1, 0 ou 1), haut (1 : la tête vers le haut, -1 : vers le bas), L, l }.
  // Renvoie où poser chaque poisson : au milieu de sa moitié.
  partager(axe, moities) {
    const f = this.forme, { s0, w0, s1, w1, hote, retard, hasard } = this, hx = Math.cos(axe), hy = Math.sin(axe);
    const pose = moities.map(({ cote, haut, L, l }, k) => {
      const la = []; let a = 0, b = 0, m = 0;
      for (let i = 0; i < f.n; i++) {
        const X = f.tx[i] - f.x, Y = f.ty[i] - f.y, travers = -X * hy + Y * hx; // travers : positif à droite de la coupe
        if (cote && (travers >= 0 ? 1 : -1) !== cote) continue;
        hote[i] = k; s0[i] = (X * hx + Y * hy) * haut; w0[i] = travers * haut; retard[i] = cote ? Math.min(1, Math.abs(travers) / f.Rmax) : hasard[i];
        a += s0[i] * f.force[i]; b += w0[i] * f.force[i]; m += f.force[i]; la.push(i);
      }
      a = a / m + L / 2; b /= m;                // la tête : une demi-longueur devant le milieu de la moitié
      for (const i of la) { s0[i] = a - s0[i]; w0[i] -= b; }
      // Les grains glissent le long du corps sans se croiser, jusqu'à le remplir partout également.
      la.sort((i, j) => s0[i] - s0[j]).forEach((i, n) => {
        const u = (n + 0.5) / la.length; s1[i] = u * L * 0.96; w1[i] = Math.tanh(w0[i] / (f.Rmax * 0.3)) * l * (u < 0.3 ? 0.7 + u : 1.25 * (1 - u * 0.75));
      });
      return { x: f.x + hx * haut * a - hy * haut * b, y: f.y + hy * haut * a + hx * haut * b, cap: haut > 0 ? axe : axe + Math.PI };
    });
    this.longueur = Math.max(...s0) + 2;
    return pose;
  }
  // avance : de 0 (la forme est là, entière) à 1 (chaque moitié est un poisson). Les grains sont attachés au corps : aucun ne peut traîner derrière.
  devenir(avance, poissons, r) {
    const f = this.forme, { x, y, vu, retard, hote, s0, w0, s1, w1 } = this, { coupe } = this.naissance, lignes = poissons.map(p => p.ligne(this.longueur));
    const prise = lisse(avance / 0.2); this.reste = 1 - lisse((avance - 0.82) / 0.18);
    for (let i = 0; i < f.n; i++) {
      const g = lisse((avance - retard[i] * coupe) / (0.95 - coupe)), s = s0[i] + (s1[i] - s0[i]) * g, p = poissons[hote[i]], c = lignes[hote[i]];
      const q = Math.max(0, Math.min(c.length / 4 - 1.001, s * 2)), k = (q | 0) * 4, m = q - (q | 0), dx = c[k + 2], dy = c[k + 3], devant = Math.min(0, s);
      const w = w0[i] + (w1[i] - w0[i]) * g + p.onde(s, r) * g;
      const X = c[k] + (c[k + 4] - c[k]) * m - dx * devant - dy * w, Y = c[k + 1] + (c[k + 5] - c[k + 1]) * m - dy * devant + dx * w;
      x[i] = f.tx[i] + (X - f.tx[i]) * prise; y[i] = f.ty[i] + (Y - f.ty[i]) * prise; vu[i] = 1 - g;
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
