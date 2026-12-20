// Le déroulé, en boucle. Les poissons nagent, puis fusionnent en méduses. Ensuite la même matière passe d'un design au suivant,
// pendant que quelques poissons continuent leur nage (ou aucun, avec « un seul élément à la fois »). Le dernier design s'efface
// dans le blanc et les poissons reviennent de l'extérieur.
import { Meduse } from './meduse.js';
import { Papillon } from './papillon.js';
import { Fleur } from './fleur.js';
import { Matiere } from './matiere.js';
import { Mue } from './mue.js';
import { lisse, rayon } from './forme.js';
import { NAISSANCES } from './naissances.js';
import { Poisson } from './poissons.js';

// Les designs, dans l'ordre. Pour en ajouter un : sa classe, sa place dans SUITE et dans PLACES, sa couleur dans ACCENTS.
// La fleur n'est pas encore dans la suite : on la regarde seule (scène « fleur »).
export const SUITE = ['meduse', 'papillon'];
const DESIGNS = { meduse: Meduse, papillon: Papillon, fleur: Fleur };
// Où vivent les formes : écart horizontal autour de la place choisie, hauteur, échelle.
const PLACES = {
  meduse: [{ dx: -0.05, y: 0.57, echelle: 1 }, { dx: 0.13, y: 0.36, echelle: 0.78 }, { dx: -0.2, y: 0.3, echelle: 0.62 }],
  papillon: [{ dx: -0.075, y: 0.5, echelle: 1 }], // un seul, de la taille des trois méduses réunies
  fleur: [{ dx: 0.08, y: 0.55, echelle: 1 }],
};
// En secondes : le temps laissé aux poissons pour sortir, l'écart entre deux formes et entre deux fusions, la disparition dans le blanc.
const PLACE = 0.6, DECALAGE = 0.35, SUITE_FUSION = 0.55, EFFACEMENT = 3, ABSENT = 1e9;
// Avec « chacun sort du blanc » : la page reste blanche un instant entre deux designs, et on attend au plus ce temps que les poissons soient sortis.
// Ces attentes sont raccourcies par le réglage « enchaînement » : à 0, chacun attend que la page soit vide ; à 1, le suivant arrive dès que le précédent commence à partir.
const BLANC = 0.8, PATIENCE = 5, RETOUR = 0.4;
// La hauteur où l'on centre l'ensemble des formes d'un design (0 = en haut, 1 = en bas) ; un peu sous le milieu, à cause de la barre de navigation.
const MILIEU = 0.52, MILIEU_TEL = 0.42; // sur un téléphone, un peu plus haut : le titre est en dessous
// Au repos, les formes s'arrêtent à ce bord droit (en part de la largeur) : en nageant ou en volant, elles s'en approchent encore un peu.
const BORD = 0.87;
export const etroit = W => W < 60; // téléphone (moins de 480 px, comme TELEPHONE dans panneau.js) : une seule forme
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
    this.forme = new DESIGNS[this.design](W, H, r, p.echelle, (seule && this.design === 'meduse' ? r.place : r.place + p.dx) + (this.recul || 0), (seule && this.design === 'meduse' ? 0.5 : p.y) + (this.decalage || 0));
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
    else if (phase === 'efface' && this.scene.r.passage === 'blanc') this.matiere.sortie = this.naissance; // il retourne au blanc comme il en est sorti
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
      if (a >= 1) { this.vers('fini'); return; }
    }
    this.matiere.avancer(dt);
  }
}

