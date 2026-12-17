// Le rendu : une texture d'un point par case, dessinée en carrés par la carte graphique.
// R = matière (0 à 1), G = étincelle, B = halo flou.
import { COULEURS, ETINCELLE } from './reglages.js';

const VS = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;
const FS = `#version 300 es
precision highp float;
uniform sampler2D champ, palette; uniform vec2 grille; uniform float carre, hauteur, halo, trait;
out vec4 sortie;
void main(){
  vec2 q = vec2(gl_FragCoord.x, hauteur - gl_FragCoord.y) / carre;
  ivec2 c = ivec2(q);
  vec4 t = texelFetch(champ, c, 0);
  float flou = texture(champ, q / grille).b;
  vec3 fond = vec3(1.) - flou * halo * vec3(.30, .33, .32);
  vec3 teinte = texture(palette, vec2((t.r * 255. + .5) / 256., .25)).rgb;
  vec3 chaud = texture(palette, vec2((t.g * 255. + .5) / 256., .75)).rgb;
  vec3 couleur = mix(min(fond, teinte), chaud, step(.12, t.g));
  vec2 bord = fract(q) * carre;
  float ligne = 1. - step(trait, min(bord.x, bord.y));
  couleur = mix(couleur, mix(couleur, vec3(1.), .62), ligne * step(.05, max(t.r, t.g)));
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
    this.u = n => gl.getUniformLocation(prog, n);
    this.champ = this.texture(0, gl.LINEAR); this.palette = this.texture(1, gl.NEAREST);
    gl.uniform1i(this.u('champ'), 0); gl.uniform1i(this.u('palette'), 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 2, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([...degrade(COULEURS), ...degrade(ETINCELLE)]));
    this.uHalo = this.u('halo');
  }
  texture(unite, filtre) {
    const gl = this.gl, t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unite); gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filtre], [gl.TEXTURE_MAG_FILTER, filtre], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  }
  // Renvoie la taille de la grille en cases pour ce canvas.
  ajuster(carre) {
    const gl = this.gl, dpr = Math.min(devicePixelRatio || 1, 2), b = this.canvas.getBoundingClientRect();
    this.canvas.width = Math.max(1, Math.round(b.width * dpr)); this.canvas.height = Math.max(1, Math.round(b.height * dpr));
    this.px = Math.max(2, Math.round(carre * dpr));
    this.W = Math.ceil(this.canvas.width / this.px); this.H = Math.ceil(this.canvas.height / this.px);
    this.octets = new Uint8Array(this.W * this.H * 4);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.uniform2f(this.u('grille'), this.W, this.H); gl.uniform1f(this.u('carre'), this.px);
    gl.uniform1f(this.u('hauteur'), this.canvas.height); gl.uniform1f(this.u('trait'), Math.max(1, Math.round(this.px / 14)));
    gl.activeTexture(gl.TEXTURE0);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, this.W, this.H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    return { W: this.W, H: this.H, casePx: this.px / dpr };
  }
  dessiner(matiere, etincelle, flou, halo) {
    const gl = this.gl, o = this.octets;
    for (let k = 0, i = 0; k < matiere.length; k++, i += 4) {
      o[i] = matiere[k] * 255; o[i + 1] = etincelle[k] * 255; o[i + 2] = Math.min(1, flou[k]) * 255; o[i + 3] = 255;
    }
    gl.activeTexture(gl.TEXTURE0);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.W, this.H, gl.RGBA, gl.UNSIGNED_BYTE, o);
    gl.uniform1f(this.uHalo, halo);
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
