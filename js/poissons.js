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
    this.masse = 1; this.cible = this.sortie = this.acte = null; this.dehors = 0; this.visiteur = false; this.route = null; this.fige = false; this.pris = this.cache = false; this.elan = 1; this.reste = alea(5, 30); this.eclat = 0;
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
  // Se place à un endroit précis, prêt à filer.
  poser(x, y, cap) {
    this.x = x; this.y = y; this.cap = this.but = cap; this.elan = 0.5; this.reste = alea(22, 40); this.vx = this.vy = 0; this.chemin.length = 0;
    this.cache = this.fige = false; this.cible = this.sortie = this.route = null;
    for (let k = 0; k < 40; k++) this.chemin.push(x - Math.cos(cap) * k * 0.3, y - Math.sin(cap) * k * 0.3);
  }
  longueur(r) { return 7 * this.gabarit * r.taille * (0.15 + 0.85 * this.masse); }
  largeur(r) { return 0.62 * this.gabarit * r.taille * this.masse; }

  avancer(dt, W, H, autres, zones, obstacles = []) {
    if (this.fige) { this.elan += (0.1 - this.elan) * dt * 7; return this.nager(dt); } // il fond sur place
    if (this.cible) return this.rejoindre(dt, this.cible);
    if (this.sortie && (this.sortie.attente -= dt) < 0) return this.sortir(dt, W, H, obstacles, zones);
    if (this.passage) return this.traverser(dt, obstacles);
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
    this.contourner(dt, zones);
    this.eviter(dt, obstacles);
    const pas = this.nager(dt); this.butee(obstacles); return pas;
  }
  // Les obstacles (le titre) : des rectangles que le poisson contourne, sans jamais passer dessous.
  // Il regarde loin devant dans la direction voulue ; si elle mène dedans, il prend la direction libre la plus proche,
  // toujours du même côté tant qu'il longe l'obstacle. Pour un grand virage, il tourne par le côté qui ne traverse pas l'obstacle.
  // S'il se trouve dedans (au début), il en sort par le bord le plus proche.
  eviter(dt, obstacles) {
    if (!obstacles.length) return;
    const o = obstacles.find(o => this.x > o.x0 && this.x < o.x1 && this.y > o.y0 && this.y < o.y1);
    if (o) {
      const bords = [[this.x - o.x0, Math.PI], [o.x1 - this.x, 0], [this.y - o.y0, -Math.PI / 2], [o.y1 - this.y, Math.PI / 2]].sort((a, b) => a[0] - b[0]);
      this.but = bords[0][1]; this.elan = Math.max(this.elan, 1.2); return;
    }
    // On regarde devant avec 1 case de plus que l'obstacle, plus ou moins loin selon le poisson : certains tournent tard et frôlent les lettres.
    const dans = (x, y) => obstacles.some(o => x > o.x0 - 1 && x < o.x1 + 1 && y > o.y0 - 1 && y < o.y1 + 1);
    const prudence = this.prudence ??= alea(10, 19);
    const libre = (a, loin = prudence) => { const c = Math.cos(a), s = Math.sin(a); for (let d = 2; d <= loin; d += 3) if (dans(this.x + c * d, this.y + s * d)) return false; return true; };
    if (!libre(this.cap, 8)) this.elan += (0.55 - this.elan) * Math.min(1, dt * 8); // juste devant, c'est bouché : il ralentit pour tourner plus court
    if ((this.longe = Math.max(0, (this.longe || 0) - dt)) === 0) this.sens = 0;
    if (!libre(this.but)) for (let k = 1; k <= 17; k++) {
      const a = this.but + k * 0.18, b = this.but - k * 0.18, la = libre(a), lb = libre(b);
      if (!la && !lb) continue;
      const sens = la && lb ? this.sens || (Math.abs(ecart(a, this.cap)) < Math.abs(ecart(b, this.cap)) ? 1 : -1) : la ? 1 : -1;
      this.but = sens > 0 ? a : b; this.sens = sens; this.longe = 0.6; break;
    }
    // Le virage : par le plus court, sauf s'il passe par l'obstacle ; alors par l'autre côté, un morceau à la fois.
    const tour = ecart(this.but, this.cap);
    if (Math.abs(tour) > 0.5) for (let k = 1; k <= 5; k++) if (!libre(this.cap + tour * k / 6, 9)) {
      const autre = -Math.sign(tour); let ok = true; for (let q = 1; q <= 4; q++) if (!libre(this.cap + autre * q * 0.32, 9)) ok = false;
      if (ok) this.but = this.cap + autre * 1.3; break;
    }
  }
  // Garde-fou : la tête n'entre jamais dans le trou autour des lettres ; si elle y arrive, elle est posée sur le bord et le longe.
  // Un poisson qui y était déjà quand le titre est apparu n'est pas déplacé : il en sort en nageant (voir eviter).
  butee(obstacles) {
    if (!obstacles.length) { this.horsTrou = false; return; } // sans titre, on ne sait pas encore de quel côté il sera
    let dedans = false;
    for (const o of obstacles) {
      const x0 = o.x0 + 1, x1 = o.x1 - 1, y0 = o.y0 + 1, y1 = o.y1 - 1;
      if (!(this.x > x0 && this.x < x1 && this.y > y0 && this.y < y1)) continue;
      if (!this.horsTrou) { dedans = true; continue; }
      const bords = [[this.x - x0, 'x', x0], [x1 - this.x, 'x', x1], [this.y - y0, 'y', y0], [y1 - this.y, 'y', y1]].sort((a, b) => a[0] - b[0]);
      this[bords[0][1]] = bords[0][2]; this.chemin[0] = this.x; this.chemin[1] = this.y;
    }
    this.horsTrou = !dedans;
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
  // Si le titre barre le bord prévu, il prend le bord libre le plus proche.
  // Il passe entre les mots : il rejoint l'entrée d'un couloir sans lettre, au-dessus (ou au-dessous) du titre, puis le suit tout droit.
  // Dans le couloir, le titre ne l'arrête plus ; s'il n'y arrive pas en 4 s, il renonce.
  traverser(dt, obstacles) {
    const t = this.passage, entree = t.sens > 0 ? t.y0 - 9 : t.y1 + 9, sorti = t.sens > 0 ? this.y > t.y1 + 4 : this.y < t.y0 - 4;
    if (!t.dedans) {
      const proche = Math.abs(this.x - t.x) < 2.5 && (t.sens > 0 ? this.y > entree - 2 : this.y < entree + 2);
      if (proche && Math.abs(ecart(this.cap, t.sens * Math.PI / 2)) < 0.6) t.dedans = true;
      else if ((t.temps -= dt) < 0 || (t.sens > 0 ? this.y > t.y0 - 2 : this.y < t.y1 + 2)) { this.passage = null; this.eviter(dt, obstacles); const pas = this.nager(dt); this.butee(obstacles); return pas; }
    }
    // Avant le couloir, il vise un point plus haut que l'entrée, pour y arriver déjà tourné vers le bas ; dedans, il corrige sa ligne.
    const [vx, vy] = t.dedans ? [t.x + (t.x - this.x) * 2, this.y + t.sens * 8] : [t.x, (Math.abs(this.x - t.x) > 4 ? entree - t.sens * 4 : this.y + t.sens * 6)];
    this.but = Math.atan2(vy - this.y, vx - this.x); this.elan += (0.95 - this.elan) * Math.min(1, dt * 4);
    if (!t.dedans) this.eviter(dt, obstacles);
    if (t.dedans && sorti) this.passage = null;
    const pas = this.nager(dt); if (!t.dedans) this.butee(obstacles); return pas;
  }
  // Il contourne les formes par le côté, sans s'arrêter.
  contourner(dt, zones, force = 22) {
    for (const z of zones) {
      if (z.acte === this.acte) continue;
      const dx = this.x - z.x, dy = this.y - z.y, d = Math.hypot(dx, dy);
      if (d < z.rayon) this.but += ecart(Math.atan2(dy, dx), this.but) * Math.min(1, dt * force * (1.15 - d / z.rayon));
    }
  }
  sortir(dt, W, H, obstacles = [], zones = []) {
    if (obstacles.length && !this.voie(this.sortie.cap, obstacles, W, H)) {
      const libre = [[0, W - this.x], [Math.PI / 2, H - this.y], [Math.PI, this.x], [-Math.PI / 2, this.y]].filter(([a]) => this.voie(a, obstacles, W, H)).sort((a, b) => a[1] - b[1])[0];
      if (libre) this.sortie.cap = libre[0];
    }
    this.but = this.sortie.cap + Math.sin(this.phase * 0.16) * 0.35; this.elan += (1.15 - this.elan) * dt * 5;
    this.contourner(dt, zones, 60); // le design suivant peut déjà sortir du blanc : il passe à côté, pas à travers
    this.eviter(dt, obstacles);
    if (this.x < -DEHORS || this.y < -DEHORS || this.x > W + DEHORS || this.y > H + DEHORS) { this.cache = true; this.sortie = null; }
    const pas = this.nager(dt); this.butee(obstacles); return pas;
  }
  // Tout droit dans la direction a, atteint-il le bord de l'écran sans passer par un obstacle ?
  voie(a, obstacles, W, H) {
    const c = Math.cos(a), s = Math.sin(a);
    for (let d = 4; d < 2000; d += 4) {
      const x = this.x + c * d, y = this.y + s * d;
      if (x < -2 || y < -2 || x > W + 2 || y > H + 2) return true;
      if (obstacles.some(o => x > o.x0 - 3 && x < o.x1 + 3 && y > o.y0 - 3 && y < o.y1 + 3)) return false;
    }
    return true;
  }
  // Déplace tout le corps d'un bloc.
  glisser(dx, dy) { this.x += dx; this.y += dy; for (let k = 0; k < this.chemin.length; k += 2) { this.chemin[k] += dx; this.chemin[k + 1] += dy; } }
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
