// La lumière de l'eau (fonds.html) : des rayons qui descendent de la surface et une neige marine, derrière les méduses, sur le noir.
// Ce n'est pas de la matière : le shader (rendu.js) la calcule à chaque pixel, pour qu'elle se distingue des carrés des méduses.
// Ses grains sont de petits carrés nets (1 à 6 px, contre 8 pour une case), sa lumière peut être douce ou tramée en petits pixels ;
// autour des méduses et derrière le titre, elle s'efface en douceur. Le bouton « Lumière » règle tout (clé hero-lumiere).
import { panneau, touche, charger, cleAppareil, surTelephone } from './panneau.js';

const CLE = cleAppareil('hero-lumiere'); // ceux de l'ordinateur ou ceux du téléphone
// Les réglages choisis par l'utilisateur le 20 décembre 2026 : des rayons cyan, discrets, venus d'en haut à droite au-dessus des méduses,
// sans reflets à la surface, et une neige marine très clairsemée, en petits grains ; la souris ne touche pas aux grains.
export const LUMIERE = {
  version: 2,
  style: 'perso', emplacement: 'perso',
  rayons: true, nombre: 5, source: 0.83, ecart: 0.5, angle: -0.23, eventail: 0.4, largeur: 3.8, longueur: 1.2,
  intensite: 0.6, douce: 0.45, trame: 0.25, tailleTrame: 0.4, poussiere: 1, taille: 2, densite: 0.3, halo: 0.5, scint: 1, vitesse: 1, surface: 0, bleuir: 0.6,
  couleurRayons: 'cyan',
  neige: true, nDensite: 0.005, nTaille: 2, nLumiere: 0.4, nHalo: 0.25, nVitesse: 1, nCouches: 3, nDerive: 1, couleurNeige: 'clair',
  opacite: 1, retrait: 0.85, titre: 0.5, souris: 0,
};
// Sur le téléphone (réglages du 20 décembre) : trois rayons au lieu de cinq.
export const LUMIERE_TEL = { ...LUMIERE, nombre: 3 };
const DEFAUTS = surTelephone() ? LUMIERE_TEL : LUMIERE;
const COULEURS = [['clair', 'Bleu très pâle'], ['bleuvert', 'Bleu-vert'], ['cyan', 'Cyan'], ['bleu', 'Bleu'], ['vert', 'Vert d’eau'], ['blanc', 'Blanc'], ['or', 'Or']];
const RGB = { clair: [0.68, 0.84, 1], bleuvert: [0.42, 0.86, 0.84], cyan: [0.45, 0.85, 1], bleu: [0.45, 0.62, 1], vert: [0.5, 0.92, 0.72], blanc: [1, 1, 1], or: [1, 0.86, 0.6] };
// Quatre styles tout faits : ils règlent la façon de montrer la lumière ; le reste des réglages ne change pas.
const STYLES = [['doux', 'Doux, avec poussière'], ['pixels', 'Pixels, en trame'], ['poussiere', 'Poussière seule'], ['eclatant', 'Éclatant'], ['perso', 'Personnalisé']];
// Où tombent les rayons : des emplacements tout faits, qu'on affine ensuite avec les curseurs.
const EMPLACEMENTS = [['meduses', 'Au-dessus des méduses'], ['centre', 'Au centre, en éventail'], ['gauche', 'De la gauche'], ['large', 'Sur toute la largeur'], ['seul', 'Un grand faisceau'], ['perso', 'Personnalisé']];
const LIEUX = {
  meduses: { nombre: 5, source: 0.7, ecart: 0.55, angle: -0.22, eventail: 0.4, largeur: 3.4 },
  centre: { nombre: 7, source: 0.5, ecart: 0.7, angle: 0, eventail: 0.75, largeur: 3 },
  gauche: { nombre: 4, source: 0.22, ecart: 0.35, angle: -0.62, eventail: 0.2, largeur: 4 },
  large: { nombre: 8, source: 0.52, ecart: 1.05, angle: -0.2, eventail: 0.15, largeur: 2.8 },
  seul: { nombre: 2, source: 0.74, ecart: 0.12, angle: -0.26, eventail: 0.08, largeur: 7 },
};
const PRESETS = {
  doux: { douce: 0.45, trame: 0.2, poussiere: 1, halo: 0.5, intensite: 1 },
  pixels: { douce: 0.15, trame: 1.1, tailleTrame: 0.5, poussiere: 0.25, halo: 0.2, intensite: 1.1 },
  poussiere: { douce: 0, trame: 0, poussiere: 1.5, halo: 0.6, intensite: 1.1 },
  eclatant: { douce: 0.8, trame: 0.35, poussiere: 1.4, halo: 1, intensite: 1.3 },
};

