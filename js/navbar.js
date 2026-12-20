// La barre de navigation (fonds.html) : des liens en blanc, chacun précédé d'un petit symbole en carrés.
// Un symbole est une grille de 5 × 5 carrés, comme celle du fond : les carrés éteints restent visibles, très pâles,
// ceux qui sont allumés dessinent le symbole. À l'ouverture de la page, ils s'allument un à un, comme le titre sort des pixels ;
// au survol (ou au clavier), le symbole s'anime image par image, en pas de pixels : chacun a son petit film.
import { panneau, suivant, touche, charger, cleAppareil, FINI } from './panneau.js';
import { CATALOGUE, PAR_DEFAUT, COMBINAISONS, NUMERO, GROUPES, LIENS, marque, grille } from './symboles.js';

const CLE = cleAppareil('hero-nav'); // ceux de l'ordinateur ou ceux du téléphone (les mêmes par défaut)
export const NAV = {
  couleur: 'blanc',  // les carrés allumés au survol : blanc | meduse | changeant
  place: 'droite',   // droite | centre : où sont les liens
  logo: false,       // la petite méduse en carrés, à gauche
  animer: true,      // au survol, les symboles s'animent ; sinon ils ne font que s'éclairer
  symboles: PAR_DEFAUT, // le symbole de chaque lien (le catalogue est dans symboles.js ; on les choisit dans symboles.html)
};
// Les réglages choisis par l'utilisateur le 20 décembre 2026 : blanc, à droite, sans logo, animés.
const COULEURS = [['blanc', 'Blanc'], ['meduse', 'Le vert des méduses'], ['changeant', 'Une couleur qui change (comme la souris)']];
const PLACES = [['droite', 'À droite'], ['centre', 'Au centre']];
const PAS = 0.11;           // secondes par image du film, au survol
const FONDU = 0.06;         // secondes pour qu'un carré s'allume ou s'éteigne
const PALE = 0.16;          // un carré éteint : blanc à 16 %
const BLANC = [255, 255, 255], VERT = [95, 227, 162], BLEU = [74, 135, 255], ORANGE = [255, 138, 31];
const melange = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);

// Le logo : une petite méduse qui nage (sa cloche se serre, ses filaments ondulent).
const MEDUSE = ['..###.. .#####. ####### .#.#.#. .#.#.#. ..#.#..', '....... ..###.. .#####. ####### #.#.#.# .#.#.#.'].map(grille);
// Le menu du téléphone : trois traits, qui deviennent une croix.
const MENU = { lignes: grille('##### ..... ##### ..... #####'), milieu: grille('..... ..... ##### ..... .....'), croix: grille('#...# .#.#. ..#.. .#.#. #...#') };

// Les symboles fixes : le logo et le menu. Ceux des liens viennent du catalogue (symboles.js).
const FIXES = {
  meduse: { repos: MEDUSE[0], image: n => MEDUSE[Math.floor(n / 2) % 2] },
  menu: { repos: MENU.lignes, image: () => MENU.lignes },
};

