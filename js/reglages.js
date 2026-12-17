import { NAISSANCES } from './naissances.js';

// Tous les réglages de l'animation. Pour les poissons, 1 = la valeur mesurée dans fluid-animation.mp4.
export const DEFAUTS = {
  version: 5,       // change quand le déroulé change : l'apparition, la scène et les durées reprennent alors leur valeur par défaut
  poissons: 8,      // davantage sur un très grand écran, moins sur un téléphone
  vitesse: 0.95,    // 1 = 60 cases par seconde, comme la vidéo
  taille: 1,        // taille des poissons
  carre: 14,        // côté d'un carré, en pixels
  trainee: 1,       // longueur de la traînée
  courant: 1,       // force de l'eau déplacée par les poissons
  halo: 1,          // ombre douce autour des poissons
  style: 'sillage', // sans | carres | sillage | seuls
  signes: 'chiffres', // chiffres | binaire | code
  memoire: 0.4,     // durée des chiffres laissés derrière les poissons
  reperes: false,   // cadres et mesures, comme sur la méduse
  scene: 'boucle',  // boucle | poissons | meduse | papillon
  apparition: 'fusion', // melange, ou une seule façon (voir naissances.js)
  dureePoissons: 7, // secondes de nage entre deux formes
  dureeForme: 8,    // secondes de vie de chaque design, entre deux transformations
  nombre: 3,        // méduses en même temps (une seule sur un écran étroit)
  tailleForme: 0.55,
  place: 0.82,      // 0 = à gauche, 1 = à droite
};

// Les versions enregistrées. Les choisir dans le panneau remet tous leurs réglages d'un coup.
export const VERSIONS = [
  ['1', 'Version 1 : la base', { ...DEFAUTS }],
  // enregistrée le 17 décembre 2026, pour retravailler le design plus tard
  ['2', 'Version 2', { poissons: 8, vitesse: 0.95, taille: 1.2, carre: 8, trainee: 1.4, courant: 1, halo: 1.5, style: 'sans', signes: 'chiffres', memoire: 0.4, reperes: false, scene: 'meduse', apparition: 'fusion', dureePoissons: 7, dureeForme: 8, nombre: 3, tailleForme: 0.55, place: 0.77 }],
];

// Du blanc au noir : la couleur d'une case selon la quantité de matière (0 à 1).
export const COULEURS = [
  [0.00, '#ffffff'], [0.10, '#e6fbff'], [0.24, '#b9dcff'], [0.40, '#82aef6'],
  [0.56, '#2f66d2'], [0.70, '#0b2794'], [0.83, '#04063f'], [0.94, '#000006'], [1.00, '#000000'],
];
// L'étincelle : la case où le nez du poisson vient d'entrer.
export const ETINCELLE = [
  [0.00, '#000000'], [0.30, '#5c0a00'], [0.55, '#e8371a'], [0.80, '#ff9a1f'], [1.00, '#ffdc55'],
];

