// Le déroulé. Les poissons nagent ; deux ou trois se détachent et plongent, l'un après l'autre, au même endroit :
// chacun fait grandir la forme. Les autres continuent de nager autour. Puis ils s'en échappent un par un, et elle rétrécit.
import { Meduse } from './meduse.js';
import { Matiere } from './matiere.js';

const ECART = 0.65, PLONGEE = 0.8, DECALAGE = 1.8; // entre deux poissons, durée d'une plongée, entre deux formes
const lisse = x => x * x * (3 - 2 * x);
export const etroit = W => W < 50; // téléphone : une seule forme
// Il reste toujours deux ou trois poissons en liberté.
const libres = (W, nombre) => (etroit(W) || nombre > 2 ? 2 : 3);

// Où vivent les formes : écart horizontal autour de la place choisie, hauteur, échelle, nombre de poissons.
const PLACES = [
  { dx: -0.05, y: 0.57, echelle: 1, groupe: 3 },
  { dx: 0.13, y: 0.36, echelle: 0.78, groupe: 2 },
  { dx: -0.2, y: 0.3, echelle: 0.62, groupe: 2 },
];

class Acte {
  constructor(scene, place, groupe, attente) {
    Object.assign(this, { scene, place, groupe, phase: 'attente', t: -attente });
    for (const p of groupe) p.groupe = this;
    this.creer(); this.forme.bourgeon();
  }
  creer() {
    const { W, H, r } = this.scene, p = this.place;
    this.forme = new Meduse(W, H, r, p.echelle, r.place + (this.scene.seule ? 0 : p.dx), this.scene.seule ? 0.5 : p.y);
    this.matiere = new Matiere(this.forme, W, H, this.groupe.length);
  }
  vers(phase) {
    this.phase = phase; this.t = 0; this.avance = this.groupe.map(() => 0);
    if (phase === 'fini') this.liberer();
  }
  liberer() {
    for (const p of this.groupe) { p.cible = p.groupe = null; p.cache = p.pris = false; p.masse = 1; p.reste = 3 + Math.random() * 30; }
  }
  // La taille suit la quantité de matière reçue : chaque poisson compte.
  doser(part) { this.forme.voulu = Math.max(0.2, Math.sqrt(part)); }

  naitre(dt) {
    const f = this.forme; let recu = 0;
    this.groupe.forEach((p, k) => {
      if (this.t < k * ECART || p.cache) { if (p.cache) recu += 1; return; }
      p.cible = { x: f.x, y: f.y - f.R * 0.1 };
      // Arrivé au contact (ou trop longtemps en route), il plonge dedans.
      if (this.avance[k] || Math.hypot(p.x - f.x, p.y - f.y) < Math.max(3, f.R * 0.9) || this.t > k * ECART + 5) {
        const a = this.avance[k] = Math.min(1, this.avance[k] + dt / PLONGEE);
        this.matiere.fondre(k, a, p); p.masse = 1 - lisse(a); recu += lisse(a);
        if (a >= 1) { p.cache = true; p.cible = null; p.masse = 0; }
      }
    });
    this.doser(recu / this.groupe.length);
    if (recu >= this.groupe.length) this.vers('vie');
  }
  partir(dt) {
    const f = this.forme, n = this.groupe.length; let rendu = 0;
    this.groupe.forEach((p, k) => {
      if (this.t < k * ECART) return;
      if (p.cache) {
        // Il sort par l'ombrelle et file vers le large, jamais dans la même direction que les autres.
        const large = Math.atan2(this.scene.H * 0.5 - f.y, this.scene.W * 0.35 - f.x), a = large + [-0.75, 0.7, -0.1][k % 3] + (Math.random() - 0.5) * 0.4;
        p.poser(f.x + Math.cos(a) * f.R * 0.4, f.y - f.R * 0.2 + Math.sin(a) * f.R * 0.4, a); p.cache = false; p.masse = 0;
      }
      const a = this.avance[k] = Math.min(1, this.avance[k] + dt / PLONGEE);
      this.matiere.lacher(k, a / 0.8); p.masse = lisse(a); p.elan = Math.max(p.elan, 0.4 + 0.75 * a); rendu += lisse(a);
    });
    this.doser(1 - rendu / n);
    if (this.t > (n - 1) * ECART + PLONGEE + 0.9) this.vers('fini');
  }
  avancer(dt, eau) {
    this.t += dt;
    if (this.phase === 'attente') { if (this.t < 0) return; this.vers('naissance'); }
    this.forme.avancer(dt, eau);
    const { r } = this.scene;
    if (this.phase === 'naissance') this.naitre(dt);
    else if (this.phase === 'vie') { if (r.scene === 'poissons' || (r.scene === 'boucle' && this.t > r.dureeForme)) this.vers('depart'); }
    else if (this.phase === 'depart') { this.partir(dt); if (this.phase === 'fini') return; }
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
    else for (const a of this.actes) if (a.phase === 'vie') a.vers('depart');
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
  get zones() { return this.visibles.map(acte => ({ groupe: acte, f: acte.forme })).map(({ groupe, f }) => ({ groupe, x: f.x, y: f.y + f.R * 0.7, rayon: f.R * 2.3 })); }
  reperes() { const a = this.actes.filter(a => a.phase === 'vie'); return a.length ? a[0].forme.reperes() : []; }
}
