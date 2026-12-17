# Hero : les poissons

Arrière-plan animé pour la hero section d'un studio qui crée des sites, des applications et des logiciels. Sur un fond blanc, des poissons faits de carrés nagent dans un courant. Quelques-uns forment trois méduses, puis un papillon, avant que tout revienne au blanc, en boucle. L'idée : on peut tout créer, on s'occupe de le coder.

![La hero : le titre et les trois méduses](docs/hero.jpg)

Le code est en HTML, CSS et JavaScript, avec WebGL2 pour l'eau et les carrés. Il n'utilise aucune dépendance.

## Lancer le prototype

```sh
node serveur.mjs
```

Puis ouvrir http://localhost:4321. La page se recharge toute seule quand un fichier change.

- **`index.html`** : l'arrière-plan seul. Le bouton « Réglages » ouvre le panneau : nombre de poissons, vitesse, taille des carrés, traînée, halo, signes, scène, durées. En haut du panneau, on choisit « Version 1 » ou « Version 2 ». La touche H cache ou montre le bouton.
- **`titres.html`** : l'arrière-plan avec le titre. Les touches 1 à 5 changent de titre, C de couleurs, F de police, et H montre les outils.

## Le titre

Seul le titre est affiché, en anglais, écrit comme une ligne de code. Il est animé comme les poissons :
- le curseur est une tête sombre ;
- chaque lettre passe par une étincelle ;
- des carrés pâles restent derrière ;
- un halo l'entoure ;
- un poisson le traverse de temps en temps.

Ses couleurs viennent de thèmes d'éditeur de code clairs, sans le bleu des poissons : GitHub, Rosé, Vitesse, Gruvbox et Latte.

![Les titres 2 et 4 dans les cinq palettes](docs/palettes.jpg)

## Les fichiers

| Fichier | Rôle |
| --- | --- |
| `js/main.js` | La boucle : l'eau, les poissons, la scène et le rendu. |
| `js/fluide.js` | Le courant d'eau simulé, sur le processeur graphique. |
| `js/poissons.js` | Les poissons : un trajet et une traînée de carrés. |
| `js/rendu.js` | Le dessin des carrés et des chiffres sur la grille, avec le halo. |
| `js/scene.js` | L'enchaînement : poissons, trois méduses, papillon, puis le blanc. |
| `js/matiere.js` | La matière qui passe des poissons à une forme. |
| `js/forme.js`, `js/mue.js` | Ce que les formes ont en commun, et le passage d'une forme à l'autre. |
| `js/meduse.js`, `js/papillon.js` | Les formes. Elles ne dessinent rien : elles disent où va chaque grain. |
| `js/naissances.js` | Les façons dont une forme apparaît depuis le blanc. |
| `js/reperes.js` | Les cadres et les mesures qui suivent quelques poissons. |
| `js/reglages.js` | Les réglages, le panneau, et les versions enregistrées. |
| `js/titres.js`, `titres.css` | Le titre, ses effets et ses palettes. |
| `serveur.mjs` | Le petit serveur local. |

![Le papillon, suggéré par les poissons](docs/papillon.jpg)

## L'historique

Chaque commit correspond à une demande du 17 décembre 2026, à l'heure où la version a été copiée. Deux essais ont été écartés ensuite : d'autres rendus des carrés, et une suite de plusieurs designs.

Trois limites :
- `index.html`, `style.css` et `serveur.mjs` n'ont pas été copiés à chaque étape. Ils sont donc dans leur version de la fin de journée dès le premier commit.
- Seul l'essai de rendus a gardé sa propre page.
- Le travail sur le titre tient en un seul commit.

Les vidéos et les images de référence ne sont pas dans ce dépôt.
