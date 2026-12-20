// Le catalogue des symboles de la barre de navigation : de petites grilles de 5 × 5 carrés et leur film au survol.
// Chaque symbole : nom, pour (le lien auquel il fait penser), repos (la grille au repos), image(n) (la n-ième image du film),
// pas (secondes par image). Une grille s'écrit en texte : # allumé, . éteint, une rangée par mot.
// symboles.html les montre tous ; on y choisit celui de chaque lien (gardé dans hero-nav, lu par navbar.js).

export const grille = s => { const l = s.trim().split(/\s+/); return { w: l[0].length, h: l.length, c: Uint8Array.from(l.join(''), ch => (ch === '#' ? 1 : 0)) }; };
export const vide = (w, h) => ({ w, h, c: new Uint8Array(w * h) });
// Une grille de 5 × 5 dessinée par une règle : f(i, j) vrai = allumé.
const dessin = f => { const g = vide(5, 5); for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) if (f(i, j)) g.c[j * 5 + i] = 1; return g; };
const dans = (g, i, j) => i >= 0 && j >= 0 && i < 5 && j < 5 && g.c[j * 5 + i] === 1;
// Un film fait d'images écrites à la main.
const images = (...l) => { const g = l.map(grille); return n => g[n % g.length]; };
// Une forme qui défile (dx, dy par image) ; la suivante entre P images plus tard.
const defile = (forme, dx, dy, P) => n => { const s = n % P; return dessin((i, j) => dans(forme, i - dx * s, j - dy * s) || dans(forme, i - dx * (s - P), j - dy * (s - P))); };
const hasard = (k, n) => { let x = Math.imul(k * 374761393 + n * 668265263, 1274126177); x ^= x >>> 13; x = Math.imul(x, 1103515245); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };

// ——— Work ———
// Un taquin : la case vide fait le tour ; le bloc voisin y glisse en trois pas.
function taquin(n) {
  const fentes = [[0, 0], [3, 0], [3, 3], [0, 3]], g = vide(5, 5), coup = Math.floor(n / 4) % 4, t = Math.min(1, (n % 4) / 3);
  const bloc = (x, y) => { for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) g.c[(y + j) * 5 + x + i] = 1; };
  const trou = coup, source = (coup + 1) % 4;
  for (let s = 0; s < 4; s++) if (s !== trou && s !== source) bloc(...fentes[s]);
  const [x0, y0] = fentes[source], [x1, y1] = fentes[trou];
  bloc(Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t));
  return g;
}
// Une fenêtre de navigateur dont les lignes s'écrivent, puis s'effacent.
const LIGNES = [[1, 1], [2, 1], [1, 2], [2, 2], [3, 2], [1, 3]];
const fenetre = n => { const k = n % 12, combien = k <= 8 ? Math.min(k, 6) : 0; return dessin((i, j) => i === 0 || j === 0 || i === 4 || j === 4 || LIGNES.slice(0, combien).some(([a, b]) => a === i && b === j)); };
// Des blocs qui tombent et s'empilent sur deux rangées, puis tout repart.
const EMPILEMENT = (() => {
  const ordre = [2, 0, 4, 1, 3, 2, 1, 3, 0, 4], poses = [], l = [];
  ordre.forEach((x, b) => { const fond = b < 5 ? 4 : 3; for (let y = 0; y <= fond; y++) l.push(dessin((i, j) => poses.some(([a, c]) => a === i && c === j) || (i === x && j === y))); poses.push([x, fond]); });
  const plein = l[l.length - 1]; for (let k = 0; k < 8; k++) l.push(plein); l.push(vide(5, 5), vide(5, 5), vide(5, 5));
  return l;
})();
// Neuf points ; une vague les traverse en diagonale.
const points = n => dessin((i, j) => i % 2 === 0 && j % 2 === 0 && (((i + j) / 2 - n) % 6 + 6) % 6 < 3);
// Un damier qui se retourne d'un coin à l'autre, puis revient.
const damier = n => { const p = n % 20, pair = (i, j) => (i + j) % 2 === 0; return dessin((i, j) => (p < 10 ? pair(i, j) : !pair(i, j)) !== (i + j < p % 10)); };
// Une traînée qui entre dans une spirale et en ressort.
const SPIRALE = [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [4, 1], [4, 2], [4, 3], [4, 4], [3, 4], [2, 4], [1, 4], [0, 4], [0, 3], [0, 2], [0, 1], [1, 1], [2, 1], [3, 1], [3, 2], [3, 3], [2, 3], [1, 3], [1, 2], [2, 2]];
const spirale = n => { const t = n % 34; return dessin((i, j) => { const k = SPIRALE.findIndex(([a, b]) => a === i && b === j); return k > t - 8 && k <= t; }); };

