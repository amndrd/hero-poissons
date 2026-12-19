// La fleur : un grand pavot (ou une pivoine simple) en coupe, vu de trois quarts et d'en haut, d'après les références de l'utilisateur
// (« Nature doesn't guess », la fleur lumineuse aux pétales translucides, la fleur en points) et ce que font les modèles de fleurs en 3D :
// - deux couronnes de cinq grands pétales larges, décalées : ils partent presque à plat et remontent en coupe ;
// - chaque pétale suit une nervure qui se courbe, se creuse en cuillère, et son bord se froisse en vagues sur des vagues (chaque niveau 3,2 fois plus fin) ;
// - il est translucide : de face on voit à travers, de profil et sur ses bords il s'allume, de fines nervures le parcourent ;
// - case par case, on sait quel pétale est devant : celui de derrière ne se voit qu'à travers (comme un tampon de profondeur) ;
// - au milieu, un disque et une couronne d'étamines dorées ; pas de tige : la fleur flotte, seule, sur le noir.
// Elle s'ouvre en naissant, puis respire ; la brise et les poissons qui passent la font pencher ; une vague de lumière part du cœur,
// et des grains dorés s'échappent des étamines. Rien n'est dessiné : ce sont des grains de matière, comme les poissons.
import { Forme, TAU, lisse, semis } from './forme.js';
import { hasardCase } from './matiere.js';
import { ACCENTS } from './reglages.js';