export const GLSL = `
uniform int lOn; uniform float lT; uniform vec2 lSouris; uniform vec4 lTitre, lE, lF;
uniform float rP[19]; uniform float nP[7]; uniform float lP[4]; uniform vec3 rC, nC;
float lh(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
// Les rayons : leur lumière au point u (en cases, y vers le bas). Chacun part d'au-dessus de l'écran, s'élargit en descendant,
// respire, se balance un peu, et porte de longues stries ; tous pâlissent avec la profondeur.
float lRayon(vec2 u){
  float S = 0.; int n = int(rP[0] + .5);
  for (int k = 0; k < 10; k++) {
    if (k >= n) break;
    float fk = float(k), h1 = lh(vec2(fk, 7.1)), h2 = lh(vec2(fk, 3.7)), sk = n > 1 ? fk / float(n - 1) - .5 : 0.;
    float x0 = grille.x * (rP[1] + rP[2] * sk + (h1 - .5) * .05) + sin(lT * rP[16] * (.09 + .05 * h2) + fk * 1.9) * grille.x * .02;
    float a = rP[3] + rP[4] * sk + sin(lT * rP[16] * .06 + fk * 1.3) * .02;
    vec2 dir = vec2(sin(a), cos(a)), d = u - vec2(x0, -4.);
    float le = dot(d, dir), perp = d.x * dir.y - d.y * dir.x;
    float w = rP[5] * (.55 + .9 * h2) * (1. + max(le, 0.) / grille.y * 1.3);
    float souffle = .5 + .5 * sin(lT * rP[16] * (.17 + .09 * h1) + fk * 2.3);
    float stries = .72 + .28 * sin(le * .1 - lT * rP[16] * .22 + fk * 4.1) * sin(perp * 1.7 / max(w, .5) + fk);
    S += exp(-perp * perp / (w * w)) * (.55 + .45 * souffle) * stries * (.7 + .3 * h1);
  }
  float prof = clamp(1. - u.y / (grille.y * rP[6]), 0., 1.);
  // L'entrée (entree.js) : la lumière n'est descendue que jusqu'à lE.x, et sa pointe brille un peu plus en avançant.
  float y = u.y / grille.y, devant = 1. - smoothstep(lE.x - .3, lE.x + .02, y), pointe = exp(-pow((y - lE.x + .1) / .1, 2.)) * lE.w * 2.4;
  return min(1.2, S) * prof * (.35 + .65 * prof) * rP[7] * lE.y * (devant + pointe);
}
float lBayer(ivec2 p){ int b[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5); return (float(b[(p.y & 3) * 4 + (p.x & 3)]) + .5) / 16.; }
// Un grain : un petit carré net de s unités (1/8 de case), un au plus par cellule de g unités ; h : son halo.
// montre : la part des grains déjà allumés ici (l'entrée), chacun à son tour.
float lGrain(vec2 p, float g, float s, float dens, float graine, float scint, float montre, out float h){
  vec2 cel = floor(p / g), loc = p - cel * g; h = 0.;
  float r = lh(cel + graine); if (r > dens || lh(cel + graine + 21.7) > montre) return 0.;
  vec2 c = (.25 + .5 * vec2(lh(cel + graine + 3.1), lh(cel + graine + 8.7))) * g;
  c = floor(c / s) * s + s * .5;
  vec2 d = abs(loc - c);
  float e = mix(1., .45 + .55 * sin(lT * (1.2 + 2.6 * lh(cel + graine + 5.3)) + r * 60.), clamp(scint, 0., 1.));
  h = exp(-dot(d, d) / (s * s * 4.)) * e;
  return step(max(d.x, d.y), s * .5) * e;
}
// La souris écarte les grains autour d'elle.
vec2 lEcarter(vec2 p){ vec2 d = p - lSouris; float l = length(d); return l < .001 ? p : p - d / l * lP[3] * 26. * exp(-l * l / 2600.); }
// Ce que la lumière ajoute au noir en q (en cases). pris : 1 sur une méduse, et autour (elle s'y efface).
vec3 lumiereFond(vec2 q, float pris){
  vec3 c = vec3(0.), rC0 = rC; vec2 p = q * 8.;
  if ((lOn & 1) != 0) {
    vec3 rC = mix(rC0, rC0 * vec3(.42, .72, 1.08), clamp(q.y / grille.y * 1.3, 0., 1.) * rP[18]);   // plus bleue en profondeur
    float S = lRayon(q);
    c += rC * S * rP[8] * .4;                                        // la lumière douce
    if (rP[9] > 0.) {                                                // la lumière tramée : de petits carrés, plus rares en profondeur
      vec2 cel = floor(q), f = abs(fract(q) - .5);
      float seuil = .06 + lBayer(ivec2(cel)) * .78 + lh(cel) * .16 + .05 * sin(lT * 1.1 + lh(cel + 2.) * 6.28);
      float sr = lRayon(cel + .5);
      c += rC * step(seuil, sr * rP[9] * .8) * step(max(f.x, f.y), rP[10] * .5) * (.25 + .35 * min(1., sr));
    }
    if (rP[11] > 0.) {                                               // la poussière qui flotte, qu'on ne voit que dans la lumière
      float h, g = lGrain(lEcarter(p) + vec2(sin(lT * .11) * 8., lT * 2.2 * rP[16]), 9., rP[12], rP[13], 1.7, rP[15], lF.z, h);
      c += rC * (g * 1.1 + h * rP[14] * .5) * min(1., S * 1.6) * rP[11];
    }
    float ond = sin(q.x * .29 + 2.1 * sin(q.x * .067 + lT * .31) + lT * .23) * sin(q.x * .13 - 1.6 * sin(q.x * .041 - lT * .19) - lT * .17);
    c += rC * rP[17] * pow(1. - abs(ond), 10.) * exp(-q.y / 1.6) * .45 * lE.y;   // les reflets de la surface : des lignes qui ondulent
  }
  c *= lF.x;                                                         // l'entrée : la lumière en fondu
  if ((lOn & 2) != 0) {                                              // la neige marine : trois profondeurs, les plus proches plus grandes et plus rapides
    int couches = int(nP[5] + .5); float neigeLa = min(clamp((lE.z - q.y / grille.y) / .3, 0., 1.), lF.w);
    for (int i = 0; i < 3; i++) {
      if (i >= couches) break;
      float z = float(3 - i) / 3., h;
      vec2 pp = lEcarter(p); pp.x += sin(pp.y * .015 + lT * .4 + float(i) * 2.) * 7. * nP[6];
      pp.y -= lT * nP[4] * (4. + 12. * z);
      float g = lGrain(pp, 15. + 12. * (1. - z), max(1., floor(nP[1] * (.5 + .5 * z) + .5)), nP[0] * (.55 + .45 * z), 11. + float(i) * 5., .35, neigeLa, h);
      c += nC * (g * .75 + h * nP[3] * .35) * nP[2] * (.3 + .7 * z) * lF.y;
    }
  }
  // Derrière le titre, elle s'efface (lTitre : sa zone, en cases).
  vec2 dt = max(max(lTitre.xy - q, q - lTitre.zw), 0.);
  float titre = lTitre.z > lTitre.x ? exp(-dot(dt, dt) / 9.) : 0.;
  return c * lP[0] * (1. - pris) * (1. - lP[2] * titre);
}`;

