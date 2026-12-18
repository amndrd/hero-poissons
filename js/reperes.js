// Les cadres et les mesures de la méduse : quelques poissons sont suivis par un cadre calé sur la grille,
// avec un nombre, et reliés par un trait fin.
export class Reperes {
  constructor(canvas, couleurs) { this.canvas = canvas; this.couleurs = couleurs; this.x = canvas.getContext('2d'); this.suivis = []; }
  ajuster(casePx) {
    this.casePx = casePx; this.dpr = Math.min(devicePixelRatio || 1, 2);
    const b = this.canvas.getBoundingClientRect();
    this.canvas.width = Math.round(b.width * this.dpr); this.canvas.height = Math.round(b.height * this.dpr);
    this.suivis = [];
  }
  effacer() { this.x.setTransform(1, 0, 0, 1, 0, 0); this.x.clearRect(0, 0, this.canvas.width, this.canvas.height); }
  dessiner(poissons, points, r, dt) {
    const { x, casePx: c, couleurs } = this;
    this.effacer(); x.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.suivis = this.suivis.filter(s => (s.reste -= dt) > 0 && poissons.includes(s.p));
    while (this.suivis.length < Math.min(3, poissons.length)) {
      const libres = poissons.filter(p => !this.suivis.some(s => s.p === p));
      this.suivis.push({ p: libres[Math.random() * libres.length | 0], reste: 0.8 + Math.random() * 1.8 });
    }
    x.lineWidth = 1; x.font = '600 10px ui-monospace, "SF Mono", Menlo, monospace'; x.textBaseline = 'bottom';
    const centres = [];
    const cadre = (x0, y0, x1, y1, valeur) => {
      x.strokeStyle = couleurs.trait; x.strokeRect(x0, y0, x1 - x0, y1 - y0);
      const texte = valeur.toFixed(2);
      x.fillStyle = couleurs.etiquette; x.fillRect(x0 - 0.5, y0 - 15, x.measureText(texte).width + 6, 14);
      x.fillStyle = couleurs.texte; x.fillText(texte, x0 + 2, y0 - 3);
      centres.push([(x0 + x1) / 2, (y0 + y1) / 2, x0, y0, x1, y1]);
    };
    for (const [a, b, l, h] of points) {
      const i = Math.floor(a), j = Math.floor(b);
      cadre((i - l) * c + 0.5, (j - h) * c + 0.5, (i + l + 1) * c + 0.5, (j + h + 1) * c + 0.5, (a + b) / 10 % 10);
    }
    for (const { p } of this.suivis) {
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      p.corps(r, (a, b) => { x0 = Math.min(x0, a); x1 = Math.max(x1, a); y0 = Math.min(y0, b); y1 = Math.max(y1, b); });
      x0 = (Math.floor(x0) - 1) * c + 0.5; y0 = (Math.floor(y0) - 1) * c + 0.5; x1 = (Math.floor(x1) + 2) * c + 0.5; y1 = (Math.floor(y1) + 2) * c + 0.5;
      cadre(x0, y0, x1, y1, (p.x + p.y) / 10 % 10);
    }
    // Les traits partent du bord des cadres, pas du centre, pour ne pas barrer les poissons.
    x.strokeStyle = couleurs.lien; x.beginPath();
    for (let k = 1; k < centres.length; k++) {
      const A = centres[k - 1], B = centres[k];
      x.moveTo(...sortir(A, B)); x.lineTo(...sortir(B, A));
    }
    x.stroke();
  }
}
function sortir([cx, cy, x0, y0, x1, y1], [bx, by]) {
  const dx = bx - cx, dy = by - cy, t = Math.min(1, (x1 - x0) / 2 / Math.abs(dx || 1e-6), (y1 - y0) / 2 / Math.abs(dy || 1e-6));
  return [cx + dx * t, cy + dy * t];
}
