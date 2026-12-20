// L'entrée de la hero (fonds.html), d'un seul geste : tout part du noir.
// Le fond (la lumière et la neige marine) apparaît en fondu, en même temps que naissent les méduses ; puis le titre sort des pixels
// et la barre s'allume, symbole après symbole. Le fond peut aussi s'allumer grain par grain, ou la lumière descendre de la surface.
// Une seule horloge règle le tout ; le bouton « Entrée » règle chaque moment (clé hero-entree). E : rejouer.
import { panneau, touche, charger, cleAppareil, surTelephone } from './panneau.js';

const CLE = cleAppareil('hero-entree'); // ceux de l'ordinateur ou ceux du téléphone
export const ENTREE = {
  version: 3,          // 2 : le fond et les méduses en même temps ; 3 : le fond en fondu (demandés le 20 décembre) ; les moments ci-dessous sont ceux de l'utilisateur
  scenario: 'lumiere',  // lumiere | aucune (tout est déjà là, pour régler le reste)
  fond: 'fondu',        // comment apparaît le fond : fondu | grains | descente
  naissance: 'vague',   // comment naissent les méduses (naissances.js) : vague | chiffres | surface
  vitesse: 1,           // tout le déroulé, plus lent ou plus rapide
  noir: 0.5,            // le noir du début, en secondes
  duree: 2.5,           // le fond met ce temps à apparaître (en descente : la lumière, de la surface jusqu'au fond)
  lisiere: 1,           // en descente : la pointe des rayons, plus claire pendant qu'ils descendent
  neige: 1.5,           // la neige suit la lumière avec ce retard
  meduses: 0,           // on voit la première méduse, après le début de la lumière : 0, en même temps que le fond
  ecart: 0.25,          // puis les suivantes, à cet écart
  titre: 0.8,           // le titre sort des pixels
  nav: 1.5,             // la barre s'allume
};
// Sur le téléphone (réglages du 20 décembre) : le titre arrive plus tôt.
export const ENTREE_TEL = { ...ENTREE, titre: 0.4 };
const DEFAUTS = surTelephone() ? ENTREE_TEL : ENTREE;
const SCENARIOS = [['lumiere', 'Du noir, puis tout apparaît'], ['aucune', 'Aucune : tout est déjà là']];
const FONDS = [['fondu', 'En fondu'], ['grains', 'Grain par grain, dans une lumière qui se lève'], ['descente', 'La lumière descend de la surface']];
const NAISSANCES = [['vague', 'Une vague les dessine, du haut aux filaments'], ['chiffres', 'Case par case'], ['surface', 'Elles remontent des profondeurs']];
const s = v => v.toFixed(1) + ' s';
const CURSEURS = [
  ['vitesse', 'Vitesse de toute l’entrée', 0.5, 2, 0.05, v => '× ' + v.toFixed(2)],
  ['noir', 'Le noir, au début', 0, 2, 0.1, s],
  ['duree', 'Le fond apparaît en', 0.3, 6, 0.1, s],
  ['lisiere', 'Pointe des rayons (en descente)', 0, 2, 0.05, v => '× ' + v.toFixed(2)],
  ['neige', 'La neige suit la lumière de', 0, 3, 0.1, s],
  ['meduses', 'Les méduses apparaissent à', -0.5, 5, 0.1, s],
  ['ecart', 'Écart entre les méduses', 0, 1.5, 0.05, s],
  ['titre', 'Le titre apparaît à', 0, 6, 0.1, s],
  ['nav', 'La barre s’allume à', 0, 7, 0.1, s],
];
// Le temps qu'une naissance met à se voir (naissances.js), selon sa façon de naître.
const AVANCE = { vague: 0.5, chiffres: 0.35, surface: 0.6 };
const lisse = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
const douce = t => { t = Math.min(1, Math.max(0, t)); return 1 - (1 - t) * (1 - t); }; // le fondu : il se voit vite, puis il se pose
const sortie = t => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3; // vite au début, puis elle ralentit, comme une lumière qui se pose

