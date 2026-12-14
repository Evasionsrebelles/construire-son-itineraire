# Construire son itinéraire

Outil web statique de lucidité pour préparer un voyage au Japon : jours, nuits, euros.
Ce n'est pas un planificateur automatique — c'est vous qui décidez, l'outil rend les conséquences visibles.

## But de l'outil

- **Mes destinations** : listez vos envies, classez vos priorités, décidez.
  Toutes les destinations saisies alimentent les menus déroulants « Ville visitée » et « Nuit à ».
- **Mon itinéraire** : un jour = une ligne. Choisissez vos étapes, vos nuits, vos expériences.
  Les jours d'arrivée, de départ et de transfert avec changement d'hébergement comptent pour une demi-journée.
- **Budget & JR Pass** : ajoutez vos postes de dépense un par un (le tableau est vide par défaut),
  puis comparez le JR Pass aux billets à l'unité.

## Comment l'utiliser

1. Ouvrez `index.html` dans un navigateur (ou la version déployée sur GitHub Pages).
2. Remplissez les onglets dans l'ordre : **Mes destinations** → **Mon itinéraire** → **Budget & JR Pass**.
3. Dans **Budget & JR Pass**, cliquez sur **+ Ajouter un poste** pour construire votre budget quotidien :
   choisissez une région (liste libre avec suggestions), un poste de dépense (Hébergement, Nourriture,
   Transports locaux, Activités / visites, Shopping / divers, Autre), un budget / jour et la base de calcul
   (× jours ou × nuits du voyage).
4. Les données sont sauvegardées automatiquement dans votre navigateur (`localStorage`).
5. Utilisez les boutons en bas de page pour exporter en JSON, CSV ou **Excel (.xlsx)**, ou importer un JSON.

## Déployer sur GitHub Pages

1. Créez un dépôt GitHub public, par exemple `construire-son-itineraire`.
2. Poussez les fichiers `index.html`, `assets/style.css`, `assets/app.js` et `README.md`.
3. Dans **Settings → Pages**, choisissez la branche `main` et le dossier `/ (root)`.
4. L'application est accessible à `https://<votre-compte>.github.io/construire-son-itineraire/`.

Aucune étape de build n'est nécessaire : le site est 100 % statique.
La bibliothèque XLSX (SheetJS) est chargée via CDN au premier affichage ; une connexion est requise
une seule fois, le navigateur la met ensuite en cache.

## Adapter les tarifs

- Le taux de conversion ¥ → € est modifiable dans l'onglet **Budget & JR Pass** (170 par défaut).
- Les tarifs JR Pass 7 jours (53 000 ¥) sont convertis automatiquement.
- Les tarifs 14 et 21 jours sont laissés vides : saisissez-les en euros une fois vérifiés sur japanrailpass.net.
- Les budgets quotidiens sont à ajouter vous-même via **+ Ajouter un poste** (aucun pré-remplissage).
- Les trajets sont à saisir dans le tableau B (20 lignes max).

## Tests manuels documentés

| Scénario | Attendu |
|---|---|
| Dates valides (04/04/2027 → 23/04/2027) | Jours = 20, Nuits = 19, jours d'activité réels calculés. |
| Dates vides + durée manuelle (7) | Jours = 7, Nuits = 6, dates affichées vides. |
| Saisie d'un nom dans « Destination envisagée » | Il apparaît dans les menus « Ville visitée » et « Nuit à ». |
| Suppression d'une destination | Elle disparaît des menus (les valeurs déjà saisies restent affichées en option libre). |
| Ligne 1 (jour d'arrivée) | Disponibilité = 0,5 (jaune). |
| Changement de « Nuit à » avec Rôle ≠ Excursion | Disponibilité = 0,5 (jaune). |
| Changement de « Nuit à » avec Rôle = Excursion | Disponibilité = 1 (gris). |
| JR Pass 14 jours vide | Comparatif neutre : « Prix du JR Pass non renseigné… ». |
| JR Pass 7 jours vs billets | Comparatif vert si pass plus avantageux, rouge sinon. |
| Budget section A au premier lancement | Tableau vide avec message « Aucun poste pour l'instant ». |
| Ajout d'un poste sans région | Alerte « Indiquez une région ». |
| Ajout d'un poste valide | La ligne apparaît, le total se met à jour. |
| Export XLSX | Un fichier `.xlsx` avec 3 feuilles (Destinations, Itinéraire, Budget). |
| Export JSON puis import | L'état est restauré à l'identique. |
| Bouton « Effacer » | Retour à l'état initial (budget vide), localStorage vidé. |

## Accessibilité

- Labels `aria-label` sur chaque champ de tableau.
- Navigation clavier : les champs sont focusables, les onglets sont des boutons.
- Contrastes suffisants (palette claire, texte foncé).

## Fichiers

- `index.html` — structure et onglets (charge SheetJS via CDN).
- `assets/style.css` — palette claire, responsive mobile first, panneau d'ajout de poste.
- `assets/app.js` — état, calculs, rendu, persistance, export/import (JSON, CSV, XLSX).
