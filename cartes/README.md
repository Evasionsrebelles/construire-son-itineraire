# Cartes du guide GCI — Évasions Rebelles Japon

Cartes interactives du guide *Construire son itinéraire de voyage pour le Japon* :
les journées types du chapitre 4 et les trois itinéraires exemples du chapitre 6.
Interface dans l'esprit de Google My Maps (panneau latéral, calques, marqueurs
numérotés, tracés, fiches), rendu sobre : blanc, gris, noir, un seul accent
rouge. Chaque point a sa fiche détaillée et une photo réelle libre de droit.

## Structure

```
index.html                  Page d'accueil listant les 7 cartes
journee-tokyo.html          Journée type à Tokyo (chapitre 4, 7 points)
journee-kyoto.html          Journée type à Kyoto — exemple Higashiyama (7 points)
journee-osaka.html          Journée type à Osaka — château puis secteur nord (6 points)
journee-ryokan.html         Journée type avec hébergement traditionnel — exemple Hakone (6 points)
itineraire-10-jours.html    Tokyo, Hakone et Kawagoe — 10 jours, 9 nuits (13 points)
itineraire-14-jours.html    Tokyo, Hakone et Kansai — 14 jours, 13 nuits (17 points)
itineraire-21-jours.html    Tokyo, Alpes japonaises et Kansai — 21 jours, 20 nuits (26 points)
style.css                   Gabarit commun (panneau, légende, marqueurs, fiches)
app.js                      Gabarit commun (carte, fonds commutables, calques, fiches)
vendor/leaflet.css          Leaflet 1.9.4, en local
vendor/leaflet.js           Leaflet 1.9.4, en local
images/*.jpg                56 photos libres de droit (Wikimedia Commons, 800 px max)
CREDITS.md                  Auteur, licence et source de chaque photo
screenshots/*.png           Capture de chaque carte, à intégrer cliquable dans le guide
```

82 points au total. Sur les journées types, le numéro du marqueur est l'ordre
de la journée. Sur les itinéraires, le numéro est le jour du guide (1 à 10,
14 ou 21) ; les points de détail d'un même jour — Owakudani et le lac Ashi
pendant la boucle de Hakone, Dōtonbori le soir de l'excursion à Osaka, etc. —
portent le même numéro en contour rouge sur fond blanc. Les excursions sont
rattachées à leur jour, les transferts sont des tracés en pointillés, sans
numéro de jour trompeur.

Tous les chemins sont relatifs. Les seules ressources externes au chargement
sont les fonds de carte Google (plan, relief, satellite, hybride, commutables
en haut à droite de chaque carte, attribution © Google Maps). Les photos sont
hébergées en local dans `images/` : le dossier est autonome.

Lien profond : ajouter `?point=7` à l'adresse d'une carte centre la carte sur
le point 7 et ouvre sa fiche. Pratique pour renvoyer depuis le guide vers un
jour précis.

## Déposer sur GitHub Pages

Emplacement choisi par Eva le 29 décembre 2026 : dossier `cartes/` du dépôt
existant de l'outil compagnon,
https://github.com/Evasionsrebelles/construire-son-itineraire

1. Dans ce dépôt, créez le dossier `cartes/` (ou remplacez son contenu).
2. Déposez-y tout le contenu de ce dossier, en conservant `vendor/`,
   `images/` et `screenshots/`. Le zip livré contient déjà ce dossier
   `cartes/` : il suffit de le déposer à la racine du dépôt.
3. GitHub Pages est déjà actif pour l'outil ; les cartes sont alors à
   `https://evasionsrebelles.github.io/construire-son-itineraire/cartes/`
   et chaque carte à son adresse ci-dessous.

## Liens cliquables depuis le guide

Intégrez chaque screenshot dans la page correspondante du guide et liez-le à
l'URL de sa carte :

| Page du guide | Screenshot | Lien cliquable depuis le guide |
|---|---|---|
| Journée type à Tokyo | `screenshots/journee-tokyo.png` | https://evasionsrebelles.github.io/construire-son-itineraire/cartes/journee-tokyo.html |
| Journée type à Kyoto | `screenshots/journee-kyoto.png` | https://evasionsrebelles.github.io/construire-son-itineraire/cartes/journee-kyoto.html |
| Journée type à Osaka | `screenshots/journee-osaka.png` | https://evasionsrebelles.github.io/construire-son-itineraire/cartes/journee-osaka.html |
| Journée type, hébergement traditionnel | `screenshots/journee-ryokan.png` | https://evasionsrebelles.github.io/construire-son-itineraire/cartes/journee-ryokan.html |
| Itinéraire 1, 10 jours | `screenshots/itineraire-10-jours.png` | https://evasionsrebelles.github.io/construire-son-itineraire/cartes/itineraire-10-jours.html |
| Itinéraire 2, 14 jours | `screenshots/itineraire-14-jours.png` | https://evasionsrebelles.github.io/construire-son-itineraire/cartes/itineraire-14-jours.html |
| Itinéraire 3, 21 jours | `screenshots/itineraire-21-jours.png` | https://evasionsrebelles.github.io/construire-son-itineraire/cartes/itineraire-21-jours.html |

## Choix éditoriaux

Le guide donne un schéma générique pour trois journées types ; chaque carte
choisit un exemple concret, annoncé dans son panneau :

- **Kyoto : Higashiyama** (Kiyomizu-dera tôt le matin, Sannenzaka, Kōdai-ji,
  parc Maruyama, Yasaka-jinja, Gion, soirée à Ponto-chō). Le panneau rappelle
  que le schéma s'applique aussi à Arashiyama, sans relier les deux le même jour.
- **Osaka : le château le matin, puis le secteur nord** (parc du château,
  Kyōbashi, Tenjinbashisuji du nord vers le sud, Osaka Tenmangū, soirée à
  Nakanoshima), sans traverser la ville, comme le demande le texte.
- **Ryokan : Hakone** (musée en plein air le matin, gare de Gōra, arrivée au
  ryokan en milieu d'après-midi, bain, dîner à heure fixe, nuit). Les points
  3 à 6 désignent le même lieu ; ils sont légèrement décalés pour rester
  lisibles, et la fiche le dit.

Les durées de transport sont celles du guide corrigé et vérifié ; aucun prix
nouveau, aucun horaire d'ouverture inventé. Quand plusieurs jours partagent
une même base, les marqueurs sont ancrés sur le lieu du jour (Asakusa le
jour 2, Shibuya le jour 3, Golden Gai le jour 4…) plutôt que superposés.

## Photos

56 photos réelles, toutes de Wikimedia Commons sous licence libre (CC0,
domaine public, CC BY, CC BY-SA), vérifiées visuellement une à une : chacune
montre bien le lieu de sa fiche. La même photo est réutilisée quand le même
lieu revient dans plusieurs cartes. Crédits complets dans `CREDITS.md`, et
crédit court dans chaque fiche.

## Modifier une carte

Le contenu de chaque carte (centre, zoom, calques, points numérotés, tracés)
est dans le bloc `const DATA=...` en bas de son fichier HTML. Le numéro d'un
point est porté par le point lui-même (`n`), avec `sub:true` pour un point de
détail du même jour. Le style est dans `style.css`, le comportement (fonds de
carte commutables, calques, fiches) dans `app.js`.
