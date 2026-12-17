// Le déroulé, en boucle. Les poissons nagent, puis fusionnent en méduses. Ensuite la même matière passe d'un design au suivant,
// pendant que quelques poissons continuent leur nage. Le dernier design s'efface dans le blanc et les poissons reviennent de l'extérieur.
import { Meduse } from './meduse.js';
import { Fleur } from './fleur.js';
import { Papillon } from './papillon.js';
import { Requin } from './requin.js';
import { Matiere } from './matiere.js';
import { Mue } from './mue.js';
import { lisse, rayon } from './forme.js';
import { NAISSANCES } from './naissances.js';
import { Poisson } from './poissons.js';

// Les designs, dans l'ordre. Pour en ajouter un : sa classe, sa place dans SUITE et dans PLACES, sa couleur dans ACCENTS.
export const SUITE = ['meduse', 'fleur', 'papillon', 'requin'];
const DESIGNS = { meduse: Meduse, fleur: Fleur, papillon: Papillon, requin: Requin };
// Où vivent les formes : écart horizontal autour de la place choisie, hauteur, échelle.
const PLACES = {
  meduse: [{ dx: -0.05, y: 0.57, echelle: 1 }, { dx: 0.13, y: 0.36, echelle: 0.78 }, { dx: -0.2, y: 0.3, echelle: 0.62 }],
  fleur: [{ dx: -0.05, y: 0.5, echelle: 1 }, { dx: 0.14, y: 0.32, echelle: 0.76 }, { dx: -0.23, y: 0.34, echelle: 0.64 }],
  papillon: [{ dx: -0.07, y: 0.62, echelle: 1 }, { dx: 0.07, y: 0.27, echelle: 0.8 }, { dx: -0.21, y: 0.27, echelle: 0.66 }],
  requin: [{ dx: -0.08, y: 0.5, echelle: 1 }],
};
// En secondes : le temps laissé aux poissons pour sortir, l'écart entre deux formes et entre deux fusions, la disparition dans le blanc.
const PLACE = 0.6, DECALAGE = 0.35, SUITE_FUSION = 0.55, EFFACEMENT = 3, ABSENT = 1e9;
export const etroit = W => W < 50; // téléphone : une seule forme
// Le nombre de poissons qui restent en liberté pendant que les formes sont là.
const libres = (W, n) => (etroit(W) || n < 6 ? 2 : Math.max(3, Math.round(n * 0.35)));

// Une forme à l'écran, de sa naissance à la suivante.
// attente → rencontre → naissance → vie ; ou mue → vie ; puis mue vers la suivante, ou efface → fini.
class Acte {
  constructor(scene, design, place, phase) {
    Object.assign(this, { scene, design, place, phase, t: 0, groupe: [], naissance: NAISSANCES[place.sorte] });
    this.creer();
  }
  prendre(groupe) { this.groupe = groupe; for (const p of groupe) { p.pris = true; p.acte = this; p.route = null; } }
  creer() {
    const { W, H, r, seule } = this.scene, p = this.place;
    this.forme = new DESIGNS[this.design](W, H, r, p.echelle, seule && this.design !== 'requin' ? r.place : r.place + p.dx, seule ? 0.5 : p.y);
    this.matiere = new Matiere(this.forme);
  }
  // Le temps qu'il faut aux poissons pour se rejoindre.
  get trajet() { const f = this.forme; return Math.max(...this.groupe.map(p => Math.hypot(p.x - f.x, p.y - f.y))) / 58 + 0.3; }
  vers(phase) {
    this.phase = phase; this.t = 0;
    const f = this.forme;
    if (phase === 'rencontre') {
      // Le plus loin donne le temps du trajet ; l'autre s'y accorde.
      this.temps = this.trajet;
      for (const p of this.groupe) {
        const cote = Math.sign(Math.sin(p.cap - Math.atan2(f.y - p.y, f.x - p.x))) || 1;
        p.cache = false; p.cible = { x: f.x, y: f.y, temps: this.temps, cote };
      }
    } else if (phase === 'naissance') {
      if (this.naissance.taille) f.bourgeon(this.naissance.taille);
      this.matiere.preparer(this.naissance, f.Rmax);
      for (const p of this.groupe) { p.cible = null; p.fige = true; p.eclat = 1; }
    } else if (phase === 'vie') this.rendre();
  }
  // Les poissons qui ont fusionné ont disparu : d'autres arriveront de l'extérieur, plus tard.
  rendre() {
    for (const p of this.groupe) { p.acte = p.cible = p.sortie = null; p.fige = p.pris = false; p.cache = true; p.masse = 1; p.dehors = ABSENT; }
    this.groupe = [];
  }
  // Interrompue : ses poissons reviennent par un bord s'ils avaient disparu.
  liberer() {
    for (const p of this.groupe) {
      if (p.cache || p.fige) this.scene.rentrer(p);
      p.elan = Math.max(p.elan, 0.6); p.cible = p.sortie = p.acte = null; p.pris = false; p.masse = 1;
    }
    this.groupe = [];
  }
  // Une lueur dans le blanc annonce la forme avant ses premiers chiffres.
  get annonce() { return this.phase === 'naissance' ? Math.sin(Math.PI * Math.min(1, this.t / this.naissance.duree * 1.15)) : 0; }

