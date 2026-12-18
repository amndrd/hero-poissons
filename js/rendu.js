// Le rendu : une texture d'un point par case, dessinée en carrés et en chiffres par la carte graphique.
// Première texture : R = matière (0 à 1), G = étincelle, B = halo flou, A = trace laissée par le passage.
// Seconde texture : R = part de la couleur de la forme, G = appartient à la forme, B = lueur colorée, A = quelle couleur (rang dans ACCENTS).
// Le thème (clair ou sombre, voir reglages.js) donne les dégradés, la couleur de la page, le halo et le signe sur carré plein.
// Troisième texture : R = le halo du titre en pixels (lettres.js), gris quelle que soit la forme à l'écran ;
// G = la lueur du design qui s'efface pendant que le suivant naît, à sa propre couleur (teinteLueur2).
// Une case du titre a 128 dans son accent, plus 64 (chiffre seul) ou 32 (chiffre sur le carré), plus 16 (sans ligne), plus le rang de l'encre.
import { ACCENTS } from './reglages.js';

const SIGNES = '0123456789{}<>/;=()[]+*#&$';
const PLAGES = { chiffres: [0, 10], binaire: [0, 2], code: [0, SIGNES.length] };
const STYLES = { sans: 0, carres: 1, sillage: 2, seuls: 3 };

const VS = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;
const RANGEES = 3 + ACCENTS.length; // matière, étincelle, une par forme, puis l'encre du titre
const FS = `#version 300 es
precision highp float; precision highp int;
uniform sampler2D champ, palette, signes, formes, texte; uniform vec3 teinteLueur, teinteLueur2, papier, ombre, signeContraste, haloTexte;
uniform bool sombre;
uniform vec2 grille; uniform float carre, hauteur, halo, trait, temps;
uniform int style; uniform ivec2 plage;
out vec4 sortie;

uint brouiller(uint x){ x = x * 747796405u + 2891336453u; x = ((x >> ((x >> 28u) + 4u)) ^ x) * 277803737u; return (x >> 22u) ^ x; }
vec3 rangee(float v, float n){ return texture(palette, vec2((clamp(v, 0., 1.) * 255. + .5) / 256., (n + .5) / ${RANGEES}.)).rgb; }
// La matière la plus forte : la plus foncée sur la page blanche, la plus claire sur la page sombre.
vec3 fort(vec3 a, vec3 b){ return sombre ? max(a, b) : min(a, b); }

float accent;
vec3 teinte(float v, float part){ return mix(rangee(v, 0.), rangee(v, 2. + accent), part); }

void main(){
  vec2 pos = vec2(gl_FragCoord.x, hauteur - gl_FragCoord.y), q = pos / carre;
  ivec2 c = ivec2(q);
  vec4 t = texelFetch(champ, c, 0), m = texelFetch(formes, c, 0);
  float octet = floor(m.a * 255. + .5);
  // Une case du titre choisit elle-même son style : carré seul, chiffre sur le carré ou chiffre seul, avec ou sans ligne.
  bool lettre = octet >= 128.; int st = style; float ligneOk = 1.;
  if (lettre) { int b = int(octet) - 128; accent = float(b & 15); ligneOk = (b & 16) != 0 ? 0. : 1.; st = (b & 64) != 0 ? 3 : (b & 32) != 0 ? 1 : 0; }
  else accent = octet;
  // Le halo : une ombre sur le blanc ; sur le noir, une lueur bleue autour des poissons, à la couleur de la forme autour d'une forme.
  vec4 x4 = texture(texte, q / grille);
  float lf = texture(formes, q / grille).b, lf2 = x4.g;
  vec3 o = sombre ? mix(mix(ombre, teinteLueur * 2., min(1., lf * 3.)), teinteLueur2 * 2., min(1., lf2 * 3.)) : ombre;
  vec3 fond = papier + texture(champ, q / grille).b * halo * o;
  fond = fort(fond, mix(papier, teinteLueur, lf * halo));
  fond = fort(fond, mix(papier, teinteLueur2, lf2 * halo));
  fond += x4.r * haloTexte;
  bool chaud = t.g > .12;
  float plein = chaud ? 1. : t.r;
  vec3 couleur = fond;

  // Le carré.
  if (st != 3) {
    couleur = chaud ? rangee(t.g, 1.) : fort(fond, teinte(t.r, m.r));
    // Là où la forme est transparente, il ne reste que le chiffre.
    if (!chaud) couleur = mix(couleur, fond, m.g * (1. - smoothstep(.30, .46, t.r)));
    vec2 bord = fract(q) * carre;
    float ligne = 1. - step(trait, min(bord.x, bord.y));
    couleur = mix(couleur, mix(couleur, papier, .62), ligne * ligneOk * step(.05, plein) * (chaud ? 1. : 1. - m.g * (1. - smoothstep(.30, .46, t.r))));
  }

  // Le signe. Chaque case a le sien, caché sous la page ; il change de temps en temps.
  if (st != 0) {
    uint graine = brouiller(uint(c.x) + brouiller(uint(c.y)));
    float rythme = temps * (lettre ? .55 + t.a * 14. : .55) + float(graine & 1023u) / 1023.; // dans le titre, la trace dit à quelle vitesse les chiffres changent
    int n = plage.x + int(brouiller(graine + uint(rythme)) % uint(plage.y));
    ivec2 local = ivec2(pos) - c * int(carre);
    float encre = texelFetch(signes, ivec2(n * int(carre) + local.x, local.y), 0).r;
    vec3 signe; float force;
    if (st == 3) {                          // chiffres seuls, plus foncés car plus fins
      signe = chaud ? rangee(t.g * .75, 1.) : teinte(.24 + t.r * .8, m.r); force = smoothstep(.04, .2, plein);
    } else if (chaud) { signe = vec3(0.); force = .9; }
    else if (t.r > .5) { signe = lettre ? papier : signeContraste; force = .95; }   // clair sur carré foncé (foncé sur carré clair en mode sombre)
    else { signe = teinte(t.r + mix(.42, .30, m.g), m.r); force = smoothstep(.06, .2, t.r); }
    if (st == 2 && plein < .24) {        // le chiffre qui reste après le passage, sans carré
      signe = teinte(max(t.r + .3, .16 + t.a * .5), m.r); force = max(force, smoothstep(0., .25, t.a));
    }
    couleur = mix(couleur, signe, encre * force);
  }
  sortie = vec4(couleur, 1.);
}`;

