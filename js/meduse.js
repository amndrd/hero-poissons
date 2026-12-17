// La méduse : une ombrelle en volume qui pulse, quatre anneaux, des bras et des filaments portés par l'eau.
// Elle ne dessine rien : elle dit où doit se trouver chaque grain de matière (tx, ty), à tout instant.
const TAU = Math.PI * 2, OR = 2.399963;
const lisse = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
const SERRE = 0.3; // part du battement où l'ombrelle se contracte ; le reste, elle se détend

const contraction = p => { p -= Math.floor(p); return p < SERRE ? lisse(p / SERRE) : 1 - lisse((p - SERRE) / (1 - SERRE)); };

export class Meduse {
  constructor(W, H, r, echelle, place, hauteur) {
    this.R = Math.max(3.5, Math.min(H * 0.225, W * 0.42) * r.tailleForme * echelle);
    const R = this.Rmax = this.R;
    this.jeune = 0; this.gonfle = 1; this.vGonfle = 0; this.voulu = 1; // taille actuelle, de 0 à 1, et taille voulue
    const marge = R * 1.7 + 1;
    this.ancreX = Math.min(W - marge, Math.max(marge, W * place)); this.ancreY = H * hauteur - R * 0.62;
    this.periode = 1.6 + 0.5 * Math.min(1, R / 12); // les petites battent plus vite
    this.x = this.ancreX; this.y = this.ancreY; this.vx = 0; this.vy = 0;
    this.t = Math.random() * 10; this.phase = Math.random(); this.penche = 0; this.lacet = 0;
    this.derive = Math.min(W * 0.035, R * 0.5);
    const cotes = R > 9 ? 8 : 5, bras = R > 9 ? 4 : 3, fils = Math.max(5, Math.min(11, Math.round(R * 0.85)));

    // Les grains : famille, deux coordonnées sur le corps, poids, couleur, rang (0 au sommet, 1 au bout des filaments).
    const g = [];
    const nCloche = Math.round(15 * R * R);
    for (let i = 0; i < nCloche; i++) {
      const s = Math.acos(1 - (i + 0.5) / nCloche * (1 - Math.cos(1.72))) / 1.72, a = (i * OR) % TAU;
      const cote = Math.pow(Math.abs(Math.cos(a * cotes)), 5) * lisse(s * 1.5 - 0.35);
      g.push([0, s, a, (0.3 + 0.75 * cote) * (0.55 + 0.45 * lisse(s * 2.2)), 0.06, 0.4 * s]);
    }
    const nBord = Math.round(34 * R);
    for (let i = 0; i < nBord; i++) g.push([0, 0.95 + 0.05 * (i % 3) / 2, i / nBord * TAU, 1.25, 0.22, 0.42]);
    const nAnneau = Math.round(6.5 * R);
    for (let k = 0; k < 4; k++) for (let i = 0; i < nAnneau; i++) {
      const b = 0.7 + (TAU - 1.4) * (i + 0.5) / nAnneau, c = k * TAU / 4 + 0.6;
      const X = 0.4 * Math.cos(c) - 0.19 * Math.cos(c + b), Z = 0.4 * Math.sin(c) - 0.19 * Math.sin(c + b);
      g.push([1, Math.asin(Math.min(0.95, Math.hypot(X, Z))) / 1.72, Math.atan2(Z, X), 1.35, 0.95, 0.2]);
    }
    this.chaines = [];
    const chaine = (sorte, angle, recul, longueur, epaisseur) => this.chaines.push({
      sorte, angle, recul, epaisseur, longueur, n: 15, pas: longueur / 14, graine: Math.random() * TAU,
      x: new Float32Array(15), y: new Float32Array(15), ox: new Float32Array(15), oy: new Float32Array(15),
    });
    for (let k = 0; k < bras; k++) chaine(2, k * TAU / bras + 0.25, 0.22, R * (1.75 + 0.25 * (k % 2)), R * 0.14);
    for (let k = 0; k < fils; k++) chaine(3, (k + 0.5) * TAU / fils, 0.97, R * (1.5 + 0.85 * ((k * 0.618) % 1)), 0);
    this.chaines.forEach((c, k) => {
      const n = Math.round(c.sorte === 2 ? 22 * R : 6.5 * R);
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) / n, v = ((i * 0.618034) % 1) * 2 - 1;
        const poids = c.sorte === 2 ? (1 - u * 0.65) * (0.75 + 0.5 * Math.abs(v)) : 1.5 * (1 - u * 0.75);
        g.push([c.sorte, u, v, poids, c.sorte === 2 ? 0.25 + 0.3 * u : 0.15, (c.sorte === 2 ? 0.35 : 0.45) + (c.sorte === 2 ? 0.5 : 0.55) * u, k]);
      }
    });
    const n = this.n = g.length, col = k => Float32Array.from(g, q => q[k]);
    this.sorte = Uint8Array.from(g, q => q[0]); this.a = col(1); this.b = col(2); this.poids = col(3).map(v => v * (0.6 + 0.4 * Math.min(1, R / 12))); // plus légère quand elle est petite
    this.couleur = col(4); this.rang = col(5);
    this.lien = Uint8Array.from(g, q => q[6] ?? 0);
    this.tx = new Float32Array(n); this.ty = new Float32Array(n);
    this.teinte = new Float32Array(n); this.force = new Float32Array(n);
    this.racines(); for (const c of this.chaines) for (let j = 0; j < c.n; j++) { c.x[j] = c.ox[j] = c.rx; c.y[j] = c.oy[j] = c.ry + j * c.pas * this.gonfle; }
    this.placer();
  }
  // Au tout début : un bourgeon.
  bourgeon() {
    this.jeune = 1; this.gonfle = this.voulu = 0.2; this.R = this.Rmax * 0.2; this.racines();
    for (const c of this.chaines) for (let j = 0; j < c.n; j++) { c.x[j] = c.ox[j] = c.rx; c.y[j] = c.oy[j] = c.ry + j * c.pas * 0.2; }
    this.placer();
  }

  // Un point du corps (en volume) vers l'écran.
  poser(X, Y, Z) {
    const y = Y * this.ca - Z * this.sa;
    this.sx = this.x + X * this.ci - y * this.si; this.sy = this.y + X * this.si + y * this.ci;
  }
  angles() {
    const tangage = 0.24 + 0.08 * Math.sin(this.t * 0.6);
    this.ca = Math.cos(tangage); this.sa = -Math.sin(tangage); this.ci = Math.cos(this.penche); this.si = Math.sin(this.penche);
  }
  cloche(s, a, dedans = 1) {
    const c = contraction(this.phase - 0.1 * s), R = this.R * dedans, f = s * 1.72, s6 = s ** 6;
    const rayon = R * (1 - 0.27 * c) * Math.sin(f) * (1 + 0.1 * s6 * (1 - c));
    const haut = -R * (0.64 + 0.22 * c) * Math.cos(f) + R * 0.035 * Math.cos(a * 16) * s6;
    this.poser(rayon * Math.cos(a + this.lacet), haut, rayon * Math.sin(a + this.lacet));
  }
  racines() {
    this.angles();
    for (const c of this.chaines) {
      if (c.sorte === 3) this.cloche(c.recul, c.angle);
      else { const d = this.R * c.recul * (1 - 0.2 * contraction(this.phase)); this.poser(d * Math.cos(c.angle + this.lacet), -this.R * 0.12, d * Math.sin(c.angle + this.lacet)); }
      c.rx = this.sx; c.ry = this.sy;
    }
  }

  avancer(dt, eau) {
    // Elle gonfle et rétrécit comme une bulle, avec un très léger rebond.
    this.vGonfle += ((this.voulu - this.gonfle) * 70 - this.vGonfle * 12) * dt; this.gonfle = Math.max(0.12, this.gonfle + this.vGonfle * dt);
    this.R = this.Rmax * this.gonfle;
    const avant = contraction(this.phase);
    this.t += dt; this.phase += dt / this.periode; this.lacet += dt * 0.22;
    // Chaque contraction la propulse, puis elle redescend doucement.
    const pousse = Math.max(0, contraction(this.phase) - avant) / dt, R = this.R, k = R * 0.75;
    this.vx += (Math.sin(this.penche) * pousse * k + (this.ancreX + Math.sin(this.t * 0.33) * this.derive - this.x) * 0.5 - this.vx * 1.3) * dt;
    this.vy += (-Math.cos(this.penche) * pousse * k + k / this.periode + (this.ancreY - this.y) * 0.5 - this.vy * 1.3) * dt;
    this.x += this.vx * dt; this.y += this.vy * dt;
    this.penche += (0.17 * Math.sin(this.t * 0.47) + this.vx * 0.02 - this.penche) * dt * 1.2;
    if (pousse > 0) eau.pousser(this.x, this.y + R * 0.35, -Math.sin(this.penche) * pousse * R * 1.2, pousse * R * 1.2, R * 0.8, 0.1);

    this.racines();
    // Toute jeune, ses filaments tombent plus vite : on reconnaît la méduse dès le premier poisson.
    this.jeune *= Math.exp(-dt * 0.55);
    const frein = Math.exp(-dt * 2.6), poids = this.Rmax * 1.35 * (1 + 4 * this.jeune);
    for (const c of this.chaines) {
      const mou = c.sorte === 3 ? 1.25 : 0.8;
      for (let j = 1; j < c.n; j++) {
        const u = j / (c.n - 1), [ex, ey] = eau.vitesse(c.x[j], c.y[j]);
        const onde = Math.sin(this.t * 2.1 - u * 5.5 + c.graine) * R * 1.5 * u * mou;
        const vx = (c.x[j] - c.ox[j]) * frein + (ex * 2.6 + onde) * dt * dt, vy = (c.y[j] - c.oy[j]) * frein + (ey * 2.6 + poids) * dt * dt;
        c.ox[j] = c.x[j]; c.oy[j] = c.y[j]; c.x[j] += vx; c.y[j] += vy;
      }
      c.x[0] = c.rx; c.y[0] = c.ry;
      for (let n = 0; n < 5; n++) for (let j = 1; j < c.n; j++) {
        const dx = c.x[j] - c.x[j - 1], dy = c.y[j] - c.y[j - 1], d = Math.hypot(dx, dy) || 1e-4, e = (d - c.pas * this.gonfle) / d * (j === 1 ? 1 : 0.5);
        c.x[j] -= dx * e; c.y[j] -= dy * e;
        if (j > 1) { c.x[j - 1] += dx * e; c.y[j - 1] += dy * e; }
      }
    }
    this.placer();
  }

  // La place de chaque grain, et sa couleur : à chaque battement, une vague de vert descend jusqu'au bout des filaments.
  placer() {
    const p = this.phase - Math.floor(this.phase), { tx, ty, a, b } = this;
    for (let i = 0; i < this.n; i++) {
      const q = this.sorte[i];
      if (q < 2) { this.cloche(a[i], b[i], q ? 0.86 : 1); tx[i] = this.sx; ty[i] = this.sy; }
      else {
        const c = this.chaines[this.lien[i]], f = a[i] * (c.n - 1), j = Math.min(c.n - 2, f | 0), m = f - j;
        const dx = c.x[j + 1] - c.x[j], dy = c.y[j + 1] - c.y[j], d = Math.hypot(dx, dy) || 1;
        const u = a[i], large = c.epaisseur * this.gonfle * Math.pow(1 - u, 0.6) * (1 + 0.45 * Math.sin(u * 24 - this.t * 2.4 + c.graine)) * b[i];
        tx[i] = c.x[j] + dx * m - dy / d * large; ty[i] = c.y[j] + dy * m + dx / d * large;
      }
      let e = (this.rang[i] - p * 1.3 + 0.08) / 0.13; e = Math.exp(-e * e);
      this.teinte[i] = Math.min(1, this.couleur[i] + e * 0.8); this.force[i] = this.poids[i] * (1 + e * 0.35);
    }
  }
  // Trois endroits à encadrer quand les mesures sont affichées.
  reperes() {
    const bras = this.chaines[1], fil = this.chaines[this.chaines.length - 2];
    this.cloche(0.45, 0.4 - this.lacet);
    return [[this.sx, this.sy, 3, 2], [bras.x[8], bras.y[8], 2, 3], [fil.x[13], fil.y[13], 1, 1]];
  }
}
