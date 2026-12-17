// Le code caché sous la page : du vrai code, écrit en continu sur chaque ligne de la grille. Les poissons et les formes le révèlent.
// Signes simples seulement (pas d'accents). Chaque caractère reçoit une sorte, pour la coloration.
const LIGNES = `
const idee = await client.raconter();
if (idee) return coder(idee);
while (curieux) poisson.nager(dt);
export default function Meduse({ taille = 0.55 }) {
<section class="hero">
.meduse { color: #10b56a; }
const limites = null;
poissons.map(p => p.avancer(dt, eau));
requestAnimationFrame(image);
for (const grain of matiere) grain.placer(x, y);
await formes.charger("papillon", "fleur", "requin");
@keyframes battre { 50% { scale: 0.73; } }
let y = Math.sin(t * 2.1) * rayon;
if (!possible) possible = true;
grid-template-columns: repeat(12, 1fr);
return <Page titre={idee} />;
const pixels = new Float32Array(w * h);
type Projet = { idee: string; limite: never };
gl.drawArrays(gl.TRIANGLES, 0, 3);
transform: translate3d(0, -4px, 0);
git commit -m "ca flotte"
import { Poisson } from "./poissons.js";
const rever = async () => { await construire(reve); };
x += Math.cos(cap) * vitesse * dt;
document.querySelector("h1").textContent = "Bonjour";
export const tout = possible && !limite;`.trim().split('\n');

// 0 = nom, 1 = mot du langage, 2 = texte ou nombre, 3 = ponctuation
const MOTS = /^(const|let|await|async|if|return|while|for|of|new|export|default|function|import|from|type|true|null|never|string|git|section|keyframes)$/;
function trier(ligne) {
  const sortes = [];
  for (const [bout] of ligne.matchAll(/"[^"]*"|#[0-9a-f]{6}|[A-Za-z_]\w*|\d[\w.%]*|\s+|./g)) {
    const s = /^["#\d]/.test(bout) ? 2 : MOTS.test(bout) ? 1 : /^\w/.test(bout) ? 0 : 3;
    for (let k = 0; k < bout.length; k++) sortes.push(s);
  }
  return sortes;
}
const TRIEES = LIGNES.map(l => [l, trier(l)]);

// Remplit une page de W × H caractères : rouge = signe (code - 32), vert = sorte.
export function ecrirePage(W, H) {
  const page = new Uint8Array(W * H * 4);
  for (let j = 0; j < H; j++) {
    let n = (j * 7 + (j / LIGNES.length | 0) * 3) % LIGNES.length, c = (j * 13) % 17;
    for (let i = 0; i < W; i++) {
      const [texte, sortes] = TRIEES[n], k = (j * W + i) * 4;
      if (c < texte.length) { page[k] = texte.charCodeAt(c) - 32; page[k + 1] = sortes[c]; }
      if (++c > texte.length) { c = 0; n = (n + 1) % LIGNES.length; }
    }
  }
  return page;
}
