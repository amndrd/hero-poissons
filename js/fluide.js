// L'eau : un petit champ de vitesses incompressible, une maille pour deux cases.
// Les poissons et la souris la poussent, et elle emporte les traînées.
export class Fluide {
  constructor(casesX, casesY) {
    this.w = Math.ceil(casesX / 2) + 2; this.h = Math.ceil(casesY / 2) + 2;
    const n = this.w * this.h;
    this.u = new Float32Array(n); this.v = new Float32Array(n);
    this.u2 = new Float32Array(n); this.v2 = new Float32Array(n);
    this.p = new Float32Array(n); this.div = new Float32Array(n);
  }
  pousser(x, y, vx, vy, rayon, force) {
    const gx = x / 2 + 0.5, gy = y / 2 + 0.5, r = rayon / 2, R = Math.ceil(r * 2);
    const i0 = Math.max(1, Math.floor(gx - R)), i1 = Math.min(this.w - 2, Math.ceil(gx + R));
    const j0 = Math.max(1, Math.floor(gy - R)), j1 = Math.min(this.h - 2, Math.ceil(gy + R));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const d2 = ((i - gx) ** 2 + (j - gy) ** 2) / (r * r);
      const k = Math.min(1, Math.exp(-d2) * force), a = j * this.w + i;
      this.u[a] += (vx - this.u[a]) * k; this.v[a] += (vy - this.v[a]) * k;
    }
  }
  // Une onde qui s'écarte du point (le clic).
  onde(x, y, force, rayon) {
    const gx = x / 2 + 0.5, gy = y / 2 + 0.5, r = rayon / 2;
    for (let j = 1; j < this.h - 1; j++) for (let i = 1; i < this.w - 1; i++) {
      const dx = i - gx, dy = j - gy, d = Math.hypot(dx, dy) || 1, k = force * Math.exp(-(d * d) / (r * r));
      this.u[j * this.w + i] += dx / d * k - dy / d * k * 0.8;
      this.v[j * this.w + i] += dy / d * k + dx / d * k * 0.8;
    }
  }
  lire(champ, gx, gy) {
    gx = Math.min(this.w - 1.001, Math.max(0, gx)); gy = Math.min(this.h - 1.001, Math.max(0, gy));
    const i = gx | 0, j = gy | 0, a = gx - i, b = gy - j, k = j * this.w + i;
    return (champ[k] * (1 - a) + champ[k + 1] * a) * (1 - b) + (champ[k + this.w] * (1 - a) + champ[k + this.w + 1] * a) * b;
  }
  vitesse(x, y) { const gx = x / 2 + 0.5, gy = y / 2 + 0.5; return [this.lire(this.u, gx, gy), this.lire(this.v, gx, gy)]; }
  avancer(dt) {
    const { w, h, u, v, u2, v2, p, div } = this, frein = Math.exp(-dt * 3.2);
    for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) {
      const a = j * w + i, x = i - u[a] * dt / 2, y = j - v[a] * dt / 2;
      u2[a] = this.lire(u, x, y) * frein; v2[a] = this.lire(v, x, y) * frein;
    }
    for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) {
      const a = j * w + i; div[a] = 0.5 * (u2[a + 1] - u2[a - 1] + v2[a + w] - v2[a - w]);
    }
    p.fill(0);
    for (let k = 0; k < 14; k++) for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) {
      const a = j * w + i; p[a] = (p[a - 1] + p[a + 1] + p[a - w] + p[a + w] - div[a]) / 4;
    }
    for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) {
      const a = j * w + i; u[a] = u2[a] - 0.5 * (p[a + 1] - p[a - 1]); v[a] = v2[a] - 0.5 * (p[a + w] - p[a - w]);
    }
  }
}
