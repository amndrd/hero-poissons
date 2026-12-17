// Le rendu : une texture d'un point par case, dessinée en carrés et en chiffres par la carte graphique.
// R = matière (0 à 1), G = étincelle, B = halo flou, A = trace laissée par le passage.
import { COULEURS, ETINCELLE } from './reglages.js';

const SIGNES = '0123456789{}<>/;=()[]+*#&$';
const PLAGES = { chiffres: [0, 10], binaire: [0, 2], code: [0, SIGNES.length] };
const STYLES = { sans: 0, carres: 1, sillage: 2, seuls: 3 };

const VS = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;
const FS = `#version 300 es
precision highp float; precision highp int;
uniform sampler2D champ, palette, signes;
uniform vec2 grille; uniform float carre, hauteur, halo, trait, temps;
uniform int style; uniform ivec2 plage;
out vec4 sortie;

uint brouiller(uint x){ x = x * 747796405u + 2891336453u; x = ((x >> ((x >> 28u) + 4u)) ^ x) * 277803737u; return (x >> 22u) ^ x; }
vec3 nuance(float v, float rang){ return texture(palette, vec2((clamp(v, 0., 1.) * 255. + .5) / 256., rang)).rgb; }

void main(){
  vec2 pos = vec2(gl_FragCoord.x, hauteur - gl_FragCoord.y), q = pos / carre;
  ivec2 c = ivec2(q);
  vec4 t = texelFetch(champ, c, 0);
  vec3 fond = vec3(1.) - texture(champ, q / grille).b * halo * vec3(.30, .33, .32);
  bool chaud = t.g > .12;
  float plein = chaud ? 1. : t.r;
  vec3 couleur = fond;

  // Le carré.
  if (style != 3) {
    couleur = chaud ? nuance(t.g, .75) : min(fond, nuance(t.r, .25));
    vec2 bord = fract(q) * carre;
    float ligne = 1. - step(trait, min(bord.x, bord.y));
    couleur = mix(couleur, mix(couleur, vec3(1.), .62), ligne * step(.05, plein));
  }

  // Le signe. Chaque case a le sien, caché sous la page ; il change de temps en temps.
  if (style != 0) {
    uint graine = brouiller(uint(c.x) + brouiller(uint(c.y)));
    float rythme = temps * .55 + float(graine & 1023u) / 1023.;
    int n = plage.x + int(brouiller(graine + uint(rythme)) % uint(plage.y));
    ivec2 local = ivec2(pos) - c * int(carre);
    float encre = texelFetch(signes, ivec2(n * int(carre) + local.x, local.y), 0).r;
    vec3 signe; float force;
    if (style == 3) {                       // chiffres seuls, plus foncés car plus fins
      signe = chaud ? nuance(t.g * .75, .75) : nuance(.24 + t.r * .8, .25); force = smoothstep(.04, .2, plein);
    } else if (chaud) { signe = vec3(0.); force = .9; }
    else if (t.r > .5) { signe = vec3(.86, .93, 1.); force = .95; }   // clair sur carré foncé
    else { signe = nuance(t.r + .42, .25); force = smoothstep(.06, .2, t.r); }
    if (style == 2 && plein < .24) {        // le chiffre qui reste après le passage, sans carré
      signe = nuance(max(t.r + .3, .16 + t.a * .5), .25); force = max(force, smoothstep(0., .25, t.a));
    }
    couleur = mix(couleur, signe, encre * force);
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
    for (const n of ['champ', 'palette', 'signes', 'grille', 'carre', 'hauteur', 'halo', 'trait', 'temps', 'style', 'plage']) this.u[n] = gl.getUniformLocation(prog, n);
    this.texture(0, gl.LINEAR); this.texture(1, gl.NEAREST);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 2, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([...degrade(COULEURS), ...degrade(ETINCELLE)]));
    this.texture(2, gl.NEAREST);
    gl.uniform1i(this.u.champ, 0); gl.uniform1i(this.u.palette, 1); gl.uniform1i(this.u.signes, 2);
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
    this.octets = new Uint8Array(this.W * this.H * 4);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.uniform2f(this.u.grille, this.W, this.H); gl.uniform1f(this.u.carre, this.px);
    gl.uniform1f(this.u.hauteur, this.canvas.height); gl.uniform1f(this.u.trait, Math.max(1, Math.round(this.px / 14)));
    gl.activeTexture(gl.TEXTURE0);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, this.W, this.H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    this.graver();
    return { W: this.W, H: this.H, casePx: this.px / dpr };
  }
  dessiner({ matiere, etincelle, flou, trace }, r, temps) {
    const gl = this.gl, o = this.octets;
    for (let k = 0, i = 0; k < matiere.length; k++, i += 4) {
      o[i] = matiere[k] * 255; o[i + 1] = etincelle[k] * 255; o[i + 2] = Math.min(1, flou[k]) * 255; o[i + 3] = trace[k] * 255;
    }
    gl.activeTexture(gl.TEXTURE0);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.W, this.H, gl.RGBA, gl.UNSIGNED_BYTE, o);
    gl.uniform1f(this.u.halo, r.halo); gl.uniform1f(this.u.temps, temps % 3600);
    gl.uniform1i(this.u.style, STYLES[r.style] ?? 2); gl.uniform2i(this.u.plage, ...(PLAGES[r.signes] || PLAGES.chiffres));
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
