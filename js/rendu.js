// Le dessin, case par case, par la carte graphique. Une texture d'un point par case de dessin.
// champ  : R = matière (0 à 1), G = étincelle, B = halo flou, A = trace laissée par le passage.
// formes : R = part de la couleur de la forme, G = appartient à la forme, B = lueur colorée, A = matière adoucie.
import { COULEURS, ETINCELLE, VERT } from './reglages.js';
import { rendu } from './rendus.js';
import { ecrirePage } from './code.js';

// Les signes de la planche : tous ceux du clavier, du code 33 au 126. Case vide = 0.
const N = 95, ECRITURES = { chiffres: [0, 16, 10], binaire: [0, 16, 2], code: [1, 0, 1], densite: [2, 0, 1] };
// Du plus léger au plus dense, pour le rendu ASCII.
const DENSITE = ".:-=+<>*/?x#%8&@".split('').map(c => c.charCodeAt(0) - 32);

const VS = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;
const FS = `#version 300 es
precision highp float; precision highp int;
uniform sampler2D champ, palette, signes, formes, page;
uniform vec2 grille, maille; uniform float hauteur, halo, trait, temps;
uniform int mode; uniform ivec3 ecriture; uniform int densite[${DENSITE.length}];
out vec4 sortie;

const vec3 BLANC = vec3(1.), ENCRE = vec3(.020, .027, .110), NUIT = vec3(.040, .075, .310), BLEU = vec3(.120, .290, .960);
const vec3 ACCENT = vec3(.000, .620, .390), ACCENT_NUIT = vec3(.010, .200, .180), ACCENT_CLAIR = vec3(.380, .950, .690);

uint brouiller(uint x){ x = x * 747796405u + 2891336453u; x = ((x >> ((x >> 28u) + 4u)) ^ x) * 277803737u; return (x >> 22u) ^ x; }
vec3 rangee(float v, float n){ return texture(palette, vec2((clamp(v, 0., 1.) * 255. + .5) / 256., (n + .5) / 3.)).rgb; }
vec3 teinte(float v, float part){ return mix(rangee(v, 0.), rangee(v, 2.), part); }
float encre(int n, ivec2 local, int gras){ return n == 0 ? 0. : texelFetch(signes, ivec2(n * int(maille.x) + local.x, gras * int(maille.y) + local.y), 0).r; }
// La silhouette, sans trous ni accidents : la matière de la case, tempérée par celle d'à côté.
float masse(ivec2 c){ return any(lessThan(c, ivec2(0))) || any(greaterThanEqual(c, ivec2(grille))) ? 0. : mix(texelFetch(champ, c, 0).r, texelFetch(formes, c, 0).a, .6); }

void main(){
  vec2 pos = vec2(gl_FragCoord.x, hauteur - gl_FragCoord.y), q = pos / maille, f = fract(q) * maille;
  ivec2 c = ivec2(q), local = ivec2(pos) - c * ivec2(maille);
  vec4 t = texelFetch(champ, c, 0), m = texelFetch(formes, c, 0);
  bool chaud = t.g > .12;

  // Le signe de la case, caché sous la page. Les chiffres changent de temps en temps ; le code, jamais.
  int n, sorte = 0;
  if (ecriture.x == 1) { vec4 e = texelFetch(page, c, 0) * 255. + .5; n = int(e.r); sorte = int(e.g); }
  else if (ecriture.x == 2) n = densite[int(clamp(t.r * .72 + m.a * .36, 0., .999) * ${DENSITE.length}.)];
  else {
    uint graine = brouiller(uint(c.x) + brouiller(uint(c.y)));
    n = ecriture.y + int(brouiller(graine + uint(temps * .55 + float(graine & 1023u) / 1023.)) % uint(ecriture.z));
  }

  if (mode == 0) {                          // le rendu d'origine : chaque carré suit la quantité de matière
    vec3 fond = vec3(1.) - texture(champ, q / grille).b * halo * vec3(.30, .33, .32);
    fond = min(fond, mix(vec3(1.), vec3(.80, .97, .90), texture(formes, q / grille).b * halo));
    float plein = chaud ? 1. : t.r, vide = m.g * (1. - smoothstep(.30, .46, t.r));
    vec3 couleur = chaud ? rangee(t.g, 1.) : min(fond, teinte(t.r, m.r));
    if (!chaud) couleur = mix(couleur, fond, vide); // là où la forme est transparente, il ne reste que le chiffre
    float ligne = 1. - step(trait, min(f.x, f.y));
    couleur = mix(couleur, mix(couleur, vec3(1.), .62), ligne * step(.05, plein) * (chaud ? 1. : 1. - vide));
    vec3 signe; float force;
    if (chaud) { signe = vec3(0.); force = .9; }
    else if (t.r > .5) { signe = vec3(.86, .93, 1.); force = .95; }
    else { signe = teinte(t.r + mix(.42, .30, m.g), m.r); force = smoothstep(.06, .2, t.r); }
    if (plein < .24) { signe = teinte(max(t.r + .3, .16 + t.a * .5), m.r); force = max(force, smoothstep(0., .25, t.a)); }
    sortie = vec4(mix(couleur, signe, encre(n, local, 1) * force), 1.);
    return;
  }

  // Les autres rendus partagent la même règle : peu de tons, et une couleur qui varie doucement d'une case à l'autre.
  float part = smoothstep(.30, .58, m.r), vu = max(smoothstep(.05, .22, t.r), smoothstep(0., .3, t.a) * .75);
  float dense = mix(t.r, m.a, .65);         // la matière sans ses accidents, pour la couleur
  vec4 lie = texture(formes, q / grille);  // les mêmes valeurs, en dégradé continu d'une case à l'autre
  float suite = smoothstep(.22, .62, lie.r);
  vec3 vif = mix(BLEU, ACCENT, part), nuit = mix(NUIT, ACCENT_NUIT, suite);
  vec3 fond = mix(BLANC, vec3(.80, .86, 1.), min(1., texture(champ, q / grille).b * halo) * .55);
  fond = min(fond, mix(BLANC, vec3(.84, .98, .92), lie.b * halo));
  vec3 couleur = fond;
  vec3 plume = mix(mix(vif, BLANC, .45), mix(vif, ENCRE, .25), vu); // couleur d'un signe posé sur le blanc

  if (mode == 1) {                          // carrés nets : trois tons francs, un jour régulier entre les carrés
    bool bord = f.x < trait || f.y < trait;
    if (chaud || t.r > .36) {
      bool sombre = !chaud && dense > .52;
      vec3 carre = chaud ? BLEU : sombre ? ENCRE : vif;
      couleur = bord ? fond : mix(carre, sombre ? mix(vec3(.56, .66, 1.), ACCENT_CLAIR, part) : BLANC, encre(n, local, 0));
    } else couleur = mix(fond, vif, encre(n, local, 1) * vu * mix(.45, 1., smoothstep(.05, .3, max(t.r, t.a * .5))));
  }
  else if (mode == 2) {                     // code source : le corps est un bloc d'éditeur sombre, le reste du code posé sur le blanc
    if (chaud) couleur = mix(BLEU, BLANC, encre(n, local, 1));
    else if (masse(c) > .30) {
      vec3 bloc = mix(nuit, ENCRE, smoothstep(.36, .66, lie.a));
      vec3 mot = sorte == 1 ? mix(vec3(.46, .61, 1.), ACCENT_CLAIR, part) : sorte == 2 ? mix(vec3(.62, .86, 1.), vec3(.74, 1., .62), part) : sorte == 3 ? mix(vec3(.45, .50, .78), vec3(.36, .62, .60), part) : vec3(.90, .93, 1.);
      couleur = mix(bloc, mot, encre(n, local, 1));
    } else couleur = mix(fond, plume, encre(n, local, 1) * vu);
  }
  else if (mode == 3) {                     // code sélectionné : le surlignage de l'éditeur, en bandes aux bouts arrondis
    const float S = .30; bool ici = masse(c) > S;
    if (chaud) couleur = mix(BLEU, BLANC, encre(n, local, 1));
    else if (ici) {
      vec2 bord = min(f, maille - f), r = vec2(maille.y * .28); ivec2 cote = ivec2(f.x < maille.x * .5 ? -1 : 1, f.y < maille.y * .5 ? -1 : 1);
      float couvre = 1.;
      if (masse(c + ivec2(cote.x, 0)) <= S && masse(c + ivec2(0, cote.y)) <= S) { vec2 d = max(r - bord, 0.); couvre = clamp(r.x - length(d) + .5, 0., 1.); }
      float fort = smoothstep(.30, .75, lie.a);
      vec3 bande = mix(mix(vec3(.82, .88, 1.), vec3(.60, .72, 1.), fort), mix(vec3(.80, .97, .89), vec3(.50, .90, .72), fort), suite);
      vec3 mot = sorte == 1 ? mix(BLEU * .85, ACCENT * .75, part) : sorte == 3 ? mix(ENCRE, bande, .45) : ENCRE;
      couleur = mix(mix(fond, bande, couvre), mot, encre(n, local, 1));
    } else couleur = mix(fond, plume, encre(n, local, 0) * vu);
  }
  else if (mode == 4) {                     // ASCII : aucun carré, la matière se lit à la densité des signes
    vec3 mot = mix(mix(vif, BLANC, .35), mix(vif, ENCRE, smoothstep(.35, .75, dense) * mix(1., .75, part)), smoothstep(.05, .45, max(t.r, t.a * .4)));
    couleur = mix(fond, chaud ? BLEU : mot, encre(n, local, t.r > .45 ? 1 : 0) * vu);
  }
  else if (mode == 5) {                     // pixels puis code : plein, le pixel est nu ; en se dissolvant il rétrécit, puis devient un chiffre
    float plein = chaud ? 1. : smoothstep(.22, .52, t.r); vec2 bord = min(f, maille - f);
    if (plein > .12) {
      float marge = mix(maille.x * .34, trait * .5, plein);
      vec3 carre = chaud ? BLEU : mix(vif, ENCRE, smoothstep(.40, .66, dense));
      if (min(bord.x, bord.y) >= marge) couleur = carre;
    } else couleur = mix(fond, vif, encre(n, local, 0) * vu);
  }
  else {                                    // blocs de terminal : plein, trois quarts, moitié, quart, puis le code
    float m1 = masse(c); ivec2 g = ivec2(f / (maille.x * .25)), g2 = g & 1; // un grain = un quart de la largeur d'une case
    int ton = chaud || mix(m1, t.r, .5) > .55 ? 4 : m1 > .38 ? 3 : m1 > .27 ? 2 : m1 > .19 && t.r > .12 ? 1 : 0;
    bool point = ton == 4 || (ton == 3 && !(g2.x == 1 && g2.y == 1)) || (ton == 2 && g2.x == g2.y) || (ton == 1 && g2.x == 0 && g2.y == 0);
    if (ton > 0) { if (point) couleur = chaud ? BLEU : mix(vif, ENCRE, smoothstep(.40, .66, dense)); }
    else couleur = mix(fond, plume, encre(n, local, 1) * vu);
  }
  sortie = vec4(couleur, 1.);
}`;

