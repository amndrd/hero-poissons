import { CLAIR, SOMBRE, chargerReglages, monterPanneau } from './reglages.js';
import { Fluide } from './fluide.js';
import { Poisson } from './poissons.js';
import { Rendu } from './rendu.js';
import { Reperes } from './reperes.js';
import { Scene, etroit } from './scene.js';
import { Depot } from './matiere.js';
import { Lettres } from './lettres.js';
import { Decor } from './decor.js';
import { TitreTexte } from './titre-texte.js';
import { Navbar } from './navbar.js';
import { Ambiance } from './ambiance.js';
import { Lumiere } from './lumiere.js';
import { Entree } from './entree.js';
import { TELEPHONE, FINI } from './panneau.js';

const canvas = document.getElementById('eau');
const r = chargerReglages();
// La page choisit son thème : <html class="sombre"> (sombre.html) ou clair par défaut.
const theme = document.documentElement.classList.contains('sombre') ? SOMBRE : CLAIR;
const rendu = new Rendu(canvas, theme), reperes = new Reperes(document.getElementById('reperes'), theme.reperes);
const calme = matchMedia('(prefers-reduced-motion: reduce)');
// Le titre en pixels, seulement sur la page qui le demande (titre-pixels.html).
const lettres = document.getElementById('titre-pixels') ? new Lettres(theme, document.getElementById('titre-pixels')) : null;

let W, H, casePx, eau, matiere, avant, etincelle, flou, tampon, trace, part, corps, lueur, lueur2, dessus, accent, teinteGoutte, accentGoutte, depot;
let teinteLueur = theme.accents[0].lueur; // la couleur du halo des formes, qui glisse de l'une à l'autre
let teinteLueur2 = teinteLueur, lueur2Active = 0; // le halo du design qui s'efface pendant que le suivant naît : il garde sa couleur
const poissons = []; let gouttes = [];
const scene = new Scene(r, poissons);
if (lettres) window.heroScene = scene; // pour les essais
// fonds.html : un fond plein écran en pixels (decor.js) et le titre en vrai texte blanc (titre-texte.js).
// hero.html (FINI) : la même hero, terminée, sans ses panneaux de réglages : chaque partie se monte sans son formulaire.
const $ = id => document.getElementById(id);
const decor = $('fond-reglages') || FINI ? new Decor(rendu, $('fond-reglages'), $('fond-ouvrir'), () => { accorder(); if (decor.vivant) scene.rejouer(); else { scene.arreter(); gouttes = []; } }) : null;
const titreTexte = $('titre-texte') ? new TitreTexte($('titre-texte'), $('titre-lecteur'), rendu, $('texte-reglages'), $('texte-ouvrir')) : null;
if (decor) window.heroScene = scene;
// fonds.html : la barre de navigation, ses symboles en carrés.
const nav = $('nav-reglages') || FINI ? window.heroNav = new Navbar(document.querySelector('.barre'), $('nav-reglages'), $('nav-ouvrir')) : null;
// fonds.html : « Dessus » choisit les méduses seules (sans aucun poisson : elles arrivent tout de suite et restent), les méduses après les poissons, ou la fleur.
// Seules, elles naissent au moment que dit l'entrée (entree.js), de la façon qu'elle choisit.
const sceneDeBase = r.scene, poissonsDeBase = r.poissons, nageDeBase = r.dureePoissons, apparitionDeBase = r.apparition;
const accorder = () => {
  if (!decor) return;
  const seules = decor.r.scene === 'meduses';
  r.scene = decor.r.scene === 'fleur' ? 'fleur' : sceneDeBase; r.poissons = seules ? 0 : poissonsDeBase;
  r.dureePoissons = seules ? (entree ? 0 : 0.4) : nageDeBase; r.apparition = seules && entree ? entree.r.naissance : apparitionDeBase;
  r.premiere = seules && entree ? entree.premiere : undefined; r.ecartFormes = seules && entree ? entree.ecartMeduses : undefined;
  if (W) peupler();
};
// La lumière de l'eau : des rayons depuis la surface et une neige marine, derrière les méduses (lumiere.js, bouton « Lumière »).
const lumiere = $('lumiere-reglages') || FINI ? new Lumiere($('lumiere-reglages'), $('lumiere-ouvrir'), titreTexte) : null;
// L'entrée de toute la hero : du noir, la lumière descend et révèle la neige, les méduses, le titre et la barre (entree.js, bouton « Entrée »).
const entree = $('entree-reglages') || FINI ? new Entree($('entree-reglages'), $('entree-ouvrir'), {
  lumiere, titre: titreTexte, nav,
  relancer: () => { accorder(); if (vivant()) scene.arreter(); gouttes = []; },
  toutDeSuite: () => { if (!vivant()) return; scene.arreter(); scene.lancer(); for (const a of scene.actes) { a.vers('vie'); a.matiere.remplir(); } },
}) : null;
// Autour des méduses : les premiers essais, quelques pixels de matière sur le noir (ambiance.js).
const ambiance = decor ? new Ambiance() : null;
accorder();
const vivant = () => !decor || decor.vivant; // sur fonds.html, les poissons et les méduses peuvent laisser la place à une fenêtre, ou au fond seul

