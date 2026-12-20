// Le fond plein écran de fonds.html : quel fond (decors.js), ce que fait la souris, et ce qui vit dessus (les méduses, ou une fenêtre qui s'ouvre dans le mur).
// main.js lui demande, à chaque image, l'état à donner au rendu (etat). La souris laisse des carrés de matière, comme un poisson :
// elle nage, un petit banc la suit, des vagues ou un sillage en V partent d'elle, ou elle sème des étincelles. Ces carrés passent par goutte() (main.js).
import { DECORS, SURVOLS, COULEURS, TABLEAUX } from './decors.js';
import { ACCENTS } from './reglages.js';
import { panneau, suivant, touche, charger, cleAppareil, FINI } from './panneau.js';
import { AMBIANCES, TEINTES, ZONES } from './ambiance.js';
import { etroit } from './scene.js';

const CLE = cleAppareil('hero-fond'); // ceux de l'ordinateur ou ceux du téléphone (les mêmes par défaut)
// Les réglages choisis par l'utilisateur le 19 décembre 2026 au soir : le noir sans pixels (decor 'aucun'), les méduses (le seul rendu de la hero),
// la souris qui nage en couleurs changeantes, à demi-force.
// version : quand elle change, le fond gardé dans le navigateur reprend celui-ci.
export const FOND = {
  version: 2,
  decor: 'aucun',
  scene: 'meduses',  // meduses (seules, sans poissons) | meduses-poissons | fleur | fenetre | rien
  survol: 'sillage',
  couleur: 'changeant', // la couleur des carrés de la souris (COULEURS)
  force: 0.35,       // lumière du fond (1 : tel quel), gardée pour chaque fond dans forces
  vitesse: 1,        // vitesse de son mouvement
  souris: 0.5,       // force de l'effet de la souris
  forces: { mur: 0.35, aucun: 0.35, scintillements: 1, plancton: 1, reflets: 1, abysses: 1 }, // réglages du 20 décembre
  // Autour des méduses (ambiance.js) : quelques pixels sur le noir, pour qu'il ne fasse pas vide.
  ambiance: 'aucune', teinteAmbiance: 'bleuvert', zone: 'partout', densite: 1, eclatPixels: 1,
};
const SCENES = [['meduses', 'Les méduses seules, sans poissons'], ['meduses-poissons', 'Les méduses, après les poissons'], ['fleur', 'La fleur, après les poissons'], ['fenetre', 'Une fenêtre s’ouvre dans le mur'], ['rien', 'Le fond seul']];
const N = Object.fromEntries(DECORS.map(([cle], i) => [cle, i]));

