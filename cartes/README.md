# Cartes du guide GCI — Évasions Rebelles Japon

Cartes interactives du guide *Construire son itinéraire de voyage pour le Japon* :
les journées types du chapitre 4 et les trois itinéraires exemples du chapitre 6.
Interface dans l'esprit de Google My Maps (panneau latéral, calques, marqueurs
numérotés, tracés, popups), identité Évasions Rebelles. Fond de carte
OpenStreetMap via Leaflet, sans clé API.

## Structure

```
index.html                  Page d'accueil listant les 7 cartes
journee-tokyo.html          Journée type à Tokyo (chapitre 4)
journee-kyoto.html          Journée type à Kyoto — exemple Higashiyama
journee-osaka.html          Journée type à Osaka — château puis secteur nord
journee-ryokan.html         Journée type avec hébergement traditionnel — exemple Hakone
itineraire-10-jours.html    Tokyo, Hakone et Kawagoe — 10 jours, 9 nuits
itineraire-14-jours.html    Tokyo, Hakone et Kansai — 14 jours, 13 nuits
itineraire-21-jours.html    Tokyo, Alpes japonaises et Kansai — 21 jours, 20 nuits
style.css                   Gabarit commun (panneau, légende, marqueurs)
app.js                      Gabarit commun (carte, calques, popups, clics)
vendor/leaflet.css          Leaflet 1.9.4, en local
vendor/leaflet.js           Leaflet 1.9.4, en local
screenshots/*.png           Capture de chaque carte, à intégrer cliquable dans le guide
```

Tous les chemins sont relatifs. La seule ressource externe au chargement est
le fond de carte OpenStreetMap (`tile.openstreetmap.org`), avec attribution
visible sur chaque carte.

## Déposer sur GitHub Pages

Emplacement choisi par Eva le 29 décembre 2026 : dossier `cartes/` du dépôt
existant de l'outil compagnon,
https://github.com/Evasionsrebelles/construire-son-itineraire

1. Dans ce dépôt, créez le dossier `cartes/`.
2. Déposez-y tout le contenu de ce dossier, en conservant `vendor/` et
   `screenshots/`. Le zip livré contient déjà ce dossier `cartes/` : il
   suffit de le déposer à la racine du dépôt.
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
  Yasaka-jinja, Gion, soirée à Gion ou Ponto-chō). Le panneau rappelle que le
  schéma s'applique aussi à Arashiyama, sans relier les deux le même jour.
- **Osaka : le château le matin, puis le secteur nord** (Kyōbashi,
  Tenjinbashisuji, Osaka Tenmangū, soirée à Nakanoshima), en gardant la même
  direction et sans traverser la ville, comme le demande le texte.
- **Ryokan : Hakone** (musée en plein air le matin, gare de Gōra, arrivée au
  ryokan en milieu d'après-midi, bain, dîner à heure fixe), cohérent avec les
  itinéraires du chapitre 6. Les marqueurs du ryokan sont légèrement décalés
  les uns des autres pour rester lisibles ; ils désignent le même lieu.

Sur les itinéraires, la numérotation des marqueurs suit les jours du guide.
Les durées de transfert sont celles du guide corrigé et vérifié ; aucun prix
nouveau n'a été ajouté. Quand plusieurs jours partagent le même lieu (base),
les marqueurs se superposent à faible zoom : le clic dans le panneau zoome
sur le point et ouvre son détail.

## Modifier une carte

Le contenu de chaque carte (titre, introduction, calques, points, tracés) est
dans le bloc `const DATA=...` en bas de son fichier HTML. Les couleurs des
rôles (base, étape, excursion, transfert) sont dans `app.js`, le style dans
`style.css`.
