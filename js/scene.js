// Le déroulé. Les poissons nagent ; quelques-uns sortent du cadre, et les formes naissent du blanc de la page.
// Les autres continuent de nager autour. Puis chaque forme se déroule, et les poissons sortis du cadre en ressortent.
import { Meduse } from './meduse.js';
import { Matiere } from './matiere.js';
import { NAISSANCES } from './naissances.js';

const PLACE = 0.9, DECALAGE = 1.8, ECLAT = 1.7; // temps laissé aux poissons pour sortir, entre deux formes, durée du départ
const lisse = x => x * x * (3 - 2 * x);
export const etroit = W => W < 50; // téléphone : une seule forme
// Il reste toujours deux ou trois poissons en liberté.
const libres = (W, nombre) => (etroit(W) || nombre > 2 ? 2 : 3);

// Où vivent les formes : écart horizontal autour de la place choisie, hauteur, échelle, nombre de poissons qui leur laissent la place.
const PLACES = [
  { dx: -0.05, y: 0.57, echelle: 1, groupe: 3 },
  { dx: 0.13, y: 0.36, echelle: 0.78, groupe: 2 },
  { dx: -0.2, y: 0.3, echelle: 0.62, groupe: 2 },
];

class Acte {
  constructor(scene, place, groupe, attente) {
    Object.assign(this, { scene, place, groupe, phase: 'attente', t: -attente, sens: Math.random() < 0.5 ? 1 : -1 });
    this.creer();
  }
  creer() {
    const { W, H, r } = this.scene, p = this.place;
    this.forme = new Meduse(W, H, r, p.echelle, r.place + (this.scene.seule ? 0 : p.dx), this.scene.seule ? 0.5 : p.y);
    this.matiere = new Matiere(this.forme, W, H);
  }
  vers(phase) {
    this.phase = phase; this.t = 0;
    const f = this.forme, n = this.groupe.length;
    if (phase === 'naissance') {
      this.naissance = NAISSANCES[this.scene.r.naissance] || NAISSANCES.surface;
      if (this.naissance.taille) f.bourgeon(this.naissance.taille);
      this.matiere.preparer(this.naissance, f.Rmax);
    }
    // Les poissons qui étaient sortis du cadre naissent de la forme qui se déroule.
    if (phase === 'eclat') this.groupe.forEach((p, k) => {
      const a = k / n * Math.PI * 2 + (Math.random() - 0.5) * 0.5, d = f.R * (0.45 + Math.random() * 0.35);
      p.poser(f.x + Math.cos(a) * d, f.y + f.R * 0.25 + Math.sin(a) * d, a + this.sens * 1.7);
      p.depart = k / n * 0.45; p.masse = 0; p.cache = false; p.sortie = null;
    });
    if (phase === 'fini') this.liberer();
  }
  liberer() {
    for (const p of this.groupe) { p.ronde = p.sortie = null; p.cache = p.pris = false; p.masse = 1; p.reste = 3 + Math.random() * 30; }
  }
  // La même forme, qui naît à nouveau (pour comparer les façons de naître).
  recommencer(attente) { this.phase = 'attente'; this.t = -attente; this.creer(); }
  // Une lueur dans le blanc annonce la forme avant ses premiers chiffres.
  get annonce() { return this.phase === 'naissance' ? Math.sin(Math.PI * Math.min(1, this.t / this.naissance.duree * 1.15)) : 0; }

  avancer(dt, eau) {
    this.t += dt;
    if (this.phase === 'attente') { if (this.t < 0) return; this.vers('naissance'); }
    const f = this.forme, { r } = this.scene; f.avancer(dt, eau);
    if (this.phase === 'naissance') {
      const a = Math.min(1, this.t / this.naissance.duree);
      if (this.naissance.taille) f.voulu = this.naissance.taille + (1 - this.naissance.taille) * lisse(a);
      this.matiere.naitre(a, dt);
      if (a >= 1) { f.voulu = 1; this.vers('vie'); }
      return;
    }
    if (this.phase === 'vie') {
      if (r.scene === 'poissons' || (r.scene === 'boucle' && this.t > r.dureeForme)) this.vers('eclat');
    } else if (this.phase === 'eclat') {
      // La forme se déroule : les poissons repartent en s'écartant, de plus en plus large.
      const a = this.t / ECLAT, ronde = { x: f.x, y: f.y + f.R * 0.35, rayon: f.R * (0.75 + 1.2 * a), sens: this.sens, allure: 0.55 + 0.5 * a };
      for (const p of this.groupe) { p.ronde = ronde; p.masse = Math.min(1, Math.max(0, (this.t - p.depart) / 0.7)); }
      this.matiere.lacher(a / 0.62, this.groupe);
      if (this.t > ECLAT + 0.35) { this.vers('fini'); return; }
    }
    this.matiere.avancer(dt, eau, this.groupe);
  }
}

export class Scene {
  constructor(r) { this.r = r; this.t = 0; this.actes = []; }
  installer(W, H) {
    this.W = W; this.H = H;
    if (!this.actes.length) return;
    if (this.actes.every(a => a.phase === 'vie')) for (const a of this.actes) { a.creer(); a.matiere.remplir(); }
    else this.arreter();
  }
  arreter() { for (const a of this.actes) a.liberer(); this.actes = []; this.t = 0; }
  lancer(poissons) {
    // Assez de poissons pour chaque forme (ils en ressortiront), sinon moins de formes ; une seule sur un écran étroit.
    let choix = PLACES.slice(0, etroit(this.W) ? 1 : this.r.nombre).map(p => ({ ...p }));
    const besoin = () => choix.reduce((s, p) => s + p.groupe, 0), reste = poissons.length - libres(this.W, choix.length);
    if (besoin() > reste) choix.forEach(p => { p.groupe = 2; });
    while (choix.length > 1 && besoin() > reste) choix.pop();
    this.seule = choix.length === 1;
    choix.forEach((place, k) => {
      // Les poissons les mieux placés pour sortir quittent le cadre, l'un après l'autre.
      const groupe = poissons.filter(p => !p.pris).map(p => [p, this.porte(p)]).sort((a, b) => a[1].cout - b[1].cout).slice(0, place.groupe).map(([p, porte], i) => {
        p.pris = true; p.sortie = { cap: porte.cap, attente: (k * 2 + i) * 0.28 }; return p;
      });
      this.actes.push(new Acte(this, place, groupe, PLACE + k * DECALAGE));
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
  // Rejoue la naissance (quand on en choisit une autre dans le panneau).
  rejouer(poissons) {
    if (!this.actes.length) this.lancer(poissons);
    else this.actes.filter(a => a.phase !== 'eclat' && a.phase !== 'fini').forEach((a, k) => a.recommencer(0.3 + k * DECALAGE * 0.6));
  }
  // Passe tout de suite à la suite (bouton du panneau).
  passer(poissons) {
    if (!this.actes.length) this.lancer(poissons);
    else for (const a of this.actes) if (a.phase === 'vie') a.vers('eclat');
  }
  avancer(dt, poissons, eau) {
    const { r } = this;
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
  get zones() { return this.visibles.map(({ forme: f }) => ({ x: f.x, y: f.y + f.R * 0.7, rayon: f.R * 2.3 })); }
  reperes() { const a = this.actes.filter(a => a.phase === 'vie'); return a.length ? a[0].forme.reperes() : []; }
}
