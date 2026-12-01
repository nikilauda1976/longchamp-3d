# Crédits et licences : ce que la maquette reprend de LibreCorsa

La maquette du circuit ParisLongchamp est un projet conceptuel non officiel. Depuis décembre 2026, elle utilise du code et des éléments de [LibreCorsa](https://librecorsa.org), simulateur de course libre. Elle n'est ni faite, ni approuvée, ni soutenue par LibreCorsa ou son auteur. Le nom LibreCorsa n'est utilisé que pour dire d'où viennent ces éléments.

## Licence de la maquette

Parce qu'elle contient du code de LibreCorsa, la maquette est distribuée sous la **GNU Affero General Public License v3.0 ou ultérieure** : voir [LICENSE](LICENSE). Toute personne qui l'utilise en ligne peut obtenir son code source complet, qui est celui de ce dossier.

Les fichiers `lc/asphalt-*`, `lc/graviers*` et `lc/grillage.webp`, et les monoplaces `lc/f1-2026*.glb`, gardent chacun leur propre licence, ci-dessous.

## Repris de LibreCorsa (dépôt github.com/librecorsa/librecorsa, commit db2ae4b, 30 novembre 2026)

| Élément | Fichier dans la maquette | Auteur et licence | Modifications |
|---|---|---|---|
| Physique de la F1 2026 (pneus, aéro, moteur, boîte, embrayage, différentiel, collisions), lecture des circuits | `lc/lc-physique.js` | LibreCorsa, AGPL-3.0-or-later | Assemblé en un module navigateur par esbuild, avec le circuit ParisLongchamp converti par le convertisseur de LibreCorsa |
| Pilote automatique de test | `lc/lc-physique.js` (`lc-src/lc-entry.ts`) | LibreCorsa (`scripts/tracks/verify-tracks.ts`), AGPL-3.0-or-later | Repris dans `lc-entry.ts`, avec en plus une phase de départ arrêté |
| Surfaces physiques du circuit | `lc/longchamp-physique.glb` | Produit par le convertisseur de LibreCorsa (AGPL-3.0-or-later) à partir de l'export de la maquette | Seules les surfaces de collision sont gardées, compression meshopt |
| Asphalte de la piste, asphalte des dégagements et des stands, graviers | `lc/asphalt-*.webp`, `lc/graviers*.webp` | Scans [Poly Haven](https://polyhaven.com) (Asphalt Track, Asphalt Pit Lane, Gravel Floor 02 ; Dimitrios Savva, Jenelle van Heerden), **CC0**, préparés par LibreCorsa | Renommés |
| Grillage anti-débris | `lc/grillage.webp` | RISE Motordrome par Alp Yalay (LibreCorsa), https://librecorsa.org, [**CC BY-NC-SA 4.0**](https://creativecommons.org/licenses/by-nc-sa/4.0/) | Renommé, teinté dans la maquette |
| Monoplace F1 2026 | `lc/f1-2026.glb`, `lc/f1-2026-lite.glb` | F1 2026 de **Qvist Designs**, [**CC BY 4.0**](https://creativecommons.org/licenses/by/4.0/) (via LibreCorsa) | Allégée (90 000 et 24 000 triangles), compression meshopt, repeinte aux couleurs de chaque équipe dans la maquette |

**Usage non commercial.** Le grillage est sous licence CC BY-NC-SA 4.0 : la maquette qui l'affiche ne doit pas être vendue ni servir dans un produit payant. Pour un usage commercial, il faut remplacer `lc/grillage.webp` par une texture libre de droits.

## Ciel, sols, feuillage et façades (Poly Haven, CC0)

Toutes ces ressources viennent de [Poly Haven](https://polyhaven.com) et sont sous licence **CC0** (domaine public, usage libre, même commercial).

| Élément | Fichier dans la maquette | Ressource Poly Haven | Modifications |
|---|---|---|---|
| Ciel de jour et éclairage d'ambiance | `lc/ciel.jpg`, `lc/ciel.hdr` | Kloofendal 48d Partly Cloudy (Pure Sky), Greg Zaal | Fond réduit à 4096 px, carte HDR 1k |
| Herbe des pelouses | `lc/herbe.jpg`, `lc/herbe-nor.jpg` | Sparse Grass | Passée en niveaux de gris puis teintée par la maquette |
| Béton des tribunes | `lc/beton.jpg`, `lc/beton-nor.jpg` | Brushed Concrete 04 | Recompressé |
| Feuillage des arbres | `lc/feuilles.png`, `lc/feuillage.jpg` | Tree Small 02 (feuilles) | Rameaux détourés, posés sur fond vert sombre |
| Enduit des façades | `lc/enduit.jpg` | Grey Plaster 02 | Recompressé ; fenêtres et toits dessinés par la maquette |

## Le circuit de Shanghai

Le modèle « Shanghai International Circuit 2018 layout » de Sketchfab n'a pas été copié : il est extrait d'un jeu et porte des logos de marques. Il a seulement servi de référence visuelle. Les tribunes de la maquette (sièges colorés, toits en porte-à-faux sur poutres) sont dessinées par la maquette elle-même.

## Reconstruire les fichiers `lc/`

Les scripts sont dans `lc-src/`. Dans une copie du dépôt LibreCorsa (commit db2ae4b) :

1. Exporter le circuit depuis la maquette (Fiche projet, Export simulateurs, LibreCorsa), puis le convertir :
   `python -P scripts/tracks/build_blender_track.py paris_longchamp --glb longchamp.glb --no-line-opt --no-compress --no-register`
2. Copier `public/tracks/paris_longchamp/track_data.json` vers `public/tracks/rwanda_official_short/track_data.json` (le module embarque ce fichier comme circuit par défaut).
3. Module de physique :
   `esbuild lc-entry.ts --bundle --format=esm --platform=browser --target=es2022 --minify --external:three --external:'three/*' --tsconfig=tsconfig.json --outfile=lc-physique.js`
4. Surfaces physiques : `node strip.mjs paris_longchamp.glb colliders.glb`, puis `node squash.mjs colliders.glb longchamp-physique.glb`.
5. Monoplaces : `node carsquash.mjs public/cars/f12026/model/f12026.glb f1-2026.glb 0.35`, puis `node carsquash.mjs … f1-2026-lite.glb 0.05 0.006`.

Autres données de la maquette : relief IGN RGE ALTI et orthophoto IGN (Licence Ouverte Etalab 2.0), bâtiments, routes et arbres © contributeurs OpenStreetMap (ODbL).
