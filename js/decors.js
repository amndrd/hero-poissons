// Les fonds plein écran, en pixels. Chaque fond est une fonction GLSL : la couleur au point p (0 en haut, 1 en bas ; de 0 à W/H en largeur) au temps t.
// rendu.js la calcule au centre de chaque case : c'est le mur de pixels, aux mêmes carrés que les poissons et les méduses.
// Là où le fond devient net (la fenêtre qui s'ouvre, les lettres découpées), il la calcule à chaque pixel de l'écran.
// g : combien de cases de détail par hauteur d'écran (la grille sur le mur, trois fois plus fin là où c'est net).
// Le numéro d'un fond est son rang dans DECORS ; le GLSL le reçoit sous le nom D_<fond>.

export const DECORS = [
  ['aucun', 'Aucun : le noir'],
  ['scintillements', 'Scintillements : des étoiles s’allument dans le noir'],
  ['plancton', 'Plancton : de petites lumières qui dérivent'],
  ['reflets', 'Reflets : la lune scintille sur l’eau noire'],
  ['mur', 'Un mur de pixels sombres'],
  ['abysses', 'Les abysses : la lumière tombe de la surface'],
  ['aurore', 'Une aurore boréale'],
  ['prairie', 'Une prairie au crépuscule, l’herbe dans le vent'],
  ['sierra', 'Un tableau : la Sierra Nevada (Bierstadt, 1868)'],
  ['ciel', 'Un tableau : des nuages (Constable, 1822)'],
  ['image', 'Une image : glisse un fichier sur la page'],
];
// Les tableaux, dans le domaine public (Wikimedia Commons), réduits à 1920 pixels de large.
export const TABLEAUX = { sierra: 'images/bierstadt-sierra-nevada.jpg', ciel: 'images/constable-nuages.jpg' };
// Au survol, la souris laisse des carrés de matière, comme un poisson (decor.js). Ils prennent une des couleurs du site.
export const SURVOLS = [
  ['aucun', 'Rien'],
  ['sillage', 'La souris nage comme un poisson'],
  ['banc', 'Un petit banc de poissons la suit'],
  ['vague', 'Des vagues de carrés partent de la souris'],
  ['bateau', 'Un sillage en V, comme un bateau'],
  ['etincelles', 'Elle sème des étincelles qui tombent'],
];
export const COULEURS = [
  ['bleu', 'Le bleu des poissons'],
  ['vert', 'Le vert des méduses'],
  ['orange', 'L’orange du papillon'],
  ['blanc', 'Blanc'],
  ['lumiere', 'Lumière : un blanc chaud et doré, qui rayonne'],
  ['changeant', 'Elle change de couleur en chemin'],
];
const D = Object.fromEntries(DECORS.map(([cle], i) => [cle, i]));

