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
  seul: true,       // un seul élément à la fois : pendant les formes, tous les poissons quittent l'écran et ne reviennent qu'à la fin
  scene: 'boucle',  // boucle | poissons | meduse | papillon | fleur
  apparition: 'fusion', // melange, ou une seule façon (voir naissances.js)
  passage: 'mue',   // entre deux designs : mue (la matière passe de l'un à l'autre) | blanc (chacun sort du blanc et y retourne)
  dureePoissons: 7, // secondes de nage entre deux formes
  dureeForme: 8,    // secondes de vie de chaque design, entre deux transformations
  enchainement: 0.65, // avec « chacun sort du blanc » : 0 = le suivant attend que la page soit vide ; 1 = il arrive dès que le précédent commence à partir
  nombre: 3,        // méduses en même temps (une seule sur un écran étroit)
  tailleForme: 0.55,
  place: 0.82,      // 0 = à gauche, 1 = à droite
};

// Les versions enregistrées. Les choisir dans le panneau remet tous leurs réglages d'un coup.
export const VERSIONS = [
  ['1', 'Version 1 : la base', { ...DEFAUTS }],
  // enregistrée le 17 décembre 2026, pour retravailler le design plus tard
  ['2', 'Version 2', { poissons: 8, vitesse: 0.95, taille: 1.2, carre: 8, trainee: 1.4, courant: 1, halo: 1.5, style: 'sans', signes: 'chiffres', memoire: 0.4, reperes: false, scene: 'meduse', apparition: 'fusion', dureePoissons: 7, dureeForme: 8, nombre: 3, tailleForme: 0.55, place: 0.77 }],
  // 18 décembre 2026, à tester : les réglages de l'utilisateur, un seul design à la fois, plus grand, qui sort du blanc pixel par pixel et y retourne
  ['3', 'Version 3 : un design à la fois, sorti du blanc', { poissons: 8, vitesse: 0.95, taille: 1.2, carre: 8, trainee: 1.4, courant: 1, halo: 1.5, style: 'sans', signes: 'chiffres', memoire: 0.4, reperes: false, seul: true, scene: 'boucle', apparition: 'chiffres', passage: 'blanc', dureePoissons: 7, dureeForme: 8, enchainement: 0, nombre: 3, tailleForme: 0.7, place: 0.75 }],
  // 18 décembre 2026, choisie par l'utilisateur avec le titre en pixels (titre-pixels.html?version=4) : les méduses seules, plus à droite.
  // Puis, à sa demande, les designs s'enchaînent : le suivant arrive pendant que le précédent s'en va.
  ['4', 'Version 4 : avec le titre en pixels', { poissons: 8, vitesse: 0.95, taille: 1.2, carre: 8, trainee: 1.4, courant: 1, halo: 1.5, style: 'sans', signes: 'chiffres', memoire: 0.4, reperes: false, seul: true, scene: 'meduse', apparition: 'chiffres', passage: 'blanc', dureePoissons: 7, dureeForme: 8, enchainement: 0.65, nombre: 3, tailleForme: 0.7, place: 0.85 }],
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
  { nom: 'fleur', lueur: [0.99, 0.92, 0.95], degrade: [
    [0.00, '#ffffff'], [0.10, '#fff0f5'], [0.24, '#fcc8dc'], [0.40, '#f68ab2'],
    [0.56, '#e04a87'], [0.70, '#a8235c'], [0.83, '#4a0f2e'], [0.94, '#12040b'], [1.00, '#000000']] },
];

