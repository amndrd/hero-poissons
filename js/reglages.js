// Tous les réglages de l'animation. 1 = la valeur mesurée dans fluid-animation.mp4.
export const DEFAUTS = {
  poissons: 8,      // pour un écran d'ordinateur ; le nombre suit la surface de l'écran
  vitesse: 1,       // 1 = 60 cases par seconde
  taille: 1,        // taille des poissons
  carre: 14,        // côté d'un carré, en pixels
  trainee: 1,       // longueur de la traînée
  courant: 1,       // force de l'eau déplacée par les poissons et la souris
  halo: 1,          // ombre douce autour des poissons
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

const CHAMPS = [
  ['poissons', 'Poissons', 1, 40, 1, v => v],
  ['vitesse', 'Vitesse', 0.1, 1.5, 0.05, v => Math.round(v * 100) + ' %'],
  ['taille', 'Taille des poissons', 0.6, 3, 0.1, v => '× ' + v.toFixed(1)],
  ['carre', 'Taille des carrés', 6, 28, 1, v => v + ' px'],
  ['trainee', 'Traînée', 0, 4, 0.1, v => '× ' + v.toFixed(1)],
  ['courant', 'Courant', 0, 3, 0.1, v => '× ' + v.toFixed(1)],
  ['halo', 'Halo', 0, 3, 0.1, v => '× ' + v.toFixed(1)],
];
const CLE = 'hero-poissons';

export function chargerReglages() {
  try { return { ...DEFAUTS, ...JSON.parse(localStorage.getItem(CLE) || '{}') }; }
  catch { return { ...DEFAUTS }; }
}

export function monterPanneau(r, surChangement) {
  const form = document.getElementById('reglages');
  const bouton = document.getElementById('ouvrir');
  const maj = [];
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
  const boutons = document.createElement('div'); boutons.className = 'boutons';
  const raz = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Comme la vidéo' });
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
