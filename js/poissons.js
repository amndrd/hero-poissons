// Un poisson : une tête qui file par à-coups et un corps qui suit exactement son chemin.
// Unités : la case et la seconde « de la vidéo » (le réglage de vitesse étire le temps, pas les formes).
const VITESSE = 60, DEHORS = 14; // cases par seconde ; distance au bord où tout le corps est sorti
const alea = (a, b) => a + Math.random() * (b - a);
const ecart = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

export class Poisson {
  constructor(W, H) {
    this.x = alea(0, W); this.y = alea(0, H);
    this.cap = this.but = alea(-Math.PI, Math.PI);
    this.gabarit = alea(0.7, 1.35);
    this.allure = alea(0.8, 1.15);
    this.phase = alea(0, 6.28);
    this.masse = 1; this.cible = this.sortie = this.acte = null; this.dehors = 0; this.visiteur = this.attend = false; this.route = null; this.essor = 0; this.fige = false; this.pris = this.cache = false; this.elan = 1; this.reste = alea(5, 30); this.eclat = 0;
    this.chemin = [];
    for (let k = 0; k < 60; k++) this.chemin.push(this.x - Math.cos(this.cap) * k * 0.5, this.y - Math.sin(this.cap) * k * 0.5);
  }
  // Après un changement de taille d'écran : le poisson hors champ glisse au bord, avec tout son chemin.
  ramener(W, H) {
    const dx = Math.min(0, W - 2 - this.x), dy = Math.min(0, H - 2 - this.y);
    if (!dx && !dy) return;
    this.x += dx; this.y += dy;
    for (let k = 0; k < this.chemin.length; k += 2) { this.chemin[k] += dx; this.chemin[k + 1] += dy; }
  }
  // Renaît à un endroit précis, petit et lent, prêt à filer.
  poser(x, y, cap) {
    this.x = x; this.y = y; this.cap = this.but = cap; this.elan = 0.5; this.reste = alea(22, 40); this.vx = this.vy = 0; this.chemin.length = 0;
    this.cache = this.fige = this.attend = false; this.essor = 0; this.cible = this.sortie = this.route = null;
    for (let k = 0; k < 40; k++) this.chemin.push(x - Math.cos(cap) * k * 0.3, y - Math.sin(cap) * k * 0.3);
  }
  // Le corps vient s'aligner sur un point, par son milieu.
  centrer(x, y, r) { const L = 3.5 * this.gabarit * r.taille; this.glisser(x + Math.cos(this.cap) * L - this.x, y + Math.sin(this.cap) * L - this.y); }
  longueur(r) { return 7 * this.gabarit * r.taille * (0.15 + 0.85 * this.masse); }
  largeur(r) { return 0.62 * this.gabarit * r.taille * this.masse; }