export const GLSL = `
${Object.entries(D).map(([cle, i]) => `const int D_${cle} = ${i};`).join(' ')}
uniform sampler2D image; uniform vec2 imageTaille; uniform vec4 fenetre; uniform float ouverture;
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float bruit(vec2 p){ vec2 i = floor(p), f = fract(p), u = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), u.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), u.x), u.y); }
float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * bruit(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; a *= .5; } return s; }

// Les abysses : un bleu qui s'enfonce vers le noir ; des rayons tombent de la surface et bougent ; la neige marine descend lentement.
vec3 abysses(vec2 p, float t, float g){
  float y = p.y, x = p.x + y * .45;
  vec3 c = mix(vec3(.025, .10, .14), vec3(.004, .01, .018), smoothstep(0., .95, y));
  float rayons = pow(bruit(vec2(x * 4. + t * .06, t * .05)), 3.) + .6 * pow(bruit(vec2(x * 9. - t * .04, 3. + t * .07)), 4.);
  c += vec3(.04, .17, .2) * rayons * pow(1. - y, 1.5) * 1.5;
  float k = fbm(vec2(p.x * 7. + sin(t * .3) * .3, y * 3. - t * .35));
  c += vec3(.05, .17, .18) * smoothstep(.58, .78, k) * (1. - smoothstep(.02, .3, y));
  float h = h21(floor(p * g + vec2(0., -t * g * .03)));
  c += vec3(.22, .32, .32) * step(.988, h) * (.5 + .5 * sin(t * 1.7 + h * 50.)) * (1. - .6 * y);
  return c;
}

// Une prairie au crépuscule : trois collines, de la plus lointaine (bleutée) à la plus proche ; le vent passe en vagues claires sur l'herbe ; des fleurs devant.
vec3 prairie(vec2 p, float t, float g){
  vec3 c = mix(vec3(.04, .06, .14), vec3(.36, .24, .30), smoothstep(.0, .5, p.y));
  c = mix(c, vec3(.92, .58, .34), smoothstep(.36, .6, p.y) * .75);
  float e = h21(floor(p * g) + 3.);
  c += vec3(.6) * step(.995, e) * (.5 + .5 * sin(t * 2. + e * 90.)) * smoothstep(.3, .0, p.y);
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float y0 = .55 + fi * .095 + .04 * sin(p.x * (1.4 + fi * .8) + fi * 2.1) + .06 * (fbm(vec2(p.x * (1.1 + fi * .5) + fi * 5., fi)) - .5);
    if (p.y < y0) continue;
    float prof = p.y - y0;
    float vent = pow(.5 + .5 * sin(p.x * 3.2 - t * .9 + p.y * 7. + fi * 1.7), 3.);
    float herbe = fbm(vec2(p.x * (9. + fi * 16.) + sin(t * 1.2 + p.y * 14.) * .03 * (fi + 1.), p.y * (22. + fi * 34.)));
    vec3 coul = mix(vec3(.17, .17, .27), vec3(.08, .17, .08), fi / 2.);
    coul *= .55 + .75 * herbe + .5 * vent * (.3 + fi * .35);
    coul += vec3(.55, .36, .2) * exp(-prof * 45.) * (1. - fi * .25);   // le bord des collines, éclairé par le couchant
    coul *= 1. - min(prof * 1.1, .55);
    if (i == 2) {
      float h = h21(floor(vec2(p.x, p.y) * g) + 11.), tete = .5 + .5 * sin(t * 1.4 + p.x * 9.);
      vec3 fleur = h > .993 ? vec3(.98, .78, .36) : h > .986 ? vec3(.92, .52, .66) : vec3(.88, .88, .95);
      coul = mix(coul, fleur * (.7 + .3 * tete), step(.978, h) * smoothstep(.02, .1, prof) * .9);
    }
    c = coul;
  }
  return c;
}

// Une aurore boréale au-dessus des montagnes, et son reflet dans un lac ; des étoiles.
vec3 ciel_aurore(vec2 p, float t, float g){
  vec3 c = mix(vec3(.01, .015, .04), vec3(.0, .01, .02), p.y);
  float e = h21(floor(p * g) + 7.); c += vec3(.55) * step(.995, e) * (.4 + .6 * sin(t * 1.5 + e * 80.));
  for (int i = 0; i < 2; i++) {
    float fi = float(i);
    float f = fbm(vec2(p.x * (.9 + fi * .5) + t * (.03 + fi * .02), fi * 4. + t * .02));
    float d = p.y - (.28 + fi * .12 + (f - .5) * .32);
    float rais = pow(bruit(vec2(p.x * 22. + f * 9. + t * .2, fi * 5.)), 2.);
    float corps = exp(-d * d / (d < 0. ? .03 : .003));
    vec3 coul = mix(vec3(.12, .80, .52), vec3(.42, .22, .72), smoothstep(0., -.22, d));
    c += coul * corps * (.3 + .9 * rais) * (.55 + .45 * fi);
  }
  return c;
}
vec3 aurore(vec2 p, float t, float g){
  float crete = .66 - .1 * abs(fract(p.x * .8 + .3) - .5) * 2. - .07 * fbm(vec2(p.x * 3.2, 1.)) + .025 * sin(p.x * 6.), eau = .8;
  vec3 horizon = vec3(.03, .11, .09) * exp(-abs(p.y - crete) * 7.);   // la lueur de l'aurore, basse sur l'horizon : les montagnes s'y découpent
  if (p.y < crete) return ciel_aurore(p - vec2(0., .08), t, g) + horizon;
  if (p.y < eau) return vec3(.008, .012, .022) + vec3(.01, .025, .03) * fbm(p * vec2(30., 50.));   // les montagnes, en silhouette
  float onde = .006 * sin(p.y * 140. - t * 1.4) + .004 * sin(p.x * 24. + t * .8);
  vec2 r = vec2(p.x + onde, .62 - (p.y - eau) * 2.4);
  return (ciel_aurore(r - vec2(0., .08), t, g) + vec3(.03, .11, .09) * exp(-abs(r.y - crete) * 7.)) * .45 * (1. - (p.y - eau) * 1.6);   // le reflet dans le lac
}

// Le scintillement d'une case : de temps en temps elle s'allume d'un coup, puis s'éteint doucement. dens : la part des cases qui scintillent.
float eclat(vec2 cel, float t, float dens, float rythme){
  float h = h21(cel), per = (2.5 + h21(cel + 17.) * 6.5) / rythme, f = fract(t / per + h21(cel + 41.));
  return step(h, dens) * smoothstep(0., .015, f) * exp(-f * 11.);
}
// Sa couleur, parmi celles du site : surtout un blanc froid, parfois le bleu des poissons, le vert des méduses, rarement l'orange du papillon.
vec3 teinteEclat(float h){ return h < .55 ? vec3(.78, .84, .96) : h < .8 ? vec3(.36, .56, 1.) : h < .95 ? vec3(.36, .95, .66) : vec3(1., .66, .32); }

// Scintillements : un noir presque uni ; çà et là, une case s'allume et s'éteint ; les plus fortes font une petite étoile en croix.
vec3 scintillements(vec2 p, float t, float g){
  vec2 cel = floor(p * g); float h = h21(cel + 3.);
  vec3 c = vec3(.030, .032, .037) + (h - .5) * .01;
  float e = eclat(cel, t, .08, 1.);
  c += teinteEclat(h21(cel + 7.)) * e * (.35 + .6 * h);
  // La croix : une case voisine qui brille fort allume un peu celle-ci.
  for (int k = 0; k < 4; k++) {
    vec2 v = cel + vec2(k == 0 ? 1. : k == 1 ? -1. : 0., k == 2 ? 1. : k == 3 ? -1. : 0.);
    float hv = h21(v + 3.); if (hv < .82) continue;
    c += teinteEclat(h21(v + 7.)) * eclat(v, t, .08, 1.) * .28;
  }
  c += vec3(.5, .55, .65) * .05 * step(.993, h21(cel + 99.));   // quelques étoiles toujours là, très faibles
  return c;
}

// Plancton : de petites lumières bleues et vertes qui montent lentement et dérivent ; elles sautent de case en case et palpitent.
vec3 plancton(vec2 p, float t, float g){
  vec3 c = vec3(.026, .030, .036) + vec3(0., .004, .008) * (1. - p.y);
  for (int k = 0; k < 2; k++) {
    float fk = float(k), v = .010 + fk * .006;
    vec2 q = p * g + vec2(sin(t * .07 + p.y * 3. + fk * 2.) * 2.5, t * g * v);   // la dérive : un peu de côté, vers le haut
    vec2 cel = floor(q); float h = h21(cel + fk * 31.);
    if (h > .02 + fk * .012) continue;
    float pouls = .55 + .45 * sin(t * (1.2 + h * 40.) + h * 300.);
    c += mix(vec3(.18, .45, 1.), vec3(.25, .95, .7), step(.5, h21(cel + 5.))) * pouls * (.45 - fk * .15);
  }
  return c;
}

// Reflets : la lune sur une eau noire ; de larges bandes lentes, où les cases scintillent plus vite, en argent.
vec3 reflets(vec2 p, float t, float g){
  vec2 cel = floor(p * g);
  vec3 c = vec3(.028, .031, .036);
  float bande = smoothstep(.5, .78, fbm(vec2(p.x * 1.6 + t * .025, p.y * 4. - t * .04)));
  c += vec3(.02, .025, .035) * bande;
  float e = eclat(cel, t, .05 + .25 * bande, 2.2);
  c += vec3(.80, .86, .98) * e * (.25 + .55 * bande) * (.5 + .5 * h21(cel + 3.));
  return c;
}

// Un mur de pixels : des carrés sombres, chacun un peu différent ; une lumière lente passe en diagonale ; quelques carrés s'allument, aux couleurs des formes.
vec3 mur(vec2 p, float t, float g){
  vec2 cel = floor(p * g); float h = h21(cel), h2 = h21(cel + 17.), h3 = h21(cel + 41.);
  vec3 c = vec3(.05, .056, .062) + (h - .5) * .036;
  float vague = .5 + .5 * sin(p.x * 2.4 - p.y * 1.4 - t * .35);
  c += vec3(.05, .058, .066) * pow(vague, 6.) * (.6 + .8 * h2);
  float allume = smoothstep(.75, 1., sin(t * (.3 + h2 * .5) + h * 60.)) * step(.985, h3);
  c += mix(vec3(.10, .36, .26), vec3(.12, .22, .45), h) * allume;
  return c;
}

// Un tableau ou une image, posé comme un fond (object-fit: cover), qui vit un peu : un zoom très lent, et l'air qui frémit dans les cases.
vec3 imageEn(vec2 p, float t){
  float e = grille.x / grille.y, ri = imageTaille.x / imageTaille.y; vec2 uv = vec2(p.x / e, p.y);
  if (ri > e) uv.x = (uv.x - .5) * e / ri + .5; else uv.y = (uv.y - .5) * ri / e + .5;
  uv = (uv - .5) / (1.05 + .03 * sin(t * .045)) + .5 + vec2(.012 * sin(t * .03), .006 * cos(t * .037));
  uv += (vec2(fbm(uv * 7. + vec2(t * .05, 0.)), fbm(uv * 7. + vec2(3.1, t * .04))) - .5) * .006;
  return texture(image, uv).rgb;
}

// La fenêtre (en cases : x0, y0, x1, y1) : l'image entière y tient (object-fit: cover), et elle continue au-delà, étirée depuis ses bords.
vec3 imageFenetre(vec2 cel, float t){
  vec2 a = fenetre.xy, b = fenetre.zw, u = (cel - a) / (b - a); float ew = (b.x - a.x) / (b.y - a.y), ri = imageTaille.x / imageTaille.y;
  if (ri > ew) u.x = (u.x - .5) * ew / ri + .5; else u.y = (u.y - .5) * ri / ew + .5;
  u = (u - .5) / (1.03 + .02 * sin(t * .05)) + .5;
  u += (vec2(fbm(u * 7. + vec2(t * .05, 0.)), fbm(u * 7. + vec2(3.1, t * .04))) - .5) * .005;
  return texture(image, clamp(u, 0., 1.)).rgb;
}
// Où est une case par rapport à la fenêtre : 0 au milieu, 1 sur le bord.
float versFenetre(vec2 cel){ vec2 m = (fenetre.xy + fenetre.zw) * .5, e = (fenetre.zw - fenetre.xy) * .5, d = abs(cel - m) / e; return max(d.x, d.y); }

vec3 decorEn(int n, vec2 p, float t, float g){
  if (n == D_scintillements) return scintillements(p, t, g);
  if (n == D_plancton) return plancton(p, t, g);
  if (n == D_reflets) return reflets(p, t, g);
  if (n == D_abysses) return abysses(p, t, g);
  if (n == D_prairie) return prairie(p, t, g);
  if (n == D_aurore) return aurore(p, t, g);
  if (n == D_mur) return mur(p, t, g);
  return imageEn(p, t);   // les tableaux, et l'image glissée sur la page
}
`;
