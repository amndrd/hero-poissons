// symboles.html : tous les symboles du catalogue, chacun en grand (en boucle) et à sa vraie taille (animé au survol de sa carte).
// Les boutons d'une carte mettent son symbole sur un lien de la barre ; le choix est gardé dans hero-nav, que lit navbar.js.
import { CATALOGUE, PAR_DEFAUT, LIENS, GROUPES, NUMERO, marque } from './symboles.js';
import { Symbole } from './navbar.js';
import { charger, cleAppareil } from './panneau.js';

const CLE = cleAppareil('hero-nav'); // comme la barre : ceux de l'ordinateur ou ceux du téléphone
if (new URLSearchParams(location.search).has('planche')) document.body.classList.add('planche');
const BLANC = { rgb: [255, 255, 255], vivante: false };
const nomDe = Object.fromEntries(LIENS);
const choix = () => ({ ...PAR_DEFAUT, ...(charger(CLE, {}).symboles || {}) });
const enregistrer = symboles => { const r = charger(CLE, {}); r.symboles = symboles; try { localStorage.setItem(CLE, JSON.stringify(r)); } catch {} };

const tous = [], el = (tag, props = {}, ...enfants) => { const e = Object.assign(document.createElement(tag), props); e.append(...enfants); return e; };
const galerie = document.getElementById('galerie'), cartes = [];
for (const [groupe, titre] of GROUPES) {
  const ids = Object.keys(CATALOGUE).filter(id => CATALOGUE[id].pour === groupe);
  const liste = el('ol', { className: 'cartes' });
  galerie.append(el('section', {}, el('h2', {}, titre, el('span', { textContent: `${ids.length} symboles` })), liste));
  for (const id of ids) {
    const f = CATALOGUE[id], n = NUMERO[id];
    const grand = el('canvas', { className: 'grand' }), petit = el('canvas'), boutons = LIENS.map(([lien, nom]) => el('button', { type: 'button', textContent: nom, onclick: () => choisir(lien, id) }));
    boutons.forEach((b, k) => { b.dataset.lien = LIENS[k][0]; b.setAttribute('aria-label', `Mettre ${f.nom} sur ${LIENS[k][1]}`); });
    grand.setAttribute('aria-hidden', 'true'); petit.setAttribute('aria-hidden', 'true');
    const carte = el('li', { className: 'carte' }, grand, el('div', { className: 'nom' }, el('span', { className: 'numero', textContent: n }), el('h3', { textContent: f.nom }), marque(id) ? el('span', { className: 'etiquette', textContent: marque(id) }) : ''),
      el('div', { className: 'reel', lang: 'en' }, petit, el('span', { textContent: nomDe[groupe] || 'Work' })), el('div', { className: 'choix' }, ...boutons));
    liste.append(carte);
    const sg = new Symbole(grand, f), sp = new Symbole(petit, f);
    sg.survol = true; // le grand joue son film en boucle
    carte.addEventListener('pointerenter', () => { sp.survol = true; }); carte.addEventListener('pointerleave', () => { sp.survol = false; });
    carte.addEventListener('focusin', () => { sp.survol = true; }); carte.addEventListener('focusout', () => { sp.survol = false; });
    tous.push(sg, sp); cartes.push({ id, carte, boutons });
  }
}
// La barre en haut : les symboles choisis, animés au survol.
const apercu = [...document.querySelectorAll('.apercu a')].map(a => {
  const s = new Symbole(a.querySelector('canvas'), CATALOGUE[choix()[a.dataset.lien]]);
  a.addEventListener('pointerenter', () => { s.survol = true; }); a.addEventListener('pointerleave', () => { s.survol = false; });
  a.addEventListener('focus', () => { s.survol = true; }); a.addEventListener('blur', () => { s.survol = false; });
  a.addEventListener('click', e => e.preventDefault());
  tous.push(s); return { lien: a.dataset.lien, s };
});

function afficher() {
  const c = choix();
  for (const { id, carte, boutons } of cartes) {
    let pris = false;
    for (const b of boutons) { const oui = c[b.dataset.lien] === id; b.setAttribute('aria-pressed', String(oui)); pris ||= oui; }
    carte.classList.toggle('pris', pris);
  }
  for (const { lien, s } of apercu) if (s.forme !== CATALOGUE[c[lien]]) s.changer(CATALOGUE[c[lien]]);
}
function choisir(lien, id) { enregistrer({ ...choix(), [lien]: id }); afficher(); }

const copier = document.getElementById('copier');
copier.addEventListener('click', async () => {
  const c = choix(), texte = JSON.stringify(c);
  let ok = true; try { await navigator.clipboard.writeText(texte); } catch { ok = false; }
  copier.textContent = ok ? 'Copié' : 'Copie refusée'; setTimeout(() => { copier.textContent = 'Copier mes choix'; }, 1400);
});
document.getElementById('defaut').addEventListener('click', () => { enregistrer({ ...PAR_DEFAUT }); afficher(); });
addEventListener('storage', e => { if (e.key === CLE) afficher(); });

const ajuster = () => { const dpr = Math.min(devicePixelRatio || 1, 2); for (const s of tous) s.ajuster(dpr); };
new ResizeObserver(ajuster).observe(document.documentElement);
ajuster(); afficher();
for (const s of tous) s.tout(); // allumés tout de suite : pas d'entrée ici
let avant = performance.now(), temps = 0;
requestAnimationFrame(function image(t) {
  const dt = Math.max(0, Math.min(0.05, (t - avant) / 1000)); avant = t; temps += dt;
  for (const s of tous) { s.avancer(dt, temps, true); s.dessiner(BLANC); }
  requestAnimationFrame(image);
});
