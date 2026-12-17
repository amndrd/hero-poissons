// La matière : les grains qui passent des poissons à une forme, puis de la forme aux poissons.
// Une forme donne : n, rang, tx, ty (où va chaque grain), teinte, force. Rien ici n'est propre à la méduse.
const ABSENT = 0, TENU = 1, LACHE = 2;

export class Matiere {
  constructor(forme, W, H, parts) {
    this.forme = forme; const n = forme.n;
    for (const k of ['x', 'y', 'vx', 'vy', 'age', 'vie', 'px', 'py']) this[k] = new Float32Array(n);
    this.etat = new Uint8Array(n); this.guide = new Uint8Array(n);
    // Chaque poisson apporte une part de toute la forme, du sommet jusqu'au bout des filaments.
    const cle = Float32Array.from(forme.rang, v => v * 0.8 + Math.random() * 0.2);
    const ordre = Array.from({ length: n }, (_, i) => i).sort((a, b) => cle[a] - cle[b]);
    this.parts = Array.from({ length: parts }, (_, k) => ordre.filter((_, i) => i % parts === k));
    this.faits = new Array(parts).fill(0); this.laches = new Array(parts).fill(0);
    this.somme = new Float32Array(W * H); this.sommeT = new Float32Array(W * H); this.W = W; this.H = H;
  }
  // Tout est déjà en place (changement de taille d'écran pendant que la forme est là).
  remplir() {
    const f = this.forme; this.etat.fill(TENU); this.age.fill(9); this.faits = this.parts.map(p => p.length);
    this.x.set(f.tx); this.y.set(f.ty); this.px.set(f.tx); this.py.set(f.ty);
  }
  // Le poisson k se fond dans la forme : ses grains partent de tout son corps, avec son élan.
  fondre(k, avance, p) {
    const f = this.forme, part = this.parts[k], fin = Math.min(part.length, Math.ceil(part.length * avance));
    for (; this.faits[k] < fin; this.faits[k]++) {
      const i = part[this.faits[k]], c = Math.min(p.chemin.length - 2, (Math.random() * 12 | 0) * 2);
      this.x[i] = p.chemin[c] + Math.random() - 0.5; this.y[i] = p.chemin[c + 1] + Math.random() - 0.5;
      const e = 0.3 + Math.random() * 0.4; this.vx[i] = p.vx * e; this.vy[i] = p.vy * e;
      this.px[i] = f.tx[i]; this.py[i] = f.ty[i]; this.age[i] = 0; this.etat[i] = TENU;
    }
  }
  // Le poisson k s'échappe et emporte sa part, en commençant par le bout des filaments.
  lacher(k, avance) {
    const part = this.parts[k], fin = Math.min(part.length, Math.ceil(part.length * avance));
    for (; this.laches[k] < fin; this.laches[k]++) {
      const i = part[part.length - 1 - this.laches[k]];
      this.etat[i] = LACHE; this.guide[i] = k; this.age[i] = 0; this.vie[i] = 0.3 + Math.random() * 0.6;
    }
  }
  avancer(dt, eau, poissons) {
    const f = this.forme, { x, y, vx, vy, age, px, py } = this;
    for (let i = 0; i < f.n; i++) {
      if (this.etat[i] === ABSENT) continue;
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
    const { W, H, somme, sommeT, x, y, forme } = this; somme.fill(0); sommeT.fill(0);
    for (let i = 0; i < forme.n; i++) {
      if (this.etat[i] === ABSENT) continue;
      let w = forme.force[i];
      if (this.etat[i] === TENU) w *= 1 + 1.8 * Math.exp(-this.age[i] * 4.5);
      else { if (this.age[i] >= this.vie[i]) continue; const r = 1 - this.age[i] / this.vie[i]; w *= r * (1 + 1.6 * Math.min(1, this.age[i] * 4)); }
      const gx = x[i] - 0.5, gy = y[i] - 0.5, a = Math.floor(gx), b = Math.floor(gy);
      if (a < 0 || b < 0 || a >= W - 1 || b >= H - 1) continue;
      const u = gx - a, v = gy - b, k = b * W + a, t = forme.teinte[i];
      let q = w * (1 - u) * (1 - v); somme[k] += q; sommeT[k] += q * t;
      q = w * u * (1 - v); somme[k + 1] += q; sommeT[k + 1] += q * t;
      q = w * (1 - u) * v; somme[k + W] += q; sommeT[k + W] += q * t;
      q = w * u * v; somme[k + W + 1] += q; sommeT[k + W + 1] += q * t;
    }
    for (let k = 0; k < somme.length; k++) if (somme[k] > 0.05) f(k, 1 - Math.exp(-somme[k] * 0.085), sommeT[k] / somme[k]);
  }
}
