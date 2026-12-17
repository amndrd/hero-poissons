import { NAISSANCES } from './naissances.js';
import { RENDUS } from './rendus.js';

// Tous les réglages de l'animation. Pour les poissons, 1 = la valeur mesurée dans fluid-animation.mp4.
export const DEFAUTS = {
  version: 3,       // change quand l'apparition par défaut change
  poissons: 8,      // davantage sur un très grand écran, moins sur un téléphone
  vitesse: 0.95,    // 1 = 60 cases par seconde, comme la vidéo
  taille: 1,        // taille des poissons
  carre: 14,        // côté d'un carré, en pixels
  trainee: 1,       // longueur de la traînée
  courant: 1,       // force de l'eau déplacée par les poissons
  halo: 1,          // ombre douce autour des poissons
  rendu: 'actuel',  // la façon de dessiner une case (voir rendus.js)
  signes: 'chiffres', // chiffres | binaire | code | densite
  memoire: 0.4,     // durée des chiffres laissés derrière les poissons
  reperes: false,   // cadres et mesures, comme sur la méduse
  scene: 'boucle',  // boucle | poissons | forme
  apparition: 'fusion', // melange, ou une seule façon (voir naissances.js)
  dureePoissons: 7, // secondes de nage entre deux formes
  dureeForme: 13,   // secondes de vie de la forme
  nombre: 3,        // méduses en même temps (une seule sur un écran étroit)
  tailleForme: 0.55,
  place: 0.82,      // 0 = à gauche, 1 = à droite
};

// Du blanc au noir : la couleur d'une case selon la quantité de matière (0 à 1).
export const COULEURS = [
  [0.00, '#ffffff'], [0.10, '#e6fbff'], [0.24, '#b9dcff'], [0.40, '#82aef6'],
  [0.56, '#2f66d2'], [0.70, '#0b2794'], [0.83, '#04063f'], [0.94, '#000006'], [1.00, '#000000'],
];
// L'étincelle : la case où le nez du poisson vient d'entrer.
export const ETINCELLE = [
  [0.00, '#000000'], [0.30, '#5c0a00'], [0.55, '#e8371a'], [0.80, '#ff9a1f'], [1.00, '#ffdc55'],
];

// La touche de couleur de la méduse : du blanc au vert, puis au même noir bleuté.
export const VERT = [
  [0.00, '#ffffff'], [0.10, '#e4fff0'], [0.24, '#a9f5cb'], [0.40, '#4fe095'],
  [0.56, '#10b56a'], [0.70, '#04785c'], [0.83, '#043347'], [0.94, '#000812'], [1.00, '#000000'],
];

const CHAMPS = [
  ['poissons', 'Poissons', 1, 40, 1, v => v],
  ['vitesse', 'Vitesse', 0.1, 1.5, 0.05, v => Math.round(v * 100) + ' %'],
  ['taille', 'Taille des poissons', 0.6, 3, 0.1, v => '× ' + v.toFixed(1)],
  ['carre', 'Taille des carrés', 6, 28, 1, v => v + ' px'],
  ['trainee', 'Traînée', 0, 4, 0.1, v => '× ' + v.toFixed(1)],
  ['courant', 'Courant', 0, 3, 0.1, v => '× ' + v.toFixed(1)],
  ['halo', 'Halo', 0, 3, 0.1, v => '× ' + v.toFixed(1)],
  ['memoire', 'Chiffres laissés', 0.2, 4, 0.1, v => '× ' + v.toFixed(1)],
  ['nombre', 'Méduses', 1, 3, 1, v => v],
  ['tailleForme', 'Taille des méduses', 0.4, 1.4, 0.05, v => '× ' + v.toFixed(2)],
  ['place', 'Place des méduses', 0.15, 0.85, 0.01, v => Math.round(v * 100) + ' %'],
  ['dureeForme', 'Durée des méduses', 4, 40, 1, v => v + ' s'],
  ['dureePoissons', 'Pause entre deux', 2, 40, 1, v => v + ' s'],
];
const CHOIX = [
  ['scene', 'Scène', [['boucle', 'Poissons et méduses'], ['poissons', 'Poissons seuls'], ['forme', 'Méduses en continu']]],
  ['apparition', 'Apparition', [['melange', 'Mélange : fusion et blanc'], ...Object.entries(NAISSANCES).map(([cle, n]) => [cle, n.nom])]],
  ['signes', 'Caractères', [['chiffres', '0 à 9'], ['binaire', '0 et 1'], ['code', 'Vrai code'], ['densite', 'Signes selon la densité']]],
];
const CLE = 'hero-poissons';

export function chargerReglages() {
  try {
    const { naissance, plongees, style, ...r } = JSON.parse(localStorage.getItem(CLE) || '{}'); // naissance, plongees et style : anciens réglages
    if (r.version !== DEFAUTS.version) delete r.apparition;
    return lien({ ...DEFAUTS, ...r, version: DEFAUTS.version });
  }
  catch { return lien({ ...DEFAUTS }); }
}