export class Rendu {
  constructor(canvas, theme) {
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
    for (const n of ['champ', 'palette', 'signes', 'formes', 'grille', 'carre', 'hauteur', 'halo', 'trait', 'temps', 'style', 'plage', 'teinteLueur', 'teinteLueur2', 'papier', 'ombre', 'signeContraste', 'sombre', 'texte', 'haloTexte']) this.u[n] = gl.getUniformLocation(prog, n);
    this.texture(0, gl.LINEAR); this.texture(1, gl.NEAREST);
    const rangees = [theme.couleurs, theme.etincelle, ...theme.accents.map(a => a.degrade), theme.encre];
    if (rangees.length !== RANGEES) throw new Error(`le thème doit donner ${RANGEES} dégradés`);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, RANGEES, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(rangees.flatMap(degrade)));
    gl.uniform3f(this.u.papier, ...hex(theme.papier)); gl.uniform3f(this.u.ombre, ...theme.ombre);
    gl.uniform3f(this.u.signeContraste, ...theme.signe); gl.uniform1i(this.u.sombre, theme.sombre ? 1 : 0);
    this.texture(2, gl.NEAREST); this.texture(3, gl.LINEAR);
    this.texture(4, gl.LINEAR);
    gl.uniform1i(this.u.champ, 0); gl.uniform1i(this.u.palette, 1); gl.uniform1i(this.u.signes, 2); gl.uniform1i(this.u.formes, 3); gl.uniform1i(this.u.texte, 4);
  }
  texture(unite, filtre) {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0 + unite); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filtre], [gl.TEXTURE_MAG_FILTER, filtre], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  }
  // La planche des signes, dessinée à la taille exacte d'une case pour rester nette.
  graver() {
    const gl = this.gl, px = this.px, c = document.createElement('canvas');
    c.width = px * SIGNES.length; c.height = px;
    const x = c.getContext('2d');
    x.fillStyle = '#000'; x.fillRect(0, 0, c.width, px);
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    x.font = `700 ${Math.round(px * 0.8)}px ui-monospace, "SF Mono", Menlo, Consolas, monospace`;
    const m = x.measureText('0'), base = Math.round((px + m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
    [...SIGNES].forEach((s, i) => x.fillText(s, (i + 0.5) * px + 0.5, base));
    gl.activeTexture(gl.TEXTURE2);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
  }
  // Renvoie la taille de la grille en cases pour ce canvas.
  ajuster(carre) {
    const gl = this.gl, dpr = Math.min(devicePixelRatio || 1, 2), b = this.canvas.getBoundingClientRect();
    this.canvas.width = Math.max(1, Math.round(b.width * dpr)); this.canvas.height = Math.max(1, Math.round(b.height * dpr));
    this.px = Math.max(2, Math.round(carre * dpr));
    this.W = Math.ceil(this.canvas.width / this.px); this.H = Math.ceil(this.canvas.height / this.px);
    this.octets = new Uint8Array(this.W * this.H * 4); this.octets2 = new Uint8Array(this.W * this.H * 4); this.octets3 = new Uint8Array(this.W * this.H * 4);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.uniform2f(this.u.grille, this.W, this.H); gl.uniform1f(this.u.carre, this.px);
    gl.uniform1f(this.u.hauteur, this.canvas.height); gl.uniform1f(this.u.trait, Math.max(1, Math.round(this.px / 14)));
    for (const t of [gl.TEXTURE0, gl.TEXTURE3, gl.TEXTURE4]) {
      gl.activeTexture(t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, this.W, this.H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    }
    this.graver();
    return { W: this.W, H: this.H, casePx: this.px / dpr };
  }
  dessiner({ matiere, etincelle, flou, trace, part, corps, lueur, accent, texte, haloTexte, lueur2 }, r, temps, teinteLueur, teinteLueur2 = teinteLueur) {
    const gl = this.gl, o = this.octets, f = this.octets2;
    for (let k = 0, i = 0; k < matiere.length; k++, i += 4) {
      o[i] = matiere[k] * 255; o[i + 1] = etincelle[k] * 255; o[i + 2] = Math.min(1, flou[k]) * 255; o[i + 3] = trace[k] * 255;
      f[i] = part[k] * 255; f[i + 1] = corps[k] * 255; f[i + 2] = Math.min(1, lueur[k]) * 255; f[i + 3] = accent[k];
    }
    gl.activeTexture(gl.TEXTURE0);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.W, this.H, gl.RGBA, gl.UNSIGNED_BYTE, o);
    gl.activeTexture(gl.TEXTURE3);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.W, this.H, gl.RGBA, gl.UNSIGNED_BYTE, f);
    if (texte || lueur2 || this.plein4) { // une fois vide, on ne la renvoie plus
      const x = this.octets3;
      for (let k = 0, i = 0; k < matiere.length; k++, i += 4) { x[i] = texte ? Math.min(1, texte[k]) * 255 : 0; x[i + 1] = lueur2 ? Math.min(1, lueur2[k]) * 255 : 0; }
      gl.activeTexture(gl.TEXTURE4); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.W, this.H, gl.RGBA, gl.UNSIGNED_BYTE, x);
      this.plein4 = !!(texte || lueur2);
    }
    gl.uniform3f(this.u.haloTexte, ...(texte && haloTexte ? haloTexte : [0, 0, 0]));
    gl.uniform3f(this.u.teinteLueur, ...teinteLueur); gl.uniform3f(this.u.teinteLueur2, ...teinteLueur2); gl.uniform1f(this.u.halo, r.halo); gl.uniform1f(this.u.temps, temps % 3600);
    gl.uniform1i(this.u.style, STYLES[r.style] ?? 2); gl.uniform2i(this.u.plage, ...(PLAGES[r.signes] || PLAGES.chiffres));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}

const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const hex = h => rgb(h).map(v => v / 255);
function degrade(etapes) {
  const sortie = [];
  for (let k = 0; k < 256; k++) {
    const v = k / 255; let i = 0;
    while (i < etapes.length - 2 && v > etapes[i + 1][0]) i++;
    const [a, ca] = etapes[i], [b, cb] = etapes[i + 1], t = Math.min(1, Math.max(0, (v - a) / (b - a))), A = rgb(ca), B = rgb(cb);
    sortie.push(...A.map((x, n) => Math.round(x + (B[n] - x) * t)), 255);
  }
  return sortie;
}
