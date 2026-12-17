// La mue : la matière des formes présentes devient celle des suivantes. Rien n'apparaît et rien ne disparaît : chaque grain voyage
// d'une place dans l'ancienne forme à une place dans la nouvelle, et les deux formes continuent de vivre pendant ce temps.
import { lisse } from './forme.js';
// duree : en secondes. part : durée du trajet d'un grain, en part de la mue. courbe : combien les trajets s'arrondissent.
export const MUE = { duree: 2.4, part: 0.56, courbe: 0.2 };

// Range les grains de haut en bas par bandes, puis de gauche à droite (ou l'inverse si la forme est couchée) : le haut devient le haut, la gauche devient la gauche.
function ranger(formes, couche) {
  const la = [], [p, q] = couche ? ['tx', 'ty'] : ['ty', 'tx'];
  for (const f of formes) for (let i = 0; i < f.n; i++) la.push({ f, i, p: f[p][i], q: f[q][i] });
  la.sort((a, b) => a.p - b.p); const bandes = Math.max(4, Math.round(Math.sqrt(la.length) / 2.2)), pas = la.length / bandes, sortie = [];
  for (let k = 0; k < bandes; k++) sortie.push(...la.slice(Math.round(k * pas), Math.round((k + 1) * pas)).sort((a, b) => a.q - b.q));
  return sortie;
}

export class Mue {
  constructor(de, vers) {
    this.de = de; this.vers = vers; this.t = 0; this.paires = [];
    // Autant de formes avant qu'après : chacune devient la sienne. Sinon, toute la matière est partagée.
    const groupes = de.length === vers.length ? de.map((f, k) => [[f], [vers[k]], k * 0.1]) : [[de, vers, 0]];
    for (const [a, b, retard] of groupes) {
      const couche = b[0].L > 0, A = ranger(a, couche), B = ranger(b, couche), n = Math.max(A.length, B.length), na = new Map(), nb = new Map();
      for (let k = 0; k < n; k++) {
        const u = A[k * A.length / n | 0], v = B[k * B.length / n | 0]; na.set(u, (na.get(u) || 0) + 1); nb.set(v, (nb.get(v) || 0) + 1);
        this.paires.push({ u, v, h: retard + (k / n * 0.62 + Math.random() * 0.2), c: (Math.sin(k / n * 9) + (Math.random() - 0.5) * 0.5) * MUE.courbe });
      }
      for (const p of this.paires) if (na.has(p.u)) { p.wu = 1 / na.get(p.u); p.wv = 1 / nb.get(p.v); }
    }
  }
  get finie() { return this.t >= MUE.duree; }
  // Où on en est, de 0 à 1.
  get a() { return Math.min(1, this.t / MUE.duree); }
  avancer(dt, eau) { this.t += dt; for (const f of this.de) f.avancer(dt, eau); }
  deposer(depot) {
    const { a } = this, { part } = MUE;
    for (const { u, v, h, c, wu, wv } of this.paires) {
      const s = lisse((a - Math.min(1, h) * (1 - part)) / part), fu = u.f, fv = v.f, i = u.i, j = v.i;
      const dx = fv.tx[j] - fu.tx[i], dy = fv.ty[j] - fu.ty[i], arc = Math.sin(Math.PI * s) * c;
      const t = s < 0.5 ? fu.teinte[i] * (1 - lisse(s / 0.42)) : fv.teinte[j] * lisse((s - 0.58) / 0.42); // entre les deux couleurs, la matière redevient bleu nuit
      depot.poser(fu.tx[i] + dx * s - dy * arc, fu.ty[i] + dy * s + dx * arc, fu.force[i] * wu * (1 - s) + fv.force[j] * wv * s, t, s < 0.5 ? fu.accent : fv.accent);
    }
  }
}