  avancer(dt, eau) {
    this.t += dt;
    const f = this.forme;
    if (this.phase === 'attente') { if (this.t < 0) return; this.vers(this.naissance.poissons ? 'rencontre' : 'naissance'); }
    if (this.phase === 'rencontre') {
      const loin = Math.max(...this.groupe.map(p => { p.cible.temps = this.temps - this.t; return Math.hypot(p.x - f.x, p.y - f.y); }));
      if (loin > 2.5 && this.t < this.temps + 0.6) return;
      this.vers('naissance');
    }
    f.avancer(dt, eau);
    if (this.phase === 'mue') return;          // la matière est encore en route (voir mue.js)
    if (this.phase === 'naissance') {
      const a = Math.min(1, this.t / this.naissance.duree), { taille } = this.naissance;
      if (taille) f.voulu = taille + (1 - taille) * lisse(a);
      for (const p of this.groupe) { p.masse = 1 - lisse(a / 0.5); if (a >= 0.5) p.cache = true; }
      this.matiere.naitre(a, dt, this.groupe);
      if (a >= 1) { f.voulu = 1; this.vers('vie'); }
      return;
    }
    if (this.phase === 'efface') {
      const a = Math.min(1, this.t / EFFACEMENT); this.matiere.efface = a;
      if ('elan' in f) f.elan = 9 * lisse(a / 0.7); // s'il sait nager, il s'en va en s'effaçant
      if (a >= 1) { this.vers('fini'); return; }
    }
    this.matiere.avancer(dt);
  }
}

export class Scene {
  constructor(r, poissons) { this.r = r; this.poissons = poissons; this.t = 0; this.tour = 0; this.etape = 0; this.actes = []; this.mue = null; }
  // La suite des designs : le cycle complet, ou un seul qui reste à l'écran.
  get suite() { return DESIGNS[this.r.scene] ? [this.r.scene] : SUITE; }
  installer(W, H) {
    this.W = W; this.H = H;
    if (!this.actes.length) return;
    this.mue = null;
    if (this.actes.every(a => a.phase === 'vie' || a.phase === 'mue')) for (const a of this.actes) { a.creer(); a.matiere.remplir(); a.phase = 'vie'; }
    else this.arreter();
  }
  arreter() {
    const { actes, poissons } = this; this.actes = []; this.mue = null; this.t = 0; for (const a of actes) a.liberer();
    for (let k = poissons.length - 1; k >= 0; k--) if (poissons[k].visiteur) poissons.splice(k, 1);
    this.rappeler();
  }
  // Les poissons absents reviennent par les bords, l'un après l'autre.
  rappeler(delai = 0.3) { let k = 0; for (const p of this.poissons) if (p.dehors === ABSENT) p.dehors = delai + k++ * 0.7 + Math.random() * 0.5; }
  // Les places d'un design : une seule sur un téléphone.
  lieux(design) { const la = PLACES[design].slice(0, etroit(this.W) ? 1 : this.r.nombre).map(p => ({ ...p })); this.seule = la.length === 1; return la; }