// Les deux thèmes. Clair : la matière fonce sur la page blanche. Sombre : la même matière s’allume sur une page noire,
// en bleu pour les poissons, en vert pour les méduses, en orange pour le papillon. ombre : le halo autour des poissons, ajouté à la page.
// signe : le chiffre posé sur un carré plein. reperes : les cadres et mesures.
// encre : le titre en pixels (titre-pixels.html), du blanc au noir sans aucune teinte. haloTexte : son halo, ajouté à la page.
// lumiere : la couleur « lumière » de la souris dans fonds.html (rang ACCENTS.length + 1).
export const CLAIR = {
  papier: '#ffffff', couleurs: COULEURS, etincelle: ETINCELLE, accents: ACCENTS,
  encre: [[0.00, '#ffffff'], [0.18, '#ececef'], [0.40, '#b4b4bc'], [0.62, '#62626c'], [0.80, '#222228'], [0.92, '#0c0c10'], [1.00, '#050507']],
  lumiere: [[0.00, '#ffffff'], [0.10, '#fffaf0'], [0.24, '#ffefc9'], [0.40, '#ffd98a'], [0.56, '#f0b33f'], [0.70, '#b97a17'], [0.83, '#5a3a0c'], [0.94, '#1a1005'], [1.00, '#000000']],
  haloTexte: [-0.34, -0.34, -0.32],
  ombre: [-0.30, -0.33, -0.32], signe: [0.86, 0.93, 1.00],
  reperes: { trait: 'rgba(5, 7, 28, .55)', lien: 'rgba(5, 7, 28, .28)', etiquette: '#fff', texte: '#05071c' },
};
export const SOMBRE = {
  sombre: true, papier: '#0a0a0a',
  // Les poissons restent bleus : ils ne montent jamais jusqu'au blanc, la tête est le bleu le plus clair, la queue plus profonde.
  // Le bas du dégradé est relevé, pour que le sillage reste visible sur le noir.
  couleurs: [
    [0.00, '#0a0a0a'], [0.10, '#0c1738'], [0.24, '#12296b'], [0.40, '#1a42a8'],
    [0.56, '#2256d2'], [0.70, '#2e6cee'], [0.83, '#4a87ff'], [0.94, '#74a7ff'], [1.00, '#a4c6ff']],
  etincelle: [[0.00, '#0a0a0a'], [0.30, '#5c0a00'], [0.55, '#e8371a'], [0.80, '#ff9a1f'], [1.00, '#ffdc55']],
  accents: [
    { nom: 'méduse', lueur: [0.02, 0.13, 0.10], degrade: [
      [0.00, '#0a0a0a'], [0.10, '#041a1a'], [0.24, '#06403a'], [0.40, '#0a7d5c'],
      [0.56, '#16b877'], [0.70, '#5fe3a2'], [0.83, '#bdf7d8'], [0.94, '#effff6'], [1.00, '#ffffff']] },
    // Le papillon : de l'orange brûlé à l'or.
    { nom: 'papillon', lueur: [0.16, 0.08, 0.02], degrade: [
      [0.00, '#0a0a0a'], [0.10, '#1c0d06'], [0.24, '#4d1e08'], [0.40, '#a4410c'],
      [0.56, '#e8650f'], [0.70, '#ff8a1f'], [0.83, '#ffa940'], [0.94, '#ffc566'], [1.00, '#ffd98a']] },
    // La fleur : du rose profond au rose pâle, presque blanc au bord des pétales éclairés.
    { nom: 'fleur', lueur: [0.13, 0.03, 0.08], degrade: [
      [0.00, '#0a0a0a'], [0.10, '#1c0712'], [0.24, '#4a0f2c'], [0.40, '#99205a'],
      [0.56, '#d9437f'], [0.70, '#f272a2'], [0.83, '#fba8c6'], [0.94, '#ffdbe8'], [1.00, '#fff5f9']] },
  ],
  // Le halo des poissons devient une lueur bleue, assez forte pour leur donner du volume, comme l'ombre sur le blanc.
  ombre: [0.05, 0.12, 0.34], signe: [0.03, 0.04, 0.10],
  // Le titre devient blanc, avec une lueur grise.
  encre: [[0.00, '#0a0a0a'], [0.18, '#1c1c1e'], [0.40, '#4a4a4f'], [0.62, '#9a9aa2'], [0.80, '#dcdce2'], [0.92, '#f5f5f7'], [1.00, '#ffffff']],
  // La lumière de la souris (fonds.html) : de l'ambre sombre à l'or, puis à un blanc chaud.
  lumiere: [[0.00, '#0a0a0a'], [0.10, '#1a1206'], [0.24, '#3d2a0c'], [0.40, '#8a6420'], [0.56, '#d9a845'], [0.70, '#ffd27a'], [0.83, '#ffe9b8'], [0.94, '#fff7e6'], [1.00, '#ffffff']],
  haloTexte: [0.15, 0.15, 0.16],
  reperes: { trait: 'rgba(230, 236, 255, .5)', lien: 'rgba(230, 236, 255, .24)', etiquette: '#0a0a0a', texte: '#e6ecff' },
};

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
  ['enchainement', 'Enchaînement des designs', 0, 1, 0.05, v => (v ? Math.round(v * 100) + ' %' : 'avec un blanc')],
];
const CHOIX = [
  ['scene', 'Scène', [['boucle', 'Le cycle complet'], ['poissons', 'Les poissons seulement'], ['meduse', 'La méduse seulement'], ['papillon', 'Le papillon seulement'], ['fleur', 'La fleur seulement']]],
  ['apparition', 'Apparition', [['melange', 'Mélange : fusion et blanc'], ...Object.entries(NAISSANCES).map(([cle, n]) => [cle, n.nom])]],
  ['passage', 'Entre deux designs', [['mue', 'La matière se transforme'], ['blanc', 'Chacun sort du blanc et y retourne']]],
  ['style', 'Style', [['sans', 'Carrés sans chiffres'], ['carres', 'Chiffres dans les carrés'], ['sillage', 'Carrés + chiffres laissés'], ['seuls', 'Chiffres seuls']]],
  ['signes', 'Caractères', [['chiffres', '0 à 9'], ['binaire', '0 et 1'], ['code', 'Chiffres et code']]],
];
const CLE = 'hero-poissons';

export function chargerReglages() {
  try {
    const { naissance, plongees, rendu, ...r } = JSON.parse(localStorage.getItem(CLE) || '{}'); // naissance, plongees et rendu : anciens réglages
    if (rendu) delete r.signes;
    if (r.version !== DEFAUTS.version) for (const cle of ['apparition', 'scene', 'dureeForme', 'dureePoissons']) delete r[cle];
    // ?version=3 dans l'adresse : ouvre une version enregistrée, sans toucher aux réglages gardés.
    // <html data-version="4"> : la page impose une version (fonds.html garde les réglages du fond choisis le 18 décembre).
    const demande = VERSIONS.find(([cle]) => cle === (new URLSearchParams(location.search).get('version') || document.documentElement.dataset.version));
    if (demande) return { ...DEFAUTS, ...demande[2], version: DEFAUTS.version };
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
  for (const [cle, nom] of [['seul', 'Un seul élément à la fois'], ['reperes', 'Cadres et mesures']]) {
    const label = document.createElement('label'); label.className = 'case';
    const input = Object.assign(document.createElement('input'), { type: 'checkbox' });
    input.addEventListener('change', () => { r[cle] = input.checked; sauver(); surChangement(cle); });
    const afficher = () => { input.checked = r[cle]; };
    label.append(input, nom); form.append(label); maj.push(afficher); afficher();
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
  function sauver() {
    try { localStorage.setItem(CLE, JSON.stringify(r)); } catch {}
    // Un réglage touché : l'adresse ne force plus la version (?version=4), pour que la page rechargée garde ce qu'on vient de choisir.
    const u = new URL(location.href); if (u.searchParams.has('version')) { u.searchParams.delete('version'); history.replaceState(null, '', u); }
  }
}
