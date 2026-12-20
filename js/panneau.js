// Un petit panneau de réglages : des listes, des cases à cocher, des curseurs et des boutons, rangés dans un <form>.
// Chaque changement est gardé dans localStorage (cle) puis signalé à changer(cle).
export function panneau(form, bouton, r, cle, { listes = [], cases = [], curseurs = [] }, changer) {
  const maj = [], sauver = () => { try { localStorage.setItem(cle, JSON.stringify(r)); } catch {} };
  const champ = (nom, el) => { const label = document.createElement('label'); label.append(nom, el); form.append(label); return label; };
  for (const [k, nom, options] of listes) {
    const select = document.createElement('select');
    for (const [valeur, texte] of options) select.append(new Option(texte, valeur));
    select.addEventListener('change', () => { r[k] = typeof r[k] === 'number' ? Number(select.value) : select.value; sauver(); changer(k); });
    champ(nom, select); maj.push(() => { select.value = String(r[k]); });
  }
  for (const [k, nom] of cases) {
    const input = Object.assign(document.createElement('input'), { type: 'checkbox' });
    input.addEventListener('change', () => { r[k] = input.checked; sauver(); changer(k); });
    const label = document.createElement('label'); label.className = 'case'; label.append(input, nom); form.append(label);
    maj.push(() => { input.checked = r[k]; });
  }
  for (const [k, nom, min, max, pas, ecrire] of curseurs) {
    const texte = document.createElement('span'), sortie = document.createElement('output');
    const input = Object.assign(document.createElement('input'), { type: 'range', min, max, step: pas });
    texte.textContent = nom;
    input.addEventListener('input', () => { r[k] = Number(input.value); sortie.textContent = ecrire(r[k]); sauver(); changer(k); });
    const label = document.createElement('label'); label.append(texte, sortie, input); form.append(label);
    maj.push(() => { input.value = r[k]; sortie.textContent = ecrire(r[k]); });
  }
  const afficher = () => maj.forEach(f => f()); afficher();
  bouton.addEventListener('click', () => { form.hidden = !form.hidden; bouton.setAttribute('aria-expanded', String(!form.hidden)); });
  return {
    afficher, sauver,
    // Un bouton du panneau ; en tete : en haut du panneau, sinon dans la rangée du bas.
    bouton(texte, f, tete = false) {
      const b = Object.assign(document.createElement('button'), { type: 'button', textContent: texte }); b.addEventListener('click', f);
      if (tete) form.prepend(b);
      else { let rangee = form.querySelector('.boutons'); if (!rangee) { rangee = document.createElement('div'); rangee.className = 'boutons'; form.append(rangee); } rangee.append(b); }
      return b;
    },
    // Copier : les réglages, à coller dans le chat.
    copier() {
      const b = this.bouton('Copier', async () => {
        let ok = true; try { await navigator.clipboard.writeText(JSON.stringify(r)); } catch { ok = false; }
        b.textContent = ok ? 'Copié' : 'Copie refusée'; setTimeout(() => { b.textContent = 'Copier'; }, 1400);
      });
    },
  };
}

// La valeur suivante d'une liste (pour les touches du clavier).
export const suivant = (options, valeur) => options[(options.findIndex(([v]) => v === valeur) + 1) % options.length][0];

// Une touche du clavier, hors des champs du panneau.
export function touche(f) {
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
    f(e.key);
  });
}

// Deux versions de fonds.html : l'ordinateur et le téléphone (moins de 480 px de large), chacune avec ses réglages.
// Ceux du téléphone sont gardés sous la même clé, suivie de « -telephone ». La version se choisit à l'ouverture de la page.
export const TELEPHONE = matchMedia('(max-width: 479px)');
export const surTelephone = () => TELEPHONE.matches;
export const cleAppareil = cle => (surTelephone() ? cle + '-telephone' : cle);

// La version terminée (hero.html, <html data-fini>) : aucun panneau, et toujours les réglages choisis, jamais ceux qu'un essai a gardés dans ce navigateur.
export const FINI = document.documentElement.hasAttribute('data-fini');

export function charger(cle, defauts) {
  if (FINI) return { ...defauts };
  try { return { ...defauts, ...JSON.parse(localStorage.getItem(cle) || '{}') }; } catch { return { ...defauts }; }
}