// Un rendu peut être choisi dans l'adresse : ?rendu=code
function lien(r) {
  const choix = new URLSearchParams(location.search).get('rendu');
  return RENDUS[choix] ? { ...r, rendu: choix, signes: RENDUS[choix].signes } : r;
}

export function monterPanneau(r, surChangement) {
  const form = document.getElementById('reglages');
  const bouton = document.getElementById('ouvrir');
  const maj = [];
  for (const [cle, nom, options] of CHOIX) {
    const label = document.createElement('label'), select = document.createElement('select');
    label.append(nom);
    for (const [valeur, texte] of options) select.append(new Option(texte, valeur));
    select.addEventListener('change', () => { r[cle] = select.value; sauver(); surChangement(cle); });
    const afficher = () => { select.value = r[cle]; };
    label.append(select); form.append(label); maj.push(afficher); afficher();
  }
  {
    const label = document.createElement('label'); label.className = 'case';
    const input = Object.assign(document.createElement('input'), { type: 'checkbox' });
    input.addEventListener('change', () => { r.reperes = input.checked; sauver(); surChangement('reperes'); });
    const afficher = () => { input.checked = r.reperes; };
    label.append(input, 'Cadres et mesures'); form.append(label); maj.push(afficher); afficher();
  }
  for (const [cle, nom, min, max, pas, ecrire] of CHAMPS) {
    const label = document.createElement('label');
    const texte = document.createElement('span'); texte.textContent = nom;
    const sortie = document.createElement('output');
    const input = Object.assign(document.createElement('input'), { type: 'range', min, max, step: pas });
    const afficher = () => { input.value = r[cle]; sortie.textContent = ecrire(r[cle]); };
    input.addEventListener('input', () => {
      r[cle] = Number(input.value); sortie.textContent = ecrire(r[cle]); sauver(); surChangement(cle);
    });
    label.append(texte, sortie, input); form.append(label); maj.push(afficher); afficher();
  }
  const suite = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Transition maintenant' });
  suite.addEventListener('click', () => surChangement('suite')); form.prepend(suite);
  const boutons = document.createElement('div'); boutons.className = 'boutons';
  const raz = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Réinitialiser' });
  const copier = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Copier' });
  raz.addEventListener('click', () => { Object.assign(r, DEFAUTS); maj.forEach(f => f()); sauver(); surChangement('carre'); });
  copier.addEventListener('click', async () => {
    let ok = true;
    try { await navigator.clipboard.writeText(JSON.stringify({ ...r, pause: undefined })); } catch { ok = false; }
    copier.textContent = ok ? 'Copié' : 'Copie refusée';
    setTimeout(() => { copier.textContent = 'Copier'; }, 1400);
  });
  boutons.append(raz, copier); form.append(boutons);

  // La barre des rendus, en bas : un clic ou une touche, de 0 à 6, sur la même image. Espace : pause.
  const barre = document.getElementById('rendus'), choisir = cle => { r.rendu = cle; r.signes = RENDUS[cle].signes; maj.forEach(f => f()); sauver(); history.replaceState(null, '', location.pathname); surChangement('rendu'); };
  const pause = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Pause' });
  const geler = () => { r.pause = !r.pause; pause.textContent = r.pause ? 'Reprendre' : 'Pause'; pause.setAttribute('aria-pressed', String(r.pause)); };
  r.pause = false; pause.addEventListener('click', geler);
  Object.entries(RENDUS).forEach(([cle, { nom }], k) => {
    const b = Object.assign(document.createElement('button'), { type: 'button', textContent: k ? `${'ABCDEF'[k - 1]}. ${nom}` : nom });
    b.addEventListener('click', () => choisir(cle)); maj.push(() => b.setAttribute('aria-pressed', String(r.rendu === cle))); barre.append(b);
  });
  barre.append(pause); maj.forEach(f => f());
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|SELECT)$/.test(e.target.tagName)) return;
    if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); geler(); }
    const cle = Object.keys(RENDUS)[e.key === ' ' ? -1 : Number(e.key)]; if (cle) choisir(cle);
  });
  const basculer = () => { form.hidden = !form.hidden; bouton.setAttribute('aria-expanded', String(!form.hidden)); };
  bouton.addEventListener('click', basculer);
  addEventListener('keydown', e => {
    if (e.key === 'h' && !e.metaKey && !e.ctrlKey) { form.hidden = true; barre.hidden = bouton.hidden = !bouton.hidden; bouton.setAttribute('aria-expanded', 'false'); }
  });
  function sauver() { try { localStorage.setItem(CLE, JSON.stringify({ ...r, pause: undefined })); } catch {} }
}
