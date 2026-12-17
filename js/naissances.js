// Les façons de naître. La forme est déjà là, sous le blanc, et elle bat ; on dit seulement quand et comment on la voit.
// duree : en secondes. part : durée du trajet d'un grain, en part de la naissance.
// grain(rang, hasard, R) : son retard (0 à 1) et d'où il vient, par rapport à sa place.
// poissons : les grains partent du corps des poissons qui fusionnent. cases : la page s'allume case par case au lieu de suivre les grains. eclat : couleur vive à l'arrivée.
const cloche = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5; // hasard resserré autour de 0, entre -1 et 1

// La fin. La forme se ramasse en boule, les filaments d'abord, et prend la couleur des poissons. La boule se pince en deux moitiés
// côte à côte ; chacune s'allonge en poisson, et les deux partent en sens opposés.
// boule : moment où tout est dans la boule. scission : début et fin de la séparation. depart : moment où ils se mettent à nager (en part de la durée).
// lancee : secondes pour retrouver leur vitesse. ecart : distance de chaque poisson au centre, au début et à la fin de la séparation, en cases.
export const FONTE = { duree: 1.75, part: 0.55, boule: 0.6, scission: [0.5, 0.95], depart: 0.8, lancee: 0.9, ecart: [0.75, 2.1], fonte: true,
  grain: (rang, h) => [(1 - rang) * 0.7 + h * 0.3, 0, 0] };

export const NAISSANCES = {
  // Deux poissons se rencontrent nez à nez, se fondent l'un dans l'autre, et la méduse s'ouvre.
  fusion: { nom: 'Deux poissons fusionnent', duree: 2.3, part: 0.5, taille: 0.4, eclat: 0.35, poissons: true,
    grain: (rang, h) => [rang * 0.75 + h * 0.25, 0, 0] },
  // Un nuage de chiffres très pâles, au fond du blanc, se resserre et devient net en remontant.
  surface: { nom: 'Elle remonte du blanc', duree: 3, part: 0.72, taille: 0.6, eclat: 0.25,
    grain: (rang, h, R) => [h * 0.6 + rang * 0.4, cloche() * R * 2.6, cloche() * R * 2.2 + R * 1.5] },
  // Les chiffres cachés sous la page s'allument un par un, de plus en plus serrés.
  chiffres: { nom: "Les chiffres s'allument", duree: 3.2, part: 0.3, cases: true, eclat: 0.9,
    grain: () => [0, 0, 0] },
  // Une vague de couleur descend du sommet aux filaments et laisse la méduse derrière elle.
  vague: { nom: 'Une vague la dessine', duree: 2.8, part: 0.16, eclat: 1,
    grain: (rang, h, R) => [rang * 0.92 + h * 0.08, cloche() * R * 0.15, -R * 0.35] },
};
