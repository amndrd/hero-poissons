// Autour des méduses (fonds.html) : quelques pixels sur le fond noir, pour qu'il ne fasse pas vide, sans en faire un mur.
// Chaque ambiance pose des carrés de matière, des gouttes qui ne vivent qu'une image, comme ceux de la souris :
// l'eau les emporte, la souris et les méduses les remuent. Ils restent sombres (sous 0,5 de matière) pour rester derrière les méduses ;
// seuls quelques éclats montent plus haut. Derrière le titre et sous la barre, ils s'effacent (poids).
import { ACCENTS } from './reglages.js';
import { etroit } from './scene.js';

export const AMBIANCES = [
  ['aucune', 'Rien : le noir seul'],
  ['neige', 'Neige marine : des grains qui descendent'],
  ['plancton', 'Plancton : des points qui s’allument au passage'],
  ['bulles', 'Bulles qui remontent'],
  ['courants', 'Courants : des filets qui dérivent'],
  ['grille', 'Grille de points traversée de lumière'],
  ['rayons', 'Rayons de lumière depuis la surface'],
  ['lucioles', 'Lucioles qui flottent'],
  ['pluie', 'Pluie de code, très clairsemée'],
];
export const TEINTES = [['bleuvert', 'Bleu-vert'], ['vert', 'Le vert des méduses'], ['bleu', 'Le bleu des poissons'], ['melange', 'Bleu, bleu-vert et vert mêlés'], ['blanc', 'Blanc'], ['or', 'Or']];
export const ZONES = [['partout', 'Partout, moins derrière le titre'], ['meduses', 'Surtout autour des méduses']];
const ENCRE = ACCENTS.length, LUMIERE = ACCENTS.length + 1;
const MELANGE = [[0, 0], [0.5, 0], [1, 0]];
const lisse = x => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const cloche = (x, l) => Math.exp(-(x * x) / (l * l));

export class Ambiance {
  constructor() { this.cle = null; this.t = 0; this.liste = []; this.attente = 0; }
  installer(W, H) { this.W = W; this.H = H; this.cle = null; }

  // Le poids d'un endroit, de 0 à 1 : moins derrière le titre et sous la barre ; avec « autour des méduses », surtout près d'elles.
  poids(x, y) {
    const { W, H } = this, tel = etroit(W);
    let p = 1;
    const titre = tel ? lisse((y - H * 0.58) / (H * 0.05)) * lisse((H * 0.9 - y) / (H * 0.05))
      : lisse((W * 0.54 - x) / (W * 0.06)) * lisse((y - H * 0.3) / (H * 0.06)) * lisse((H * 0.7 - y) / (H * 0.06));
    p *= 1 - 0.8 * titre;
    p *= 1 - 0.6 * lisse((7 - y) / 3); // la barre de navigation
    if (this.zone === 'meduses') {
      let m = 0; for (const z of this.zones) m = Math.max(m, cloche(Math.hypot(x - z.x, y - z.y), z.rayon * 1.5));
      p *= 0.12 + 0.88 * m;
    }
    return p;
  }
  // Un endroit tiré au hasard, plus souvent là où le poids est fort.
  tirer() { for (let k = 0; k < 24; k++) { const x = Math.random() * this.W, y = Math.random() * this.H; if (Math.random() < this.poids(x, y)) return [x, y]; } return [Math.random() * this.W, Math.random() * this.H]; }
  couleur(k) {
    switch (this.teinte) {
      case 'vert': return [1, 0];
      case 'bleu': return [0, 0];
      case 'blanc': return [1, ENCRE];
      case 'or': return [1, LUMIERE];
      case 'melange': return MELANGE[k % 3];
      default: return [0.5, 0];
    }
  }

