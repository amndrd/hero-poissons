// Le déroulé : les poissons nagent, se mettent en ronde, deviennent la forme, puis la forme leur rend leur matière.
import { Meduse } from './meduse.js';
import { Matiere } from './matiere.js';

export const APPEL = 1.5, FONTE = 2.6, ECLAT = 1.8;

export class Scene {
  constructor(r) { this.r = r; this.phase = 'poissons'; this.t = 0; this.forme = null; this.matiere = null; this.ronde = null; }
  installer(W, H, poissons) {
    this.W = W; this.H = H;
    if (this.phase === 'vie') { this.creer(); this.matiere.remplir(); }
    else if (this.phase !== 'poissons') this.vers('poissons', poissons);
  }
  creer() { this.sens ||= 1; this.forme = new Meduse(this.W, this.H, this.r); this.matiere = new Matiere(this.forme, this.W, this.H); }
  vers(phase, poissons) {
    this.phase = phase; this.t = 0;
    if (phase === 'poissons') { this.forme = this.matiere = this.ronde = null; for (const p of poissons) { p.masse = 1; p.reste = 3 + Math.random() * 30; } }
    if (phase === 'appel') { this.creer(); this.sens = Math.random() < 0.5 ? 1 : -1; }
    if (phase === 'vie') { this.ronde = null; for (const p of poissons) p.masse = 0; }
    if (phase === 'eclat') {
      const f = this.forme, n = poissons.length;
      poissons.forEach((p, k) => {
        const a = k / n * Math.PI * 2 + (Math.random() - 0.5) * 0.5, d = f.R * (0.45 + Math.random() * 0.35);
        p.poser(f.x + Math.cos(a) * d, f.y + f.R * 0.25 + Math.sin(a) * d, a + this.sens * 1.7);
        p.depart = ((k * 3) % n) / n * 0.5; p.masse = 0;
      });
    }
  }
  // Passe tout de suite à la suite (bouton du panneau).
  passer(poissons) {
    if (this.phase === 'poissons') this.vers('appel', poissons); else if (this.phase === 'vie') this.vers('eclat', poissons);
  }
  avancer(dt, poissons, eau) {
    const { r } = this; this.t += dt;
    if (this.phase === 'poissons') { if (r.scene !== 'poissons' && this.t > (r.scene === 'forme' ? 1 : r.dureePoissons)) this.vers('appel', poissons); return; }
    this.forme.avancer(dt, eau);
    const f = this.forme;
    if (this.phase === 'appel' || this.phase === 'fonte') {
      const a = this.phase === 'appel' ? 0 : this.t / FONTE;
      this.ronde = { x: f.x, y: f.y + f.R * (0.15 + 0.75 * a), rayon: f.R * (1.5 - 0.65 * a), sens: this.sens, allure: 1.1 };
    }
    if (this.phase === 'appel' && this.t > APPEL) this.vers('fonte', poissons);
    else if (this.phase === 'fonte') {
      const a = Math.min(1, this.t / FONTE); this.matiere.fondre(a, poissons);
      poissons.forEach((p, k) => { p.masse = Math.min(1, Math.max(0, (1.04 - a * (1 + 0.15 * (k % 3) / 2)) * 1.6)); });
      if (a >= 1) this.vers('vie', poissons);
    } else if (this.phase === 'vie') {
      if (r.scene === 'poissons' || (r.scene === 'boucle' && this.t > r.dureeForme)) this.vers('eclat', poissons);
    } else if (this.phase === 'eclat') {
      // La méduse se déroule : les poissons repartent dans le sens de la ronde, de plus en plus large.
      const a = this.t / ECLAT;
      this.ronde = { x: f.x, y: f.y + f.R * 0.35, rayon: f.R * (0.75 + 1.2 * a), sens: this.sens, allure: 0.55 + 0.5 * a };
      this.matiere.lacher(a / 0.62, poissons);
      for (const p of poissons) p.masse = Math.min(1, Math.max(0, (this.t - p.depart) / 0.7));
      if (this.t > ECLAT + 0.35) { this.vers('poissons', poissons); return; }
    }
    this.matiere.avancer(dt, eau, poissons);
  }
}