// Un symbole, dessiné dans son canvas. Chaque carré a sa lumière v (0 éteint, 1 allumé), qui va vers sa cible.
export class Symbole {
  constructor(canvas, forme) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.survol = false; this.essai = 0; this.t = 0; this.eclat = 0; this.fixe = null;
    this.changer(forme); this.retard.fill(1e9); this.v.fill(0); // éteint jusqu'à l'entrée, et ses carrés pâles cachés aussi
    this.debutPale = 1e9; this.pale = 0;
  }
  // Une autre forme (choisie dans symboles.html) : elle prend sa place, allumée.
  changer(forme) {
    this.forme = forme; const { w, h } = forme.repos; this.w = w; this.h = h; this.t = 0;
    this.cible = forme.repos.c; this.v = Float32Array.from(this.cible); this.retard = new Float32Array(w * h);
    if (this.dpr) this.ajuster(this.dpr);
    this.sale = true;
  }
  ajuster(dpr) {
    const carre = parseFloat(getComputedStyle(this.canvas).getPropertyValue('--carre')) || 3, ecart = carre >= 5 ? 2 : 1;
    this.cs = Math.round(carre * dpr); this.gs = Math.max(1, Math.round(ecart * dpr)); this.dpr = dpr;
    const W = this.w * this.cs + (this.w - 1) * this.gs, H = this.h * this.cs + (this.h - 1) * this.gs;
    this.canvas.width = W; this.canvas.height = H; this.canvas.style.width = `${W / dpr}px`; this.canvas.style.height = `${H / dpr}px`;
    this.sale = true;
  }
  // Les carrés s'allument un à un : un peu plus tôt à gauche, sinon au hasard.
  // Ses carrés pâles paraissent juste avant.
  allumer(depart, duree) { this.debutPale = depart - 0.3; for (let k = 0; k < this.v.length; k++) { this.v[k] = 0; this.retard[k] = depart + ((k % this.w) / this.w) * duree * 0.35 + Math.random() * duree * 0.65; } this.sale = true; }
  tout() { this.retard.fill(0); this.v.set(this.cible); this.debutPale = -1e9; this.pale = 1; this.sale = true; }
  // Rend vrai tant qu'il reste quelque chose à animer.
  avancer(dt, temps, animer) {
    if (this.fixe) this.cible = this.fixe.c;
    else if ((this.survol || this.essai > 0) && animer) { this.essai -= dt; this.t += dt; this.cible = this.forme.image(Math.floor(this.t / (this.forme.pas || PAS))).c; }
    else { this.t = 0; this.cible = this.forme.repos.c; }
    let bouge = (this.survol || this.essai > 0) && animer && !this.fixe;
    const pas = dt / FONDU, pale = Math.min(1, Math.max(0, (temps - this.debutPale) / 0.35));
    if (pale !== this.pale) { this.pale = pale; this.sale = true; }
    if (pale < 1) bouge = true;
    for (let k = 0; k < this.v.length; k++) {
      if (temps < this.retard[k]) { bouge = true; continue; }
      const d = this.cible[k] - this.v[k];
      if (d) { this.v[k] += Math.sign(d) * Math.min(Math.abs(d), pas); bouge = true; this.sale = true; }
    }
    const e = this.survol ? 1 : 0, de = e - this.eclat;
    if (de) { this.eclat += Math.sign(de) * Math.min(Math.abs(de), dt / 0.18); bouge = true; this.sale = true; }
    return bouge;
  }
  dessiner(couleur) {
    if (!this.sale && !couleur.vivante) return; this.sale = false;
    const { ctx, cs, gs, w, h, v } = this, c = melange(BLANC, couleur.rgb, this.eclat), retrait = cs >= 6 ? Math.round(cs * 0.17) : 0;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const x = i * (cs + gs), y = j * (cs + gs), a = v[j * w + i];
      if (a < 1) { ctx.fillStyle = `rgba(255,255,255,${PALE * (1 - a) * this.pale})`; ctx.fillRect(x + retrait, y + retrait, cs - 2 * retrait, cs - 2 * retrait); }
      if (a > 0) { ctx.fillStyle = `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${0.96 * a})`; ctx.fillRect(x, y, cs, cs); }
    }
  }
}

