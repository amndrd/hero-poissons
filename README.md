# Hero : les poissons

Arrière-plan animé pour la hero section d'un studio qui crée des sites, des applications et des logiciels. Sur un fond blanc, des poissons faits de carrés nagent dans un courant. Quelques-uns forment trois méduses, puis un papillon, avant que tout revienne au blanc, en boucle. L'idée : on peut tout créer, on s'occupe de le coder.

![La hero : le titre et les trois méduses](docs/hero.jpg)

Le code est en HTML, CSS et JavaScript, avec WebGL2 pour l'eau et les carrés. Il n'utilise aucune dépendance.

## Lancer le prototype

```sh
node serveur.mjs
```

Puis ouvrir http://localhost:4321. La page se recharge toute seule quand un fichier change.

- **`index.html`** : l'arrière-plan seul. Le bouton « Réglages » ouvre le panneau : nombre de poissons, vitesse, taille des carrés, traînée, halo, signes, scène, durées. En haut du panneau, on choisit « Version 1 » ou « Version 2 ». La case « Un seul élément à la fois » fait sortir tous les poissons pendant les méduses et le papillon. « Entre deux designs » choisit si la matière se transforme d'une forme à l'autre ou si chaque design sort du blanc et y retourne. La « Version 3 » réunit ces choix ; l'adresse `?version=3` l'ouvre directement. La touche H cache ou montre le bouton.
- **`sombre.html`** : le même arrière-plan sur une page noire (`#0a0a0a`). La matière s'allume au lieu de foncer : les poissons en bleu, les méduses en vert, le papillon en orange, chacun avec un halo de sa couleur.
- **`titre-pixels.html`** : le titre fait des carrés de la grille, noirs sur le blanc. Avec `?sombre` dans l'adresse, la page est noire et le titre blanc ; `?version=4` donne le fond choisi avec ce titre (Version 4 : les méduses seules, plus à droite). Dès qu'on touche un réglage, la version disparaît de l'adresse, et la page rechargée garde le réglage. Le bouton « Titre » ouvre son panneau : phrase, apparition (sept façons), dessin des carrés, ce qu'il fait ensuite, position, police, taille, lignes, hauteur, graisse, opacité, halo, durée, étincelle, ombre portée, fond effacé autour des lettres. Les poissons contournent le titre au lieu de passer derrière ; une case du panneau le désactive. La touche R rejoue l'apparition. Les polices viennent de Google Fonts.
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
| `js/scene.js` | L'enchaînement : poissons, trois méduses, papillon, puis le blanc. Avec « chacun sort du blanc », le réglage « Enchaînement des designs » fait arriver le suivant pendant que le précédent s'en va (0 : il attend que la page soit vide). |
| `js/matiere.js` | La matière qui passe des poissons à une forme. |
| `js/forme.js`, `js/mue.js` | Ce que les formes ont en commun, et le passage d'une forme à l'autre. |
| `js/meduse.js`, `js/papillon.js` | Les formes. Elles ne dessinent rien : elles disent où va chaque grain. |
| `js/naissances.js` | Les façons dont une forme apparaît depuis le blanc. |
| `js/reperes.js` | Les cadres et les mesures qui suivent quelques poissons. |
| `js/reglages.js` | Les réglages, le panneau, les versions enregistrées, et les deux thèmes (clair et sombre). |
| `js/lettres.js` | Le titre en pixels : ses lettres en carrés, ses apparitions, son panneau. |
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