// ——— Services ———
// Une croix qui tourne, d'un huitième de tour à chaque image ; les traits retombent sur la grille.
const croix = n => { const th = n * Math.PI / 8; return dessin((i, j) => [th, th + Math.PI / 2].some(a => { const x = i - 2, y = j - 2, c = Math.cos(a), s = Math.sin(a); return Math.abs(-x * s + y * c) < 0.5 && Math.abs(x * c + y * s) < 2.9; })); };
// Un rouage : des tirets font le tour du cadre, autour d'un point.
const BORD = [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [4, 1], [4, 2], [4, 3], [4, 4], [3, 4], [2, 4], [1, 4], [0, 4], [0, 3], [0, 2], [0, 1]];
const rouage = n => dessin((i, j) => (i === 2 && j === 2) || BORD.some(([a, b], k) => a === i && b === j && (k + n) % 4 < 2));
// Une invite de commande : un chevron, et une ligne qui s'écrit derrière.
const TAPE = ['#..', '...', '#..', '##.', '###', '###', '##.', '###', '...', '#..', '...', '#..'];
const invite = n => { const t = TAPE[n % TAPE.length]; return dessin((i, j) => (i === 0 && (j === 1 || j === 3)) || (i === 1 && j === 2) || (j === 3 && i >= 2 && t[i - 2] === '#')); };
// < > qui se referment en un point, puis s'ouvrent.
const crochets = images('..... .#.#. #...# .#.#. .....', '..... .#.#. #...# .#.#. .....', '..... .#.#. #...# .#.#. .....', '..... ..#.. .#.#. ..#.. .....', '..... ..... ..#.. ..... .....', '..... ..#.. .#.#. ..#.. .....');
// Une pluie de code : des gouttes de deux carrés tombent dans chaque colonne.
const DECALES = [0, 3, 6, 2, 5];
const pluie = n => dessin((i, j) => (((j - n - DECALES[i]) % 7) + 7) % 7 < 2);
// Une étincelle : un point, une croix qui grandit, puis un X qui s'éteint.
const etincelle = images('..... ..... ..#.. ..... .....', '..... ..#.. .###. ..#.. .....', '..#.. ..#.. ##### ..#.. ..#..', '#...# .#.#. ..#.. .#.#. #...#', '..... .#.#. ..#.. .#.#. .....', '..... ..... ..#.. ..... .....', '..... ..... ..... ..... .....', '..... ..... ..... ..... .....');

// ——— About ———
// Une onde qui part du centre, comme le battement d'une méduse.
const onde = images('..... ..... ..#.. ..... .....', '..... ..#.. .#.#. ..#.. .....', '..... .###. .#.#. .###. .....', '.###. #...# #...# #...# .###.', '#.#.# ..... #...# ..... #.#.#', '..... ..... ..... ..... .....');
// Un cœur qui bat deux fois, puis se repose.
const GRAND = '.#.#. ##### ##### .###. ..#..', PETIT = '..... .#.#. .###. ..#.. .....';
const coeur = images(PETIT, GRAND, PETIT, GRAND, GRAND, GRAND, GRAND, GRAND);
// Un œil qui regarde à gauche, à droite, et cligne.
const O = '..... .###. #.#.# .###. .....', OG = '..... .###. ##..# .###. .....', OD = '..... .###. #..## .###. .....', OF = '..... ..... ##### ..... .....';
const oeil = images(O, O, O, O, OG, OG, OG, OG, O, O, OD, OD, OD, OD, O, O, O, OF, O, O, O);
// Un visage qui cligne des yeux, puis fait un clin d'œil.
const V = '..... .#.#. ..... #...# .###.', VF = '..... ..... ..... #...# .###.', VC = '..... .#... ..... #...# .###.';
const visage = images(V, V, V, V, V, V, V, V, VF, V, V, V, V, VC, VC, VC, V, V);
// Une petite méduse : sa cloche se serre, ses filaments ondulent.
const meduse = images('.###. ##### #.#.# .#.#. #.#.#', '.###. .###. .#.#. #.#.# .#.#.');
// Des carrés qui s'ouvrent depuis le centre.
const carres = images('..... ..... ..#.. ..... .....', '..... .###. .#.#. .###. .....', '##### #...# #...# #...# #####', '..... ..... ..... ..... .....');