  // Une image. r : les réglages du fond ; souris : [x, y] en cases ou null ; scene : pour savoir où sont les méduses.
  peindre(dt, r, eau, goutte, scene, souris, calme) {
    const { W, H } = this; if (!W) return;
    if (this.cle !== r.ambiance || this.densite !== r.densite) { this.cle = r.ambiance; this.densite = r.densite; this.liste = []; this.attente = 0; this.semer = true; }
    this.teinte = r.teinteAmbiance; this.zone = r.zone;
    const zones = scene.zones;
    this.zones = zones.length ? zones : [{ x: W * (etroit(W) ? 0.5 : 0.75), y: H * (etroit(W) ? 0.4 : 0.5), rayon: Math.min(W, H) * 0.25 }];
    const m = calme ? 0 : 1, vit = dt * m, d = r.densite, e = r.eclatPixels ?? 1, surface = W * H;
    this.t += vit;
    const t = this.t;
    const carre = (x, y, v, col) => { v *= e; if (v > 0.03 && x >= 0 && y >= 0 && x < W && y < H) goutte(x, y, Math.min(0.92, v), 0.02, col[0], col[1], true); };
    const emporter = (p, f) => { const [vx, vy] = eau.vitesse(p.x, p.y); p.x += vx * vit * f; p.y += vy * vit * f; };
    const boucler = p => { if (p.x < -2) p.x += W + 4; else if (p.x > W + 2) p.x -= W + 4; if (p.y < -2) p.y += H + 4; else if (p.y > H + 2) p.y -= H + 4; };
    const L = this.liste, premier = this.semer; this.semer = false;

    switch (r.ambiance) {
      case 'neige': { // des grains de trois profondeurs : les plus proches, plus gros de lumière, descendent plus vite
        const n = Math.round(surface / 85 * d);
        while (L.length < n) L.push({ x: Math.random() * W, y: Math.random() * H, z: Math.random() ** 1.6, ph: Math.random() * 6.3, k: L.length });
        L.length = n;
        for (const p of L) {
          p.y += (0.35 + 1.5 * p.z) * vit; p.x += Math.sin(t * 0.45 + p.ph) * 0.35 * vit; emporter(p, 0.4 + 0.6 * p.z);
          if (p.y > H + 1) { p.y = -1; p.x = Math.random() * W; } boucler(p);
          carre(p.x, p.y, (0.2 + 0.34 * p.z) * (0.85 + 0.15 * Math.sin(t * 1.3 + p.ph)) * this.poids(p.x, p.y), this.couleur(p.k));
        }
        break;
      }
      case 'plancton': { // des points presque éteints ; ils s'allument un instant, seuls ou en petites grappes, et bien plus souvent quand la souris ou une méduse passe
        const n = Math.round(surface / 60 * d);
        while (L.length < n) { const [x, y] = this.tirer(); L.push({ x, y, base: 0.06 + Math.random() * 0.08, eclat: 0, k: L.length }); }
        L.length = n;
        for (const p of L) {
          emporter(p, 0.25); boucler(p);
          let chance = vit / 14;
          if (souris && Math.hypot(p.x - souris[0], p.y - souris[1]) < 5) chance += vit * 3;
          for (const z of this.zones) if (Math.hypot(p.x - z.x, p.y - z.y) < z.rayon * 1.05) chance += vit / 2.5;
          if (p.eclat < 0.05 && Math.random() < chance) p.eclat = 1;
          p.eclat *= Math.exp(-vit * 2.4);
          const w = this.poids(p.x, p.y), v = p.base * w + 0.58 * p.eclat * (0.4 + 0.6 * w), col = this.couleur(p.k);
          carre(p.x, p.y, v, col);
          if (p.eclat > 0.3) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) carre(p.x + a, p.y + b, 0.3 * p.eclat * w, col);
        }
        break;
      }
      case 'bulles': { // de petites bulles d'un carré, et quelques grosses en anneau, montent en ondulant et pâlissent vers la surface
        this.attente -= vit;
        if (this.attente <= 0 && L.length < 60 * d) {
          this.attente = (0.2 + Math.random() * 0.45) / d;
          const [x] = this.tirer(), groupe = 1 + (Math.random() * 3 | 0);
          for (let g = 0; g < groupe; g++) L.push({ x: x + (Math.random() - 0.5) * 2, y: H + 1 + g * (1.5 + Math.random() * 2), v: 4 + Math.random() * 3, ph: Math.random() * 6.3, grosse: Math.random() < 0.25, k: L.length });
        }
        if (premier) for (let k = 0; k < 18 * d; k++) { const [x, y] = this.tirer(); L.push({ x, y, v: 4 + Math.random() * 3, ph: Math.random() * 6.3, grosse: Math.random() < 0.25, k }); }
        for (const p of L) {
          p.y -= p.v * vit; p.x += Math.sin(t * 4 + p.ph) * 0.9 * vit; emporter(p, 0.6);
          const haut = lisse(p.y / (H * 0.25)), w = this.poids(p.x, p.y) * haut, col = this.couleur(p.k);
          if (p.grosse) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) carre(p.x + a, p.y + b, 0.42 * w, col);
          else carre(p.x, p.y, 0.5 * w, col);
        }
        this.liste = L.filter(p => p.y > -2);
        break;
      }
      case 'courants': { // des filets de quelques carrés, portés par de larges courants qui ondulent
        const n = Math.round(surface / 230 * d);
        while (L.length < n) { const [x, y] = this.tirer(); L.push({ x, y, trace: [], age: premier ? Math.random() * 6 : 0, vie: 5 + Math.random() * 5, k: L.length }); }
        L.length = n;
        for (const p of L) {
          p.age += vit;
          if (p.age > p.vie || p.x > W + 3) { const [x, y] = this.tirer(); Object.assign(p, { x, y, trace: [], age: 0, vie: 5 + Math.random() * 5 }); }
          const a = Math.sin(p.y * 0.09 + t * 0.12) * 0.5 + Math.sin(p.x * 0.045 - t * 0.08) * 0.35;
          p.x += Math.cos(a) * 2.4 * vit; p.y += Math.sin(a) * 2.4 * vit; emporter(p, 0.7);
          const c = [Math.floor(p.x), Math.floor(p.y)], der = p.trace[0];
          if (!der || der[0] !== c[0] || der[1] !== c[1]) { p.trace.unshift(c); p.trace.length = Math.min(p.trace.length, 6); }
          const vie = lisse(p.age / 0.8) * lisse((p.vie - p.age) / 0.8), col = this.couleur(p.k);
          p.trace.forEach(([i, j], q) => carre(i + 0.5, j + 0.5, (0.38 - q * 0.055) * vie * this.poids(i, j), col));
        }
        break;
      }
      case 'grille': { // un point toutes les six cases ; une onde de lumière part des méduses, et la souris éclaire les points autour d'elle
        const pas = etroit(W) ? 5 : 6, z = this.zones[0], R = (t * 9) % (Math.hypot(W, H) + 30);
        for (let j = 3; j < H; j += pas) for (let i = 3; i < W; i += pas) {
          const x = i + 0.5, y = j + 0.5, w = this.poids(x, y);
          let v = 0.09 * (0.8 + 0.2 * Math.sin(t * 0.9 + i * 0.7 + j * 1.3));
          v += 0.34 * cloche(Math.hypot(x - z.x, y - z.y) - R, 4);
          if (souris) v += 0.38 * cloche(Math.hypot(x - souris[0], y - souris[1]), 7);
          carre(x, y, v * w, this.couleur(i + j));
        }
        break;
      }
      case 'rayons': { // de la poussière qui flotte ; on ne la voit que dans des rayons de lumière obliques, qui descendent de la surface et bougent lentement
        const n = Math.round(surface / 18 * d);
        while (L.length < n) L.push({ x: Math.random() * W, y: Math.random() * H, ph: Math.random() * 6.3, k: L.length });
        L.length = n;
        const rayons = [0.38, 0.6, 0.78, 0.95, 1.12].map((b, k) => ({ x: W * b + Math.sin(t * 0.07 + k * 1.9) * W * 0.04, l: 2.5 + 1.5 * Math.sin(t * 0.11 + k), f: 0.7 + 0.3 * Math.sin(t * 0.13 + k * 2.3) }));
        for (const p of L) {
          p.y += 0.25 * vit; p.x += Math.sin(t * 0.3 + p.ph) * 0.25 * vit; emporter(p, 0.5); boucler(p);
          let s = 0; for (const q of rayons) s += q.f * cloche(p.x - (q.x - p.y * 0.42), q.l + p.y * 0.05);
          const v = 0.72 * Math.min(1, s) * (1 - p.y / H) ** 0.9 * (0.75 + 0.25 * Math.sin(t * 2 + p.ph));
          carre(p.x, p.y, v * this.poids(p.x, p.y), this.couleur(p.k));
        }
        break;
      }
      case 'lucioles': { // quelques lumières qui flottent sans but, battent doucement et rayonnent d'un carré
        const n = Math.max(4, Math.round((etroit(W) ? 7 : 16) * d));
        while (L.length < n) { const [x, y] = this.tirer(); L.push({ x, y, vx: 0, vy: 0, but: this.tirer(), ph: Math.random() * 6.3, k: L.length }); }
        L.length = n;
        for (const p of L) {
          if (Math.hypot(p.but[0] - p.x, p.but[1] - p.y) < 3) p.but = this.tirer();
          const a = Math.atan2(p.but[1] - p.y, p.but[0] - p.x) + Math.sin(t * 0.7 + p.ph) * 0.9;
          p.vx += (Math.cos(a) * 2.6 - p.vx) * Math.min(1, vit * 0.8); p.vy += (Math.sin(a) * 2.6 - p.vy) * Math.min(1, vit * 0.8);
          p.x += p.vx * vit; p.y += p.vy * vit; emporter(p, 0.5);
          const b = 0.5 + 0.5 * Math.sin(t * 1.6 + p.ph), v = (0.22 + 0.42 * b * b) * (0.5 + 0.5 * this.poids(p.x, p.y)), col = this.couleur(p.k);
          carre(p.x, p.y, v, col);
          for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) carre(p.x + i, p.y + j, v * 0.32, col);
        }
        break;
      }
      case 'pluie': { // des gouttes de code, rares, qui tombent lentement dans leur colonne en laissant une courte traînée
        const n = Math.round(W / 7 * d);
        while (L.length < n) L.push({ i: Math.floor(Math.random() * W), y: premier ? Math.random() * H : -Math.random() * H, v: 2.5 + Math.random() * 4, long: 3 + (Math.random() * 4 | 0), k: L.length });
        L.length = n;
        for (const p of L) {
          p.y += p.v * vit;
          if (p.y - p.long > H) Object.assign(p, { i: Math.floor(Math.random() * W), y: -1 - Math.random() * 10, v: 2.5 + Math.random() * 4 });
          const j0 = Math.floor(p.y), col = this.couleur(p.k);
          for (let q = 0; q < p.long; q++) carre(p.i + 0.5, j0 - q + 0.5, (q ? 0.26 * (1 - q / p.long) : 0.42) * this.poids(p.i, j0 - q), col);
        }
        break;
      }
    }
  }
}
