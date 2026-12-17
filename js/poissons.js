// Un poisson : une tête qui file par à-coups et un corps qui suit exactement son chemin.
// Unités : la case et la seconde « de la vidéo » (le réglage de vitesse étire le temps, pas les formes).
const VITESSE = 60;
const alea = (a, b) => a + Math.random() * (b - a);
const ecart = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

export class Poisson {
  constructor(W, H) {
    this.x = alea(0, W); this.y = alea(0, H);
    this.cap = this.but = alea(-Math.PI, Math.PI);
    this.gabarit = alea(0.7, 1.35);
    this.allure = alea(0.8, 1.15);
    this.phase = alea(0, 6.28);
    this.elan = 1; this.reste = alea(5, 30); this.peur = 0; this.eclat = 0;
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
  longueur(r) { return 7 * this.gabarit * r.taille; }
  largeur(r) { return 0.62 * this.gabarit * r.taille; }

  avancer(dt, W, H, souris, appat, autres) {
    // Il change de direction d'un coup sec, tous les 12 à 45 carrés.
    if (this.reste <= 0) {
      this.but = this.cap + (Math.random() < 0.5 ? -1 : 1) * alea(0.25, Math.random() < 0.35 ? 2.3 : 1.0);
      this.reste = alea(12, 45); this.elan = alea(0.75, 1.35);
      if (Math.random() < 0.6) this.eclat = alea(0.5, 1);
    }
    const bord = 5;
    if (this.x < bord || this.x > W - bord || this.y < bord || this.y > H - bord) {
      const versCentre = Math.atan2(H * 0.5 - this.y, W * 0.5 - this.x);
      if (Math.abs(ecart(versCentre, this.but)) > 1.2) this.but = versCentre + alea(-0.9, 0.9);
    }
    for (const o of autres) {
      if (o === this) continue;
      const dx = this.x - o.x, dy = this.y - o.y;
      if (dx * dx + dy * dy < 9) this.but += ecart(Math.atan2(dy, dx), this.but) * dt * 6;
    }
    let virage = 13;
    if (appat) {
      const dx = appat.x - this.x, dy = appat.y - this.y, d = Math.hypot(dx, dy);
      if (d > 4) { this.but = Math.atan2(dy, dx) + Math.sin(this.phase * 0.5) * 0.35; virage = 16; }
    } else if (souris.presente) {
      const dx = this.x - souris.x, dy = this.y - souris.y, d = Math.hypot(dx, dy);
      if (souris.agitation > 0.25 && d < 15) {          // une souris rapide les fait fuir
        this.but = Math.atan2(dy, dx) + alea(-0.3, 0.3); this.peur = 1; virage = 26;
      } else if (souris.agitation < 0.08 && d < 42) {   // une souris calme les attire, ils tournent autour
        const cote = this.phase % 2 > 1 ? 1 : -1;
        this.but = Math.atan2(-dy, -dx) + cote * (d < 9 ? 1.75 : 0.5);
      }
    }
    this.peur *= Math.exp(-dt * 3);
    const tour = ecart(this.but, this.cap);
    this.cap += Math.sign(tour) * Math.min(Math.abs(tour), virage * dt);
    const pas = VITESSE * this.allure * (this.elan + this.peur * 0.9) * dt;
    this.phase += pas * 0.55; this.reste -= pas;
    if (Math.random() < pas * 0.05) this.eclat = alea(0.5, 1);
    this.vx = Math.cos(this.cap) * pas / dt; this.vy = Math.sin(this.cap) * pas / dt;
    this.x += this.vx * dt; this.y += this.vy * dt;
    this.chemin.unshift(this.x, this.y);
    return pas;
  }

  // Parcourt le corps de la tête à la queue : f(x, y, demi-largeur, position de 0 à 1).
  corps(r, f) {
    const L = this.longueur(r), l = this.largeur(r), c = this.chemin;
    let s = 0, dernier = 0;
    for (let k = 0; k + 3 < c.length && s <= L; k += 2) {
      const dx = c[k] - c[k + 2], dy = c[k + 1] - c[k + 3], d = Math.hypot(dx, dy) || 1e-4;
      if (s >= dernier) {
        const t = s / L, onde = Math.sin(this.phase - s * 0.8) * 0.55 * t * r.taille;
        f(c[k] - dy / d * onde, c[k + 1] + dx / d * onde, l * (t < 0.3 ? 0.7 + t : 1.25 * (1 - t * 0.75)), t);
        dernier = s + 0.45;
      }
      s += d;
    }
    // On oublie le chemin au-delà du corps.
    const garder = Math.ceil(L * 2 / Math.max(0.05, Math.hypot(c[0] - c[2], c[1] - c[3]))) * 2 + 60;
    if (c.length > garder) c.length = garder;
  }
}