  // Comment chaque forme va naître. En mélange : une fusion, les autres remontent du blanc.
  tirer(n) {
    const { apparition } = this.r;
    if (this.suite[0] !== 'meduse') return Array(n).fill('surface'); // un design regardé seul remonte du blanc
    if (apparition !== 'melange') return Array(n).fill(NAISSANCES[apparition] ? apparition : 'surface');
    const fusion = n > 1 ? Math.random() * n | 0 : this.tour++ % 2;
    return Array.from({ length: n }, (_, k) => (k === fusion ? 'fusion' : 'surface'));
  }
  lancer() {
    const { poissons } = this, n = poissons.length, choix = this.lieux(this.suite[this.etape = 0]);
    this.tirer(choix.length).forEach((sorte, k) => { choix[k].sorte = sorte; });
    this.actes = choix.map((place, k) => { const a = new Acte(this, this.suite[0], place, 'attente'); a.t = -(PLACE + k * DECALAGE); return a; });
    // Une seule fusion se fait avec deux poissons de l'écran, s'il y en a assez ; pour les autres, ils arrivent de l'extérieur.
    let contact = 0, fusions = 0;
    for (const acte of this.actes.filter(a => a.naissance.poissons)) {
      acte.prendre(!fusions && n >= 4 ? this.paire(acte.forme) : this.visiteurs(acte.forme));
      // Chaque fusion se fait un peu après la précédente.
      const moment = Math.max(acte.trajet + 0.1, contact + (fusions ? SUITE_FUSION : 0)); acte.t = acte.trajet - moment; contact = moment; fusions++;
    }
    // Les formes qui remontent du blanc commencent un peu avant le contact des poissons : elles arrivent presque ensemble.
    this.actes.filter(a => !a.naissance.poissons).forEach((a, k) => { if (contact) a.t = -Math.max(PLACE, contact - 0.55 + k * DECALAGE); });
    // Quelques poissons sortent du cadre pour alléger l'écran ; ils reviendront à la fin.
    const reste = poissons.filter(p => !p.pris).length - libres(this.W, n);
    if (reste > 0) for (const p of this.ecarter(reste, 1)) p.dehors = ABSENT;
  }
  // Le design suivant : la matière de toutes les formes présentes devient celle des prochaines.
  muer() {
    const de = this.actes.map(a => a.forme), design = this.suite[++this.etape];
    this.actes = this.lieux(design).map(place => new Acte(this, design, place, 'mue'));
    this.mue = new Mue(de, this.actes.map(a => a.forme));
  }
  // Deux poissons venus de l'extérieur, par les bords les plus proches de la forme, sans traverser les autres formes.
  visiteurs(f) {
    const { W, H } = this, autres = this.places.filter(p => Math.hypot(p.x - f.x, p.y - f.y) > 2), la = [];
    for (let k = 0; k < 28; k++) {
      const a = (k + Math.random()) / 28 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      const d = Math.min(c > 0 ? (W - f.x) / c : f.x / -c, s > 0 ? (H - f.y) / s : f.y / -s) + 11;
      let cout = d + Math.random() * 6;
      for (const z of autres) for (const e of [0.35, 0.6, 0.85]) cout += Math.max(0, z.R * 1.6 - Math.hypot(f.x + c * d * e - z.x, f.y + s * d * e - z.y)) * 3;
      la.push([a, d, cout]);
    }
    let mieux = 1e9, choix;
    la.forEach((u, i) => la.slice(i + 1).forEach(v => {
      const cout = u[2] + v[2] + Math.abs(u[1] - v[1]) * 0.6 + Math.max(0, 2.2 - Math.acos(Math.cos(u[0] - v[0]))) * 22;
      if (cout < mieux) { mieux = cout; choix = [u, v]; }
    }));
    return choix.map(([a, d]) => {
      const p = new Poisson(W, H); p.poser(f.x + Math.cos(a) * d, f.y + Math.sin(a) * d, a + Math.PI); p.visiteur = p.cache = true;
      this.poissons.push(p); return p;
    });
  }
  // Où seront toutes les formes de cette fois.
  get places() { return PLACES.meduse.slice(0, this.r.nombre).map(p => ({ x: this.W * (this.r.place + p.dx), y: this.H * p.y, R: rayon(this.W, this.H, this.r, p.echelle) })); }
  // Les deux poissons les mieux placés pour se rencontrer : à la même distance, de part et d'autre.
  paire({ x, y }) {
    let la = this.poissons.filter(p => !p.pris && !p.cache && !p.sortie); if (la.length < 2) la = this.poissons.filter(p => !p.pris);
    let mieux = 1e9, choix = la.slice(0, 2);
    la.forEach((a, i) => la.slice(i + 1).forEach(b => {
      const da = Math.hypot(a.x - x, a.y - y), db = Math.hypot(b.x - x, b.y - y), face = -((a.x - x) * (b.x - x) + (a.y - y) * (b.y - y)) / (da * db || 1);
      const cout = Math.abs(da - db) - face * 14 + Math.max(da, db) * 0.25 + Math.max(0, 14 - Math.min(da, db)) * 2;
      if (cout < mieux) { mieux = cout; choix = [a, b]; }
    }));
    for (const p of choix) { if (p.cache) this.rentrer(p); p.sortie = null; }
    return choix;
  }
  // Quelques poissons laissent la place : ils sortent du cadre, l'un après l'autre.
  ecarter(n, k) {
    return this.poissons.filter(p => !p.pris).map(p => [p, this.porte(p), p.cache || p.sortie ? -100 : 0])
      .sort((a, b) => a[1].cout + a[2] - b[1].cout - b[2]).slice(0, n).map(([p, porte, cache], i) => {
        if (!cache) p.sortie = { cap: porte.cap, attente: (k + i) * 0.2 }; // sinon il est déjà dehors : il y reste
        return p;
      });
  }
  // Par quel bord un poisson sort : le plus proche, dans son élan, sans traverser le coin des formes.
  porte(p) {
    const { W, H, r } = this, formes = W * r.place;
    return [[0, W - p.x], [Math.PI / 2, H - p.y], [Math.PI, p.x], [-Math.PI / 2, p.y]].map(([cap, d]) => {
      const tour = Math.abs(Math.atan2(Math.sin(cap - p.cap), Math.cos(cap - p.cap)));
      const traverse = (cap === 0 && p.x < formes) || (cap !== 0 && Math.abs(p.x - formes) < W * 0.2 && d > H * 0.5);
      return { cap, cout: d + tour * 12 + (traverse ? 60 : 0) };
    }).sort((a, b) => a.cout - b.cout)[0];
  }
  // Combien un endroit est pris par les formes : 0 au large.
  gene(x, y) { let g = 0; for (const { forme: f, phase } of this.actes) if (phase !== 'fini') g += Math.max(0, 1 - Math.hypot(x - f.ancreX, y - f.ancreY - f.Rmax * f.bas) / (f.Rmax * f.ampleur * 1.05)); return g; }
  // Un poisson sorti du cadre y revient par un autre bord, loin des formes.
  rentrer(p) {
    const { W, H } = this, D = 10; let mieux = 1e9, choix;
    for (let k = 0; k < 20; k++) {
      const bord = Math.random() * 4 | 0, h = 0.12 + Math.random() * 0.76, [x, y, cap] = [[-D, H * h, 0], [W + D, H * h, Math.PI], [W * h, -D, Math.PI / 2], [W * h, H + D, -Math.PI / 2]][bord];
      const c = Math.cos(cap), s = Math.sin(cap);
      const cout = (this.gene(x + c * 12, y + s * 12) + this.gene(x + c * 20, y + s * 20) + this.gene(x + c * 32, y + s * 32)) * 60 + Math.max(0, 45 - Math.hypot(x - p.x, y - p.y)) * 0.6 + Math.random() * 12;
      if (cout < mieux) { mieux = cout; choix = [x, y, cap]; }
    }
    const [x, y, cap] = choix; p.rentrer(x, y, cap + (Math.random() - 0.5) * 0.6);
  }
  // Pendant que les formes sont là, chaque poisson libre traverse l'écran d'un coin à l'autre au lieu de tourner sur place.
  guider(dt) {
    const loin = this.actes.some(a => a.phase !== 'efface' && a.phase !== 'fini');
    for (const p of this.poissons) {
      if (!loin || p.pris || p.cache || p.sortie) { p.route = null; continue; }
      const t = p.route; if (t) t.temps -= dt;
      if (t && t.temps > 0 && Math.hypot(t.x - p.x, t.y - p.y) > 8) continue;
      if (t && t.sort) this.relayer(p); else this.tracer(p);
    }
  }
  // Il sort de l'écran, et un autre entre ailleurs à sa place.
  relayer(p) {
    const autre = this.poissons.find(o => o.cache && !o.pris && o.dehors === ABSENT); p.route = null; if (!autre) return;
    p.sortie = { cap: p.sortPar, attente: 0 }; p.dehors = ABSENT; autre.dehors = 0;
  }
  // Son prochain trajet : long, dans son élan, sans traverser les formes, vers un endroit où personne n'était. Un seul poisson à la fois passe de leur côté.
  tracer(p) {
    const { W, H, poissons } = this, serre = etroit(W), portee = Math.hypot(W, H) * 0.45, cote = Math.min(...this.actes.map(a => a.forme.ancreX - a.forme.Rmax * a.forme.ampleur * 0.95));
    const voisins = poissons.filter(o => o !== p && o.route), pris = voisins.some(o => o.route.x > cote);
    const peutSortir = poissons.some(o => o.cache && !o.pris && o.dehors === ABSENT) && !poissons.some(o => o !== p && !o.pris && !o.cache && (o.sortie || (o.route && o.route.sort)));
    let mieux = 1e9, choix;
    for (let k = 0; k < 36; k++) {
      const sort = peutSortir && k % 3 === 0; let x = 6 + Math.random() * (W - 12), y = 6 + Math.random() * (H - 12), cap = 0;
      if (sort) { const b = Math.random() * 4 | 0; if (b === 0) { x = 1; cap = Math.PI; } else if (b === 1) x = W - 1; else if (b === 2) { y = 1; cap = -Math.PI / 2; } else { y = H - 1; cap = Math.PI / 2; } }
      const dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy), tour = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - p.cap), Math.cos(Math.atan2(dy, dx) - p.cap)));
      let cout = Math.max(0, portee - d) * 0.9 + tour * 11 + Math.random() * 16 - (sort ? 8 : 0);
      for (let e = 0.15; e < 1.01; e += 0.17) cout += this.gene(p.x + dx * e, p.y + dy * e) * (serre ? 14 : 60);
      cout += this.gene(x, y) * (serre ? 40 : 90);
      if (x > cote) cout += pris || p.droite ? 45 : 3;
      for (const o of voisins) cout += Math.max(0, 24 - Math.hypot(x - o.route.x, y - o.route.y)) * 0.6;
      if (p.quitte) cout += Math.max(0, 30 - Math.hypot(x - p.quitte[0], y - p.quitte[1])) * 0.6;
      if (cout < mieux) { mieux = cout; choix = { x, y, sort, cap }; }
    }
    p.quitte = [p.x, p.y]; p.droite = choix.x > cote; p.sortPar = choix.cap; p.route = { x: choix.x, y: choix.y, sort: choix.sort, temps: 4 };
  }
  // Les poissons libres sortis du cadre reviennent au bout d'un moment.
  ramener(dt) {
    const { poissons } = this;
    for (let k = poissons.length - 1; k >= 0; k--) {
      const p = poissons[k]; if (!p.cache || p.pris) continue;
      if (p.visiteur) poissons.splice(k, 1); else if (p.dehors !== ABSENT && (p.dehors -= dt) < 0) this.rentrer(p);
    }
  }
  // Recommence (quand on change la scène ou l'apparition dans le panneau).
  rejouer() { this.arreter(); if (this.r.scene !== 'poissons') this.lancer(); }
  // Passe tout de suite à la suite (bouton du panneau).
  passer() { if (!this.actes.length) this.lancer(); else if (this.actes.every(a => a.phase === 'vie')) this.suivre(); }
  // Après la vie d'un design : le suivant, ou le blanc si c'était le dernier.
  suivre() {
    if (this.etape < this.suite.length - 1) this.muer();
    else { for (const a of this.actes) a.vers('efface'); this.rappeler(0.6); }
  }
  avancer(dt, eau) {
    const { r } = this; this.ramener(dt); this.guider(dt);
    if (!this.actes.length) {
      this.t += dt;
      if (r.scene !== 'poissons' && this.t > r.dureePoissons) this.lancer();
      return;
    }
    if (this.mue) {
      this.mue.avancer(dt, eau);
      if (this.mue.finie) { this.mue = null; for (const a of this.actes) { a.vers('vie'); a.matiere.remplir(); } }
    }
    for (const a of this.actes) a.avancer(dt, eau);
    if (this.actes.every(a => a.phase === 'fini')) { this.actes = []; this.t = 0; return; }
    if (r.scene === 'boucle' && this.actes.every(a => a.phase === 'vie' && a.t > r.dureeForme)) this.suivre();
  }
  get visibles() { return this.actes.filter(a => !['attente', 'mue', 'fini'].includes(a.phase)); }
  // Les zones que les poissons libres contournent.
  get zones() { return this.actes.filter(a => a.phase !== 'attente' && a.phase !== 'fini').map(acte => { const f = acte.forme; return { acte, x: f.x, y: f.y + f.R * f.bas, rayon: f.R * f.ampleur }; }); }
  reperes() { const a = this.actes.filter(a => a.phase === 'vie'); return a.length ? a[0].forme.reperes() : []; }
}