const N = (min, max, pas, ecrire = v => v.toFixed(2)) => [min, max, pas, ecrire];
const fois = v => '× ' + v.toFixed(2);
const RAYONS = [
  ['nombre', 'Nombre de rayons', ...N(1, 9, 1, v => String(v))],
  ['source', 'Emplacement (de gauche à droite)', ...N(0, 1.2, 0.01, v => Math.round(v * 100) + ' %')],
  ['ecart', 'Écart entre les rayons', ...N(0, 1.2, 0.01, v => Math.round(v * 100) + ' %')],
  ['angle', 'Inclinaison', ...N(-0.9, 0.9, 0.01, v => Math.round(v * 57.3) + '°')],
  ['eventail', 'Éventail', ...N(-0.8, 0.8, 0.01, v => Math.round(v * 57.3) + '°')],
  ['largeur', 'Largeur', ...N(0.8, 12, 0.1, v => v.toFixed(1) + ' cases')],
  ['longueur', 'Profondeur atteinte', ...N(0.3, 2, 0.05, v => Math.round(v * 100) + ' %')],
  ['intensite', 'Intensité des rayons', ...N(0, 2.5, 0.05, fois)],
  ['douce', 'Lumière douce', ...N(0, 1.5, 0.05, fois)],
  ['trame', 'Lumière en petits carrés', ...N(0, 1.5, 0.05, fois)],
  ['tailleTrame', 'Taille de ces carrés', ...N(0.2, 1, 0.05, v => Math.round(v * 8) + ' px')],
  ['poussiere', 'Poussière dans les rayons', ...N(0, 2.5, 0.05, fois)],
  ['taille', 'Taille des grains', ...N(1, 6, 1, v => v + ' px')],
  ['densite', 'Nombre de grains', ...N(0.05, 1, 0.01, v => Math.round(v * 100) + ' %')],
  ['halo', 'Halo des grains', ...N(0, 2, 0.05, fois)],
  ['scint', 'Scintillement', ...N(0, 1, 0.05, v => Math.round(v * 100) + ' %')],
  ['vitesse', 'Mouvement', ...N(0, 3, 0.05, v => (v ? fois(v) : 'immobile'))],
  ['surface', 'Reflets à la surface', ...N(0, 1.5, 0.05, fois)],
  ['bleuir', 'Bleuit en profondeur', ...N(0, 1, 0.05, v => Math.round(v * 100) + ' %')],
];
const NEIGE = [
  ['nDensite', 'Nombre de grains', ...N(0.001, 0.3, 0.001, v => (v * 100).toFixed(1) + ' %')],
  ['nTaille', 'Taille des grains', ...N(1, 6, 1, v => v + ' px')],
  ['nLumiere', 'Lumière', ...N(0, 2, 0.05, fois)],
  ['nHalo', 'Halo', ...N(0, 2, 0.05, fois)],
  ['nVitesse', 'Vitesse de chute', ...N(0, 4, 0.05, v => (v ? fois(v) : 'immobile'))],
  ['nCouches', 'Profondeurs', ...N(1, 3, 1, v => String(v))],
  ['nDerive', 'Balancement', ...N(0, 3, 0.05, fois)],
];
const ENSEMBLE = [
  ['opacite', 'Opacité de l’ensemble', ...N(0, 1.5, 0.05, v => Math.round(v * 100) + ' %')],
  ['retrait', 'Effacée autour des méduses', ...N(0, 1, 0.05, v => Math.round(v * 100) + ' %')],
  ['titre', 'Effacée derrière le titre', ...N(0, 1, 0.05, v => Math.round(v * 100) + ' %')],
  ['souris', 'La souris écarte les grains', ...N(0, 2, 0.05, v => (v ? fois(v) : 'non'))],
];