// ——— Contact ———
// Une flèche qui file en haut à droite ; la suivante entre en bas à gauche.
const FLECHE = grille('..### ...## ..#.# .#... #....');
const fleche = defile(FLECHE, 1, -1, 6);
// Une flèche qui file vers la droite.
const FLECHE_D = grille('..#.. ...#. ##### ...#. ..#..');
// Une enveloppe qui part à droite ; une autre arrive.
const ENVELOPPE = grille('##### ##.## #.#.# #...# #####');
// Trois points qui sautent l'un après l'autre, comme quelqu'un qui écrit.
const troisPoints = n => { const k = n % 7; return dessin((i, j) => i % 2 === 0 && j === (k === i / 2 ? 1 : 2)); };
// Une bulle de conversation qui se remplit de points.
const bulle = n => { const k = n % 5, dedans = ['...', '#..', '##.', '###', '###'][k]; return dessin((i, j) => (j === 0 && i > 0 && i < 4) || (j === 2 && i > 0 && i < 4) || (j === 1 && (i === 0 || i === 4 || dedans[i - 1] === '#')) || (j === 3 && i === 1) || (j === 4 && i === 0)); };
// Des barres de signal qui montent une à une.
const HAUTEURS = [1, 3, 5];
const signal = n => { const k = n % 7, combien = k === 0 ? 0 : Math.min(3, k); return dessin((i, j) => i % 2 === 0 && i / 2 < combien && j >= 5 - HAUTEURS[i / 2]); };
// Des ondes radio qui partent du coin en bas à gauche.
const radio = n => { const p = (n % 4) * 0.5; return dessin((i, j) => { const d = Math.hypot(i, 4 - j); return d === 0 || [p, p + 2, p + 4].some(r => Math.abs(d - r) < 0.5); }); };

// ——— Encore ———
// Un petit poisson qui traverse, comme ceux du fond.
const POISSON = grille('..... #.##. .#### #.##. .....');
// Un sablier : le sable passe d'en haut à en bas, grain par grain.
const sablier = images('##### .###. ..... ..... #####', '##### .#.#. ..#.. ..... #####', '##### .#.#. ..... ..#.. #####', '##### ...#. ..#.. ..#.. #####', '##### ...#. ..... .##.. #####', '##### ..... ..#.. .##.. #####', '##### ..... ..... .###. #####', '##### ..... ..... .###. #####', '##### ..... ..... .###. #####');
// Des pixels qui scintillent au hasard, comme les chiffres du fond.
const neige = n => dessin((i, j) => hasard(j * 5 + i + 1, n) < 0.32);

