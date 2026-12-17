// Le déroulé. Les poissons nagent ; de petits groupes se détachent, tournent en ronde et deviennent chacun une forme.
// Les autres continuent de nager autour. Puis chaque forme rend sa matière à son groupe.
import { Meduse } from './meduse.js';
import { Matiere } from './matiere.js';

const APPEL = 1.5, FONTE = 2.4, ECLAT = 1.7, DECALAGE = 2.3;
export const etroit = W => W < 50; // téléphone : une seule forme
// Combien de poissons il faut au minimum : deux par forme, et toujours deux ou trois en liberté.
const libres = (W, nombre) => (etroit(W) || nombre > 2 ? 2 : 3);
export const minimum = (W, nombre) => (etroit(W) ? 4 : 2 * nombre + libres(W, nombre));

// Où vivent les formes : écart horizontal autour de la place choisie, hauteur, échelle, nombre de poissons.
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
    if (phase === 'vie') for (const p of this.groupe) { p.cache = true; p.ronde = null; p.masse = 0; }
    if (phase === 'eclat') this.groupe.forEach((p, k) => {
      const a = k / n * Math.PI * 2 + (Math.random() - 0.5) * 0.5, d = f.R * (0.45 + Math.random() * 0.35);
      p.poser(f.x + Math.cos(a) * d, f.y + f.R * 0.25 + Math.sin(a) * d, a + this.sens * 1.7);
      p.depart = k / n * 0.45; p.masse = 0; p.cache = false;
    });
    if (phase === 'fini') this.liberer();
  }
  liberer() {
    for (const p of this.groupe) { p.ronde = null; p.cache = p.pris = false; p.masse = 1; p.reste = 3 + Math.random() * 30; }
  }
  avancer(dt, eau) {
    this.t += dt;
    if (this.phase === 'attente') { if (this.t < 0) return; this.vers('appel'); }
    const f = this.forme, { r } = this.scene; f.avancer(dt, eau);
    if (this.phase === 'appel' || this.phase === 'fonte') {
      const a = this.phase === 'appel' ? 0 : this.t / FONTE;
      const ronde = { x: f.x, y: f.y + f.R * (0.15 + 0.75 * a), rayon: f.R * (1.35 - 0.45 * a), sens: this.sens, allure: 1.1 };
      for (const p of this.groupe) p.ronde = ronde;
    }
    if (this.phase === 'appel' && this.t > APPEL) this.vers('fonte');
    else if (this.phase === 'fonte') {
      const a = Math.min(1, this.t / FONTE); this.matiere.fondre(a, this.groupe);
      this.groupe.forEach((p, k) => { p.masse = Math.min(1, Math.max(0, (1.04 - a * (1 + 0.15 * (k % 3) / 2)) * 1.6)); });
      if (a >= 1) this.vers('vie');
    } else if (this.phase === 'vie') {
      if (r.scene === 'poissons' || (r.scene === 'boucle' && this.t > r.dureeForme)) this.vers('eclat');
    } else if (this.phase === 'eclat') {
      // La forme se déroule : les poissons repartent dans le sens de la ronde, de plus en plus large.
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
    // Assez de poissons pour chaque forme, sinon moins de formes ; une seule sur un écran étroit.
    let choix = PLACES.slice(0, etroit(this.W) ? 1 : this.r.nombre).map(p => ({ ...p }));
    const besoin = () => choix.reduce((s, p) => s + p.groupe, 0), reste = poissons.length - libres(this.W, choix.length);
    if (besoin() > reste) choix.forEach(p => { p.groupe = 2; });
    while (choix.length > 1 && besoin() > reste) choix.pop();
    this.seule = choix.length === 1;
    choix.forEach((place, k) => {
      // Les poissons les plus proches répondent à l'appel.
      const x = this.W * (this.r.place + place.dx), y = this.H * place.y;
      const groupe = poissons.filter(p => !p.pris).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y)).slice(0, place.groupe);
      for (const p of groupe) p.pris = true;
      this.actes.push(new Acte(this, place, groupe, k * DECALAGE));
    });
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