export class Lumiere {
  constructor(form, bouton, titre) {
    this.r = charger(CLE, DEFAUTS); this.t = 0; this.titre = titre; this.calme = matchMedia('(prefers-reduced-motion: reduce)');
    if (this.r.version !== DEFAUTS.version) this.r = { ...DEFAUTS };
    this.rP = new Float32Array(19); this.nP = new Float32Array(7); this.lP = new Float32Array(4);
    this.entree = [2, 1, 2, 0]; this.fondu = [1, 1, 1, 1]; // l'entrée (entree.js) : tout est là tant qu'elle ne dit rien
    if (form) this.monter(form, bouton);
    window.heroLumiere = this; // pour les essais et les vidéos
  }
  // Ce que le rendu reçoit à chaque image. souris : en cases (ou null).
  etat(dt, souris, force) {
    const r = this.r; this.t += dt * (this.calme.matches ? 0 : 1);
    RAYONS.forEach(([k], i) => { this.rP[i] = r[k]; });
    NEIGE.forEach(([k], i) => { this.nP[i] = r[k]; });
    ENSEMBLE.forEach(([k], i) => { this.lP[i] = r[k]; });
    this.lP[3] = r.souris * (souris ? force : 0);
    const z = this.titre?.zoneTitre;
    return {
      on: (r.rayons ? 1 : 0) | (r.neige ? 2 : 0), t: this.t, rP: this.rP, nP: this.nP, lP: this.lP,
      rC: RGB[r.couleurRayons] || RGB.clair, nC: RGB[r.couleurNeige] || RGB.clair,
      souris: souris ? [souris[0] * 8, souris[1] * 8] : [-1e4, -1e4],
      titre: z ? [z.i0, z.j0, z.i1 + 1, z.j1 + 1] : [0, 0, 0, 0], entree: this.entree, fondu: this.fondu,
    };
  }
  monter(form, bouton) {
    const r = this.r, sauver = () => { try { localStorage.setItem(CLE, JSON.stringify(r)); } catch {} };
    const section = (titre) => { const f = document.createElement('fieldset'), l = document.createElement('legend'); l.textContent = titre; f.append(l); form.append(f); return f; };
    const faux = document.createElement('button'); // les sections n'ont pas leur propre bouton : celui du panneau les ouvre toutes
    const maj = [];
    const s0 = section('Choix rapides');
    maj.push(panneau(s0, faux, r, CLE, { listes: [['style', 'Style', STYLES], ['emplacement', 'Où tombent les rayons', EMPLACEMENTS]] }, k => {
      const p = k === 'style' ? PRESETS[r.style] : LIEUX[r.emplacement]; if (p) { Object.assign(r, p); sauver(); tout(); }
    }));
    const s1 = section('Rayons de lumière');
    maj.push(panneau(s1, faux, r, CLE, { cases: [['rayons', 'Afficher les rayons']], listes: [['couleurRayons', 'Couleur', COULEURS]], curseurs: RAYONS }, k => { let ch = false; if (k in PRESETS.doux || k === 'tailleTrame') { r.style = 'perso'; ch = true; } if (k in LIEUX.meduses) { r.emplacement = 'perso'; ch = true; } if (ch) { sauver(); maj[0].afficher(); } }));
    const s2 = section('Neige marine');
    maj.push(panneau(s2, faux, r, CLE, { cases: [['neige', 'Afficher la neige']], listes: [['couleurNeige', 'Couleur', COULEURS]], curseurs: NEIGE }, () => {}));
    const s3 = section('Ensemble');
    const ui = panneau(s3, faux, r, CLE, { curseurs: ENSEMBLE }, () => {}); maj.push(ui);
    const tout = () => maj.forEach(m => m.afficher());
    ui.bouton('Réinitialiser', () => { Object.assign(r, DEFAUTS); sauver(); tout(); });
    ui.bouton('Copier', async e => {
      const b = e.currentTarget; let ok = true; try { await navigator.clipboard.writeText(JSON.stringify(r)); } catch { ok = false; }
      b.textContent = ok ? 'Copié' : 'Copie refusée'; setTimeout(() => { b.textContent = 'Copier'; }, 1400);
    });
    bouton.addEventListener('click', () => { form.hidden = !form.hidden; bouton.setAttribute('aria-expanded', String(!form.hidden)); });
    touche(k => {
      if (k === 'l') { r.rayons = !r.rayons; sauver(); tout(); }
      else if (k === 'm') { r.neige = !r.neige; sauver(); tout(); }
      else if (k === 'h') { form.hidden = true; bouton.hidden = !bouton.hidden; }
    });
  }
}
