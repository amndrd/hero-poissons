// Le déroulé. Les poissons nagent, puis les formes naissent presque ensemble : deux poissons fusionnent, ou la forme
// remonte du blanc pendant que d'autres poissons sortent du cadre. Les poissons libres restent alors de l'autre côté.
// À la fin, chaque forme se défait et ses poissons en sortent en continuant leur chemin.
import { Meduse } from './meduse.js';
import { Matiere, lisse } from './matiere.js';
import { NAISSANCES } from './naissances.js';

const PLACE = 0.6, DECALAGE = 0.35, ECLAT = 1.7; // temps laissé aux poissons pour sortir, léger écart entre deux formes, durée du départ
export const etroit = W => W < 50; // téléphone : une seule forme
// Le nombre de poissons qui restent en liberté pendant que les formes sont là.
const libres = (W, n) => (etroit(W) || n < 6 ? 2 : Math.max(3, Math.round(n * 0.35)));

// Où vivent les formes : écart horizontal autour de la place choisie, hauteur, échelle.
const PLACES = [
  { dx: -0.05, y: 0.57, echelle: 1 },
  { dx: 0.13, y: 0.36, echelle: 0.78 },
  { dx: -0.2, y: 0.3, echelle: 0.62 },
];

class Acte {
  constructor(scene, place, groupe, attente) {
    Object.assign(this, { scene, place, groupe, phase: 'attente', t: -attente, naissance: NAISSANCES[place.sorte] });
    for (const p of groupe) { p.pris = true; p.acte = this; }
    this.creer();
  }
  creer() {
    const { W, H, r } = this.scene, p = this.place;
    this.forme = new Meduse(W, H, r, p.echelle, r.place + (this.scene.seule ? 0 : p.dx), this.scene.seule ? 0.5 : p.y);
    this.matiere = new Matiere(this.forme, W, H);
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
        p.cible = { x: f.x, y: f.y, temps: this.temps, cote };
      }
    } else if (phase === 'naissance') {
      if (this.naissance.taille) f.bourgeon(this.naissance.taille);
      this.matiere.preparer(this.naissance, f.Rmax);
      if (this.naissance.poissons) for (const p of this.groupe) { p.cible = null; p.fige = true; p.eclat = 1; }
    } else if (phase === 'eclat') {
      // Chaque poisson naît d'un côté de la forme, la traverse et continue tout droit, vers le large.
      this.caps = [];
      this.groupe.forEach((p, k) => {
        const [a, devant] = this.issue(); this.caps.push(a);
        p.poser(f.x - Math.cos(a) * f.R * 0.55, f.y + f.R * 0.3 - Math.sin(a) * f.R * 0.55, a);
        // Le bord est proche : il sort du cadre plutôt que de faire demi-tour, et y reviendra plus tard.
        p.essor = Math.min(26, devant); p.capEssor = a;
        if (devant < 32) { p.sortie = { cap: a, attente: 0 }; p.dehors = 0.2 + Math.random() * 1; }
        p.depart = k * 0.15; p.masse = 0;
      });
    } else if (phase === 'fini') for (const p of this.groupe) { p.acte = null; p.pris = false; p.masse = 1; }
  }
  // Une direction dégagée pour sortir : de la place devant lui, sans autre forme, et pas celle d'un poisson déjà parti.
  issue() {
    const { W, H, zones } = this.scene, f = this.forme; let mieux = 1e9, choix;
    for (let k = 0; k < 32; k++) {
      const a = (k + Math.random()) / 32 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      const devant = Math.min(c > 0 ? (W - f.x) / c : f.x / -c, s > 0 ? (H - f.y) / s : f.y / -s);
      let cout = Math.random() * 1.2 + Math.max(0, 42 - devant) * 0.14;
      for (const d of [10, 18, 26, 34]) for (const z of zones) if (z.acte !== this) cout += Math.max(0, z.rayon - Math.hypot(f.x + c * d - z.x, f.y + s * d - z.y)) * 0.2;
      for (const b of this.caps) cout += Math.max(0, 1.2 - Math.acos(Math.cos(a - b))) * 4;
      if (cout < mieux) { mieux = cout; choix = [a, devant]; }
    }
    return choix;
  }
  // Interrompue : elle rend ses poissons ; ceux qu'on ne voyait pas reviennent par un bord.
  liberer() {
    for (const p of this.groupe) {
      if (p.cache || p.fige) this.scene.rentrer(p);
      p.cible = p.sortie = p.acte = null; p.pris = false; p.masse = 1;
    }
  }
  // Une lueur dans le blanc annonce la forme avant ses premiers chiffres.
  get annonce() { return this.phase === 'naissance' ? Math.sin(Math.PI * Math.min(1, this.t / this.naissance.duree * 1.15)) : 0; }

  avancer(dt, eau) {
    this.t += dt;
    if (this.phase === 'attente') { if (this.t < 0) return; this.vers(this.naissance.poissons ? 'rencontre' : 'naissance'); }
    const f = this.forme, { r } = this.scene;
    if (this.phase === 'rencontre') {
      const loin = Math.max(...this.groupe.map(p => { p.cible.temps = this.temps - this.t; return Math.hypot(p.x - f.x, p.y - f.y); }));
      if (loin > 2.5 && this.t < this.temps + 0.6) return;
      this.vers('naissance');
    }
    f.avancer(dt, eau);
    if (this.phase === 'naissance') {
      const a = Math.min(1, this.t / this.naissance.duree), { taille, poissons } = this.naissance;
      if (taille) f.voulu = taille + (1 - taille) * lisse(a);
      if (poissons) for (const p of this.groupe) { p.masse = 1 - lisse(a / 0.5); if (a >= 0.5) p.cache = true; }
      this.matiere.naitre(a, dt, this.groupe);
      if (a >= 1) { f.voulu = 1; this.vers('vie'); }
      return;
    }
    if (this.phase === 'vie') {
      if (r.scene === 'poissons' || (r.scene === 'boucle' && this.t > r.dureeForme)) this.vers('eclat');
    } else if (this.phase === 'eclat') {
      // La forme se défait dans le sillage des poissons, qui prennent leur élan.
      for (const p of this.groupe) { const a = Math.max(0, this.t - p.depart); p.masse = lisse(a / 0.6); if (p.essor > 0) p.elan = 0.22 + 0.85 * lisse(a / 0.95); }
      this.matiere.lacher(this.t / 1.05, this.caps);
      if (this.t > ECLAT + 0.35) { this.vers('fini'); return; }
    }
    this.matiere.avancer(dt, eau, this.groupe);
  }
}

