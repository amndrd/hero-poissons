import { ACCENTS, chargerReglages, monterPanneau } from './reglages.js';
import { Fluide } from './fluide.js';
import { Poisson } from './poissons.js';
import { Rendu } from './rendu.js';
import { Reperes } from './reperes.js';
import { Scene, etroit } from './scene.js';
import { Depot } from './matiere.js';

const canvas = document.getElementById('eau');
const r = chargerReglages();
const rendu = new Rendu(canvas), reperes = new Reperes(document.getElementById('reperes'));
const calme = matchMedia('(prefers-reduced-motion: reduce)');

let W, H, eau, matiere, avant, etincelle, flou, tampon, trace, part, corps, lueur, dessus, accent, depot;
let teinteLueur = ACCENTS[0].lueur; // la couleur du halo des formes, qui glisse de l'une à l'autre
const poissons = []; let gouttes = [];
const scene = new Scene(r, poissons);

function installer() {
  let casePx;
  ({ W, H, casePx } = rendu.ajuster(r.carre));
  reperes.ajuster(casePx);
  eau = new Fluide(W, H);
  [matiere, avant, etincelle, flou, tampon, trace, part, corps, lueur, dessus, accent] = Array.from({ length: 11 }, () => new Float32Array(W * H));
  depot = new Depot(W, H);
  gouttes = [];
  for (const p of poissons) p.ramener(W, H);
  peupler();
  scene.installer(W, H);
}
function peupler() {
  const n = Math.max(etroit(W) ? Math.min(4, r.poissons) : r.poissons, Math.round(r.poissons * W * H / 6600));
  const trop = () => poissons.filter(p => !p.visiteur).length - n; // les visiteurs ne comptent pas
  while (trop() < 0) poissons.push(new Poisson(W, H));
  // On retire d'abord les poissons libres, pour ne pas casser une forme en cours.
  for (let k = poissons.length - 1; k >= 0 && trop() > 0; k--) if (!poissons[k].pris && !poissons[k].visiteur) poissons.splice(k, 1);
}

// Une goutte de couleur laissée derrière un poisson. L'eau l'emporte et elle pâlit.
function goutte(x, y, force, vie) {
  if (gouttes.length < 5000) gouttes.push({ x, y, force, vie, age: 0 });
}

