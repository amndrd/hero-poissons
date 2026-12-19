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
- **`fonds.html`** : un fond en pixels sur tout l'écran, et par-dessus le titre en vrai texte blanc, net. Les carrés ont la taille de la Version 4 (8 px).
  - Le bouton « Fond » choisit le fond : trois fonds noirs qui scintillent (des étoiles, du plancton, des reflets de lune), un mur de pixels sombres, les abysses, une aurore boréale, une prairie au crépuscule, deux tableaux (Bierstadt et Constable). On peut aussi glisser sa propre image sur la page, ou la choisir dans le panneau. Chaque fond garde sa propre lumière. Par défaut : le noir sans pixels (« Aucun »), choisi le 19 décembre.
  - « Dessus » met les méduses (après les poissons), la fleur (après les poissons), une fenêtre qui s'ouvre dans le mur, ou rien. Une case prise par une méduse, un poisson ou la souris ne montre pas le fond : les méduses gardent leur dessin, et le fond s'efface un peu autour d'elles.
  - « Au survol de la souris », la souris laisse des carrés, comme un poisson : elle nage (par défaut), un petit banc de poissons la suit, des vagues de carrés partent d'elle, un sillage en V s'ouvre derrière elle, ou elle sème des étincelles. « Couleur de la souris » : le bleu des poissons, le vert des méduses, l'orange du papillon, blanc, ou une couleur qui change en chemin.
  - Le bouton « Titre » choisit la police (six), le traitement (net, halo, profondeur, lumière, ombre en carrés, lettres découpées), l'apparition (il sort des pixels, fondu, aucune), la taille, la graisse, et combien le fond s'assombrit derrière lui. Une case fait redevenir ses lettres des carrés sous la souris. Par défaut : les réglages choisis le 19 décembre (Geist 450, net, il sort des pixels).
  - Touches : D le fond suivant, S l'effet de souris suivant, C sa couleur suivante, F rouvre la fenêtre, P la police suivante, T le traitement suivant, R rejoue l'apparition, H cache les boutons.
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
| `js/meduse.js`, `js/papillon.js`, `js/fleur.js` | Les formes. Elles ne dessinent rien : elles disent où va chaque grain. La fleur (19 décembre) : une grande fleur grande ouverte, sans tige, trois couronnes de pétales roses translucides (bords lumineux et froissés, nervures, ceux du fond vus à travers ceux de devant) autour d'un cœur doré ; son dessin vient d'un tirage fixe (`GRAINE`, ou `fonds.html?graine=12` pour en essayer un autre) ; sur un grand écran, elle commence après le titre et peut sortir un peu à droite ; on la regarde seule (scène « La fleur seulement », ou « Dessus » dans `fonds.html`). |
| `js/naissances.js` | Les façons dont une forme apparaît depuis le blanc. |
| `js/reperes.js` | Les cadres et les mesures qui suivent quelques poissons. |
| `js/reglages.js` | Les réglages, le panneau, les versions enregistrées, et les deux thèmes (clair et sombre). |
| `js/lettres.js` | Le titre en pixels : ses lettres en carrés, ses apparitions, son panneau. | Sur un téléphone seulement, chaque carré du titre est dessiné en 4 demi-carrés pleins ou vides : la police reste lisible.
| `js/titres.js`, `titres.css` | Le titre, ses effets et ses palettes. |
| `js/decors.js` | Les fonds plein écran de `fonds.html`, en GLSL, et la liste des effets de souris et de leurs couleurs. Le rendu calcule le fond une fois par case, puis à chaque pixel là où il devient net. |
| `js/decor.js` | Le panneau « Fond » : le fond choisi, la fenêtre, l'image glissée sur la page, et les carrés que laisse la souris. |
| `js/titre-texte.js` | Le titre en vrai texte de `fonds.html` : ses polices, ses traitements, son apparition depuis les pixels. |
| `js/panneau.js` | Les petits panneaux de réglages de `fonds.html`. |
| `images/` | Deux tableaux du domaine public, pris sur Wikimedia Commons : *Among the Sierra Nevada, California* d'Albert Bierstadt (1868) et *Cloud Study* de John Constable (1822). |
| `serveur.mjs` | Le petit serveur local. |

![Le papillon, suggéré par les poissons](docs/papillon.jpg)

## L'historique

Chaque commit correspond à une demande du 17 décembre 2026, à l'heure où la version a été copiée. Deux essais ont été écartés ensuite : d'autres rendus des carrés, et une suite de plusieurs designs.

Trois limites :
- `index.html`, `style.css` et `serveur.mjs` n'ont pas été copiés à chaque étape. Ils sont donc dans leur version de la fin de journée dès le premier commit.
- Seul l'essai de rendus a gardé sa propre page.
- Le travail sur le titre tient en un seul commit.

Les vidéos et les images de référence ne sont pas dans ce dépôt.