// Ses couleurs (rangs dans ACCENTS) : le rose des pétales, la lumière dorée pour le cœur (rendu.js : après l'encre).
export const ROSE = 2, OR = ACCENTS.length + 1;
const PETALE = 0, DISQUE = 1, ETAMINE = 2;
const OR_ANGLE = 2.39996323;
// Trois couronnes de cinq grands pétales, décalées, comme un pavot ou une pivoine simple, grande ouverte :
// au milieu, une petite coupe autour des étamines ; autour, de larges pétales qui partent presque à plat et se relèvent à peine.
const COURONNES = [
  { n: 5, long: 0.55, large: 0.36, monte: 0.7, courbe: -0.35, creux: 0.45, pied: 0.07, decal: 0 },         // dedans : la petite coupe
  { n: 5, long: 0.8, large: 0.46, monte: 0.36, courbe: -0.4, creux: 0.36, pied: 0.09, decal: TAU / 10 },   // au milieu
  { n: 6, long: 1.0, large: 0.5, monte: 0.1, courbe: -0.32, creux: 0.28, pied: 0.11, decal: TAU / 20 },    // dehors : grands, presque à plat
];
const TANGAGE = 0.7; // on la voit de trois quarts, un peu d'en haut : les étamines se dressent au-dessus du cœur, les pétales de devant retombent vers nous
const INCLINAISON = -0.42; // elle penche : elle monte vers le haut à droite et retombe en bas à gauche, comme la fleur en points de l'utilisateur
const LUMIERE = (() => { const v = [-0.45, 0.75, 0.48], n = Math.hypot(...v); return v.map(x => x / n); })();
const DENSITE = 5; // grains par case de pétale : assez pour un voile continu
const DERRIERE = 0.3; // ce qui reste d'un pétale vu à travers un autre
const OUVERTURE = 5; // secondes pour s'ouvrir
const BORD_GAUCHE = 0.48; // sur un grand écran, où commence la fleur (le titre est à gauche)
const hasard2 = (a, b) => hasardCase((a * 7919 + b * 104729) | 0);
// Le dessin de la fleur (la taille et l'angle de chaque pétale, les étamines) vient d'un tirage fixe : c'est toujours la même fleur, choisie.
// Pour en essayer une autre : fonds.html?graine=12.
const GRAINE = (() => { try { return +new URLSearchParams(location.search).get('graine') || 21; } catch { return 21; } })();
const suite = graine => () => { graine = graine + 0x6D2B79F5 | 0; let t = Math.imul(graine ^ graine >>> 15, 1 | graine); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

export class Fleur extends Forme {
  constructor(W, H, r, echelle, place, hauteur) {
    const serre = W < 50;
    super(Math.max(6, Math.min(H * 0.46, W * (serre ? 0.48 : 0.3)) * (r.tailleForme / 0.7) * echelle));
    this.W = W; this.H = H; this.accent = ROSE; this.bas = 0; this.ampleur = 1.2;
    const R = this.R;
    this.ancreX = serre ? W * 0.5 : Math.max(R * 1.2, W * place); this.ancreY = H * hauteur; // le cœur, au repos
    Object.assign(this, { ox: 0, oy: 0, vx: 0, vent: 0, lacet: 0, penche: 0, age: 0, souffle: Math.random() * TAU });
    // Les pétales, couronne par couronne, chacun un peu différent : la nature ne se répète pas.
    const tirer = this.tirer = suite(GRAINE), hasard = (a) => 1 + (tirer() - 0.5) * a;
    this.petales = COURONNES.flatMap((k, j) => Array.from({ length: k.n }, (_, m) => {
      const phi = m * TAU / k.n + k.decal + 0.5 + (tirer() - 0.5) * 0.5;
      return { t: j / (COURONNES.length - 1), phi, cp: Math.cos(phi), sp: Math.sin(phi), graine: 1 + (j * 5 + m) * 1.618 + tirer(),
        long: k.long * hasard(0.2), large: k.large * hasard(0.24), monte: k.monte + (tirer() - 0.5) * 0.24, courbe: k.courbe * hasard(0.3), creux: k.creux, pied: k.pied };
    })).map((p, n) => ({ ...p, n }));
    this.tisser();
    this.zbuf = new Float32Array(W * H); this.sx = new Float32Array(this.n); this.sz = new Float32Array(this.n);
    this.x = this.ancreX; this.y = this.ancreY; this.placer(1); // la place, fleur ouverte : c'est elle que la scène cadre
    if (!serre) { // sur un grand écran, son bord gauche commence juste après le titre, même tournée et penchée par la brise ; à droite, elle peut sortir un peu de l'écran
      let x0 = 1e9;
      for (const lacet of [-0.21, 0, 0.21]) {
        this.lacet = lacet; this.ox = -0.12 * R; this.placer(1);
        for (let i = 0; i < this.n; i++) if (this.sorte[i] === PETALE && this.force[i] > 0.3) x0 = Math.min(x0, this.tx[i]);
      }
      this.lacet = 0; this.ox = 0; this.ancreX += W * BORD_GAUCHE - x0; this.x = this.ancreX; this.placer(1);
    }
  }

  // Jusqu'où va le pétale à cet endroit de sa largeur : un bord large et arrondi, un peu irrégulier.
  bout(p, v) { return 1 - 0.22 * v * v + 0.04 * Math.sin(v * 9 + p.graine); }

  // Les grains. Pour un pétale : s (du pied à la pointe), v (d'un bord à l'autre), et ce qui ne bouge pas, calculé une fois :
  // sa demi-largeur, le creux et le froissé (vers le dessus du pétale), le bord, les nervures.
  tisser() {
    const R = this.R, g = [], fixe = [];
    this.petales.forEach(p => {
      const n = Math.round(DENSITE * p.long * R * 2 * p.large * R * 0.78);
      const lam = p.large * R * 0.9, A1 = (0.15 + 0.08 * p.t) * lam, veines = Math.PI * p.large * R * 0.9 / 4, anneaux = Math.PI * p.long * R / 5; // une nervure toutes les quatre cases, à la largeur pleine
      for (let i = 0; i < n; i++) {
        const [a, c] = semis(i + p.n * 7919), v = c * 2 - 1, fin = this.bout(p, v), s = 0.02 + a * (fin - 0.02), u = s / fin;
        const w = p.large * R * Math.pow(Math.sin(Math.PI * Math.min(1, 0.06 + 0.72 * Math.pow(s, 0.9))), 0.55); // un pétale en éventail : étroit au pied, large au bout
        const bord = Math.max(lisse((Math.abs(v) - 0.84) / 0.16), lisse((u - 0.9) / 0.1));
        // Le bord se froisse : une vague, et sur elle une vague 3,2 fois plus fine ; plus fort vers le bord et la pointe.
        const x = v * w, e = Math.min(1, v * v * 0.8 + u ** 3), fr = e * (A1 * Math.sin(x / lam * TAU + s * 3 + p.graine) + A1 / 3.2 * Math.sin(x / lam * TAU * 3.2 + s * 7 + p.graine * 2))
          + v * v * v * v * A1 * 0.4 * Math.sin(s * p.long * R / (lam * 0.7) * TAU + p.graine * 3); // et les côtés ondulent aussi, du pied à la pointe
        const quille = -0.04 * R * p.large * Math.exp(-((v / 0.12) ** 2)) * s; // la nervure du milieu, en creux
        const leve = p.creux * w * v * v + fr + quille;
        const ligne = (0.5 + 0.5 * Math.cos(v * veines + p.graine) ** 4) * (0.85 + 0.15 * Math.cos(s * anneaux)); // nervures du pied à la pointe, et quelques lignes en travers
        g.push([s, v, 2.6 * (0.8 + 0.2 * p.t) * (0.88 + 0.24 * Math.random()), p.n, 0.15 + 0.45 * p.t + 0.35 * s, PETALE]); fixe.push(x, leve, bord, ligne, 2 * p.creux * w * v, w);
      }
    });
    // Le disque, au milieu : un petit dôme serré.
    for (let i = 0, n = Math.round(0.3 * R * R); i < n; i++) { g.push([Math.sqrt((i + 0.5) / n), i * OR_ANGLE % TAU, 1.8, 0, 0.02, DISQUE]); fixe.push(0, 0, 0, 1, 0, 0); }
    // La couronne d'étamines : des fils qui montent autour du disque et s'écartent, chacun avec une tête vive.
    const tirer = this.tirer;
    this.etamines = Array.from({ length: Math.round(20 + R * 0.45) }, (_, k) => ({ psi: k * OR_ANGLE % TAU, pied: R * (0.06 + 0.04 * ((k * 0.618) % 1)), monte: 0.9 + tirer() * 0.45, long: R * (0.16 + tirer() * 0.12), graine: tirer() * TAU }));
    this.etamines.forEach((e, k) => {
      for (let l = 0; l < e.long; l += 0.25) { g.push([l / e.long, 0, 3.2, k, 0.05 + 0.1 * l / e.long, ETAMINE]); fixe.push(0, 0, 0, 1, 0, 0); }
      for (let m = 0; m < 3; m++) { g.push([1, m - 1, 4.2, k, 0.16, ETAMINE]); fixe.push(0, 0, 0, 1, 0, 0); }
    });
    this.garnir(g); this.fixe = Float32Array.from(fixe); this.hasard = Float32Array.from({ length: this.n }, () => Math.random());
    this.accents = Uint8Array.from(this.sorte, q => (q === PETALE ? ROSE : OR));
  }

  avancer(dt, eau) {
    this.respirer(dt); this.age += dt; const { R, t } = this;
    // La brise, lente, et l'eau que les poissons remuent en passant.
    const [ex] = eau.vitesse(this.x, this.y); this.vent += (Math.max(-1, Math.min(1, ex * 0.06)) - this.vent) * Math.min(1, dt * 1.5);
    const brise = 0.035 * Math.sin(t * 0.43) + 0.018 * Math.sin(t * 1.07 + 1.3) + 0.08 * this.vent;
    // Comme posée sur un ressort souple : la fleur suit la brise avec retard, et descend un peu quand elle penche.
    this.vx += ((brise * R - this.ox) * 2.6 - this.vx * 1.6) * dt; this.ox += this.vx * dt;
    this.oy = this.ox * this.ox / (R * 1.6) * 0.9; this.penche = this.ox / (R * 1.6) * 0.8;
    this.lacet = 0.16 * Math.sin(t * 0.17) + 0.05 * Math.sin(t * 0.53 + 2);
    this.x = this.ancreX + this.ox; this.y = this.ancreY + this.oy;
    eau.pousser(this.x, this.y - R * 0.3, 0, -R * 0.2, R * 0.5, 0.04); // un peu d'air chaud monte : il emporte les grains dorés
    this.placer();
  }

  // ouvert : de 0 (le bouton, pétales dressés) à 1 (la fleur ouverte) ; elle s'ouvre en naissant.
  placer(ouvert = lisse(this.age / OUVERTURE)) {
    const { R, t, tx, ty, a, b, poids, couleur, sorte, hasard, force, teinte, petales, fixe, W, H, zbuf, sx, sz } = this;
    const bx = this.ancreX + this.ox, by = this.ancreY + this.oy, tg = TANGAGE + 0.03 * Math.sin(t * 0.37), gr = R / this.Rmax; // gr : elle gonfle (fixe est calculé à sa taille pleine)
    const cl = Math.cos(this.lacet), sl = Math.sin(this.lacet), ct = Math.cos(tg), st = Math.sin(tg), cp = Math.cos(this.penche + INCLINAISON), sp = Math.sin(this.penche + INCLINAISON);
    const Q = [0, 0, 0], M = [0, 0, 0];
    const tourner = (X, Y, Z, o) => { // lacet (autour de la tige), tangage (vers nous), penche (dans le plan de l'écran)
      const x1 = X * cl + Z * sl, z1 = -X * sl + Z * cl, y2 = Y * ct - z1 * st;
      o[0] = x1 * cp + y2 * sp; o[1] = -x1 * sp + y2 * cp; o[2] = Y * st + z1 * ct;
    };
    // Ce qui change à chaque image, pétale par pétale : son ouverture (il respire), sa longueur, sa pointe dans la brise.
    const respire = 0.05 * Math.sin(t * TAU / 8 + this.souffle);
    const etat = petales.map(p => {
      const e = 1.48 + (p.monte - 1.48) * ouvert - respire * (0.5 + 0.5 * p.t), c0 = p.courbe * ouvert, c = Math.abs(c0) < 0.05 ? 0.05 : c0;
      return { e, c, se: Math.sin(e), ce: Math.cos(e), L: p.long * R * (0.72 + 0.28 * ouvert), pied: p.pied * R, cp: p.cp, sp: p.sp, flot: 0.04 * Math.sin(t * 1.3 + p.graine) };
    });
    const onde = (t / 6) % 1 * 1.5 - 0.25; // la vague de lumière, du cœur (0) au bord (1)
    zbuf.fill(-1e9);
    for (let i = 0; i < this.n; i++) {
      const q = sorte[i], s = a[i], v = b[i], f6 = i * 6;
      if (q === PETALE) {
        const p = etat[couleur[i]], ang = p.e - p.c * s, ca = Math.cos(ang), sa = Math.sin(ang);
        const rho = p.pied + p.L * (p.se - sa) / p.c, h = p.L * (ca - p.ce) / p.c, lat = fixe[f6] * gr, leve = fixe[f6 + 1] * gr + p.L * p.flot * s * s;
        const r2 = rho - leve * sa, h2 = h + leve * ca;
        tourner(p.cp * r2 - p.sp * lat, h2, p.sp * r2 + p.cp * lat, Q);
        // la normale : le long du pétale × en travers
        const k = fixe[f6 + 4], w = fixe[f6 + 5], Tx = p.cp * ca, Ty = sa, Tz = p.sp * ca, Dx = -p.sp * w - p.cp * sa * k, Dy = ca * k, Dz = p.cp * w - p.sp * sa * k;
        const nx = Ty * Dz - Tz * Dy, ny = Tz * Dx - Tx * Dz, nz = Tx * Dy - Ty * Dx, d = Math.hypot(nx, ny, nz) || 1;
        tourner(nx / d, ny / d, nz / d, M);
        const bord = fixe[f6 + 2], profil = 1 - Math.abs(M[2]), lu = Math.abs(M[0] * LUMIERE[0] + M[1] * LUMIERE[1] + M[2] * LUMIERE[2]);
        // un voile (ses nervures plus vives), un bord qui s'allume, et la lumière du cœur qui déborde sur le pied des pétales
        const lueur = Math.exp(-(((s - 0.12) / 0.12) ** 2));
        // vu de biais, un pétale serre ses grains dans moins de cases : on compense (0.35 + 0.65 |Nz|), pour un voile régulier ; le bord et le profil s'allument quand même
        // la normale M pointe vers le dehors du pétale : M[2] > 0, on voit sa face extérieure, éclairée seulement à travers, plus sombre
        let wgt = poids[i] * (1 - 0.32 * lisse(0.5 + M[2] * 3)) * (0.35 + 0.65 * Math.abs(M[2])) * (0.7 + 0.5 * profil * profil) * (0.6 + 0.5 * lu) * (1 + 3.5 * bord) * fixe[f6 + 3] * (0.15 + 0.85 * lisse((s - 0.04) / 0.22)) * (1 + 0.3 * lueur);
        let c = Math.min(1, 0.78 + 0.22 * Math.max(bord, profil) + 0.2 * lueur);
        const e = Math.exp(-(((s - onde) / 0.12) ** 2)); wgt *= 1 + 0.45 * e; c = Math.min(1, c + 0.2 * e);
        if (hasard2(i, Math.floor(t * 1.3 + hasard[i] * 7)) < 0.03 + 0.12 * bord) wgt = 0; // le bord se défait et scintille
        force[i] = wgt * (0.45 + 0.55 * lisse(0.5 + Q[2] / (1.2 * R))); teinte[i] = c; // le fond s'efface : ce sont les pétales de devant qui portent la fleur
      } else if (q === DISQUE) {
        const rr = s * R * 0.09; tourner(Math.cos(v) * rr, R * 0.05 * (1 - s * s), Math.sin(v) * rr, Q);
        force[i] = poids[i] * (0.85 + 0.15 * Math.sin(t * 2.1 + v * 3)); teinte[i] = 1;
      } else {
        const e = this.etamines[couleur[i]], m = e.monte - 0.25 * (1 - ouvert) + 0.06 * Math.sin(t * 1.6 + e.graine), l = s * e.long * (0.6 + 0.4 * ouvert), ang = m - 0.6 * s, tete = s === 1;
        const rr = e.pied + l * Math.cos(ang), hh = R * 0.03 + l * Math.sin(ang), d = tete ? v * 0.35 : 0;
        tourner(Math.cos(e.psi) * rr - Math.sin(e.psi) * d, hh, Math.sin(e.psi) * rr + Math.cos(e.psi) * d, Q);
        force[i] = poids[i] * (tete ? 0.8 + 0.2 * Math.sin(t * 3 + e.graine) : 1); teinte[i] = 1;
      }
      tx[i] = bx + Q[0]; ty[i] = by - Q[1]; sz[i] = Q[2];
      // Le tampon de profondeur : le plus proche de nous, dans chaque case.
      const cx = tx[i] | 0, cy = ty[i] | 0;
      if (cx >= 0 && cy >= 0 && cx < W && cy < H && force[i] > 0) { const k = cy * W + cx; sx[i] = k; if (Q[2] > zbuf[k]) zbuf[k] = Q[2]; } else sx[i] = -1;
    }
    // Ce qui est derrière un pétale ne se voit qu'à travers lui ; le cœur, lui, brille à travers les pétales.
    const marge = R * 0.035;
    for (let i = 0; i < this.n; i++) { const k = sx[i]; if (k >= 0 && sz[i] < zbuf[k] - marge) force[i] *= sorte[i] === PETALE ? DERRIERE : 0.6; }
  }

  // Des grains dorés s'échappent des étamines et montent dans l'air chaud.
  semer(goutte, quantite) {
    const { n, sorte, a, tx, ty } = this;
    for (let m = quantite * 0.1; m > 0; m--) if (Math.random() < m) for (let essai = 0; essai < 30; essai++) {
      const i = Math.random() * n | 0; if (sorte[i] !== ETAMINE || a[i] < 1) continue;
      goutte(tx[i] + Math.random() - 0.5, ty[i] + Math.random() - 0.5, 0.5 + Math.random() * 0.4, 0.5 + Math.random() * 1.1, 1, OR); break;
    }
  }
}
