# Construire son itinéraire

Outil web statique de lucidité pour préparer un voyage au Japon : jours, nuits, euros.
Ce n'est pas un planificateur automatique : c'est vous qui décidez, l'outil rend les conséquences visibles.
Il accompagne le guide GCI d'Évasions Rebelles : https://evasionsrebelles.com/
Cartes du guide : https://evasionsrebelles.github.io/construire-son-itineraire/cartes/

## But de l'outil

- **Vos territoires** : listez vos envies, classez vos priorités, notez une durée envisagée et décidez.
  Les destinations conservées, à décider ou à réduire alimentent les menus « Ville visitée » et « Nuit à ».
  Celles en décision Retirer en sont exclues. La somme des durées est comparée aux jours du voyage.
- **Votre itinéraire jour par jour** : un jour, une ligne. Choisissez vos étapes, vos nuits et vos expériences.
  Les jours d'arrivée, de départ et de transfert avec changement d'hébergement comptent pour une demi-journée.
  Une excursion sans changement d'hébergement reste un jour plein. Les rôles base, étape et excursion sont
  contrôlés contre les nuits, avec des alertes sans blocage.
- **Budget & JR Pass** : postes ramenés par personne, total du séjour, coût par jour et par personne,
  trajets saisis en yens avec leur jour du voyage, verdict JR Pass limité à la fenêtre d'activation choisie.
- **Exemple** : l'itinéraire 2 du guide, Tokyo, Hakone et Kansai en 14 jours, en lecture seule.

L'outil démarre vide : aucune destination, aucune date, aucun budget prérempli.
Le bouton **Effacer** vide toutes les données et repart de cet état vide.

## Comment l'utiliser

1. Ouvrez `index.html` dans un navigateur, ou la version déployée sur GitHub Pages.
2. Remplissez les onglets dans l'ordre : **Vos territoires**, puis **Votre itinéraire jour par jour**,
   puis **Budget & JR Pass**.
3. Dans l'itinéraire, renseignez vos dates ou une durée manuelle. L'affichage est plafonné à 40 jours,
   avec un message si votre voyage est plus long. Des dates inversées sont signalées sans plantage.
4. Dans le budget, les postes hébergement se génèrent depuis vos nuits, en base pour deux, divisés par deux
   dans les totaux par personne. Ajoutez vos postes manuels avec leur base, par personne ou pour deux.
5. Saisissez chaque trajet en yens, son jour du voyage et s'il est couvert par le JR Pass.
   Choisissez le canal d'achat du pass, sa durée et son jour d'activation : seuls les trajets couverts
   dans la fenêtre sont comparés au pass, les autres restent comptés dans les deux totaux.
6. Les données sont sauvegardées automatiquement dans votre navigateur, en localStorage.
7. Exportez en JSON, CSV ou Excel, ou importez un JSON précédemment exporté.

## Repères du guide intégrés

- Fourchette budget : 100 à 160 € par jour et par personne hors vols internationaux, base chambre double,
  estimations fin 2026, slide 11 du guide.
- Taux indicatif : 1 € = 170 ¥, fin 2026, vérifié le 29 décembre 2026, modifiable dans l'onglet budget.
- JR Pass, vérifié le 29 décembre 2026 : site officiel JAPAN RAIL PASS 50 000 ¥, 80 000 ¥ et 100 000 ¥
  pour 7, 14 et 21 jours ; agences à l'étranger 53 000 ¥, 84 000 ¥ et 105 000 ¥.
  Le site officiel est sélectionné par défaut. Supplément Nozomi Tokyo-Kyoto : 4 960 ¥, slide 13.
- Réservations et bagages : rétroplanning des slides 35, 46 et 47 et trois solutions bagages de la slide 36,
  coin lockers, takuhaibin et hands-free aéroport, dans l'aide de l'itinéraire.

## Déployer sur GitHub Pages

1. Créez un dépôt GitHub public, par exemple `construire-son-itineraire`.
2. Poussez les quatre fichiers à la racine : `index.html`, `style.css`, `app.js` et `README.md`.
3. Dans Settings, puis Pages, choisissez la branche `main` et le dossier racine.
4. L'application est accessible à l'adresse GitHub Pages de votre dépôt.

Aucune étape de build n'est nécessaire : le site est statique.
La bibliothèque XLSX, SheetJS, est chargée via CDN au premier affichage.

## Tests manuels documentés

| Scénario | Attendu |
|---|---|
| Premier lancement | Outil vide, aucune destination, aucune date, aucun poste. |
| Destination en décision Retirer | Elle disparaît des menus Ville visitée et Nuit à. |
| Somme des durées supérieure au voyage | Message d'écart dans Vos territoires. |
| Dates inversées | Message explicite, aucun plantage. |
| Voyage de 40 jours | 40 lignes affichées. |
| Voyage de 41 jours ou plus | Message de plafond, 40 premières lignes affichées, aucun plantage. |
| Base d'une nuit, étape de plus de deux nuits, excursion avec changement de nuit | Alertes de rôles, sans blocage. |
| Poste hébergement automatique | Base pour deux, moitié comptée par personne. |
| Trajets hors fenêtre d'activation | Exclus de la comparaison au pass, comptés dans les deux totaux. |
| Total billets égal au prix du pass dans la fenêtre | Verdict Égalité. |
| Canal agences choisi | Tarifs 53 000, 84 000 et 105 000 ¥ appliqués. |
| Export XLSX | Un fichier avec trois feuilles, Destinations, Itinéraire et Budget. |
| Export JSON puis import | L'état est restauré, anciens formats convertis. |
| Bouton Effacer | Retour à l'état vide, localStorage vidé. |

## Accessibilité

- Labels aria-label sur chaque champ de tableau.
- Navigation clavier : les champs sont focusables, les onglets sont des boutons.
- Contrastes suffisants, palette claire et texte foncé.

## Fichiers

- `index.html` : structure, onglets et liens vers Évasions Rebelles et les cartes du guide.
- `style.css` : palette claire, responsive, panneau d'ajout de poste.
- `app.js` : état, calculs, rendu, persistance, export et import JSON, CSV et XLSX.
- `README.md` : ce fichier.
