// Les rendus proposés. La scène est la même : seule change la façon de dessiner une case.
// n : numéro dans le shader. lx, ly : taille d'une case de dessin, en part du carré choisi. signes : ce qu'on écrit par défaut.
// corps : hauteur des lettres, en part de la case. fin, gras : les deux graisses utilisées.
export const RENDUS = {
  actuel:    { n: 0, nom: 'Actuel', lx: 1, ly: 1, signes: 'chiffres', corps: 0.8, fin: 700, gras: 700 },
  net:       { n: 1, nom: 'Carrés nets', lx: 1, ly: 1, signes: 'chiffres', corps: 0.74, fin: 500, gras: 600 },
  code:      { n: 2, nom: 'Code source', lx: 4 / 7, ly: 1, signes: 'code', corps: 0.88, fin: 500, gras: 600 },
  selection: { n: 3, nom: 'Code sélectionné', lx: 4 / 7, ly: 1, signes: 'code', corps: 0.88, fin: 500, gras: 600 },
  ascii:     { n: 4, nom: 'ASCII', lx: 0.5, ly: 6 / 7, signes: 'densite', corps: 0.98, fin: 500, gras: 700 },
  pixels:    { n: 5, nom: 'Pixels puis code', lx: 5 / 7, ly: 5 / 7, signes: 'chiffres', corps: 0.95, fin: 600, gras: 700 },
  terminal:  { n: 6, nom: 'Blocs de terminal', lx: 4 / 7, ly: 1, signes: 'code', corps: 0.88, fin: 500, gras: 600 },
};
export const rendu = r => RENDUS[r.rendu] || RENDUS.actuel;