// La touche de couleur de chaque forme : du blanc à sa couleur, puis au même noir bleuté. lueur : la teinte du halo, de 0 à 1 (rouge, vert, bleu).
export const ACCENTS = [
  { nom: 'méduse', lueur: [0.80, 0.97, 0.90], degrade: [
    [0.00, '#ffffff'], [0.10, '#e4fff0'], [0.24, '#a9f5cb'], [0.40, '#4fe095'],
    [0.56, '#10b56a'], [0.70, '#04785c'], [0.83, '#043347'], [0.94, '#000812'], [1.00, '#000000']] },
  { nom: 'papillon', lueur: [1.00, 0.955, 0.89], degrade: [
    [0.00, '#ffffff'], [0.10, '#fff4e2'], [0.24, '#ffd9a3'], [0.40, '#ffac4d'],
    [0.56, '#f97a0c'], [0.70, '#b84305'], [0.83, '#3f1a2a'], [0.94, '#0c0512'], [1.00, '#000000']] },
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
  ['nombre', 'Méduses en même temps', 1, 3, 1, v => v],
  ['tailleForme', 'Taille des formes', 0.4, 1.4, 0.05, v => '× ' + v.toFixed(2)],
  ['place', 'Place des formes', 0.15, 0.85, 0.01, v => Math.round(v * 100) + ' %'],
  ['dureeForme', 'Durée de chaque design', 3, 40, 1, v => v + ' s'],
  ['dureePoissons', 'Poissons seuls', 2, 40, 1, v => v + ' s'],
];
const CHOIX = [
  ['scene', 'Scène', [['boucle', 'Le cycle complet'], ['poissons', 'Les poissons seulement'], ['meduse', 'La méduse seulement'], ['papillon', 'Le papillon seulement']]],
  ['apparition', 'Apparition', [['melange', 'Mélange : fusion et blanc'], ...Object.entries(NAISSANCES).map(([cle, n]) => [cle, n.nom])]],
  ['style', 'Style', [['sans', 'Carrés sans chiffres'], ['carres', 'Chiffres dans les carrés'], ['sillage', 'Carrés + chiffres laissés'], ['seuls', 'Chiffres seuls']]],
  ['signes', 'Caractères', [['chiffres', '0 à 9'], ['binaire', '0 et 1'], ['code', 'Chiffres et code']]],
];
const CLE = 'hero-poissons';

export function chargerReglages() {
  try {
    const { naissance, plongees, rendu, ...r } = JSON.parse(localStorage.getItem(CLE) || '{}'); // naissance, plongees et rendu : anciens réglages
    if (rendu) delete r.signes;
    if (r.version !== DEFAUTS.version) for (const cle of ['apparition', 'scene', 'dureeForme', 'dureePoissons']) delete r[cle];
    return { ...DEFAUTS, ...r, version: DEFAUTS.version };
  }
  catch { return { ...DEFAUTS }; }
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
  const version = document.createElement('label');
  {
    // La version : en choisir une remet tous ses réglages ; dès qu'on touche à un réglage, on revient à « personnalisée ».
    const label = version, select = document.createElement('select');
    select.append(new Option('Réglages personnalisés', ''), ...VERSIONS.map(([cle, nom]) => new Option(nom, cle)));
    const egale = v => Object.entries(v).every(([cle, val]) => cle === 'version' || r[cle] === val);
    const afficher = () => { select.value = VERSIONS.find(([, , v]) => egale(v))?.[0] ?? ''; };
    select.addEventListener('change', () => {
      const v = VERSIONS.find(([cle]) => cle === select.value); if (!v) return;
      Object.assign(r, v[2], { version: DEFAUTS.version }); maj.forEach(f => f()); sauver(); surChangement('carre'); surChangement('scene');
    });
    for (const type of ['input', 'change']) form.addEventListener(type, e => { if (e.target !== select) afficher(); });
    label.append('Version', select); maj.push(afficher); afficher();
  }
  const suite = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Transition maintenant' });
  suite.addEventListener('click', () => surChangement('suite')); form.prepend(version, suite);
  const boutons = document.createElement('div'); boutons.className = 'boutons';
  const raz = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Réinitialiser' });
  const copier = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Copier' });
  raz.addEventListener('click', () => { Object.assign(r, DEFAUTS); maj.forEach(f => f()); sauver(); surChangement('carre'); });
  copier.addEventListener('click', async () => {
    let ok = true;
    try { await navigator.clipboard.writeText(JSON.stringify(r)); } catch { ok = false; }
    copier.textContent = ok ? 'Copié' : 'Copie refusée';
    setTimeout(() => { copier.textContent = 'Copier'; }, 1400);
  });
  boutons.append(raz, copier); form.append(boutons);

  const basculer = () => { form.hidden = !form.hidden; bouton.setAttribute('aria-expanded', String(!form.hidden)); };
  bouton.addEventListener('click', basculer);
  addEventListener('keydown', e => {
    if (e.key === 'h' && !e.metaKey && !e.ctrlKey) { form.hidden = true; bouton.hidden = !bouton.hidden; bouton.setAttribute('aria-expanded', 'false'); }
  });
  function sauver() { try { localStorage.setItem(CLE, JSON.stringify(r)); } catch {} }
}