export const CATALOGUE = {
  taquin: { nom: 'Taquin', pour: 'work', repos: grille('##.## ##.## ..... ##.## ##.##'), image: taquin },
  fenetre: { nom: 'Fenêtre qui s’écrit', pour: 'work', repos: fenetre(6), image: fenetre },
  empilement: { nom: 'Blocs qui s’empilent', pour: 'work', repos: grille('..... ..#.. ..... ##### #####'), image: n => EMPILEMENT[n % EMPILEMENT.length], pas: 0.05 },
  points: { nom: 'Neuf points', pour: 'work', repos: dessin((i, j) => i % 2 === 0 && j % 2 === 0), image: points },
  damier: { nom: 'Damier qui se retourne', pour: 'work', repos: damier(0), image: damier, pas: 0.07 },
  spirale: { nom: 'Spirale', pour: 'work', repos: grille('##### ....# ###.# #...# #####'), image: spirale, pas: 0.05 },
  croix: { nom: 'Croix qui tourne', pour: 'services', repos: croix(0), image: croix },
  rouage: { nom: 'Rouage', pour: 'services', repos: rouage(0), image: rouage },
  invite: { nom: 'Invite de commande', pour: 'services', repos: grille('..... #.... .#... #.##. .....'), image: invite, pas: 0.12 },
  crochets: { nom: 'Crochets < >', pour: 'services', repos: grille('..... .#.#. #...# .#.#. .....'), image: crochets },
  pluie: { nom: 'Pluie de code', pour: 'services', repos: pluie(0), image: pluie, pas: 0.09 },
  etincelle: { nom: 'Étincelle', pour: 'services', repos: grille('..#.. ..#.. ##.## ..#.. ..#..'), image: etincelle, pas: 0.09 },
  onde: { nom: 'Onde', pour: 'about', repos: grille('.###. #...# #.#.# #...# .###.'), image: onde },
  coeur: { nom: 'Cœur qui bat', pour: 'about', repos: grille(GRAND), image: coeur, pas: 0.1 },
  oeil: { nom: 'Œil', pour: 'about', repos: grille(O), image: oeil, pas: 0.1 },
  visage: { nom: 'Visage qui cligne', pour: 'about', repos: grille(V), image: visage, pas: 0.12 },
  meduse: { nom: 'Petite méduse', pour: 'about', repos: grille('.###. ##### #.#.# .#.#. #.#.#'), image: meduse, pas: 0.2 },
  carres: { nom: 'Carrés qui s’ouvrent', pour: 'about', repos: grille('##### #...# #.#.# #...# #####'), image: carres, pas: 0.12 },
  fleche: { nom: 'Flèche en diagonale', pour: 'contact', repos: FLECHE, image: fleche },
  flecheDroite: { nom: 'Flèche vers la droite', pour: 'contact', repos: FLECHE_D, image: defile(FLECHE_D, 1, 0, 7), pas: 0.09 },
  enveloppe: { nom: 'Enveloppe qui part', pour: 'contact', repos: ENVELOPPE, image: defile(ENVELOPPE, 1, 0, 7), pas: 0.09 },
  troisPoints: { nom: 'Trois points qui sautent', pour: 'contact', repos: dessin((i, j) => i % 2 === 0 && j === 2), image: troisPoints },
  bulle: { nom: 'Bulle qui se remplit', pour: 'contact', repos: grille('.###. #.#.# .###. .#... #....'), image: bulle, pas: 0.16 },
  signal: { nom: 'Barres de signal', pour: 'contact', repos: signal(3), image: signal, pas: 0.13 },
  radio: { nom: 'Ondes radio', pour: 'contact', repos: radio(0), image: radio, pas: 0.13 },
  poisson: { nom: 'Petit poisson', pour: 'autre', repos: POISSON, image: defile(POISSON, 1, 0, 9), pas: 0.09 },
  sablier: { nom: 'Sablier', pour: 'autre', repos: grille('##### .###. ..... ..... #####'), image: sablier, pas: 0.14 },
  neige: { nom: 'Pixels qui scintillent', pour: 'autre', repos: neige(0), image: neige, pas: 0.12 },
};
// Les choix de l'utilisateur (20 décembre 2026) : la combinaison qu'il garde (par défaut), une à essayer dans la hero,
// et une réserve, pour d'autres boutons de navigation s'il en ajoute.
export const PAR_DEFAUT = { work: 'pluie', services: 'croix', about: 'points', contact: 'onde' }; // revenue le 20 décembre, au soir
export const RESERVE = { work: 'pluie', services: 'fleche', about: 'troisPoints', contact: 'poisson' };
export const COMBINAISONS = [
  ['gardee', 'Celle que je garde', PAR_DEFAUT],
  ['precedente', 'La précédente (pluie, croix, onde, flèche)', { work: 'pluie', services: 'croix', about: 'onde', contact: 'flecheDroite' }],
  ['premiere', 'La première (taquin, croix, onde, flèche)', { work: 'taquin', services: 'croix', about: 'onde', contact: 'flecheDroite' }],
  ['reserve', 'La réserve', RESERVE],
];
// Le numéro de chaque symbole, dans l'ordre du catalogue (celui de symboles.html).
export const NUMERO = Object.fromEntries(Object.keys(CATALOGUE).map((id, k) => [id, String(k + 1).padStart(2, '0')]));
// « (gardé) » ou « (en réserve) » après le nom d'un symbole.
export const marque = id => (Object.values(PAR_DEFAUT).includes(id) ? 'gardé' : Object.values(RESERVE).includes(id) ? 'en réserve' : '');
export const GROUPES = [['work', 'Pour Work'], ['services', 'Pour Services'], ['about', 'Pour About'], ['contact', 'Pour Contact'], ['autre', 'Et encore']];
export const LIENS = [['work', 'Work'], ['services', 'Services'], ['about', 'About'], ['contact', 'Contact']];