export class Decor {
  constructor(rendu, form, bouton, quandScene) {
    this.rendu = rendu; this.r = charger(CLE, FOND); this.calme = matchMedia('(prefers-reduced-motion: reduce)');
    if (this.r.version !== FOND.version) { this.r.decor = FOND.decor; this.r.version = FOND.version; try { localStorage.setItem(CLE, JSON.stringify(this.r)); } catch {} }
    this.pos = null; this.avant = null; this.cible = null; this.force = 0; this.immobile = 9; this.t = 0; this.tFenetre = 0; this.image = false;
    this.banc = []; this.vagues = []; this.grains = []; this.parcours = 0; this.eclat = 0; this.decorActuel = this.r.decor;
    addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; this.cible = [e.clientX, e.clientY]; this.immobile = 0; });
    document.documentElement.addEventListener('pointerleave', () => { this.cible = null; });
    addEventListener('blur', () => { this.cible = null; });
    if (!FINI) addEventListener('dragover', e => e.preventDefault()); // glisser une image : seulement pour les essais, pas dans la version terminée
    if (!FINI) addEventListener('drop', e => { e.preventDefault(); const f = [...e.dataTransfer.files].find(f => f.type.startsWith('image/')); if (f) this.ouvrirImage(f); });
    this.quandScene = quandScene;
    this.monter(form, bouton);
    window.heroDecor = this; // pour les essais et les vidéos
  }
  get vivant() { return ['meduses', 'meduses-poissons', 'fleur'].includes(this.r.scene); }
  installer(W, H, casePx) { this.W = W; this.H = H; this.casePx = casePx; }
  rejouer() { this.tFenetre = 0; }
  async ouvrirImage(fichier) {
    const img = new Image(); img.src = URL.createObjectURL(fichier);
    try { await img.decode(); } catch { return; }
    this.perso = img; this.rendu.image(img); this.image = true; this.charge = 'image'; this.r.decor = 'image'; this.ui?.afficher(); this.ui?.sauver();
  }
  // Le tableau voulu, dans la texture de l'image (une seule à la fois) ; rien si c'est déjà lui.
  charger(url) {
    if (url === 'image' && this.perso && this.charge !== 'image') { this.attendu = null; this.rendu.image(this.perso); this.charge = 'image'; return; }
    if (!url || url === 'image' || this.charge === url || this.attendu === url) return;
    this.attendu = url; const img = new Image(); img.src = url;
    img.decode().then(() => { if (this.attendu !== url) return; this.rendu.image(img); this.charge = url; this.attendu = null; }, () => { this.attendu = null; });
  }
  // La fenêtre, en cases : à droite sur un ordinateur, en haut sur un téléphone.
  fenetre() {
    const { W, H } = this;
    if (etroit(W)) { const w = Math.round(W * 0.84), h = Math.round(Math.min(H * 0.42, w * 0.8)), x = Math.round(W / 2), y = Math.round(H * 0.34); return [x - w / 2 | 0, y - h / 2 | 0, x + w / 2 | 0, y + h / 2 | 0]; }
    const w = Math.round(W * 0.34), h = Math.round(Math.min(H * 0.64, w * 0.8)), x = Math.round(W * 0.72), y = Math.round(H * 0.5);
    return [x - (w >> 1), y - (h >> 1), x + (w >> 1), y + (h >> 1)];
  }

  // L'état du fond pour cette image ; les carrés de la souris passent par l'eau et les gouttes de main.js.
  etat(dt, eau, goutte) {
    const { r } = this, calme = this.calme.matches;
    this.t += dt * r.vitesse * (calme ? 0.1 : 1); this.tFenetre += dt; this.immobile += dt;
    // La souris, en cases, lissée.
    const c = this.cible && [this.cible[0] / this.casePx, this.cible[1] / this.casePx];
    if (c) this.pos = this.pos ? this.pos.map((v, k) => v + (c[k] - v) * Math.min(1, dt * 14)) : c;
    this.force += ((c && !calme ? 1 : 0) - this.force) * Math.min(1, dt * 4);
    if (!calme) this.nager(dt, eau, goutte, c);
    this.avant = this.pos && [...this.pos];
    // Le fond, et celui qu'on voit net (dans la fenêtre, sous la loupe, dans les lettres découpées).
    const fen = r.scene === 'fenetre';
    let n = N[r.decor] ?? 0; if (n === N.image && !this.image) n = N.sierra; if (fen && !n) n = N.mur;
    const tableau = [N.sierra, N.ciel, N.image].includes(n);
    const net = (fen || n === N.mur) && !tableau ? (this.image ? N.image : N.sierra) : n; // la fenêtre montre une image ; les lettres découpées, le fond lui-même
    this.charger(DECORS[net][0] === 'image' ? 'image' : TABLEAUX[DECORS[net][0]] || TABLEAUX[DECORS[n][0]]);
    const ouvrir = fen ? (calme ? 1 : lisse((this.tFenetre - 0.8) / 2)) : 0;
    return {
      n, net, temps: this.t,
      force: r.force * (ECLAT[DECORS[n][0]] ?? 1), ouverture: ouvrir, fenetre: this.fenetre(), fenetreImage: fen && [N.sierra, N.ciel, N.image].includes(net) ? 1 : 0,
    };
  }

  // La couleur des carrés de la souris : [part de la couleur, rang de l'accent] (voir goutte dans main.js).
  // 0 : le bleu des poissons ; accent 0 : le vert des méduses ; 1 : l'orange du papillon ; après les formes, le blanc de l'encre du titre, puis la lumière.
  couleur(decalage = 0) {
    switch (this.r.couleur) {
      case 'vert': return [1, 0];
      case 'orange': return [1, 1];
      case 'blanc': return [1, ENCRE];
      case 'lumiere': return [1, LUMIERE];
      case 'changeant': { // du bleu au vert et retour, puis du bleu à l'orange et retour
        const x = (this.t * 0.35 + decalage) % 4, s = x % 1, montee = Math.floor(x) % 2 === 0;
        return [montee ? s : 1 - s, x < 2 ? 0 : 1];
      }
      default: return [0, 0];
    }
  }

  // Les carrés de la souris. Un carré d'une image : une goutte qui ne vit que le temps d'être dessinée.
  nager(dt, eau, goutte, c) {
    const { r } = this, f = this.force * r.souris, pos = this.pos;
    const carre = (x, y, v, col) => { if (v > 0.03) goutte(x, y, Math.min(1, v), 0.02, col[0], col[1], true); };
    let dx = 0, dy = 0, d = 0;
    if (pos && this.avant && c) { dx = pos[0] - this.avant[0]; dy = pos[1] - this.avant[1]; d = Math.hypot(dx, dy); }
    const vitesse = d / Math.max(dt, 1e-3), ux = d ? dx / d : 0, uy = d ? dy / d : 0;
    if (d > 0.05) this.immobile = 0;
    // La lumière rayonne : autour de la tête, des carrés plus sombres, qui palpitent un peu, comme une flamme.
    if (r.couleur === 'lumiere') {
      this.eclat += ((d > 0.05 ? 1 : this.immobile < 0.6 ? 0.5 : 0) * f - this.eclat) * Math.min(1, dt * (d > 0.05 ? 6 : 2));
      if (pos && this.eclat > 0.03) {
        const vacille = 0.85 + 0.15 * Math.sin(this.t * 11) * Math.sin(this.t * 7.3 + 1);
        if (r.survol === 'banc') for (const p of this.banc) this.rayonner(p.x, p.y, 2.4, 0.3 * this.eclat * vacille, carre);
        else this.rayonner(pos[0], pos[1], 4.2, 0.42 * this.eclat * vacille, carre);
      }
    }
    switch (r.survol) {
      case 'sillage': // une tête de quelques carrés pleins, et une traînée que l'eau emporte
        if (d > 0.05 && f > 0.05) {
          const col = this.couleur();
          eau.pousser(pos[0], pos[1], dx / dt * 0.25, dy / dt * 0.25, 2.6, 0.35 * r.souris);
          for (let k = 0; k < 4; k++) goutte(pos[0] + (Math.random() - 0.5) * 1.6, pos[1] + (Math.random() - 0.5) * 1.6, 0.95, 0.12, ...col);
          for (let n = Math.min(60, d * 6 * r.souris); n > 0; n--) if (Math.random() < n) {
            const s = Math.random();
            goutte(this.avant[0] + dx * s + (Math.random() - 0.5) * 2, this.avant[1] + dy * s + (Math.random() - 0.5) * 2, 0.45 + Math.random() * 0.45, (0.05 - 0.085 * Math.log(1 - Math.random() * 0.97)) * 3, ...col);
          }
        }
        break;
      case 'banc': this.banc5(dt, eau, goutte, carre, c, ux, uy); break;
      case 'vague': { // à chaque bout de chemin, un anneau de carrés part de la souris et s'élargit, suivi d'un second plus pâle
        this.parcours += d;
        if (this.parcours > 4 && f > 0.05 && this.vagues.length < 12) { this.parcours = 0; this.vagues.push({ x: pos[0], y: pos[1], age: 0, col: this.couleur(), force: Math.min(1, 0.5 + vitesse / 60) }); }
        for (const v of this.vagues) {
          v.age += dt; const R = v.age * 15, fin = 1 - v.age / 1.1; if (fin <= 0) continue;
          for (let j = Math.floor(v.y - R - 1); j <= v.y + R + 1; j++) for (let i = Math.floor(v.x - R - 1); i <= v.x + R + 1; i++) {
            const e = Math.hypot(i + 0.5 - v.x, j + 0.5 - v.y) - R;
            const a = Math.abs(e) < 0.55 ? 1 : Math.abs(e + 3.5) < 0.5 ? 0.45 : 0; if (!a) continue;
            carre(i + 0.5, j + 0.5, a * (0.25 + 0.75 * fin) * 0.95 * v.force * r.souris, v.col);
          }
        }
        this.vagues = this.vagues.filter(v => v.age < 1.1);
        break;
      }
      case 'bateau': // de chaque côté, des carrés s'écartent du chemin : deux bras en V derrière la souris, comme l'eau derrière un bateau
        if (d > 0.05 && f > 0.05) {
          const s = Math.min(vitesse, 70), col = this.couleur();
          eau.pousser(pos[0], pos[1], dx / dt * 0.2, dy / dt * 0.2, 2.2, 0.25 * r.souris);
          carre(pos[0], pos[1], 0.95, col); carre(pos[0] - ux, pos[1] - uy, 0.8, col);
          for (let n = Math.min(8, d / 0.6); n > 0; n--) if (Math.random() < n) for (const cote of [-1, 1]) {
            const q = Math.random();
            this.grains.push({ x: this.avant[0] + dx * q - ux, y: this.avant[1] + dy * q - uy, vx: -uy * cote * s * 0.36 - ux * s * 0.04, vy: ux * cote * s * 0.36 - uy * s * 0.04, age: 0, vie: 0.9, col, force: 0.9 });
          }
        }
        break;
      case 'etincelles': // elle sème des carrés qui sautent un peu, retombent et clignotent en s'éteignant
        if (f > 0.05) for (let n = Math.min(12, d * 0.9 + dt * 3); n > 0; n--) if (Math.random() < n) {
          const a = Math.random() * Math.PI * 2, v = 2 + Math.random() * 7;
          this.grains.push({ x: pos[0], y: pos[1], vx: Math.cos(a) * v + dx / dt * 0.15, vy: Math.sin(a) * v - 5, age: 0, vie: 0.7 + Math.random() * 0.9, col: this.couleur(Math.random() * 0.5), force: 0.95, poids: 16, clignote: Math.random() * 6 });
        }
        break;
    }
    // Les grains : ils avancent, ralentissent, s'éteignent.
    let garde = 0;
    for (const g of this.grains) {
      g.age += dt; if (g.age >= g.vie || this.grains.length > 900) continue;
      if (g.poids) g.vy += g.poids * dt; else { g.vx *= 1 - dt * 1.2; g.vy *= 1 - dt * 1.2; }
      g.x += g.vx * dt; g.y += g.vy * dt;
      const fin = 1 - g.age / g.vie, scint = g.clignote !== undefined ? 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(g.age * 26 + g.clignote)) ** 2 : 1;
      carre(g.x, g.y, g.force * (0.3 + 0.7 * fin) * scint * r.souris, g.col);
      this.grains[garde++] = g;
    }
    this.grains.length = garde;
  }

  // Un disque de carrés de plus en plus sombres, de rayon R cases.
  rayonner(x, y, R, v, carre) {
    for (let j = Math.floor(y - R); j <= y + R; j++) for (let i = Math.floor(x - R); i <= x + R; i++) {
      const d2 = (i + 0.5 - x) ** 2 + (j + 0.5 - y) ** 2; if (d2 > R * R) continue;
      carre(i + 0.5, j + 0.5, v * Math.exp(-d2 / (R * R * 0.28)), [1, LUMIERE]);
    }
  }

  // Le petit banc : cinq poissons de trois carrés suivent la souris en file ; quand elle s'arrête, ils tournent autour d'elle.
  banc5(dt, eau, goutte, carre, c, ux, uy) {
    const { r } = this, pos = this.pos;
    if (!pos) return;
    if (!this.banc.length) for (let k = 0; k < 5; k++) this.banc.push({ x: pos[0] - k * 2, y: pos[1] + (k % 2 ? 2 : -2), vx: 0, vy: 0, ux: 1, uy: 0 });
    const arret = this.immobile > 0.35, f = this.force * r.souris;
    this.banc.forEach((p, k) => {
      let tx, ty;
      if (arret) { const a = this.t * 1.1 + k * Math.PI * 2 / 5, R = 5 + k * 0.9; tx = pos[0] + Math.cos(a) * R; ty = pos[1] + Math.sin(a) * R * 0.7; }
      else { const recul = 3 + k * 2.6, ecart = Math.sin(this.t * 2.2 + k * 1.7) * (1.5 + k * 0.4); tx = pos[0] - ux * recul - uy * ecart; ty = pos[1] - uy * recul + ux * ecart; }
      let vx = (tx - p.x) * 4, vy = (ty - p.y) * 4; const v = Math.hypot(vx, vy), max = 45; if (v > max) { vx *= max / v; vy *= max / v; }
      p.vx += (vx - p.vx) * Math.min(1, dt * 5); p.vy += (vy - p.vy) * Math.min(1, dt * 5);
      p.x += p.vx * dt; p.y += p.vy * dt;
      const sp = Math.hypot(p.vx, p.vy); if (sp > 0.5) { p.ux = p.vx / sp; p.uy = p.vy / sp; }
      if (f < 0.05) return;
      const col = this.couleur(k * 0.3);
      carre(p.x, p.y, 0.95 * f, col); carre(p.x - p.ux, p.y - p.uy, 0.75 * f, col); carre(p.x - 2 * p.ux, p.y - 2 * p.uy, 0.5 * f, col);
      eau.pousser(p.x, p.y, p.vx * 0.4, p.vy * 0.4, 2, 0.18 * r.souris);
      for (let n = sp * dt * 1.2 * r.souris; n > 0; n--) if (Math.random() < n) goutte(p.x - 2.5 * p.ux + (Math.random() - 0.5) * 1.4, p.y - 2.5 * p.uy + (Math.random() - 0.5) * 1.4, 0.4 + Math.random() * 0.4, 0.06 - 0.06 * Math.log(1 - Math.random() * 0.97), ...col);
    });
  }

  // Changer de fond : chaque fond garde sa propre lumière.
  choisirDecor(cle) {
    const { r } = this; r.forces = { ...(r.forces || {}) };
    r.forces[this.decorActuel] = r.force; r.decor = cle; r.force = r.forces[cle] ?? 1; this.decorActuel = cle;
  }

  monter(form, bouton) {
    if (!form) return;
    this.ui = panneau(form, bouton, this.r, CLE, {
      listes: [['decor', 'Fond', DECORS], ['scene', 'Dessus', SCENES], ['ambiance', 'Autour des méduses (premiers essais)', AMBIANCES], ['teinteAmbiance', 'Couleur des pixels', TEINTES], ['zone', 'Où', ZONES], ['survol', 'Au survol de la souris', SURVOLS], ['couleur', 'Couleur de la souris', COULEURS]],
      curseurs: [
        ['force', 'Lumière du fond', 0.2, 1.8, 0.05, v => '× ' + v.toFixed(2)],
        ['vitesse', 'Mouvement du fond', 0, 3, 0.1, v => v ? '× ' + v.toFixed(1) : 'immobile'],
        ['densite', 'Nombre de pixels autour', 0.2, 2.5, 0.1, v => '× ' + v.toFixed(1)],
        ['eclatPixels', 'Lumière de ces pixels', 0.3, 2, 0.05, v => '× ' + v.toFixed(2)],
        ['souris', 'Force de la souris', 0, 2, 0.1, v => v ? '× ' + v.toFixed(1) : 'aucune'],
      ],
    }, cle => {
      if (cle === 'scene') { this.rejouer(); this.quandScene?.(); }
      if (cle === 'decor') { this.choisirDecor(this.r.decor); this.ui.afficher(); this.ui.sauver(); }
      if (cle === 'force') this.r.forces = { ...(this.r.forces || {}), [this.r.decor]: this.r.force };
      if (cle === 'survol') { this.banc = []; this.vagues = []; this.grains = []; }
    });
    const choisir = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/*', hidden: true });
    choisir.addEventListener('change', () => { if (choisir.files[0]) this.ouvrirImage(choisir.files[0]); });
    form.append(choisir);
    this.ui.bouton('Choisir une image…', () => choisir.click());
    this.ui.bouton('Réinitialiser', () => { Object.assign(this.r, FOND, { forces: { ...FOND.forces } }); this.decorActuel = this.r.decor; this.ui.afficher(); this.ui.sauver(); this.rejouer(); this.quandScene?.(); });
    this.ui.copier();
    // D : le fond suivant ; S : l'effet de souris suivant ; C : sa couleur suivante ; F : rouvrir la fenêtre.
    touche(k => {
      if (k === 'd') this.choisirDecor(suivant(DECORS, this.r.decor));
      else if (k === 's') { this.r.survol = suivant(SURVOLS, this.r.survol); this.banc = []; this.vagues = []; this.grains = []; }
      else if (k === 'c') this.r.couleur = suivant(COULEURS, this.r.couleur);
      else if (k === 'a') this.r.ambiance = suivant(AMBIANCES, this.r.ambiance);
      else if (k === 'f') this.rejouer();
      else if (k === 'h') { form.hidden = true; bouton.hidden = !bouton.hidden; return; }
      else return;
      this.ui.afficher(); this.ui.sauver();
    });
  }
}

// Un tableau trop clair pour un titre blanc : il est assombri d'autant.
const ECLAT = { ciel: 0.6 };
const ENCRE = ACCENTS.length, LUMIERE = ACCENTS.length + 1; // leurs rangs après les couleurs des formes (rendu.js)
const lisse = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
