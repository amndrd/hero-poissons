import { chargerReglages, monterPanneau } from './reglages.js';
import { Fluide } from './fluide.js';
import { Poisson } from './poissons.js';
import { Rendu } from './rendu.js';
import { Reperes } from './reperes.js';

const canvas = document.getElementById('eau');
const r = chargerReglages();
const rendu = new Rendu(canvas), reperes = new Reperes(document.getElementById('reperes'));
const calme = matchMedia('(prefers-reduced-motion: reduce)');

let W, H, eau, matiere, avant, etincelle, flou, tampon, trace;
let poissons = [], gouttes = [];

function installer() {
  let casePx;
  ({ W, H, casePx } = rendu.ajuster(r.carre));
  reperes.ajuster(casePx);
  eau = new Fluide(W, H);
  [matiere, avant, etincelle, flou, tampon, trace] = Array.from({ length: 6 }, () => new Float32Array(W * H));
  gouttes = [];
  for (const p of poissons) p.ramener(W, H);
  peupler();
}
function peupler() {
  const n = Math.max(r.poissons > 2 ? 3 : 1, Math.round(r.poissons * W * H / 6600));
  while (poissons.length < n) poissons.push(new Poisson(W, H));
  poissons.length = n;
}

// Une goutte de couleur laissée derrière un poisson. L'eau l'emporte et elle pâlit.
function goutte(x, y, force, vie) {
  if (gouttes.length < 5000) gouttes.push({ x, y, force, vie, age: 0 });
}

function avancer(dt) {
  for (const p of poissons) {
    const pas = p.avancer(dt, W, H, poissons);
    eau.pousser(p.x, p.y, p.vx * 0.5, p.vy * 0.5, 2.6, 0.35 * r.courant);
    let qx = p.x, qy = p.y;
    p.corps(r, (x, y) => { qx = x; qy = y; });
    for (let n = pas * 1.7 * r.trainee; n > 0; n--) if (Math.random() < n) {
      const e = 0.75 * p.gabarit * r.taille;
      const vie = (0.05 - 0.085 * Math.log(1 - Math.random() * 0.97)) * r.trainee;
      goutte(qx + (Math.random() - 0.5) * 2 * e, qy + (Math.random() - 0.5) * 2 * e, 0.45 + Math.random() * 0.45, vie);
    }
  }
  eau.avancer(dt);
  let garde = 0;
  for (const g of gouttes) {
    g.age += dt; if (g.age >= g.vie) continue;
    const [vx, vy] = eau.vitesse(g.x, g.y);
    g.x += vx * dt; g.y += vy * dt; gouttes[garde++] = g;
  }
  gouttes.length = garde;
}

function peindre(dt, temps) {
  [matiere, avant] = [avant, matiere]; matiere.fill(0);
  for (let k = 0; k < etincelle.length; k++) etincelle[k] = Math.max(0, etincelle[k] - dt * 22);
  for (const g of gouttes) {
    const i = g.x | 0, j = g.y | 0; if (g.x < 0 || g.y < 0 || i >= W || j >= H) continue;
    const k = j * W + i, v = g.force * Math.pow(1 - g.age / g.vie, 0.8); if (v > matiere[k]) matiere[k] = v;
  }
  for (const p of poissons) {
    p.corps(r, (x, y, l, t) => {
      const R = l + 0.8;
      for (let j = Math.max(0, Math.floor(y - R)); j <= Math.min(H - 1, Math.floor(y + R)); j++)
        for (let i = Math.max(0, Math.floor(x - R)); i <= Math.min(W - 1, Math.floor(x + R)); i++) {
          const d = Math.hypot(i + 0.5 - x, j + 0.5 - y), a = Math.min(1, Math.max(0, (l + 0.55 - d) / 0.6));
          const v = a * (1 - 0.3 * t * t), k = j * W + i; if (v > matiere[k]) matiere[k] = v;
        }
    });
    const i = Math.floor(p.x), j = Math.floor(p.y);
    if (p.eclat && i >= 0 && j >= 0 && i < W && j < H && avant[j * W + i] < 0.3) { etincelle[j * W + i] = p.eclat; p.eclat = 0; }
  }
  // La trace : les cases traversées gardent leur chiffre un moment, plus ou moins longtemps selon la case.
  for (let k = 0; k < trace.length; k++) {
    const duree = (0.18 + ((k * 2654435761 >>> 0) / 4294967296) ** 2 * 0.75) * r.memoire;
    trace[k] = Math.max(matiere[k] > 0.6 ? 1 : 0, trace[k] - dt / duree);
  }
  flouter();
  rendu.dessiner({ matiere, etincelle, flou, trace }, r, temps);
  if (r.reperes) reperes.dessiner(poissons, r, dt);
}

// Le halo : la matière sombre, floutée sur deux cases.
function flouter() {
  for (let k = 0; k < flou.length; k++) flou[k] = Math.max(0, matiere[k] - 0.5) * 2;
  for (let n = 0; n < 2; n++) {
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const k = j * W + i; tampon[k] = (flou[k] * 2 + flou[i ? k - 1 : k] + flou[i < W - 1 ? k + 1 : k]) / 4;
    }
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const k = j * W + i; flou[k] = (tampon[k] * 2 + tampon[j ? k - W : k] + tampon[j < H - 1 ? k + W : k]) / 4;
    }
  }
}

let dernier = 0;
function image(t) {
  const reel = Math.min(0.05, (t - dernier) / 1000 || 0.016); dernier = t;
  const dt = reel * r.vitesse * (calme.matches ? 0.12 : 1);
  const n = Math.max(1, Math.ceil(dt / 0.009));
  for (let k = 0; k < n; k++) avancer(dt / n);
  peindre(dt, t / 1000);
  requestAnimationFrame(image);
}

new ResizeObserver(installer).observe(canvas);
installer();
monterPanneau(r, cle => {
  if (cle === 'carre') installer();
  else if (cle === 'poissons') peupler();
  else if (cle === 'reperes') reperes.effacer();
});
requestAnimationFrame(image);