export class Scene {
  constructor(r) { this.r = r; this.t = 0; this.tour = 0; this.actes = []; }
  installer(W, H) {
    this.W = W; this.H = H;
    if (!this.actes.length) return;
    if (this.actes.every(a => a.phase === 'vie')) for (const a of this.actes) { a.creer(); a.matiere.remplir(); }
    else this.arreter();
  }
  arreter() { const { actes } = this; this.actes = []; this.t = 0; for (const a of actes) a.liberer(); }

  // Comment chaque forme va naître. En mélange : une fusion, les autres remontent du blanc.
  tirer(n) {
    const { apparition } = this.r;
    if (apparition !== 'melange') return Array(n).fill(NAISSANCES[apparition] ? apparition : 'surface');
    const fusion = n > 1 ? Math.random() * n | 0 : this.tour++ % 2;
    return Array.from({ length: n }, (_, k) => (k === fusion ? 'fusion' : 'surface'));
  }
  lancer(poissons) {
    // Deux poissons pour une fusion, au moins un pour une autre forme (il en ressortira) ; une seule forme sur un écran étroit.
    const choix = PLACES.slice(0, etroit(this.W) ? 1 : this.r.nombre).map(p => ({ ...p })), reste = poissons.length - libres(this.W, poissons.length);
    this.tirer(choix.length).forEach((sorte, k) => { choix[k].sorte = sorte; choix[k].groupe = sorte === 'fusion' ? 2 : 1; });
    const besoin = () => choix.reduce((s, p) => s + p.groupe, 0);
    while (choix.length > 1 && besoin() > poissons.length - 2) choix.pop();
    // Les poissons en trop s'ajoutent aux autres groupes, trois au plus.
    for (const taille of [2, 3]) for (const p of choix) if (p.sorte !== 'fusion' && p.groupe < taille && besoin() < reste) p.groupe++;
    this.seule = choix.length === 1;
    let contact = 0;
    // Les fusions d'abord : elles choisissent leurs deux poissons parmi ceux qu'on voit.
    choix.sort((a, b) => (b.sorte === 'fusion') - (a.sorte === 'fusion')).forEach((place, k) => {
      const groupe = place.sorte === 'fusion' ? this.paire(poissons, place) : this.ecarter(poissons, place.groupe, k);
      if (!groupe.length) return;
      const acte = new Acte(this, place, groupe, k * DECALAGE + PLACE); this.actes.push(acte);
      if (place.sorte === 'fusion') contact = Math.max(contact, acte.trajet + 0.1);
    });
    // Les paires partent de façon à se rejoindre presque au même moment, même si elles n'ont pas le même trajet.
    this.actes.filter(a => a.naissance.poissons).forEach((a, k) => { a.t = a.trajet - contact - k * 0.18; });
    // Les formes qui remontent du blanc commencent un peu avant le contact des poissons : elles arrivent presque ensemble.
    this.actes.filter(a => !a.naissance.poissons).forEach((a, k) => { if (contact) a.t = -Math.max(PLACE, contact - 0.55 + k * DECALAGE); });
  }
  // Les deux poissons les mieux placés pour se rencontrer : à la même distance, de part et d'autre.
  paire(poissons, place) {
    const x = this.W * (this.r.place + (this.seule ? 0 : place.dx)), y = this.H * (this.seule ? 0.5 : place.y) - 3;
    let la = poissons.filter(p => !p.pris && !p.cache && !p.sortie); if (la.length < 2) la = poissons.filter(p => !p.pris);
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
  ecarter(poissons, n, k) {
    return poissons.filter(p => !p.pris).map(p => [p, this.porte(p), p.cache || p.sortie ? -100 : 0])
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
  // Un poisson sorti du cadre y revient, par un bord du côté des poissons.
  rentrer(p) {
    const { H } = this, [g, d] = this.rive, l = d - g, dehors = 10, h = Math.random();
    const [x, y] = h < 0.5 ? [g > 0 ? d + dehors : g - dehors, H * (0.15 + Math.random() * 0.7)] : [g + l * (0.2 + Math.random() * 0.6), h < 0.75 ? -dehors : H + dehors];
    p.rentrer(x, y, Math.atan2(H / 2 - y, g + l / 2 - x) + (Math.random() - 0.5) * 0.8);
  }
  // Les poissons libres sortis du cadre reviennent au bout d'un moment.
  ramener(dt, poissons) { for (const p of poissons) if (p.cache && !p.pris && (p.dehors -= dt) < 0) this.rentrer(p); }
  // La partie de l'écran laissée aux poissons libres : le côté le plus large, sans les formes. Sur un écran étroit, tout l'écran.
  get rive() {
    const la = etroit(this.W) ? [] : this.actes.filter(a => a.phase !== 'eclat' && a.phase !== 'fini').map(a => a.forme);
    if (!la.length) return [0, this.W];
    const g = Math.min(...la.map(f => f.ancreX - f.Rmax * 1.9)), d = Math.max(...la.map(f => f.ancreX + f.Rmax * 1.9));
    return g > this.W - d ? [0, Math.max(18, g)] : [Math.min(this.W - 18, d), this.W];
  }
  // Rejoue la naissance (quand on en choisit une autre dans le panneau).
  rejouer(poissons) { this.arreter(); this.lancer(poissons); }
  // Passe tout de suite à la suite (bouton du panneau).
  passer(poissons) {
    if (!this.actes.length) this.lancer(poissons);
    else for (const a of this.actes) if (a.phase === 'vie') a.vers('eclat');
  }
  avancer(dt, poissons, eau) {
    const { r } = this; this.ramener(dt, poissons);
    if (!this.actes.length) {
      this.t += dt;
      if (r.scene !== 'poissons' && this.t > (r.scene === 'forme' ? 1 : r.dureePoissons)) this.lancer(poissons);
      return;
    }
    for (const a of this.actes) if (a.phase !== 'fini') a.avancer(dt, eau);
    if (this.actes.every(a => a.phase === 'fini')) { this.actes = []; this.t = 0; }
  }
  get visibles() { return this.actes.filter(a => a.phase !== 'attente' && a.phase !== 'fini'); }
  // Les zones que les poissons libres contournent.
  get zones() { return this.visibles.map(acte => ({ acte, x: acte.forme.x, y: acte.forme.y + acte.forme.R * 0.7, rayon: acte.forme.R * 2.3 })); }
  reperes() { const a = this.actes.filter(a => a.phase === 'vie'); return a.length ? a[0].forme.reperes() : []; }
}