function avancer(dt) {
  scene.avancer(dt, eau);
  const { zones } = scene;
  for (const p of poissons) {
    if (p.cache) continue;
    const pas = p.avancer(dt, W, H, poissons, zones);
    if (p.cache) continue;
    eau.pousser(p.x, p.y, p.vx * 0.5, p.vy * 0.5, 2.6, 0.35 * r.courant);
    let qx = p.x, qy = p.y;
    p.corps(r, (x, y) => { qx = x; qy = y; });
    for (let n = pas * 1.7 * r.trainee * p.masse; n > 0; n--) if (Math.random() < n) {
      const e = 0.75 * p.gabarit * r.taille;
      const vie = (0.05 - 0.085 * Math.log(1 - Math.random() * 0.97)) * r.trainee;
      goutte(qx + (Math.random() - 0.5) * 2 * e, qy + (Math.random() - 0.5) * 2 * e, 0.45 + Math.random() * 0.45, vie);
    }
  }
  for (const acte of scene.actes) if (acte.forme.semer && (acte.phase === 'vie' || acte.phase === 'efface')) acte.forme.semer(goutte, (1 - acte.matiere.efface) * r.trainee);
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
  corps.fill(0); dessus.fill(0);
  for (const p of poissons) {
    if (p.cache || p.masse < 0.04) continue;
    const plein = Math.min(1, p.masse * 2.5);
    p.corps(r, (x, y, l, t) => {
      const R = l + 0.8;
      for (let j = Math.max(0, Math.floor(y - R)); j <= Math.min(H - 1, Math.floor(y + R)); j++)
        for (let i = Math.max(0, Math.floor(x - R)); i <= Math.min(W - 1, Math.floor(x + R)); i++) {
          const d = Math.hypot(i + 0.5 - x, j + 0.5 - y), a = Math.min(1, Math.max(0, (l + 0.55 - d) / 0.6));
          const k = j * W + i, v = a * plein * (1 - 0.3 * t * t);
          if (v > matiere[k]) matiere[k] = v;
          if (v > dessus[k]) dessus[k] = v;
        }
    });
    const i = Math.floor(p.x), j = Math.floor(p.y);
    if (p.eclat && i >= 0 && j >= 0 && i < W && j < H && avant[j * W + i] < 0.3) { etincelle[j * W + i] = p.eclat; p.eclat = 0; }
  }
  // La forme, par-dessus les poissons ; sa couleur s'efface avec la trace.
  for (let k = 0; k < part.length; k++) { part[k] = trace[k] > 0 ? part[k] * 0.97 : 0; lueur[k] *= 0.9; }
  const deposer = (k, v, c, a) => {
    if (c > 0.05) accent[k] = a;
    if (dessus[k] > 0.45) part[k] = 0; // un poisson passe devant : il garde sa couleur
    else if (v > matiere[k]) { corps[k] = 1; matiere[k] = v; part[k] = c; } else part[k] = Math.max(part[k], c * v);
    lueur[k] += v * c * 0.35;
  };
  for (const acte of scene.visibles) acte.matiere.peindre(depot, deposer);
  if (scene.mue) { depot.vider(); scene.mue.deposer(depot); depot.lire(deposer); }
  if (scene.actes.length) { const { lueur: voulue } = ACCENTS[scene.actes[0].forme.accent]; teinteLueur = teinteLueur.map((v, k) => v + (voulue[k] - v) * Math.min(1, dt * 1.4)); }
  for (const { annonce, forme: f } of scene.visibles) if (annonce > 0) {
    const R = f.Rmax * 1.5, x = f.x, y = f.y + f.Rmax * f.bas * 0.45;
    for (let j = Math.max(0, y - 2 * R | 0); j < Math.min(H, y + 2 * R); j++) for (let i = Math.max(0, x - 2 * R | 0); i < Math.min(W, x + 2 * R); i++)
      lueur[j * W + i] += annonce * 0.045 * Math.exp(-((i - x) ** 2 + (j - y) ** 2) / (R * R));
  }
  etaler(lueur, 3);
  // La trace : les cases traversées gardent leur chiffre un moment, plus ou moins longtemps selon la case.
  for (let k = 0; k < trace.length; k++) {
    const duree = (0.18 + ((k * 2654435761 >>> 0) / 4294967296) ** 2 * 0.75) * r.memoire;
    trace[k] = Math.max(matiere[k] > 0.6 ? 1 : 0, trace[k] - dt / duree);
  }
  flouter();
  rendu.dessiner({ matiere, etincelle, flou, trace, part, corps, lueur, accent }, r, temps, teinteLueur);
  if (r.reperes) reperes.dessiner(scene.actes.length ? [] : poissons.filter(p => !p.cache), scene.reperes(), r, dt);
}

// Le halo : la matière sombre, floutée sur deux cases.
function flouter() {
  for (let k = 0; k < flou.length; k++) flou[k] = Math.max(0, matiere[k] - 0.5) * 2;
  etaler(flou, 2);
}
function etaler(flou, fois) {
  for (let n = 0; n < fois; n++) {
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
  else if (cle === 'suite') scene.passer();
  else if (cle === 'apparition' || cle === 'scene') scene.rejouer();
  else if (cle === 'tailleForme' || cle === 'place') scene.installer(W, H);
  else if (cle === 'nombre') { const enCours = scene.actes.length; scene.arreter(); peupler(); if (enCours) scene.lancer(); }
});
requestAnimationFrame(image);