function installer() {
  ({ W, H, casePx } = rendu.ajuster(r.carre));
  reperes.ajuster(casePx);
  eau = new Fluide(W, H);
  [matiere, avant, etincelle, flou, tampon, trace, part, corps, lueur, lueur2, dessus, accent, teinteGoutte, accentGoutte] = Array.from({ length: 14 }, () => new Float32Array(W * H));
  depot = new Depot(W, H);
  gouttes = [];
  for (const p of poissons) p.ramener(W, H);
  peupler();
  scene.installer(W, H);
  lettres?.installer(W, H);
  decor?.installer(W, H, casePx); titreTexte?.installer(W, H, casePx); ambiance?.installer(W, H);
}
function peupler() {
  const n = Math.max(etroit(W) ? Math.min(4, r.poissons) : r.poissons, Math.round(r.poissons * W * H / 6600));
  const trop = () => poissons.filter(p => !p.visiteur).length - n; // les visiteurs ne comptent pas
  while (trop() < 0) poissons.push(new Poisson(W, H));
  // On retire d'abord les poissons libres, pour ne pas casser une forme en cours.
  for (let k = poissons.length - 1; k >= 0 && trop() > 0; k--) if (!poissons[k].pris && !poissons[k].visiteur) poissons.splice(k, 1);
}

// Une goutte de couleur laissée derrière un poisson. L'eau l'emporte et elle pâlit.
// teinte, accent : la couleur de la forme qui l'a laissée (0 : le bleu des poissons).
// plat : elle garde sa force jusqu'au bout (un carré que la souris allume le temps d'une image, decor.js).
function goutte(x, y, force, vie, teinte = 0, acc = 0, plat = false) {
  if (gouttes.length < 5000) gouttes.push({ x, y, force, vie, age: 0, teinte, acc, plat });
}