export class Navbar {
  constructor(barre, form, bouton) {
    this.barre = barre; this.r = charger(CLE, NAV); this.temps = 0; this.boucle = 0;
    this.calme = matchMedia('(prefers-reduced-motion: reduce)');
    this.symboles = [...barre.querySelectorAll('canvas[data-symbole], canvas[data-lien]')].map(c => new Symbole(c, c.dataset.lien ? this.formeDe(c.dataset.lien) : FIXES[c.dataset.symbole]));
    addEventListener('storage', e => {
      if (e.key !== CLE || FINI) return; // symboles.html ne change pas la version terminée
      try { Object.assign(this.r, JSON.parse(e.newValue || '{}')); } catch { return; }
      for (const s of this.symboles) if (s.canvas.dataset.lien) s.changer(this.formeDe(s.canvas.dataset.lien));
      this.appliquer(); this.ui?.afficher(); this.majSymboles?.(); this.lancer();
    });
    this.menu = barre.querySelector('.menu'); this.symboleMenu = this.symboles.find(s => s.canvas.closest('.menu'));
    // Le survol et le clavier : le lien entier réveille son symbole.
    for (const s of this.symboles) {
      const lien = s.canvas.closest('a, button');
      const on = () => { s.survol = true; this.lancer(); }, off = () => { s.survol = lien === document.activeElement && lien.matches(':focus-visible'); this.lancer(); };
      lien.addEventListener('pointerenter', on); lien.addEventListener('pointerleave', off);
      lien.addEventListener('focus', () => { if (lien.matches(':focus-visible')) on(); }); lien.addEventListener('blur', () => { s.survol = false; this.lancer(); });
    }
    // Le menu du téléphone.
    this.menu.addEventListener('click', () => this.ouvrir(!barre.classList.contains('ouverte')));
    addEventListener('keydown', e => { if (e.key === 'Escape' && barre.classList.contains('ouverte')) { this.ouvrir(false); this.menu.focus(); } });
    for (const a of barre.querySelectorAll('.nav a')) a.addEventListener('click', e => { e.preventDefault(); this.ouvrir(false); });
    barre.querySelector('.marque').addEventListener('click', e => e.preventDefault());
    new ResizeObserver(() => this.ajuster()).observe(document.documentElement);
    this.ajuster(); this.appliquer(); this.entree();

    if (form) {
      this.ui = panneau(form, bouton, this.r, CLE, {
        listes: [['couleur', 'Couleur des carrés au survol', COULEURS], ['place', 'Les liens', PLACES]],
        cases: [['animer', 'Au survol, les symboles s’animent'], ['logo', 'La petite méduse à gauche']],
      }, () => { this.appliquer(); this.lancer(); });
      // En haut du panneau : une combinaison toute faite, et le symbole de chaque bouton (les 28 de symboles.js, par groupe).
      const champ = (nom, select) => { const l = document.createElement('label'); l.append(nom, select); return l; };
      const combi = document.createElement('select');
      for (const [cle, nom] of COMBINAISONS) combi.append(new Option(nom, cle));
      combi.append(new Option('Personnalisée', 'perso'));
      combi.addEventListener('change', () => { const c = COMBINAISONS.find(([k]) => k === combi.value); if (c) this.choisirSymboles({ ...c[2] }); });
      const listes = LIENS.map(([lien]) => {
        const select = document.createElement('select');
        for (const [g, titre] of GROUPES) {
          const groupe = document.createElement('optgroup'); groupe.label = titre;
          for (const id of Object.keys(CATALOGUE)) if (CATALOGUE[id].pour === g) groupe.append(new Option(`${NUMERO[id]} ${CATALOGUE[id].nom}${marque(id) ? ` (${marque(id)})` : ''}`, id));
          select.append(groupe);
        }
        select.addEventListener('change', () => this.choisirSymboles({ ...this.choix(), [lien]: select.value }));
        return select;
      });
      form.prepend(champ('Combinaison', combi), ...LIENS.map(([, nom], k) => champ(`Symbole de ${nom}`, listes[k])));
      this.majSymboles = () => {
        const c = this.choix(); listes.forEach((select, k) => { select.value = c[LIENS[k][0]]; });
        combi.value = COMBINAISONS.find(([, , x]) => LIENS.every(([l]) => x[l] === c[l]))?.[0] || 'perso';
      };
      this.majSymboles();
      this.ui.bouton('Rejouer l’entrée', () => this.entree());
      this.ui.bouton('Choisir les symboles', () => open('symboles.html', 'symboles'));
      this.ui.copier();
      touche(k => {
        if (k === 'n') { this.r.couleur = suivant(COULEURS, this.r.couleur); this.ui.afficher(); this.ui.sauver(); this.lancer(); }
        else if (k === 'h') { form.hidden = true; bouton.hidden = !bouton.hidden; }
      });
    }
  }
  choix() { return { ...PAR_DEFAUT, ...(this.r.symboles || {}) }; }
  // De nouveaux symboles : ceux qui changent prennent leur place et jouent leur film un moment, pour qu'on les voie sans les survoler.
  choisirSymboles(c) {
    const avant = this.choix(); this.r.symboles = c; this.ui?.sauver();
    for (const s of this.symboles) { const lien = s.canvas.dataset.lien; if (lien && avant[lien] !== c[lien]) { s.changer(this.formeDe(lien)); s.essai = 2; } }
    this.majSymboles?.(); this.lancer();
  }
  formeDe(lien) { return CATALOGUE[this.r.symboles?.[lien]] || CATALOGUE[PAR_DEFAUT[lien]]; }
  appliquer() { this.barre.dataset.place = this.r.place; this.barre.classList.toggle('sans-logo', !this.r.logo); }
  // Les marges : celles du titre (7 % de la largeur, sur une colonne de la grille ; 3 carrés sur un téléphone), le haut sur une rangée.
  ajuster() {
    const dpr = Math.min(devicePixelRatio || 1, 2), px = Math.max(2, Math.round(8 * dpr)), L = Math.round(innerWidth * dpr), tel = Math.ceil(L / px) < 60; // comme etroit (scene.js)
    const marge = (tel ? 3 : Math.round((L * 0.07) / px)) * px / dpr;
    this.barre.style.setProperty('--marge', `${marge}px`); this.barre.style.setProperty('--case', `${px / dpr}px`);
    for (const s of this.symboles) s.ajuster(dpr);
    this.lancer();
  }
  couleur() {
    switch (this.r.couleur) {
      case 'meduse': return { rgb: VERT, vivante: false };
      case 'changeant': { // du bleu au vert et retour, puis du bleu à l'orange et retour, comme la souris
        const x = (this.temps * 0.35) % 4, s = x % 1, t = Math.floor(x) % 2 === 0 ? s : 1 - s;
        return { rgb: melange(BLEU, x < 2 ? VERT : ORANGE, t), vivante: this.symboles.some(sy => sy.eclat > 0) };
      }
      default: return { rgb: BLANC, vivante: false };
    }
  }
  // L'entrée : les symboles s'allument un à un, de gauche à droite, puis leurs mots apparaissent.
  // retard : en secondes (l'entrée de toute la hero, entree.js) ; deja : tout est allumé d'un coup.
  entree(retard = 0, deja = false) {
    const calme = this.calme.matches, vu = c => (c.checkVisibility ? c.checkVisibility({ visibilityProperty: true }) : !!c.offsetParent);
    const visibles = this.symboles.filter(s => vu(s.canvas));
    this.barre.classList.remove('pret');
    // Les mots suivent l'horloge de la barre (pas une transition CSS) : ils restent en phase avec les symboles, même filmés image par image.
    const mot = s => s.canvas.closest('a, button')?.querySelector('span');
    for (const s of this.symboles) { const m = mot(s); if (m) m.style.opacity = visibles.includes(s) ? '0' : ''; } // ceux du menu du téléphone, cachés, restent tels quels
    if (calme || deja) { for (const s of this.symboles) s.tout(); this.mots = []; for (const s of this.symboles) { const m = mot(s); if (m) m.style.opacity = ''; } this.barre.classList.add('pret'); this.lancer(); return; }
    this.symboles.forEach(s => { const n = visibles.indexOf(s); s.allumer(this.temps + retard + 0.35 + Math.max(0, n) * 0.12, 0.7); });
    this.mots = visibles.map((s, n) => ({ el: mot(s), debut: this.temps + retard + 0.75 + n * 0.12 })).filter(m => m.el);
    this.barre.classList.add('pret');
    this.lancer();
  }
  ouvrir(oui) {
    this.barre.classList.toggle('ouverte', oui); this.menu.setAttribute('aria-expanded', String(oui));
    // Les trois traits deviennent une croix en passant par un seul trait.
    clearTimeout(this.minuteur); this.symboleMenu.fixe = MENU.milieu;
    this.minuteur = setTimeout(() => { this.symboleMenu.fixe = oui ? MENU.croix : null; this.lancer(); }, 90);
    if (oui) { // les symboles de la liste s'allument à leur tour
      const liste = this.symboles.filter(s => s.canvas.closest('.nav'));
      if (!this.calme.matches) liste.forEach((s, n) => s.allumer(this.temps + 0.08 + n * 0.07, 0.45));
    }
    this.lancer();
  }
  lancer() {
    if (this.boucle) return;
    let avant = performance.now() - 1000 / 60;
    const image = maintenant => {
      const dt = Math.max(0, Math.min(0.05, (maintenant - avant) / 1000)); avant = maintenant; this.temps += dt;
      const c = this.couleur(); let encore = c.vivante;
      for (const s of this.symboles) { if (s.avancer(dt, this.temps, this.r.animer && !this.calme.matches)) encore = true; s.dessiner(c); }
      if (this.mots?.length) {
        for (const m of this.mots) { const a = Math.min(1, Math.max(0, (this.temps - m.debut) / 0.7)); m.el.style.opacity = a >= 1 ? '' : String(a * a * (3 - 2 * a)); }
        this.mots = this.mots.filter(m => this.temps < m.debut + 0.7); encore = true;
      }
      this.boucle = encore ? requestAnimationFrame(image) : 0;
    };
    this.boucle = requestAnimationFrame(image);
  }
}