export class Rendu {
  constructor(canvas) {
    const gl = this.gl = canvas.getContext('webgl2', { antialias: false, alpha: false });
    if (!gl) throw new Error('WebGL2 indisponible');
    this.canvas = canvas;
    const prog = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(prog, s);
    }
    gl.linkProgram(prog); gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    this.u = {};
    for (const n of ['champ', 'palette', 'signes', 'formes', 'page', 'grille', 'maille', 'hauteur', 'halo', 'trait', 'temps', 'mode', 'ecriture', 'densite']) this.u[n] = gl.getUniformLocation(prog, n);
    this.texture(0, gl.LINEAR); this.texture(1, gl.NEAREST);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 3, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([...degrade(COULEURS), ...degrade(ETINCELLE), ...degrade(VERT)]));
    this.texture(2, gl.NEAREST); this.texture(3, gl.LINEAR); this.texture(4, gl.NEAREST);
    ['champ', 'palette', 'signes', 'formes', 'page'].forEach((n, k) => gl.uniform1i(this.u[n], k));
    gl.uniform1iv(this.u.densite, DENSITE);
  }
  texture(unite, filtre) {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0 + unite); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filtre], [gl.TEXTURE_MAG_FILTER, filtre], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  }
  // La planche des signes, dessinée à la taille exacte d'une case pour rester nette : une ligne fine, une ligne grasse.
  graver({ corps, fin, gras }) {
    const gl = this.gl, [l, h] = this.maille, c = document.createElement('canvas');
    c.width = l * N; c.height = h * 2;
    const x = c.getContext('2d');
    x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height);
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    [fin, gras].forEach((graisse, ligne) => {
      x.font = `${graisse} ${Math.round(h * corps)}px ui-monospace, "SF Mono", Menlo, Consolas, monospace`;
      const m = x.measureText('0'), base = Math.round((h + m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
      for (let k = 1; k < N; k++) {
        x.save(); x.beginPath(); x.rect(k * l, ligne * h, l, h); x.clip();
        x.fillText(String.fromCharCode(32 + k), (k + 0.5) * l + (l % 2 ? 0 : 0.5) * (l === h), ligne * h + base); x.restore();
      }
    });
    gl.activeTexture(gl.TEXTURE2);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
  }
  // Cale le canvas sur l'écran. Renvoie la taille de la scène, en carrés.
  ajuster({ carre }) {
    const dpr = this.dpr = Math.min(devicePixelRatio || 1, 2), b = this.canvas.getBoundingClientRect();
    this.canvas.width = Math.max(1, Math.round(b.width * dpr)); this.canvas.height = Math.max(1, Math.round(b.height * dpr));
    this.px = Math.max(2, Math.round(carre * dpr));
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    return { W: Math.ceil(this.canvas.width / this.px), H: Math.ceil(this.canvas.height / this.px), casePx: this.px / dpr };
  }
  // Découpe l'écran en cases de dessin, selon le rendu. cx, cy : taille d'une case, en carrés de la scène.
  decouper(r) {
    const gl = this.gl, choix = rendu(r), l = Math.max(2, Math.round(this.px * choix.lx)), h = Math.max(2, Math.round(this.px * choix.ly));
    this.maille = [l, h]; const W = this.W = Math.ceil(this.canvas.width / l), H = this.H = Math.ceil(this.canvas.height / h);
    this.octets = new Uint8Array(W * H * 4); this.octets2 = new Uint8Array(W * H * 4);
    gl.uniform2f(this.u.grille, W, H); gl.uniform2f(this.u.maille, l, h);
    gl.uniform1f(this.u.hauteur, this.canvas.height); gl.uniform1f(this.u.trait, Math.max(1, Math.round(this.px / 14)));
    for (const t of [gl.TEXTURE0, gl.TEXTURE3]) {
      gl.activeTexture(t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    }
    gl.activeTexture(gl.TEXTURE4); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, ecrirePage(W, H));
    this.graver(choix);
    return { W, H, cx: l / this.px, cy: h / this.px };
  }
  dessiner({ matiere, etincelle, flou, trace, part, corps, lueur, doux }, r, temps) {
    const gl = this.gl, o = this.octets, f = this.octets2;
    for (let k = 0, i = 0; k < matiere.length; k++, i += 4) {
      o[i] = matiere[k] * 255; o[i + 1] = etincelle[k] * 255; o[i + 2] = Math.min(1, flou[k]) * 255; o[i + 3] = trace[k] * 255;
      f[i] = part[k] * 255; f[i + 1] = corps[k] * 255; f[i + 2] = Math.min(1, lueur[k]) * 255; f[i + 3] = doux[k] * 255;
    }
    gl.activeTexture(gl.TEXTURE0);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.W, this.H, gl.RGBA, gl.UNSIGNED_BYTE, o);
    gl.activeTexture(gl.TEXTURE3);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.W, this.H, gl.RGBA, gl.UNSIGNED_BYTE, f);
    gl.uniform1f(this.u.halo, r.halo); gl.uniform1f(this.u.temps, temps % 3600);
    gl.uniform1i(this.u.mode, rendu(r).n); gl.uniform3i(this.u.ecriture, ...(ECRITURES[r.signes] || ECRITURES.chiffres));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}

function degrade(etapes) {
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), sortie = [];
  for (let k = 0; k < 256; k++) {
    const v = k / 255; let i = 0;
    while (i < etapes.length - 2 && v > etapes[i + 1][0]) i++;
    const [a, ca] = etapes[i], [b, cb] = etapes[i + 1], t = Math.min(1, Math.max(0, (v - a) / (b - a))), A = rgb(ca), B = rgb(cb);
    sortie.push(...A.map((x, n) => Math.round(x + (B[n] - x) * t)), 255);
  }
  return sortie;
}