function avancer(dt) {
  if (vivant()) vivre(dt);
  eau.avancer(dt);
  let garde = 0;
  for (const g of gouttes) {
    g.age += dt; if (g.age >= g.vie) continue;
    const [vx, vy] = eau.vitesse(g.x, g.y);
    g.x += vx * dt; g.y += vy * dt; gouttes[garde++] = g;
  }
  gouttes.length = garde;
}
function vivre(dt) {
  const obstacles = scene.obstacles = lettres?.obstacles() || []; scene.couloirs = lettres?.couloirs() || []; // le titre en pixels : les poissons le contournent
  // La première fois que le titre est là, les poissons posés dessus au hasard glissent au-dessus ou au-dessous (la page vient de s'ouvrir).
  if (obstacles.length && !avancer.place) {
    avancer.place = true;
    for (const p of poissons) for (const o of obstacles) if (p.x > o.x0 && p.x < o.x1 && p.y > o.y0 && p.y < o.y1) p.glisser(0, (p.y - o.y0 < o.y1 - p.y ? o.y0 - 4 : o.y1 + 4) - p.y);
  }
  scene.avancer(dt, eau);
  const { zones } = scene;
  for (const p of poissons) {
    if (p.cache) continue;
    const pas = p.avancer(dt, W, H, poissons, zones, obstacles);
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
  for (const acte of scene.presents) if (acte.forme.semer && (acte.phase === 'vie' || acte.phase === 'efface')) acte.forme.semer(goutte, (1 - acte.matiere.efface) * r.trainee);
}

function peindre(dt, temps) {
  [matiere, avant] = [avant, matiere]; matiere.fill(0);
  for (let k = 0; k < etincelle.length; k++) etincelle[k] = Math.max(0, etincelle[k] - dt * 22);
  teinteGoutte.fill(0);
  for (const g of gouttes) {
    const i = g.x | 0, j = g.y | 0; if (g.x < 0 || g.y < 0 || i >= W || j >= H) continue;
    const k = j * W + i, v = g.plat ? g.force : g.force * Math.pow(1 - g.age / g.vie, 0.8); if (v > matiere[k]) { matiere[k] = v; teinteGoutte[k] = g.teinte; accentGoutte[k] = g.acc; }
  }
  corps.fill(0); dessus.fill(0);
  const vit = vivant();
  for (const p of poissons) {
    if (p.cache || p.masse < 0.04 || !vit) continue;
    const plein = Math.min(1, p.masse * 2.5);
    p.corps(r, (x, y, l, t) => {
      const R = l + 0.8;
      for (let j = Math.max(0, Math.floor(y - R)); j <= Math.min(H - 1, Math.floor(y + R)); j++)
        for (let i = Math.max(0, Math.floor(x - R)); i <= Math.min(W - 1, Math.floor(x + R)); i++) {
          const d = Math.hypot(i + 0.5 - x, j + 0.5 - y), a = Math.min(1, Math.max(0, (l + 0.55 - d) / 0.6));
          const k = j * W + i, v = a * plein * (1 - 0.3 * t * t);
          if (v > matiere[k]) { matiere[k] = v; teinteGoutte[k] = 0; }
          if (v > dessus[k]) dessus[k] = v;
        }
    });
    const i = Math.floor(p.x), j = Math.floor(p.y);
    if (p.eclat && i >= 0 && j >= 0 && i < W && j < H && avant[j * W + i] < 0.3) { etincelle[j * W + i] = p.eclat; p.eclat = 0; }
  }
  // La forme, par-dessus les poissons ; sa couleur s'efface avec la trace.
  for (let k = 0; k < part.length; k++) {
    part[k] = trace[k] > 0 ? part[k] * 0.97 : 0; lueur[k] *= 0.9; lueur2[k] *= 0.9;
    if (teinteGoutte[k] > part[k]) { part[k] = teinteGoutte[k]; accent[k] = accentGoutte[k]; } // la goutte garde la couleur de qui l'a laissée
  }
  const deposant = L => (k, v, c, a) => {
    if (c > 0.05) accent[k] = a;
    if (dessus[k] > 0.45) part[k] = 0; // un poisson passe devant : il garde sa couleur
    else if (v > matiere[k]) { corps[k] = 1; matiere[k] = v; part[k] = c; } else part[k] = Math.max(part[k], c * v);
    L[k] += v * c * 0.35;
  };
  const deposer = deposant(lueur), deposer2 = deposant(lueur2); // le design qui s'efface met son halo à part
  if (vit) for (const acte of scene.visibles) acte.matiere.peindre(depot, scene.sortants.includes(acte) ? deposer2 : deposer);
  if (scene.mue && vit) { depot.vider(); scene.mue.deposer(depot); depot.lire(deposer); }
  const teinte = scene.teinte; if (teinte) { const { lueur: voulue } = theme.accents[teinte.forme.accent]; teinteLueur = teinteLueur.map((v, k) => v + (voulue[k] - v) * Math.min(1, dt * (scene.sortants.length ? 5 : 1.4))); }
  if (scene.sortants.length) { teinteLueur2 = theme.accents[scene.sortants[0].forme.accent].lueur; lueur2Active = 0.8; }
  for (const { annonce, forme: f } of scene.visibles) if (annonce > 0) {
    const R = f.Rmax * 1.5, x = f.x, y = f.y + f.Rmax * f.bas * 0.45;
    for (let j = Math.max(0, y - 2 * R | 0); j < Math.min(H, y + 2 * R); j++) for (let i = Math.max(0, x - 2 * R | 0); i < Math.min(W, x + 2 * R); i++)
      lueur[j * W + i] += annonce * 0.045 * Math.exp(-((i - x) ** 2 + (j - y) ** 2) / (R * R));
  }
  etaler(lueur, 3); if (lueur2Active > 0) { lueur2Active -= dt; etaler(lueur2, 3); }
  // La trace : les cases traversées gardent leur chiffre un moment, plus ou moins longtemps selon la case.
  for (let k = 0; k < trace.length; k++) {
    const duree = (0.18 + ((k * 2654435761 >>> 0) / 4294967296) ** 2 * 0.75) * r.memoire;
    trace[k] = Math.max(matiere[k] > 0.6 ? 1 : 0, trace[k] - dt / duree);
  }
  flouter();
  lettres?.peindre(temps, { matiere, etincelle, flou, trace, part, corps, lueur, lueur2, dessus, accent });
  entree?.avancer(temps);
  const fond = decor?.etat(dt, eau, goutte), titre = titreTexte?.peindre(temps, dt) || {};
  ambiance?.peindre(dt, decor.r, eau, goutte, scene, decor.force > 0.3 ? decor.pos : null, calme.matches);
  if (fond) fond.decoupe = titre.decoupe;
  rendu.dessiner({ matiere, etincelle, flou, trace, part, corps, lueur, accent, texte: lettres?.halo, haloTexte: lettres?.couleurHalo(), lueur2: lueur2Active > 0 ? lueur2 : null, fins: lettres?.fins || titre.revele, calme: titre.calme, decor: fond, lumiere: lumiere?.etat(dt, decor?.pos, decor?.force ?? 0) }, r, temps, teinteLueur, teinteLueur2);
  if (r.reperes) reperes.dessiner(scene.actes.length ? [] : poissons.filter(p => !p.cache), scene.reperes(), r, dt);
}

// Le halo : la matière sombre, floutée sur deux cases. La lumière de la souris (accent LUMIERE) n'a pas ce halo bleu : elle rayonne en carrés (decor.js).
const LUMIERE = theme.accents.length + 1;
function flouter() {
  for (let k = 0; k < flou.length; k++) flou[k] = accent[k] === LUMIERE && part[k] > 0.5 ? 0 : Math.max(0, matiere[k] - 0.5) * 2;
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

// fonds.html a deux versions, l'ordinateur et le téléphone, chacune avec ses réglages (panneau.js) : chaque panneau dit laquelle il règle,
// et passer de l'une à l'autre (en rétrécissant la fenêtre, en tournant une tablette) recharge la page avec les siens.
if (decor) {
  const nom = TELEPHONE.matches ? 'Réglages du téléphone' : 'Réglages de l’ordinateur';
  for (const f of document.querySelectorAll('.reglages')) f.prepend(Object.assign(document.createElement('p'), { className: 'appareil', textContent: nom }));
  TELEPHONE.addEventListener('change', () => location.reload());
}

new ResizeObserver(installer).observe(canvas);
installer();
if ($('reglages')) monterPanneau(r, cle => {
  if (cle === 'carre') installer();
  else if (cle === 'poissons') peupler();
  else if (cle === 'reperes') reperes.effacer();
  else if (cle === 'suite') scene.passer();
  else if (cle === 'apparition' || cle === 'scene' || cle === 'passage') scene.rejouer();
  else if (cle === 'tailleForme' || cle === 'place') scene.installer(W, H);
  else if (cle === 'nombre') { const enCours = scene.actes.length; scene.arreter(); peupler(); if (enCours) scene.lancer(); }
});
requestAnimationFrame(image);