export class Entree {
  // parts : la lumière, le titre, la barre, et deux fonctions de main.js (relancer les méduses ; tout afficher d'un coup).
  constructor(form, bouton, parts) {
    this.parts = parts; this.r = charger(CLE, DEFAUTS); this.calme = matchMedia('(prefers-reduced-motion: reduce)');
    if (this.r.version !== DEFAUTS.version) this.r = { ...DEFAUTS };
    this.debut = null; this.t = 0;
    if (form) this.monter(form, bouton);
    window.heroEntree = this; // pour les essais et les vidéos
  }
  get vive() { return this.r.scenario !== 'aucune' && !this.calme.matches; }
  // Les moments, en secondes depuis le début (la vitesse comprise).
  moment(cle) { const r = this.r; return this.vive ? (cle === 'noir' ? r.noir : r.noir + r[cle]) / r.vitesse : 0; }
  // Quand naît la première méduse (scene.js, r.premiere) : un peu avant qu'on la voie, car le début de sa naissance est encore invisible.
  get premiere() { return Math.max(0, this.moment('meduses') - AVANCE[this.r.naissance] / this.r.vitesse); }
  get ecartMeduses() { return this.vive ? this.r.ecart / this.r.vitesse : 0.35; }
  rejouer() { this.debut = null; this.parts.relancer(); }
  // À chaque image, avant le titre : temps en secondes (celui de la page).
  avancer(temps) {
    const { r, parts } = this;
    if (this.debut === null) {
      this.debut = temps;
      if (this.vive) { parts.titre && (parts.titre.debut = temps + this.moment('titre')); parts.nav?.entree(this.moment('nav')); }
      else { parts.titre && (parts.titre.debut = temps - 60); parts.nav?.entree(0, true); parts.toutDeSuite(); }
    }
    const t = this.t = temps - this.debut;
    if (!parts.lumiere) return;
    const L = parts.lumiere;
    if (!this.vive) { L.entree = [2, 1, 2, 0]; L.fondu = [1, 1, 1, 1]; return; }
    const d = Math.max(0.1, r.duree / r.vitesse), u = (t - this.moment('noir')) / d, n = (t - this.moment('neige')) / d;
    // L.entree : [jusqu'où la lumière est descendue (en part de la hauteur), sa force, jusqu'où la neige est allumée, l'éclat de la pointe]
    // L.fondu : [l'opacité de la lumière, celle de la neige, la part des grains de poussière allumés, celle des grains de neige]
    if (r.fond === 'descente') {
      L.entree = [sortie(u) * 1.35, sortie(u * 2.2), sortie(n) * 1.45, r.lisiere * Math.max(0, 1 - Math.max(0, u)) * Math.min(1, Math.max(0, u) * 6)]; L.fondu = [1, 1, 1, 1];
    } else if (r.fond === 'grains') {
      L.entree = [2, lisse(u), 2, 0]; L.fondu = [1, 1, sortie(u * 1.25), sortie(n * 1.25)];
    } else {
      L.entree = [2, 1, 2, 0]; L.fondu = [douce(u), douce(n), 1, 1];
    }
  }
  monter(form, bouton) {
    const r = this.r;
    const ui = this.ui = panneau(form, bouton, r, CLE, { listes: [['scenario', 'L’entrée', SCENARIOS], ['fond', 'Le fond apparaît', FONDS], ['naissance', 'Les méduses naissent', NAISSANCES]], curseurs: CURSEURS }, () => this.rejouer());
    ui.bouton('Rejouer l’entrée (E)', () => this.rejouer(), true);
    ui.bouton('Réinitialiser', () => { Object.assign(r, DEFAUTS); ui.afficher(); ui.sauver(); this.rejouer(); });
    ui.copier();
    touche(k => {
      if (k === 'e') this.rejouer();
      else if (k === 'h') { form.hidden = true; bouton.hidden = !bouton.hidden; }
    });
  }
}