  avancer(dt, W, H, autres, zones) {
    if (this.attend) { this.phase += dt * 5; this.vx = this.vy = 0; return 0; } // la matière le rejoint : il ondule sur place
    // Il sort d'une forme : il va droit devant lui, sans rien contourner, puis reprend sa nage.
    if (this.essor > 0) {
      this.but = this.capEssor + Math.sin(this.phase * 0.16) * 0.22;
      const pas = this.nager(dt); this.essor -= pas;
      if (this.essor <= 0 && !this.sortie) { this.reste = alea(2, 14); this.elan = Math.max(this.elan, 0.85); }
      return pas;
    }
    if (this.fige) { this.elan += (0.1 - this.elan) * dt * 7; return this.nager(dt); } // il fond sur place
    if (this.cible) return this.rejoindre(dt, this.cible);
    if (this.sortie && (this.sortie.attente -= dt) < 0) return this.sortir(dt, W, H);
    // Il change de direction d'un coup sec, tous les 12 à 45 carrés.
    const { route } = this, vers = route && Math.atan2(route.y - this.y, route.x - this.x);
    if (this.reste <= 0 && route) {
      // En route vers un autre coin de l'écran : il zigzague autour de sa direction.
      this.but = vers + (Math.random() < 0.5 ? -1 : 1) * alea(0.2, Math.random() < 0.25 ? 1.1 : 0.65);
      this.reste = alea(12, 34); this.elan = alea(0.75, 1.3);
      if (Math.random() < 0.6) this.eclat = alea(0.5, 1);
    } else if (this.reste <= 0) {
      this.but = this.cap + (Math.random() < 0.5 ? -1 : 1) * alea(0.25, Math.random() < 0.35 ? 2.3 : 1.0);
      this.reste = alea(12, 45); this.elan = alea(0.75, 1.35);
      if (Math.random() < 0.6) this.eclat = alea(0.5, 1);
    }
    const bord = 5, auBord = this.x < bord || this.x > W - bord || this.y < bord || this.y > H - bord;
    if (route) this.but += ecart(vers, this.but) * Math.min(1, dt * (auBord && !route.sort ? 14 : 1.6));
    else if (auBord) {
      const versCentre = Math.atan2(H * 0.5 - this.y, W * 0.5 - this.x);
      if (Math.abs(ecart(versCentre, this.but)) > 1.2) this.but = versCentre + alea(-0.9, 0.9);
    }
    for (const o of autres) {
      if (o === this || o.cache) continue;
      const dx = this.x - o.x, dy = this.y - o.y;
      if (dx * dx + dy * dy < 9) this.but += ecart(Math.atan2(dy, dx), this.but) * dt * 6;
    }
    // Il contourne les formes par le côté, sans s'arrêter.
    for (const z of zones) {
      if (z.acte === this.acte) continue;
      const dx = this.x - z.x, dy = this.y - z.y, d = Math.hypot(dx, dy);
      if (d < z.rayon) this.but += ecart(Math.atan2(dy, dx), this.but) * Math.min(1, dt * 22 * (1.15 - d / z.rayon));
    }
    return this.nager(dt);
  }
  // Il va fondre dans un autre poisson : les deux arrivent au même endroit, au même moment (dans « temps » secondes).
  // S'il est trop près, il prend un chemin plus courbe au lieu de s'arrêter.
  rejoindre(dt, { x, y, temps, cote }) {
    const dx = x - this.x, dy = y - this.y, d = Math.hypot(dx, dy), utile = d / Math.max(0.08, temps) / (VITESSE * this.allure);
    this.elan += (Math.min(1.5, Math.max(0.6, utile)) - this.elan) * Math.min(1, dt * 12);
    this.but = Math.atan2(dy, dx) + cote * Math.min(1.25, Math.acos(Math.min(1, utile / this.elan)));
    return this.nager(dt);
  }
  // Il revient dans le cadre par un bord.
  rentrer(x, y, cap) { this.poser(x, y, cap); this.masse = 1; this.elan = 1; }
  // Il file tout droit hors du cadre, en ondulant ; une fois dehors, on ne le dessine plus.
  sortir(dt, W, H) {
    this.but = this.sortie.cap + Math.sin(this.phase * 0.16) * 0.35; this.elan += (1.15 - this.elan) * dt * 5;
    if (this.x < -DEHORS || this.y < -DEHORS || this.x > W + DEHORS || this.y > H + DEHORS) { this.cache = true; this.sortie = null; }
    return this.nager(dt);
  }
  // Déplace tout le corps d'un bloc.
  glisser(dx, dy) { this.x += dx; this.y += dy; for (let k = 0; k < this.chemin.length; k += 2) { this.chemin[k] += dx; this.chemin[k + 1] += dy; } }
  // Des points répartis de la tête à la queue, sur toute la longueur.
  squelette(r, n = 18) {
    const c = this.chemin, pas = 7 * this.gabarit * r.taille / (n - 1), la = [c[0], c[1]]; let s = 0;
    for (let k = 2; k + 1 < c.length && la.length < n * 2; k += 2) { s += Math.hypot(c[k] - c[k - 2], c[k + 1] - c[k - 1]); while (s >= pas && la.length < n * 2) { la.push(c[k], c[k + 1]); s -= pas; } }
    while (la.length < n * 2) la.push(la[la.length - 2], la[la.length - 1]);
    return la;
  }
  nager(dt) {
    const tour = ecart(this.but, this.cap);
    this.cap += Math.sign(tour) * Math.min(Math.abs(tour), 13 * dt);
    const pas = VITESSE * this.allure * this.elan * dt;
    this.phase += pas * 0.55; this.reste -= pas;
    if (Math.random() < pas * 0.05) this.eclat = alea(0.5, 1);
    this.vx = Math.cos(this.cap) * pas / dt; this.vy = Math.sin(this.cap) * pas / dt;
    this.x += this.vx * dt; this.y += this.vy * dt;
    this.chemin.unshift(this.x, this.y);
    return pas;
  }

  // Parcourt le corps de la tête à la queue : f(x, y, demi-largeur, position de 0 à 1).
  corps(r, f) {
    const L = this.longueur(r), l = this.largeur(r), c = this.chemin, tout = Math.max(L, 7 * this.gabarit * r.taille);
    let s = 0, dernier = 0, k = 0;
    for (; k + 3 < c.length && s <= tout; k += 2) {
      const dx = c[k] - c[k + 2], dy = c[k + 1] - c[k + 3], d = Math.hypot(dx, dy) || 1e-4;
      if (s <= L && s >= dernier) {
        const t = s / L, onde = Math.sin(this.phase - s * 0.8) * 0.55 * t * r.taille;
        f(c[k] - dy / d * onde, c[k + 1] + dx / d * onde, l * (t < 0.3 ? 0.7 + t : 1.25 * (1 - t * 0.75)), t);
        dernier = s + 0.45;
      }
      s += d;
    }
    // On oublie le chemin au-delà du corps.
    if (c.length > k + 40) c.length = k + 40;
  }
}