export class Scene {
  constructor(r, poissons) { this.r = r; this.poissons = poissons; this.obstacles = []; this.t = 0; this.tour = 0; this.etape = 0; this.actes = []; this.sortants = []; this.couloirs = []; this.mue = null; this.attente = BLANC; this.audace = 3 + Math.random() * 3; }
  // La suite des designs : le cycle complet, ou un seul qui reste à l'écran.
  get suite() { return DESIGNS[this.r.scene] ? [this.r.scene] : SUITE; }
  installer(W, H) {
    this.W = W; this.H = H; this.sortants = []; // ceux qui s'effaçaient étaient placés pour l'ancienne taille
    if (!this.actes.length) return;
    this.mue = null;
    if (this.actes.every(a => a.phase === 'vie' || a.phase === 'mue')) { this.cadrer(this.actes); for (const a of this.actes) { a.matiere.remplir(); a.phase = 'vie'; } }
    else this.arreter();
  }
  arreter() {
    const { actes, poissons } = this; this.actes = []; this.sortants = []; this.mue = null; this.attente = BLANC; this.t = 0; this.prochain = 0; for (const a of actes) a.liberer();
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
    if (this.r.passage === 'blanc') return Array(n).fill(NAISSANCES[apparition] && !NAISSANCES[apparition].poissons ? apparition : 'surface'); // tous sortent du blanc
    if (this.suite[0] !== 'meduse') return Array(n).fill('surface'); // un design regardé seul remonte du blanc
    if (apparition !== 'melange') return Array(n).fill(NAISSANCES[apparition] ? apparition : 'surface');
    const fusion = n > 1 ? Math.random() * n | 0 : this.tour++ % 2;
    return Array.from({ length: n }, (_, k) => (k === fusion ? 'fusion' : 'surface'));
  }
  lancer(etape = 0) {
    const { poissons } = this, n = poissons.length, design = this.suite[this.etape = etape], choix = this.lieux(design);
    this.prochain = 0; this.patience = 0;
    this.tirer(choix.length).forEach((sorte, k) => { choix[k].sorte = sorte; });
    // L'entrée de fonds.html (entree.js) peut dire quand naît la première forme et l'écart entre elles (r.premiere, r.ecartFormes).
    const premiere = this.r.premiere ?? PLACE, ecart = this.r.ecartFormes ?? DECALAGE;
    this.actes = choix.map((place, k) => { const a = new Acte(this, design, place, 'attente'); a.t = -(premiere + k * ecart); return a; });
    this.cadrer(this.actes);
    // Une seule fusion se fait avec deux poissons de l'écran, s'il y en a assez ; pour les autres, ils arrivent de l'extérieur.
    let contact = 0, fusions = 0;
    for (const acte of this.actes.filter(a => a.naissance.poissons)) {
      acte.prendre(!fusions && n >= 4 ? this.paire(acte.forme) : this.visiteurs(acte.forme));
      // Chaque fusion se fait un peu après la précédente.
      const moment = Math.max(acte.trajet + 0.1, contact + (fusions ? SUITE_FUSION : 0)); acte.t = acte.trajet - moment; contact = moment; fusions++;
    }
    // Les formes qui remontent du blanc commencent un peu avant le contact des poissons : elles arrivent presque ensemble.
    this.actes.filter(a => !a.naissance.poissons).forEach((a, k) => { if (contact) a.t = -Math.max(PLACE, contact - 0.55 + k * DECALAGE); });
    // Quelques poissons sortent du cadre pour alléger l'écran, ou tous s'il n'y a qu'un élément à la fois ; ils reviendront à la fin.
    const reste = poissons.filter(p => !p.pris).length - (this.r.seul ? 0 : libres(this.W, n));
    if (reste > 0) for (const p of this.ecarter(reste, 1)) p.dehors = ABSENT;
  }
  // Le design suivant : la matière de toutes les formes présentes devient celle des prochaines.
  muer() {
    const de = this.actes.map(a => a.forme), design = this.suite[++this.etape];
    this.actes = this.lieux(design).map(place => new Acte(this, design, place, 'mue')); this.cadrer(this.actes);
    this.mue = new Mue(de, this.actes.map(a => a.forme));
  }
  // Cadre un design : l'ensemble de ses formes est centré en hauteur (MILIEU), à sa place à droite, sans dépasser BORD.
  // On mesure où tombe le gros de leur matière (sans les 3 % les plus éloignés de chaque côté), puis on les recrée décalées.
  cadrer(actes) {
    for (const a of actes) { a.decalage = a.recul = 0; a.creer(); }
    const bornes = (f, v) => {
      const ordre = Array.from(v.keys()).sort((i, j) => v[i] - v[j]), total = f.poids.reduce((a, b) => a + b, 0); let somme = 0, debut = null;
      for (const i of ordre) { somme += f.poids[i]; if (debut === null && somme > total * 0.03) debut = v[i]; if (somme > total * 0.97) return [debut, v[i]]; }
      return [debut, v[ordre[ordre.length - 1]]];
    };
    let y0 = 1e9, y1 = -1e9, x1 = -1e9;
    for (const { forme: f } of actes) { const [a, b] = bornes(f, f.ty); y0 = Math.min(y0, a); y1 = Math.max(y1, b); x1 = Math.max(x1, bornes(f, f.tx)[1]); }
    const d = (this.H * (etroit(this.W) ? MILIEU_TEL : MILIEU) - (y0 + y1) / 2) / this.H, recul = Math.min(0, (this.W * BORD - x1) / this.W);
    for (const a of actes) { a.decalage = d; a.recul = recul; a.creer(); }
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
  // Par quel bord un poisson sort : le plus proche, dans son élan, sans traverser le coin des formes ni le titre.
  porte(p) {
    const { W, H, r } = this, formes = W * r.place;
    return [[0, W - p.x], [Math.PI / 2, H - p.y], [Math.PI, p.x], [-Math.PI / 2, p.y]].map(([cap, d]) => {
      const tour = Math.abs(Math.atan2(Math.sin(cap - p.cap), Math.cos(cap - p.cap)));
      const traverse = (cap === 0 && p.x < formes) || (cap !== 0 && Math.abs(p.x - formes) < W * 0.2 && d > H * 0.5);
      let gene = 0; for (let e = 6; e < d; e += 8) gene += this.gene(p.x + Math.cos(cap) * e, p.y + Math.sin(cap) * e); // ni à travers le titre, ni à travers le design qui va naître
      return { cap, cout: d + tour * 12 + (traverse ? 60 : 0) + gene * 40 };
    }).sort((a, b) => a.cout - b.cout)[0];
  }
  // Combien un endroit est pris par le titre (main.js donne ses rectangles dans obstacles) : 1 dessus, 0 à 6 cases.
  titre(x, y) { let g = 0; for (const o of this.obstacles) g += Math.max(0, 1 - Math.hypot(Math.max(o.x0 - x, 0, x - o.x1), Math.max(o.y0 - y, 0, y - o.y1)) / 6); return Math.min(1, g); }
  // Combien un endroit est pris par les formes et par le titre : 0 au large.
  gene(x, y) { let g = this.titre(x, y); for (const { forme: f, phase } of this.presents) if (phase !== 'fini') g += Math.max(0, 1 - Math.hypot(x - f.ancreX, y - f.ancreY - f.Rmax * f.bas) / (f.Rmax * f.ampleur * 1.05)); return g; }
  // Un poisson sorti du cadre y revient par un autre bord, loin des formes.
  rentrer(p) {
    const { W, H } = this, D = 10; let mieux = 1e9, choix;
    for (let k = 0; k < 20; k++) {
      const bord = Math.random() * 4 | 0, h = 0.12 + Math.random() * 0.76, [x, y, cap] = [[-D, H * h, 0], [W + D, H * h, Math.PI], [W * h, -D, Math.PI / 2], [W * h, H + D, -Math.PI / 2]][bord];
      const c = Math.cos(cap), s = Math.sin(cap);
      let gene = 0; for (const d of [12, 20, 32, 46, 62]) gene += this.gene(x + c * d, y + s * d); // loin devant : le design qui s'efface peut être encore là
      const cout = gene * 60 + Math.max(0, 45 - Math.hypot(x - p.x, y - p.y)) * 0.6 + Math.random() * 12;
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
  // Quand les poissons sont seuls à l'écran, deux libertés cassent leurs trajets répétés autour du titre.
  // Arrivé au bord en nageant vers l'extérieur, un poisson continue parfois et revient par un autre bord un peu plus tard (deux dehors au plus).
  // Et de temps en temps (une fois toutes les 8 à 16 s), un poisson bien placé passe entre les mots, par un couloir sans lettre (lettres.js).
  libertes(dt) {
    const { W, H, poissons } = this; if (this.presents.some(a => a.phase !== 'attente')) return;
    const libre = p => !(p.pris || p.cache || p.sortie || p.route || p.passage || p.cible || p.fige);
    let dehors = poissons.filter(p => p.escapade && (p.cache || p.sortie)).length;
    for (const p of poissons) {
      if (!p.cache && !p.sortie) p.escapade = false;
      if (!libre(p)) continue;
      const nx = p.x < 5 ? -1 : p.x > W - 5 ? 1 : 0, ny = p.y < 5 ? -1 : p.y > H - 5 ? 1 : 0;
      if (!nx && !ny) { p.bordVu = false; continue; }
      if (p.bordVu) continue; p.bordVu = true; // une seule chance par passage au bord
      const c = Math.cos(p.cap), s = Math.sin(p.cap); if (c * nx + s * ny < 0.3 || dehors >= 2 || Math.random() > 0.25) continue;
      p.sortie = { cap: Math.atan2(s + ny * 0.8, c + nx * 0.8), attente: 0 }; p.dehors = 0.4 + Math.random() * 1.4; p.escapade = true; dehors++;
    }
    if ((this.audace -= dt) > 0 || !this.couloirs.length) return;
    let mieux = null;
    for (const p of poissons) if (libre(p)) for (const c of this.couloirs) for (const sens of [1, -1]) {
      const ey = sens > 0 ? c.y0 - 9 : c.y1 + 9, dx = c.x - p.x, dy = ey - p.y, d = Math.hypot(dx, dy);
      if (d < 5 || d > 45 || (sens > 0 ? p.y > c.y0 - 5 : p.y < c.y1 + 5)) continue; // du bon côté du titre, ni trop près ni trop loin
      const face = Math.cos(Math.atan2(dy, dx) - p.cap); if (face < 0.35) continue; // déjà à peu près tourné vers l'entrée du couloir
      const cout = d - face * 20 - c.largeur * 4; if (!mieux || cout < mieux.cout) mieux = { p, c, sens, cout };
    }
    if (!mieux) return; // personne de bien placé : on réessaie à l'image suivante
    const { p, c, sens } = mieux; p.passage = { x: c.x, y0: c.y0, y1: c.y1, sens, temps: 4 }; this.audace = 8 + Math.random() * 8;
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
  passer() { if (!this.actes.length) this.lancer(this.prochain || 0); else if (this.actes.every(a => a.phase === 'vie')) this.suivre(); }
  // Après la vie d'un design : le suivant, ou le blanc si c'était le dernier.
  // Avec « chacun sort du blanc », chaque design retourne au blanc, et les poissons n'arrivent qu'une fois la page vide.
  suivre() {
    const blanc = this.r.passage === 'blanc', fin = this.etape >= this.suite.length - 1;
    if (!fin && !blanc) return this.muer();
    for (const a of this.actes) a.vers('efface');
    if (fin && !blanc) return this.rappeler(0.6);
    // Le design s'efface à part ; le suivant (ou les poissons, après le dernier) arrive pendant ce temps, plus ou moins tôt selon l'enchaînement.
    const e = this.r.enchainement ?? 0, retour = (1 - e) * (EFFACEMENT + RETOUR);
    this.sortants.push(...this.actes); this.actes = []; this.t = 0; this.prochain = fin ? 0 : this.etape + 1;
    this.attente = Math.max(0, (1 - e) * (EFFACEMENT + BLANC + PLACE) - PLACE); // jusqu'à la création du suivant ; il naît PLACE plus tard
    if (fin) { this.rappeler(retour); this.t = RETOUR - retour; this.audace = retour + 1.5 + Math.random() * 2.5; } // la nage des poissons se compte à partir de leur retour, comme avant
  }
  avancer(dt, eau) {
    const { r } = this; this.ramener(dt); this.guider(dt); this.libertes(dt);
    if (this.sortants.length) { for (const a of this.sortants) a.avancer(dt, eau); this.sortants = this.sortants.filter(a => a.phase !== 'fini'); }
    if (!this.actes.length) {
      this.t += dt;
      if (this.prochain) { if (this.t > this.attente) this.lancer(this.prochain); } // le design suivant sort du blanc
      else if (r.scene !== 'poissons' && this.t > r.dureePoissons) this.lancer();
      return;
    }
    // Un seul élément à la fois : le design attend que les poissons soient sortis du cadre.
    // Avec l'enchaînement, il n'attend qu'une partie de ce temps : il sort du blanc pendant que les derniers poissons s'en vont.
    if (r.passage === 'blanc' && r.seul && this.actes.every(a => a.phase === 'attente') && this.poissons.some(p => !p.pris && !p.cache) && (this.patience += dt) < PATIENCE * (1 - (r.enchainement ?? 0))) return;
    if (this.mue) {
      this.mue.avancer(dt, eau);
      if (this.mue.finie) { this.mue = null; for (const a of this.actes) { a.vers('vie'); a.matiere.remplir(); } }
    }
    for (const a of this.actes) a.avancer(dt, eau);
    if (this.actes.every(a => a.phase === 'fini')) {
      const blanc = r.passage === 'blanc', suite = blanc && this.etape < this.suite.length - 1;
      this.actes = []; this.t = 0; this.prochain = suite ? this.etape + 1 : 0; this.attente = BLANC;
      if (blanc && !suite) this.rappeler(0.4);
      return;
    }
    if (r.scene === 'boucle' && this.actes.every(a => a.phase === 'vie' && a.t > r.dureeForme)) this.suivre();
  }
  // Ceux qui s'effacent, puis ceux qui arrivent : dans cet ordre, la couleur du nouveau l'emporte là où ils se croisent.
  get presents() { return this.sortants.length ? [...this.sortants, ...this.actes] : this.actes; }
  get visibles() { return this.presents.filter(a => !['attente', 'mue', 'fini'].includes(a.phase)); }
  // La couleur du halo des formes qui arrivent ; celui du design qui s'efface est à part (main.js, lueur2) et garde sa couleur.
  get teinte() { return this.actes.find(a => a.phase !== 'attente') || (this.sortants.length ? null : this.actes[0]); }
  // Les zones que les poissons libres contournent.
  get zones() { return this.presents.filter(a => a.phase !== 'attente' && a.phase !== 'fini').map(acte => { const f = acte.forme; return { acte, x: f.x, y: f.y + f.R * f.bas, rayon: f.R * f.ampleur }; }); }
  reperes() { const a = this.actes.filter(a => a.phase === 'vie'); return a.length ? a[0].forme.reperes() : []; }
}
