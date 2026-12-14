/* ============================================================================
   CONSTRUIRE SON ITINÉRAIRE — Application web statique
   Modules : state, calculs, rendu, persistance, export
   ============================================================================ */

'use strict';

/* ----------------------------- CONSTANTES -------------------------------- */

const STORAGE_KEY = 'construire-son-itineraire-v1';
const TAUX_YEN_DEFAUT = 170;
const MAX_JOURS = 40;
const MAX_TRAJETS = 20;

const LISTES = {
  priorite: ['Indispensable', 'Souhaitée', 'Optionnelle'],
  decision: ['Conserver', 'À décider', 'Réduire', 'Retirer'],
  transport: ['Train', 'Shinkansen', 'Bus', 'Avion', 'Métro', 'Voiture'],
  role: ['Base', 'Étape', 'Excursion'],
  bagages: ['Coin locker', 'Takuhaibin', 'Rien de particulier'],
  hebergement: ['Ryokan', 'Hôtel', 'Auberge', 'Autre'],
  postesBudget: ['Hébergement', 'Nourriture', 'Transports locaux', 'Activités / visites', 'Shopping / divers', 'Autre']
};

const TARIFS_PASS_YEN = {
  '7 jours': 53000,
  '14 jours': 84000,
  '21 jours': 105000
};

const ANCIENS_POSTES_PREDEFINIS = [
  { region: 'Kantō (Tokyo)', poste: 'Hébergement', montant: 140, base: 'nuits' },
  { region: 'Kantō (Tokyo)', poste: 'Nourriture', montant: 35, base: 'jours' },
  { region: 'Kantō (Tokyo)', poste: 'Transports locaux', montant: 10, base: 'jours' },
  { region: 'Kantō (Tokyo)', poste: 'Activités / visites', montant: 15, base: 'jours' },
  { region: 'Kantō (Tokyo)', poste: 'Shopping / divers', montant: 15, base: 'jours' },
  { region: 'Kyoto', poste: 'Hébergement', montant: 140, base: 'nuits' },
  { region: 'Kyoto', poste: 'Nourriture', montant: 35, base: 'jours' },
  { region: 'Kyoto', poste: 'Transports locaux', montant: 10, base: 'jours' },
  { region: 'Kyoto', poste: 'Activités / visites', montant: 15, base: 'jours' },
  { region: 'Kyoto', poste: 'Shopping / divers', montant: 15, base: 'jours' },
  { region: 'Osaka', poste: 'Hébergement', montant: 105, base: 'nuits' },
  { region: 'Osaka', poste: 'Nourriture', montant: 35, base: 'jours' },
  { region: 'Osaka', poste: 'Transports locaux', montant: 10, base: 'jours' },
  { region: 'Osaka', poste: 'Activités / visites', montant: 15, base: 'jours' },
  { region: 'Osaka', poste: 'Shopping / divers', montant: 15, base: 'jours' },
  { region: 'Ouest (Hiroshima)', poste: 'Hébergement', montant: 85, base: 'nuits' },
  { region: 'Ouest (Hiroshima)', poste: 'Nourriture', montant: 30, base: 'jours' },
  { region: 'Ouest (Hiroshima)', poste: 'Transports locaux', montant: 10, base: 'jours' },
  { region: 'Ouest (Hiroshima)', poste: 'Activités / visites', montant: 15, base: 'jours' },
  { region: 'Ouest (Hiroshima)', poste: 'Shopping / divers', montant: 10, base: 'jours' }
];

/* ----------------------------- ÉTAT GLOBAL ------------------------------- */

function etatInitial() {
  return {
    ongletActif: 'aide',
    destinations: [
      { nom: 'Tokyo',  priorite: 'Indispensable', duree: 2, decision: 'Conserver' },
      { nom: 'Hakone', priorite: 'Souhaitée',     duree: 1, decision: 'À décider' },
      { nom: 'Nikko',  priorite: 'Optionnelle',   duree: 1, decision: 'Retirer' },
      { nom: 'Kyoto',  priorite: 'Indispensable', duree: 5, decision: 'Conserver' },
      { nom: 'Osaka',  priorite: 'Souhaitée',     duree: 2, decision: 'À décider' }
    ],
    itineraire: {
      dateArrivee: '2027-04-04',
      dateDepart: '2027-04-23',
      dureeManuelle: '',
      lignes: []
    },
    budget: {
      taux: TAUX_YEN_DEFAUT,
      postesManuels: [],
      trajets: [],
      tarifsPass: {
        '7 jours': TARIFS_PASS_YEN['7 jours'],
        '14 jours': TARIFS_PASS_YEN['14 jours'],
        '21 jours': TARIFS_PASS_YEN['21 jours']
      },
      dureePassChoisie: '7 jours',
      montantsAuto: {}
    }
  };
}

function creerLignesVides() {
  const lignes = [];
  for (let i = 0; i < MAX_JOURS; i++) {
    lignes.push({
      ville: '', nuitA: '', nbNuits: '', hebergement: '', programme: '', transport: '',
      dureeTransport: '', remarques: '', role: '', bagages: '', aReserver: ''
    });
  }
  return lignes;
}

function creerTrajetsVides() {
  const t = [];
  for (let i = 0; i < MAX_TRAJETS; i++) t.push({ trajet: '', type: '', prix: '' });
  return t;
}

function estAncienPostePredefini(p) {
  return ANCIENS_POSTES_PREDEFINIS.some(old =>
    (old.region === p.region || old.region === p.ville) &&
    old.poste === p.poste &&
    Number(old.montant) === Number(p.montant)
  );
}

let state = null;

function chargerEtat() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const base = etatInitial();
      state = Object.assign(base, parsed);

      if (!state.itineraire.lignes || state.itineraire.lignes.length !== MAX_JOURS) {
        state.itineraire.lignes = creerLignesVides();
      } else {
        state.itineraire.lignes = state.itineraire.lignes.map(l => ({
          ville: l.ville || '',
          nuitA: l.nuitA || '',
          nbNuits: l.nbNuits || '',
          hebergement: l.hebergement || '',
          programme: l.programme || '',
          transport: l.transport || '',
          dureeTransport: l.dureeTransport || '',
          remarques: l.remarques || '',
          role: l.role || '',
          bagages: l.bagages || '',
          aReserver: l.aReserver || ''
        }));
      }

      const b = state.budget || {};
      if (!Array.isArray(b.postesManuels)) {
        b.postesManuels = [];
        if (Array.isArray(b.postes)) {
          b.postes.forEach(p => {
            if (estAncienPostePredefini(p)) return;
            b.postesManuels.push({
              ville: p.region || p.ville || '',
              poste: p.poste || '',
              montant: p.montant === '' || p.montant === undefined ? 0 : Number(p.montant),
              jours: p.jours === '' || p.jours === undefined ? 1 : Number(p.jours)
            });
          });
        }
      }
      delete b.postes;
      if (!b.montantsAuto || typeof b.montantsAuto !== 'object') b.montantsAuto = {};
      if (!b.trajets || b.trajets.length !== MAX_TRAJETS) b.trajets = creerTrajetsVides();
      const tp = b.tarifsPass || {};
      b.tarifsPass = {
        '7 jours': tp['7 jours'] === '' || tp['7 jours'] === undefined ? TARIFS_PASS_YEN['7 jours'] : tp['7 jours'],
        '14 jours': tp['14 jours'] === '' || tp['14 jours'] === undefined ? TARIFS_PASS_YEN['14 jours'] : tp['14 jours'],
        '21 jours': tp['21 jours'] === '' || tp['21 jours'] === undefined ? TARIFS_PASS_YEN['21 jours'] : tp['21 jours']
      };
      if (!b.dureePassChoisie) b.dureePassChoisie = '7 jours';
      if (b.taux === undefined || b.taux === '' || isNaN(parseFloat(b.taux))) b.taux = TAUX_YEN_DEFAUT;
      state.budget = b;
    } else {
      state = etatInitial();
      state.itineraire.lignes = creerLignesVides();
      state.budget.postesManuels = [];
      state.budget.trajets = creerTrajetsVides();
    }
  } catch (e) {
    state = etatInitial();
    state.itineraire.lignes = creerLignesVides();
    state.budget.postesManuels = [];
    state.budget.trajets = creerTrajetsVides();
  }
}

function sauvegarder() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) { /* quota dépassé ou mode privé */ }
}

/* ----------------------------- CALCULS ----------------------------------- */

function parseDate(iso) {
  if (!iso) return null;
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return null;
  const dt = new Date(y, m - 1, d);
  if (isNaN(dt.getTime())) return null;
  return dt;
}

function formatDateFr(iso, avecJour = false) {
  const dt = parseDate(iso);
  if (!dt) return '';
  if (avecJour) {
    return new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: '2-digit', month: '2-digit' }).format(dt);
  }
  return new Intl.DateTimeFormat('fr-FR').format(dt);
}

function formatDateCourt(iso) {
  const dt = parseDate(iso);
  if (!dt) return '';
  return new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(dt);
}

function joursCalendaires() {
  const arr = parseDate(state.itineraire.dateArrivee);
  const dep = parseDate(state.itineraire.dateDepart);
  if (arr && dep) {
    const diff = Math.round((dep - arr) / 86400000) + 1;
    return diff > 0 ? diff : 0;
  }
  const manuel = parseInt(state.itineraire.dureeManuelle, 10);
  return manuel > 0 ? manuel : 0;
}

function nuitsCalendaires() {
  const j = joursCalendaires();
  return j > 0 ? j - 1 : 0;
}

function disponibiliteLigne(idx) {
  const J = joursCalendaires();
  if (!J || idx >= J) return '';
  const numJour = idx + 1;
  if (numJour === 1 || numJour === J) return 0.5;
  const ligne = state.itineraire.lignes[idx];
  const prec = idx > 0 ? state.itineraire.lignes[idx - 1] : null;
  if (ligne.nuitA && prec && ligne.nuitA !== prec.nuitA && ligne.role !== 'Excursion') {
    return 0.5;
  }
  return 1;
}

function joursActiviteReels() {
  const J = joursCalendaires();
  let total = 0;
  for (let i = 0; i < J; i++) {
    const d = disponibiliteLigne(i);
    if (d === 0.5 || d === 1) total += d;
  }
  return total;
}

/* Détecte les blocs : chaque suite consécutive de lignes ayant la même
   valeur dans "Nuit à" forme un bloc. La tête est la première ligne ;
   X = nbNuits sur la tête, les X-1 lignes suivantes (dans la limite du bloc
   ou du nombre total de jours) sont verrouillées. */
function blocsNuits() {
  const J = joursCalendaires();
  const locked = new Set();
  const head = new Set();
  const headX = new Map();
  const blocIndex = new Map();

  let i = 0;
  let numBloc = 0;
  while (i < J) {
    const ville = (state.itineraire.lignes[i].nuitA || '').trim();
    if (!ville) { i++; continue; }

    let fin = i;
    while (fin + 1 < J && (state.itineraire.lignes[fin + 1].nuitA || '').trim() === ville) {
      fin++;
    }

    for (let k = i; k <= fin; k++) blocIndex.set(k, numBloc);

    const x = parseInt(state.itineraire.lignes[i].nbNuits, 10);
    if (!isNaN(x) && x > 0) {
      head.add(i);
      headX.set(i, x);
      const limite = Math.min(i + x - 1, fin);
      for (let k = i + 1; k <= limite; k++) {
        locked.add(k);
      }
    }
    numBloc++;
    i = fin + 1;
  }
  return { locked, head, headX, blocIndex };
}

function sommeNuitsReparties() {
  const J = joursCalendaires();
  const { locked, head } = blocsNuits();
  let total = 0;
  for (let i = 0; i < J; i++) {
    const l = state.itineraire.lignes[i];
    if (head.has(i)) {
      const x = parseInt(l.nbNuits, 10);
      if (!isNaN(x)) total += x;
    } else if (!locked.has(i)) {
      const n = parseFloat(l.nbNuits);
      if (!isNaN(n)) total += n;
    }
  }
  return total;
}

/* Plafonne les nbNuits pour que la somme ne dépasse jamais Nuits = J - 1. */
function plafonnerNuitsReparties() {
  const J = joursCalendaires();
  const max = nuitsCalendaires();
  const { locked, head } = blocsNuits();
  let restant = max;

  for (let i = 0; i < J; i++) {
    const l = state.itineraire.lignes[i];
    if (locked.has(i)) continue;

    if (head.has(i)) {
      const x = parseInt(l.nbNuits, 10);
      if (isNaN(x) || x <= 0) continue;
      const accorde = Math.min(x, restant);
      if (accorde !== x) l.nbNuits = accorde > 0 ? accorde : '';
      restant -= accorde;
    } else {
      const n = parseFloat(l.nbNuits);
      if (isNaN(n) || n <= 0) continue;
      const accorde = Math.min(n, restant);
      if (accorde !== n) l.nbNuits = accorde > 0 ? accorde : '';
      restant -= accorde;
    }
    if (restant <= 0) {
      for (let k = i + 1; k < J; k++) {
        if (locked.has(k)) continue;
        const lk = state.itineraire.lignes[k];
        const v = parseFloat(lk.nbNuits);
        if (!isNaN(v) && v > 0) lk.nbNuits = '';
      }
      break;
    }
  }
}

/* Propage la ville de "Nuit à" sur les X-1 lignes suivantes à partir de idx.
   Nettoie les "Nuit à" des lignes qui étaient couvertes avant et qui ne le
   sont plus (si X a diminué ou si la ville a changé). */
function propagerVilleSurNuits(idx) {
  const J = joursCalendaires();
  if (!J) return;
  const ligne = state.itineraire.lignes[idx];
  const ville = (ligne.nuitA || '').trim();
  if (!ville) return;

  // Chercher la fin du bloc courant (même ville)
  let fin = idx;
  while (fin + 1 < J && (state.itineraire.lignes[fin + 1].nuitA || '').trim() === ville) {
    fin++;
  }

  const x = parseInt(ligne.nbNuits, 10);
  const couverture = (!isNaN(x) && x > 0) ? Math.min(x, J - idx) : 1;
  const finCouverte = Math.min(idx + couverture - 1, J - 1);

  // Étendre le bloc vers le bas avec la ville tant qu'on reste sous la couverture
  // et qu'on n'écrase pas une autre ville (on écrase une ville vide uniquement,
  // ou une ville identique).
  for (let k = idx + 1; k <= finCouverte; k++) {
    const lk = state.itineraire.lignes[k];
    if ((lk.nuitA || '').trim() === '' || lk.nuitA === ville) {
      lk.nuitA = ville;
    } else {
      // Si la ligne suivante appartient déjà à un autre bloc, on s'arrête :
      // l'utilisateur devra ajuster le X pour couvrir moins de jours.
      break;
    }
  }

  // Nettoyer les "Nuit à" qui ne sont plus couvertes après réduction de X
  // (uniquement dans le bloc précédent qui avait la même ville et qui dépassait)
  for (let k = finCouverte + 1; k <= fin; k++) {
    // On ne nettoie que si la ligne avait été remplie automatiquement
    // (même ville) et que X ne couvre plus cette ligne.
    const lk = state.itineraire.lignes[k];
    if ((lk.nuitA || '').trim() === ville) {
      lk.nuitA = '';
    }
  }
}

/* Recalcule la propagation pour toutes les lignes de tête (utile après import
   ou changement de dates). */
function propagerToutesLesVilles() {
  const J = joursCalendaires();
  const traites = new Set();
  for (let i = 0; i < J; i++) {
    if (traites.has(i)) continue;
    const l = state.itineraire.lignes[i];
    const ville = (l.nuitA || '').trim();
    if (!ville) continue;
    const x = parseInt(l.nbNuits, 10);
    if (!isNaN(x) && x > 0) {
      propagerVilleSurNuits(i);
      const couverture = Math.min(x, J - i);
      for (let k = i; k < i + couverture; k++) traites.add(k);
    }
  }
}

function destinationsSaisies() {
  return state.destinations
    .map(d => (d.nom || '').trim())
    .filter(n => n !== '')
    .filter((n, i, arr) => arr.indexOf(n) === i);
}

function nuitsParVille() {
  const J = joursCalendaires();
  const { locked, head } = blocsNuits();
  const map = new Map();
  for (let i = 0; i < J; i++) {
    const l = state.itineraire.lignes[i];
    const ville = (l.nuitA || '').trim();
    if (!ville) continue;

    let n = 0;
    if (head.has(i)) {
      const x = parseInt(l.nbNuits, 10);
      n = isNaN(x) ? 0 : x;
    } else if (!locked.has(i)) {
      const v = parseFloat(l.nbNuits);
      n = isNaN(v) ? 0 : v;
    }
    map.set(ville, (map.get(ville) || 0) + n);
  }
  return map;
}

function postesAutoDepuisItineraire() {
  const map = nuitsParVille();
  const postes = [];
  map.forEach((nuits, ville) => {
    postes.push({ ville, poste: 'Hébergement', jours: nuits, auto: true });
  });
  return postes;
}

function postesBudgetComplets() {
  const autos = postesAutoDepuisItineraire().map(p => {
    const cle = p.ville + '|' + p.poste;
    const montant = state.budget.montantsAuto[cle];
    return {
      ville: p.ville,
      poste: p.poste,
      jours: p.jours,
      montant: montant === undefined || montant === '' || isNaN(parseFloat(montant)) ? 0 : Number(montant),
      auto: true,
      cle
    };
  });

  const manuels = state.budget.postesManuels.map((p, i) => ({
    ville: p.ville || '',
    poste: p.poste || '',
    jours: p.jours === '' || p.jours === undefined || isNaN(parseFloat(p.jours)) ? 1 : Number(p.jours),
    montant: p.montant === '' || p.montant === undefined || isNaN(parseFloat(p.montant)) ? 0 : Number(p.montant),
    auto: false,
    idxManuel: i
  }));

  return autos.concat(manuels);
}

function totalBudgetQuotidien() {
  let total = 0;
  postesBudgetComplets().forEach(p => {
    if (isNaN(p.montant) || isNaN(p.jours)) return;
    total += p.montant * p.jours;
  });
  return total;
}

function totalTrajets() {
  return state.budget.trajets.reduce((acc, t) => {
    const p = parseFloat(t.prix);
    return acc + (isNaN(p) ? 0 : p);
  }, 0);
}

function prixPassChoisi() {
  const duree = state.budget.dureePassChoisie;
  const brut = state.budget.tarifsPass[duree];
  if (brut === '' || brut === null || brut === undefined) return null;
  const n = parseFloat(brut);
  if (isNaN(n)) return null;
  const taux = parseFloat(state.budget.taux) || TAUX_YEN_DEFAUT;
  return n / taux;
}

/* ----------------------------- RENDU ------------------------------------- */

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

function renderAll() {
  plafonnerNuitsReparties();
  propagerToutesLesVilles();
  renderAide();
  renderDestinations();
  renderItineraire();
  renderBudget();
  renderExemple();
  activerOnglet(state.ongletActif);
}

function activerOnglet(id) {
  state.ongletActif = id;
  $$('.tab').forEach(t => {
    const actif = t.dataset.tab === id;
    t.classList.toggle('active', actif);
    t.setAttribute('aria-selected', actif ? 'true' : 'false');
  });
  $$('.tab-panel').forEach(p => p.classList.toggle('active', p.id === 'tab-' + id));
  if (id === 'itineraire') renderItineraire();
  if (id === 'budget') renderBudget();
  sauvegarder();
}

/* ---------- MODE D'EMPLOI ---------- */

function renderAide() {
  const el = $('#tab-aide');
  el.innerHTML = `
    <h2>Mode d'emploi</h2>

    <div class="card">
      <h3>À quoi sert ce classeur</h3>
      <p>Un outil de lucidité : il vous aide à voir clair sur vos <strong>jours</strong>,
      vos <strong>nuits</strong> et vos <strong>euros</strong>. Ce n'est pas un planificateur
      automatique : c'est vous qui décidez, l'outil se contente de rendre les conséquences visibles.</p>
    </div>

    <div class="card">
      <h3>Dans quel ordre remplir</h3>
      <ol>
        <li><strong>Mes destinations</strong> — listez vos envies, classez vos priorités, décidez.</li>
        <li><strong>Mon itinéraire</strong> — un jour = une ligne. Choisissez vos étapes, vos nuits, vos expériences.</li>
        <li><strong>Budget &amp; JR Pass</strong> — le tableau A se pré-remplit tout seul à partir de vos nuits ; saisissez vos montants.</li>
      </ol>
    </div>

    <div class="card">
      <h3>Ce que signifient les couleurs</h3>
      <ul>
        <li><span class="c-green" style="padding:0 .4rem;border-radius:4px;">vert</span> : validé / avantageux</li>
        <li><span class="c-red" style="padding:0 .4rem;border-radius:4px;">rouge</span> : alerte / défavorable</li>
        <li><span class="c-yellow" style="padding:0 .4rem;border-radius:4px;">jaune</span> : à décider / échéance proche</li>
        <li><span class="c-blue" style="padding:0 .4rem;border-radius:4px;">bleu</span> : information neutre</li>
      </ul>
    </div>

    <div class="card">
      <h3>Ce que vous devez savoir avant de commencer</h3>
      <ul>
        <li>Un jour d'arrivée, de départ ou de transfert avec changement d'hébergement compte pour <strong>une demi-journée</strong> d'activité.</li>
        <li>Une <strong>excursion</strong> (aller-retour sans changer d'hébergement) reste un <strong>jour plein</strong>.</li>
        <li>Le <strong>JR Pass national</strong> n'est pas toujours rentable : comparez avec les billets à l'unité.</li>
        <li>Les prix varient selon la région : Kantō et Kyoto sont plus chers qu'Osaka ou l'Ouest.</li>
        <li>Les tarifs sont des <strong>repères à vérifier</strong> avant réservation (japanrailpass.net, sites officiels).</li>
      </ul>
    </div>

    <div class="card">
      <h3>Un exemple est disponible</h3>
      <p>Ouvrez l'onglet <strong>Exemple</strong> pour voir un itinéraire fictif complet et comprendre
      comment les calculs s'enchaînent. C'est en lecture seule : à ne pas recopier.</p>
    </div>
  `;
}

/* ---------- MES DESTINATIONS ---------- */

function renderDestinations() {
  const el = $('#tab-destinations');
  let rows = '';
  state.destinations.forEach((d, i) => {
    const clsDecision = d.decision === 'Conserver' ? 'c-green'
      : d.decision === 'Retirer' ? 'c-red'
      : d.decision === 'Réduire' ? 'c-yellow' : '';
    rows += `
      <tr>
        <td class="left auto-w"><input type="text" data-dest="${i}" data-champ="nom" value="${escapeAttr(d.nom)}" aria-label="Destination ${i + 1}"></td>
        <td>
          <select data-dest="${i}" data-champ="priorite" aria-label="Priorité ${i + 1}">
            ${LISTES.priorite.map(p => `<option ${p === d.priorite ? 'selected' : ''}>${p}</option>`).join('')}
          </select>
        </td>
        <td><input type="number" class="num" min="0" step="1" data-dest="${i}" data-champ="duree" value="${escapeAttr(d.duree)}" aria-label="Durée ${i + 1}"></td>
        <td class="${clsDecision}">
          <select data-dest="${i}" data-champ="decision" aria-label="Décision ${i + 1}">
            ${LISTES.decision.map(p => `<option ${p === d.decision ? 'selected' : ''}>${p}</option>`).join('')}
          </select>
        </td>
        <td><button class="btn btn-small btn-danger" data-suppr-dest="${i}" aria-label="Supprimer la ligne ${i + 1}">✕</button></td>
      </tr>
    `;
  });

  el.innerHTML = `
    <h2>Mes destinations</h2>
    <p class="note">Listez vos envies, classez vos priorités, puis choisissez avant de construire votre itinéraire.
    Toutes les destinations saisies ici alimentent les listes déroulantes « Ville visitée » et « Nuit à » de l'itinéraire.</p>

    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Destination envisagée</th>
            <th>Priorité</th>
            <th title="Repères : Tokyo/Osaka 3–4 j, Kanazawa/Takayama 1–2 j. Le 1er et le dernier jour, ainsi que les transferts, ne sont que partiellement disponibles.">Durée envisagée (jours)</th>
            <th>Décision</th>
            <th></th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>

    <p style="text-align:center;">
      <button class="btn" id="btn-ajouter-dest">+ Ajouter une destination</button>
    </p>
  `;

  el.querySelectorAll('[data-dest]').forEach(input => {
    const handler = (e) => {
      const i = parseInt(e.target.dataset.dest, 10);
      const champ = e.target.dataset.champ;
      let val = e.target.value;
      if (champ === 'duree') val = val === '' ? '' : parseInt(val, 10);
      state.destinations[i][champ] = val;
      sauvegarder();

      if (champ === 'nom') {
        majMenusItineraire();
      } else {
        renderDestinations();
        renderItineraire();
      }
    };
    input.addEventListener('input', handler);
    input.addEventListener('change', handler);
  });

  el.querySelectorAll('[data-suppr-dest]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const i = parseInt(e.target.dataset.supprDest, 10);
      state.destinations.splice(i, 1);
      sauvegarder();
      renderDestinations();
      renderItineraire();
    });
  });

  const btnAjout = el.querySelector('#btn-ajouter-dest');
  if (btnAjout) {
    btnAjout.addEventListener('click', () => {
      state.destinations.push({ nom: '', priorite: 'Souhaitée', duree: '', decision: 'À décider' });
      sauvegarder();
      renderDestinations();
    });
  }
}

function majMenusItineraire() {
  const panel = document.getElementById('tab-itineraire');
  if (!panel || !panel.classList.contains('active')) return;
  const villes = destinationsSaisies();
  panel.querySelectorAll('select[data-itin][data-champ="ville"], select[data-itin][data-champ="nuitA"]').forEach(sel => {
    const val = sel.value;
    const idx = parseInt(sel.dataset.itin, 10);
    const champ = sel.dataset.champ;
    const courant = state.itineraire.lignes[idx][champ] || val || '';
    let opts = `<option value=""></option>`;
    villes.forEach(c => {
      opts += `<option ${c === courant ? 'selected' : ''}>${escapeAttr(c)}</option>`;
    });
    if (courant && villes.indexOf(courant) === -1) {
      opts += `<option selected>${escapeAttr(courant)}</option>`;
    }
    sel.innerHTML = opts;
  });
}

/* ---------- MON ITINÉRAIRE ---------- */

function renderItineraire() {
  const el = $('#tab-itineraire');
  const J = joursCalendaires();
  const N = nuitsCalendaires();
  const nuitsReparties = sommeNuitsReparties();
  const activiteReelle = joursActiviteReels();
  const villes = destinationsSaisies();
  const { locked, blocIndex } = blocsNuits();

  const optionsVille = (val) => {
    let opts = `<option value=""></option>`;
    villes.forEach(c => {
      opts += `<option ${c === val ? 'selected' : ''}>${escapeAttr(c)}</option>`;
    });
    if (val && villes.indexOf(val) === -1) {
      opts += `<option selected>${escapeAttr(val)}</option>`;
    }
    return opts;
  };

  const optionsListe = (liste, val) => {
    let opts = `<option value=""></option>`;
    liste.forEach(c => {
      opts += `<option ${c === val ? 'selected' : ''}>${escapeAttr(c)}</option>`;
    });
    if (val && liste.indexOf(val) === -1) {
      opts += `<option selected>${escapeAttr(val)}</option>`;
    }
    return opts;
  };

  const PALETTE = 6;
  let rows = '';
  for (let i = 0; i < J; i++) {
    const l = state.itineraire.lignes[i];
    const numJour = i + 1;
    const dateJour = state.itineraire.dateArrivee ? addDays(state.itineraire.dateArrivee, i) : '';
    const disp = disponibiliteLigne(i);
    const clsDisp = disp === 0.5 ? 'c-yellow c-bold' : 'c-grey';

    const prec = i > 0 ? state.itineraire.lignes[i - 1] : null;
    let clsNuit = '';
    if (l.nuitA && prec && l.nuitA !== prec.nuitA) clsNuit = 'c-red c-bold';
    else if (l.nuitA && prec && l.nuitA === prec.nuitA) clsNuit = 'c-blue';

    const clsRole = l.role === 'Base' ? 'c-blue'
      : l.role === 'Étape' ? 'c-yellow'
      : l.role === 'Excursion' ? 'c-green' : '';

    const estVerrouille = locked.has(i);

    const idxBloc = blocIndex.has(i) ? (blocIndex.get(i) % PALETTE) : null;
    const clsBloc = idxBloc !== null ? ('bloc-' + idxBloc) : '';

    const clsNuits = clsBloc + (estVerrouille ? ' nuits-locked' : '');

    let clsReserver = '';
    if (l.aReserver) {
      const dt = parseDate(l.aReserver);
      if (dt) {
        const aujourdhui = new Date();
        aujourdhui.setHours(0, 0, 0, 0);
        const seuil = new Date(aujourdhui.getTime() + 7 * 86400000);
        clsReserver = dt <= seuil ? 'c-red c-bold' : 'c-green';
      }
    }

    let cellNuitsHtml;
    if (estVerrouille) {
      const valeur = l.nbNuits !== '' ? l.nbNuits : '';
      cellNuitsHtml = `<span>${escapeAttr(valeur)}</span>`;
    } else {
      const max = Math.max(0, N - (nuitsReparties - (parseInt(l.nbNuits, 10) || 0)));
      cellNuitsHtml = `<input type="number" class="num" min="0" max="${max}" step="1" data-itin="${i}" data-champ="nbNuits" value="${escapeAttr(l.nbNuits)}" aria-label="Nombre de nuits jour ${numJour}">`;
    }

    rows += `
      <tr>
        <td>${numJour}</td>
        <td>${dateJour ? formatDateFr(dateJour, true) : ''}</td>
        <td class="left auto-w ${clsBloc}">
          <select data-itin="${i}" data-champ="ville" aria-label="Ville visitée jour ${numJour}">${optionsVille(l.ville)}</select>
        </td>
        <td class="${clsBloc} auto-w">
          <select data-itin="${i}" data-champ="nuitA" aria-label="Nuit à jour ${numJour}">${optionsVille(l.nuitA)}</select>
        </td>
        <td class="${clsNuits}">${cellNuitsHtml}</td>
        <td class="left auto-w">
          <select data-itin="${i}" data-champ="hebergement" aria-label="Type d'hébergement jour ${numJour}">${optionsListe(LISTES.hebergement, l.hebergement)}</select>
        </td>
        <td class="left wide"><input type="text" data-itin="${i}" data-champ="programme" value="${escapeAttr(l.programme)}" aria-label="Programme jour ${numJour}"></td>
        <td class="left auto-w">
          <select data-itin="${i}" data-champ="transport" aria-label="Transport jour ${numJour}">${optionsListe(LISTES.transport, l.transport)}</select>
        </td>
        <td><input type="text" data-itin="${i}" data-champ="dureeTransport" placeholder="HH:MM" value="${escapeAttr(l.dureeTransport)}" aria-label="Durée transport jour ${numJour}"></td>
        <td class="left wide"><input type="text" data-itin="${i}" data-champ="remarques" value="${escapeAttr(l.remarques)}" aria-label="Remarques jour ${numJour}"></td>
        <td class="${clsRole} auto-w">
          <select data-itin="${i}" data-champ="role" aria-label="Rôle jour ${numJour}">${optionsListe(LISTES.role, l.role)}</select>
        </td>
        <td class="${clsDisp}">${disp === '' ? '' : disp.toLocaleString('fr-FR', { maximumFractionDigits: 1 })}</td>
        <td class="auto-w">
          <select data-itin="${i}" data-champ="bagages" aria-label="Bagages jour ${numJour}">${optionsListe(LISTES.bagages, l.bagages)}</select>
        </td>
        <td class="${clsReserver}"><input type="date" data-itin="${i}" data-champ="aReserver" value="${escapeAttr(l.aReserver)}" aria-label="À réserver avant le jour ${numJour}"></td>
      </tr>
    `;
  }

  const suiviOk = N > 0 && nuitsReparties === N;

  el.innerHTML = `
    <h2>Mon itinéraire</h2>
    <p class="note">Un jour = une ligne. Choisissez vos étapes, vos nuits et les expériences qui vous font envie.</p>

    <div class="params">
      <label>Date d'arrivée
        <input type="date" id="date-arrivee" value="${escapeAttr(state.itineraire.dateArrivee)}">
      </label>
      <label>Date de départ
        <input type="date" id="date-depart" value="${escapeAttr(state.itineraire.dateDepart)}">
      </label>
      <label>Durée (jours) — si dates vides
        <input type="number" id="duree-manuelle" min="1" max="${MAX_JOURS}" value="${escapeAttr(state.itineraire.dureeManuelle)}">
      </label>
      <label>Jours
        <span class="readonly" id="info-jours">${J}</span>
      </label>
      <label>Nuits
        <span class="readonly" id="info-nuits">${N}</span>
      </label>
      <label>Jours d'activité réels
        <span class="readonly" id="info-activite">${activiteReelle.toLocaleString('fr-FR', { maximumFractionDigits: 1 })}</span>
      </label>
    </div>

    <div class="track-bar ${suiviOk ? 'ok' : ''}" id="track-bar">
      MON VOYAGE • NUITS RÉPARTIES : ${nuitsReparties} / ${N} • À RÉPARTIR : ${N - nuitsReparties} • JOURS D'ACTIVITÉ RÉELS : ${activiteReelle.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} / ${J} JOURS CALENDAIRES
    </div>

    <details class="card" style="margin:.4rem 0;">
      <summary style="cursor:pointer;font-weight:700;">Aide sur les colonnes</summary>
      <ul>
        <li><strong>Nombre Nuits</strong> — Saisissez un nombre X sur la première ligne d'un bloc de même « Nuit à » : la ville est automatiquement propagée sur les X-1 jours suivants et les champs « Nombre Nuits » correspondants sont verrouillés (même couleur que le bloc).</li>
        <li><strong>Plafond</strong> — La somme des « Nombre Nuits » ne peut pas dépasser le total réel de nuits du voyage (Nuits = Jours − 1). Toute saisie au-delà est ramenée automatiquement au maximum disponible.</li>
        <li><strong>Couleurs par bloc</strong> — Chaque bloc consécutif de « Nuit à » reçoit une teinte différente, appliquée à « Ville visitée », « Nuit à » et « Nombre Nuits ».</li>
        <li><strong>Type d'hébergement</strong> — Ryokan, Hôtel, Auberge, Autre. Saisie libre autorisée.</li>
        <li><strong>Rôle</strong> — Base : plusieurs nuits, on rayonne autour sans défaire ses valises. Étape : 1 à 2 nuits pour une expérience précise. Excursion : aller-retour dans la journée, sans changer d'hébergement.</li>
        <li><strong>Disponibilité</strong> — Calculée automatiquement : 0,5 pour le jour d'arrivée, le jour de départ, ou un jour de transfert avec changement d'hébergement (sauf excursion). 1 sinon. Une excursion reste un jour plein.</li>
        <li><strong>Bagages</strong> — Coin locker (consigne en gare, pratique pour une demi-journée) ou Takuhaibin (transporteur de bagages d'hôtel à hôtel, idéal pour les étapes fréquentes).</li>
        <li><strong>À réserver avant le</strong> — Shinkansen : réservation ouverte 1 mois avant. Parcs à thème : environ 2 mois avant. Shibuya Sky : 14 jours avant. La cellule passe en rouge si l'échéance est proche (≤ 7 jours) ou dépassée.</li>
      </ul>
    </details>

    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Jour</th>
            <th>Date</th>
            <th>Ville visitée</th>
            <th>Nuit à</th>
            <th>Nombre Nuits</th>
            <th>Type d'hébergement</th>
            <th>Programme / idées</th>
            <th>Transport utilisé</th>
            <th>Durée transport</th>
            <th>Remarques</th>
            <th>Rôle</th>
            <th>Disponibilité</th>
            <th>Bagages</th>
            <th>À réserver avant le</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `;

  el.querySelector('#date-arrivee').addEventListener('change', (e) => {
    state.itineraire.dateArrivee = e.target.value;
    plafonnerNuitsReparties();
    propagerToutesLesVilles();
    sauvegarder();
    renderItineraire();
  });
  el.querySelector('#date-depart').addEventListener('change', (e) => {
    state.itineraire.dateDepart = e.target.value;
    plafonnerNuitsReparties();
    propagerToutesLesVilles();
    sauvegarder();
    renderItineraire();
  });
  el.querySelector('#duree-manuelle').addEventListener('change', (e) => {
    state.itineraire.dureeManuelle = e.target.value;
    plafonnerNuitsReparties();
    propagerToutesLesVilles();
    sauvegarder();
    renderItineraire();
  });

  el.querySelectorAll('[data-itin]').forEach(input => {
    input.addEventListener('change', (e) => {
      const i = parseInt(e.target.dataset.itin, 10);
      const champ = e.target.dataset.champ;
      let val = e.target.value;

      if (champ === 'nbNuits') {
        const N = nuitsCalendaires();
        const x = val === '' ? '' : parseInt(val, 10);
        if (x !== '' && x > 0) {
          const totalAvant = sommeNuitsReparties() - (parseInt(state.itineraire.lignes[i].nbNuits, 10) || 0);
          const reste = Math.max(0, N - totalAvant);
          if (x > reste) {
            state.itineraire.lignes[i].nbNuits = reste > 0 ? reste : '';
            alert(`Plafond atteint : il ne reste que ${reste} nuit(s) disponibles sur un total de ${N}.`);
          } else {
            state.itineraire.lignes[i].nbNuits = x;
          }
        } else {
          state.itineraire.lignes[i].nbNuits = '';
        }
        plafonnerNuitsReparties();
        propagerVilleSurNuits(i);
      } else if (champ === 'nuitA') {
        state.itineraire.lignes[i].nuitA = val;
        // Propagation si la ligne porte déjà un X > 0
        const x = parseInt(state.itineraire.lignes[i].nbNuits, 10);
        if (!isNaN(x) && x > 0) {
          propagerVilleSurNuits(i);
        }
      } else {
        state.itineraire.lignes[i][champ] = val;
      }
      sauvegarder();
      renderItineraire();
    });
  });
}

function addDays(iso, n) {
  const dt = parseDate(iso);
  if (!dt) return '';
  dt.setDate(dt.getDate() + n);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/* ---------- BUDGET & JR PASS ---------- */

function renderBudget() {
  const el = $('#tab-budget');
  const totalQuotidien = totalBudgetQuotidien();
  const totalT = totalTrajets();
  const passPrix = prixPassChoisi();
  const dureePass = state.budget.dureePassChoisie;
  const taux = parseFloat(state.budget.taux) || TAUX_YEN_DEFAUT;
  const postes = postesBudgetComplets();

  let rowsA = '';
  postes.forEach((p, i) => {
    const sousTotal = (p.montant || 0) * (p.jours || 0);
    const idxManuel = p.auto ? null : p.idxManuel;
    rowsA += `
      <tr data-post-row="${i}">
        <td class="left auto-w"><input type="text" data-post="${i}" data-champ="ville" value="${escapeAttr(p.ville)}" ${p.auto ? 'readonly' : ''} aria-label="Ville ${i + 1}"></td>
        <td class="left auto-w"><input type="text" data-post="${i}" data-champ="poste" value="${escapeAttr(p.poste)}" ${p.auto ? 'readonly' : ''} aria-label="Poste ${i + 1}"></td>
        <td><input type="number" class="num" min="0" step="1" data-post="${i}" data-champ="montant" value="${escapeAttr(p.montant)}" aria-label="Budget par jour ${i + 1}"></td>
        <td>
          <div class="nb-stepper">
            <button type="button" data-step="${i}" data-dir="-1" aria-label="Diminuer le nombre de jours ${i + 1}">−</button>
            <input type="number" min="0" step="1" data-post="${i}" data-champ="jours" value="${escapeAttr(p.jours)}" ${p.auto ? 'readonly' : ''} aria-label="Nombre de jours ${i + 1}">
            <button type="button" data-step="${i}" data-dir="1" aria-label="Augmenter le nombre de jours ${i + 1}">+</button>
          </div>
        </td>
        <td>${sousTotal.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })}</td>
        <td>
          ${p.auto
            ? `<span class="note" title="Généré depuis l'itinéraire">auto</span>`
            : `<button class="btn btn-small btn-danger" data-suppr-manuel="${idxManuel}" aria-label="Supprimer la ligne ${i + 1}">✕</button>`}
        </td>
      </tr>
    `;
  });
  if (postes.length === 0) {
    rowsA = `<tr><td colspan="6" class="left note" style="text-align:center;">Aucune ville de nuit dans l'itinéraire pour l'instant. Remplissez la colonne « Nuit à » de l'onglet Mon itinéraire, ou ajoutez un poste manuel ci-dessous.</td></tr>`;
  }

  let rowsB = '';
  state.budget.trajets.forEach((t, i) => {
    rowsB += `
      <tr>
        <td class="left auto-w"><input type="text" data-traj="${i}" data-champ="trajet" value="${escapeAttr(t.trajet)}" aria-label="Trajet ${i + 1}"></td>
        <td class="left auto-w"><input type="text" data-traj="${i}" data-champ="type" value="${escapeAttr(t.type)}" aria-label="Type de train ${i + 1}"></td>
        <td><input type="number" class="num" min="0" step="1" data-traj="${i}" data-champ="prix" value="${escapeAttr(t.prix)}" aria-label="Prix ${i + 1}"></td>
      </tr>
    `;
  });

  let comparatifHtml = '';
  if (passPrix === null) {
    comparatifHtml = `
      <div class="comparatif neutral">
        COMPARATIF : billets à l'unité = ${formatEuros(totalT)} • Prix du JR Pass non renseigné pour cette durée
      </div>
    `;
  } else {
    const passAvantageux = totalT > passPrix;
    comparatifHtml = `
      <div class="comparatif ${passAvantageux ? 'green' : 'red'}">
        COMPARATIF : billets à l'unité = ${formatEuros(totalT)} • JR Pass (${dureePass}) = ${formatEuros(passPrix)} • ${passAvantageux ? 'LE JR PASS EST PLUS AVANTAGEUX' : 'LES BILLETS À L\'UNITÉ SONT PLUS AVANTAGEUX'}
      </div>
    `;
  }

  const tarifs = state.budget.tarifsPass;
  const prix7 = (parseFloat(tarifs['7 jours']) || 0) / taux;
  const prix14 = (parseFloat(tarifs['14 jours']) || 0) / taux;
  const prix21 = (parseFloat(tarifs['21 jours']) || 0) / taux;

  el.innerHTML = `
    <h2>Budget &amp; JR Pass</h2>
    <p class="note">Chapitre 1 du guide : budget quotidien en euros par région, puis comparatif JR Pass vs billets à l'unité. Tous les montants sont en €.</p>

    <div class="params">
      <label>Taux indicatif (¥ pour 1 €)
        <input type="number" id="taux-yen" min="1" step="1" value="${escapeAttr(state.budget.taux)}">
      </label>
    </div>
    <p class="note">Les tarifs du guide donnés en ¥ (JR Pass 7 jours = 53 000 ¥, 14 jours = 84 000 ¥, 21 jours = 105 000 ¥) sont convertis en € à partir de ce taux. Modifiez-le si besoin.</p>

    <h3>A. Budget quotidien estimé — en euros, par région</h3>
    <p class="note">Ce tableau se pré-remplit automatiquement à partir des colonnes « Nuit à » et « Nombre Nuits » de l'itinéraire.
    Les montants « Budget / jour » sont à 0 € : à vous de saisir vos estimations (repères du guide : 120 à 180 € / jour / personne pour un voyage confortable en autonomie, base chambre double ; hôtel d'affaires 80–130 € la nuit pour deux ; ryokan 300–500 € la nuit pour deux ; déjeuner 6–10 € ; dîner izakaya 20–35 €).</p>

    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Ville</th>
            <th>Poste de dépense</th>
            <th>Budget / jour (€)</th>
            <th>Nombre de jours</th>
            <th>Sous-total (€)</th>
            <th></th>
          </tr>
        </thead>
        <tbody>${rowsA}</tbody>
        <tfoot>
          <tr>
            <td colspan="4" style="text-align:right;font-weight:700;background:var(--header-bg);">Total budget quotidien estimé</td>
            <td style="font-weight:700;background:var(--header-bg);">${formatEuros(totalQuotidien)}</td>
            <td style="background:var(--header-bg);"></td>
          </tr>
        </tfoot>
      </table>
    </div>

    <div class="add-poste-panel" id="add-poste-panel">
      <label>Ville
        <input type="text" id="new-poste-region" placeholder="ex. Tokyo" list="liste-regions">
      </label>
      <datalist id="liste-regions">
        ${postes.map(p => `<option>${escapeAttr(p.ville)}</option>`).join('')}
      </datalist>
      <label>Poste de dépense
        <select id="new-poste-poste">
          ${LISTES.postesBudget.map(p => `<option>${p}</option>`).join('')}
        </select>
      </label>
      <label>Budget / jour (€)
        <input type="number" id="new-poste-montant" min="0" step="1" value="">
      </label>
      <label>Nombre de jours
        <input type="number" id="new-poste-jours" min="0" step="1" value="1">
      </label>
      <button class="btn" id="btn-ajouter-post">+ Ajouter un poste</button>
    </div>

    <h3>B. JR Pass vs billets à l'unité — montants en €</h3>
    <div class="navitime-link">
      <a href="https://japantravel.navitime.com/fr/area/jp/route/" target="_blank" rel="noopener">
        Calculer vos déplacements avec Navitime
      </a>
    </div>
    <p class="note">Le JR Pass national ne permet pas de monter dans les Nozomi et Mizuho (les Shinkansen les plus rapides sur Tōkaidō/Sanyō).
    Il ne couvre pas non plus les métros urbains (Tokyo Metro, Osaka Metro) ni les lignes privées.
    Intégrez ces coûts à part dans votre calcul réel.</p>

    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Trajet</th>
            <th>Type de train</th>
            <th>Prix billet normal (€)</th>
          </tr>
        </thead>
        <tbody>${rowsB}</tbody>
        <tfoot>
          <tr>
            <td colspan="2" style="text-align:right;font-weight:700;background:var(--header-bg);">Total billets à l'unité</td>
            <td style="font-weight:700;background:var(--header-bg);">${formatEuros(totalT)}</td>
          </tr>
        </tfoot>
      </table>
    </div>

    <h3>Tarifs JR Pass national 2026 (classe ordinaire, adulte) — en €</h3>
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Durée du pass</th>
            <th>Tarif en ¥ (2026)</th>
            <th>Prix (€)</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>7 jours</td>
            <td>53 000 ¥</td>
            <td>${formatEuros(prix7)}</td>
          </tr>
          <tr>
            <td>14 jours</td>
            <td>84 000 ¥</td>
            <td>${formatEuros(prix14)}</td>
          </tr>
          <tr>
            <td>21 jours</td>
            <td>105 000 ¥</td>
            <td>${formatEuros(prix21)}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="params">
      <label>Durée de pass choisie pour la comparaison
        <select id="duree-pass">
          ${['7 jours', '14 jours', '21 jours'].map(d => `<option ${d === dureePass ? 'selected' : ''}>${d}</option>`).join('')}
        </select>
      </label>
      <label>Prix du JR Pass choisi
        <span class="readonly">${passPrix === null ? '—' : formatEuros(passPrix)}</span>
      </label>
    </div>

    ${comparatifHtml}

    <p class="note">Rappel du guide : un aller-retour Tokyo–Kyoto en Shinkansen, place réservée, coûte environ 28 000 ¥
    (soit ≈ ${formatEuros(28000 / taux)}). Un pass 7 jours à 53 000 ¥ ne devient donc rentable
    que si vous ajoutez, dans la même semaine, une extension significative. Pour un circuit concentré sur une seule région,
    les billets à l'unité sont souvent moins chers.</p>
  `;

  el.querySelector('#taux-yen').addEventListener('change', (e) => {
    state.budget.taux = e.target.value === '' ? TAUX_YEN_DEFAUT : parseFloat(e.target.value);
    sauvegarder();
    renderBudget();
  });

  el.querySelectorAll('[data-post]').forEach(input => {
    input.addEventListener('change', (e) => {
      const i = parseInt(e.target.dataset.post, 10);
      const champ = e.target.dataset.champ;
      const p = postes[i];
      if (!p) return;

      if (p.auto) {
        if (champ === 'montant') {
          const val = e.target.value === '' ? '' : parseFloat(e.target.value);
          state.budget.montantsAuto[p.cle] = val === '' ? 0 : (isNaN(val) ? 0 : val);
          sauvegarder();
          renderBudget();
        }
        return;
      }

      const idx = p.idxManuel;
      const manuel = state.budget.postesManuels[idx];
      if (!manuel) return;
      let val = e.target.value;
      if (champ === 'montant' || champ === 'jours') val = val === '' ? '' : parseFloat(val);
      manuel[champ] = val;
      sauvegarder();
      renderBudget();
    });
  });

  el.querySelectorAll('[data-step]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const i = parseInt(e.target.dataset.step, 10);
      const dir = parseInt(e.target.dataset.dir, 10);
      const p = postes[i];
      if (!p || p.auto) return;
      const idx = p.idxManuel;
      const manuel = state.budget.postesManuels[idx];
      if (!manuel) return;
      const courant = parseFloat(manuel.jours);
      const base = isNaN(courant) ? 0 : courant;
      manuel.jours = Math.max(0, base + dir);
      sauvegarder();
      renderBudget();
    });
  });

  el.querySelectorAll('[data-suppr-manuel]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const idx = parseInt(e.target.dataset.supprManuel, 10);
      state.budget.postesManuels.splice(idx, 1);
      sauvegarder();
      renderBudget();
    });
  });

  const btnAjoutPost = el.querySelector('#btn-ajouter-post');
  if (btnAjoutPost) {
    btnAjoutPost.addEventListener('click', () => {
      const ville = el.querySelector('#new-poste-region').value.trim();
      const poste = el.querySelector('#new-poste-poste').value;
      const montantStr = el.querySelector('#new-poste-montant').value;
      const joursStr = el.querySelector('#new-poste-jours').value;
      const montant = montantStr === '' ? 0 : parseFloat(montantStr);
      const jours = joursStr === '' ? 1 : parseFloat(joursStr);

      if (!ville) { alert('Indiquez une ville.'); return; }
      if (isNaN(montant) || montant < 0) { alert('Le budget / jour doit être un nombre positif.'); return; }
      if (isNaN(jours) || jours < 0) { alert('Le nombre de jours doit être un nombre positif.'); return; }
      state.budget.postesManuels.push({ ville, poste, montant, jours });
      sauvegarder();
      renderBudget();
    });
  }

  el.querySelectorAll('[data-traj]').forEach(input => {
    input.addEventListener('change', (e) => {
      const i = parseInt(e.target.dataset.traj, 10);
      const champ = e.target.dataset.champ;
      let val = e.target.value;
      if (champ === 'prix') val = val === '' ? '' : parseFloat(val);
      state.budget.trajets[i][champ] = val;
      sauvegarder();
      renderBudget();
    });
  });

  el.querySelector('#duree-pass').addEventListener('change', (e) => {
    state.budget.dureePassChoisie = e.target.value;
    sauvegarder();
    renderBudget();
  });
}

/* ---------- EXEMPLE ---------- */

function renderExemple() {
  const el = $('#tab-exemple');
  el.innerHTML = `
    <h2>Exemple</h2>
    <div style="text-align:center;">
      <span class="badge-exemple">EXEMPLE — ITINÉRAIRE FICTIF (à ne pas recopier)</span>
    </div>

    <div class="card">
      <h3>Destinations</h3>
      <div class="table-wrap">
        <table>
          <thead>
            <tr><th>Destination envisagée</th><th>Priorité</th><th>Durée envisagée (jours)</th><th>Décision</th></tr>
          </thead>
          <tbody>
            <tr><td class="left">Tokyo</td><td>Indispensable</td><td>2</td><td class="c-green">Conserver</td></tr>
            <tr><td class="left">Hakone</td><td>Souhaitée</td><td>1</td><td class="c-yellow">À décider</td></tr>
            <tr><td class="left">Nikko</td><td>Optionnelle</td><td>1</td><td class="c-red">Retirer</td></tr>
            <tr><td class="left">Kyoto</td><td>Indispensable</td><td>5</td><td class="c-green">Conserver</td></tr>
            <tr><td class="left">Osaka</td><td>Souhaitée</td><td>2</td><td class="c-yellow">À décider</td></tr>
          </tbody>
        </table>
      </div>
    </div>

    <div class="card">
      <h3>Itinéraire (7 jours)</h3>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Jour</th><th>Date</th><th>Ville visitée</th><th>Nuit à</th><th>Nombre Nuits</th>
              <th>Type d'hébergement</th><th>Programme / idées</th><th>Transport utilisé</th><th>Durée transport</th>
              <th>Remarques</th><th>Rôle</th><th>Disponibilité</th><th>Bagages</th><th>À réserver avant le</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>1</td><td>dim. 04/04</td><td class="left">Tokyo</td><td>Tokyo</td><td class="c-blue c-bold">2</td>
              <td class="left">Hôtel</td>
              <td class="left">Asakusa, Skytree</td><td class="left"></td><td></td><td class="left"></td>
              <td class="c-blue">Base</td><td class="c-yellow c-bold">0,5</td><td>Coin locker</td><td></td>
            </tr>
            <tr>
              <td>2</td><td>lun. 05/04</td><td class="left">Tokyo</td><td class="c-blue">Tokyo</td><td></td>
              <td></td>
              <td class="left">Shinjuku, Shibuya</td><td class="left"></td><td></td><td class="left"></td>
              <td class="c-blue">Base</td><td class="c-grey">1</td><td></td><td></td>
            </tr>
            <tr>
              <td>3</td><td>mar. 06/04</td><td class="left">Hakone</td><td class="c-red c-bold">Hakone</td><td class="c-blue c-bold">1</td>
              <td class="left">Ryokan</td>
              <td class="left">Lac Ashi, bateau pirate</td><td class="left">Train</td><td>02:00</td>
              <td class="left">Prendre Hakone free pass</td>
              <td class="c-yellow">Étape</td><td class="c-yellow c-bold">0,5</td><td>Takuhaibin</td><td></td>
            </tr>
            <tr>
              <td>4</td><td>mer. 07/04</td><td class="left">Kyoto</td><td class="c-red c-bold">Kyoto</td><td class="c-blue c-bold">3</td>
              <td class="left">Hôtel</td>
              <td class="left">Arashiyama, Gion</td><td class="left">Shinkansen</td><td>03:00</td>
              <td class="left"></td>
              <td class="c-blue">Base</td><td class="c-yellow c-bold">0,5</td><td></td><td></td>
            </tr>
            <tr>
              <td>5</td><td>jeu. 08/04</td><td class="left">Kyoto</td><td class="c-blue">Kyoto</td><td></td>
              <td></td>
              <td class="left">Fushimi Inari</td><td class="left"></td><td></td>
              <td class="left">Quartier des brasseries ?</td>
              <td class="c-blue">Base</td><td class="c-grey">1</td><td></td><td></td>
            </tr>
            <tr>
              <td>6</td><td>ven. 09/04</td><td class="left">Kyoto</td><td class="c-blue">Kyoto</td><td></td>
              <td></td>
              <td class="left">Chemin de la philosophie</td><td class="left"></td><td></td><td class="left"></td>
              <td class="c-blue">Base</td><td class="c-grey">1</td><td></td><td></td>
            </tr>
            <tr>
              <td>7</td><td>sam. 10/04</td><td class="left">Osaka</td><td class="c-blue">Kyoto</td><td></td>
              <td></td>
              <td class="left">Chateau Osaka, Dôtonbori</td><td class="left">Train</td><td>00:45</td>
              <td class="left">Excursion depuis Kyoto (JR Special Rapid, ~30 min), pas de nouvelle nuit</td>
              <td class="c-green">Excursion</td><td class="c-yellow c-bold">0,5</td><td></td><td></td>
            </tr>
          </tbody>
        </table>
      </div>
      <p class="note">Jours d'activité réels : 0,5 + 1 + 0,5 + 0,5 + 1 + 1 + 0,5 = 5 sur 7 jours calendaires.
      Le jour 7 est un jour de départ (0,5) et reste une excursion : le rôle « Excursion » ne change pas l'hébergement.</p>
    </div>

    <div class="card">
      <h3>Trajets (billets à l'unité)</h3>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Trajet</th><th>Type de train</th><th>Prix billet normal (€)</th></tr></thead>
          <tbody>
            <tr><td class="left">Tokyo → Hakone (aller-retour)</td><td class="left">Odakyu Romancecar</td><td>28 €</td></tr>
            <tr><td class="left">Hakone → Kyoto</td><td class="left">Shinkansen</td><td>76 €</td></tr>
            <tr><td class="left">Kyoto → Osaka (aller-retour)</td><td class="left">JR Special Rapid</td><td>9 €</td></tr>
            <tr><td class="left">Kyoto → Tokyo (retour)</td><td class="left">Shinkansen</td><td>80 €</td></tr>
          </tbody>
          <tfoot>
            <tr>
              <td colspan="2" style="text-align:right;font-weight:700;background:var(--header-bg);">Total billets à l'unité</td>
              <td style="font-weight:700;background:var(--header-bg);">193 €</td>
            </tr>
          </tfoot>
        </table>
      </div>
      <p class="note">Avec un taux de 170 ¥/€, le JR Pass 7 jours coûte ≈ 312 €. Les billets à l'unité (193 €) sont plus avantageux
      pour cet itinéraire concentré sur Tokyo–Kyoto–Osaka.</p>
    </div>
  `;
}

/* ----------------------------- EXPORT / IMPORT --------------------------- */

function formatEuros(n) {
  const val = isNaN(n) ? 0 : n;
  return val.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
}

function escapeAttr(s) {
  if (s === null || s === undefined) return '';
  return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function telecharger(nom, contenu, type) {
  const blob = new Blob([contenu], { type: type || 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nom;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function exporterJSON() {
  telecharger('construire-son-itineraire.json', JSON.stringify(state, null, 2), 'application/json');
}

function importerJSON(file) {
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const parsed = JSON.parse(e.target.result);
      const base = etatInitial();
      state = Object.assign(base, parsed);
      if (!state.itineraire.lignes || state.itineraire.lignes.length !== MAX_JOURS) {
        state.itineraire.lignes = creerLignesVides();
      } else {
        state.itineraire.lignes = state.itineraire.lignes.map(l => ({
          ville: l.ville || '',
          nuitA: l.nuitA || '',
          nbNuits: l.nbNuits || '',
          hebergement: l.hebergement || '',
          programme: l.programme || '',
          transport: l.transport || '',
          dureeTransport: l.dureeTransport || '',
          remarques: l.remarques || '',
          role: l.role || '',
          bagages: l.bagages || '',
          aReserver: l.aReserver || ''
        }));
      }
      const b = state.budget || {};
      if (!Array.isArray(b.postesManuels)) {
        b.postesManuels = [];
        if (Array.isArray(b.postes)) {
          b.postes.forEach(p => {
            if (estAncienPostePredefini(p)) return;
            b.postesManuels.push({
              ville: p.region || p.ville || '',
              poste: p.poste || '',
              montant: p.montant === '' || p.montant === undefined ? 0 : Number(p.montant),
              jours: p.jours === '' || p.jours === undefined ? 1 : Number(p.jours)
            });
          });
        }
      }
      delete b.postes;
      if (!b.montantsAuto || typeof b.montantsAuto !== 'object') b.montantsAuto = {};
      if (!b.trajets || b.trajets.length !== MAX_TRAJETS) b.trajets = creerTrajetsVides();
      state.budget = b;

      plafonnerNuitsReparties();
      propagerToutesLesVilles();
      sauvegarder();
      renderAll();
      alert('Import réussi.');
    } catch (err) {
      alert('Fichier JSON invalide.');
    }
  };
  reader.readAsText(file);
}

function csvEscape(v) {
  if (v === null || v === undefined) return '';
  const s = String(v);
  if (s.includes(';') || s.includes('"') || s.includes('\n')) {
    return '"' + s.replace(/"/g, '""') + '"';
  }
  return s;
}

function exporterCSVDestinations() {
  const lignes = [['Destination envisagée', 'Priorité', 'Durée envisagée (jours)', 'Décision']];
  state.destinations.forEach(d => {
    lignes.push([d.nom, d.priorite, d.duree, d.decision]);
  });
  telecharger('destinations.csv', lignes.map(l => l.map(csvEscape).join(';')).join('\n'), 'text/csv;charset=utf-8');
}

function exporterCSVItineraire() {
  const J = joursCalendaires();
  const lignes = [['Jour', 'Date', 'Ville visitée', 'Nuit à', 'Nombre Nuits', "Type d'hébergement",
    'Programme / idées', 'Transport utilisé', 'Durée transport', 'Remarques', 'Rôle', 'Disponibilité',
    'Bagages', 'À réserver avant le']];
  for (let i = 0; i < J; i++) {
    const l = state.itineraire.lignes[i];
    const dateJour = state.itineraire.dateArrivee ? addDays(state.itineraire.dateArrivee, i) : '';
    const disp = disponibiliteLigne(i);
    lignes.push([
      i + 1,
      dateJour ? formatDateCourt(dateJour) : '',
      l.ville, l.nuitA, l.nbNuits, l.hebergement, l.programme, l.transport, l.dureeTransport,
      l.remarques, l.role, disp, l.bagages, l.aReserver
    ]);
  }
  telecharger('itineraire.csv', lignes.map(l => l.map(csvEscape).join(';')).join('\n'), 'text/csv;charset=utf-8');
}

function exporterCSVBudget() {
  const lignes = [['Section', 'Détail', 'Montant (€)']];
  postesBudgetComplets().forEach(p => {
    const total = (p.montant || 0) * (p.jours || 0);
    lignes.push([p.ville, p.poste + ' (' + (p.jours || 0) + ' j)', total]);
  });
  lignes.push(['Total budget quotidien', '', totalBudgetQuotidien()]);
  state.budget.trajets.forEach(t => {
    if (t.trajet || t.prix) {
      lignes.push(['Trajet', t.trajet + ' (' + t.type + ')', parseFloat(t.prix) || 0]);
    }
  });
  lignes.push(['Total billets à l\'unité', '', totalTrajets()]);
  telecharger('budget.csv', lignes.map(l => l.map(csvEscape).join(';')).join('\n'), 'text/csv;charset=utf-8');
}

/* ----------------------------- EXPORT XLSX ------------------------------- */

function exporterXLSX() {
  if (typeof XLSX === 'undefined') {
    alert("La bibliothèque XLSX n'est pas chargée. Vérifiez votre connexion au premier chargement.");
    return;
  }

  const wb = XLSX.utils.book_new();
  const J = joursCalendaires();
  const taux = parseFloat(state.budget.taux) || TAUX_YEN_DEFAUT;

  const destData = [['Destination envisagée', 'Priorité', 'Durée envisagée (jours)', 'Décision']];
  state.destinations.forEach(d => {
    destData.push([d.nom || '', d.priorite || '', d.duree === '' ? '' : d.duree, d.decision || '']);
  });
  const wsDest = XLSX.utils.aoa_to_sheet(destData);
  wsDest['!cols'] = [{ wch: 28 }, { wch: 16 }, { wch: 22 }, { wch: 16 }];
  XLSX.utils.book_append_sheet(wb, wsDest, 'Destinations');

  const itinData = [[
    'Jour', 'Date', 'Ville visitée', 'Nuit à', 'Nombre Nuits', "Type d'hébergement",
    'Programme / idées', 'Transport utilisé', 'Durée transport',
    'Remarques', 'Rôle', 'Disponibilité', 'Bagages', 'À réserver avant le'
  ]];
  for (let i = 0; i < J; i++) {
    const l = state.itineraire.lignes[i];
    const dateJour = state.itineraire.dateArrivee ? addDays(state.itineraire.dateArrivee, i) : '';
    const disp = disponibiliteLigne(i);
    itinData.push([
      i + 1,
      dateJour ? formatDateCourt(dateJour) : '',
      l.ville || '', l.nuitA || '',
      l.nbNuits === '' ? '' : l.nbNuits,
      l.hebergement || '',
      l.programme || '', l.transport || '', l.dureeTransport || '',
      l.remarques || '', l.role || '',
      disp === '' ? '' : disp,
      l.bagages || '',
      l.aReserver || ''
    ]);
  }
  const wsItin = XLSX.utils.aoa_to_sheet(itinData);
  wsItin['!cols'] = [
    { wch: 6 }, { wch: 12 }, { wch: 18 }, { wch: 18 }, { wch: 10 },
    { wch: 18 }, { wch: 30 }, { wch: 16 }, { wch: 12 }, { wch: 24 },
    { wch: 12 }, { wch: 12 }, { wch: 16 }, { wch: 16 }
  ];
  XLSX.utils.book_append_sheet(wb, wsItin, 'Itinéraire');

  const budgetData = [];
  budgetData.push(['A. Budget quotidien estimé — en euros, par région']);
  budgetData.push(['Ville', 'Poste de dépense', 'Budget / jour (€)', 'Nombre de jours', 'Sous-total (€)']);
  postesBudgetComplets().forEach(p => {
    const m = p.montant || 0;
    const j = p.jours || 0;
    budgetData.push([p.ville || '', p.poste || '', m, j, m * j]);
  });
  budgetData.push(['Total budget quotidien', '', '', '', totalBudgetQuotidien()]);
  budgetData.push([]);
  budgetData.push(['B. JR Pass vs billets à l\'unité — montants en €']);
  budgetData.push(['Trajet', 'Type de train', 'Prix billet normal (€)']);
  state.budget.trajets.forEach(t => {
    if (t.trajet || t.prix || t.type) {
      budgetData.push([t.trajet || '', t.type || '', parseFloat(t.prix) || 0]);
    }
  });
  budgetData.push(['Total billets à l\'unité', '', totalTrajets()]);
  budgetData.push([]);
  budgetData.push(['Tarifs JR Pass national 2026 (classe ordinaire, adulte) — en €']);
  budgetData.push(['Durée du pass', 'Tarif en ¥ (2026)', 'Prix (€)']);
  budgetData.push(['7 jours', TARIFS_PASS_YEN['7 jours'], TARIFS_PASS_YEN['7 jours'] / taux]);
  budgetData.push(['14 jours', TARIFS_PASS_YEN['14 jours'], TARIFS_PASS_YEN['14 jours'] / taux]);
  budgetData.push(['21 jours', TARIFS_PASS_YEN['21 jours'], TARIFS_PASS_YEN['21 jours'] / taux]);

  const wsBudget = XLSX.utils.aoa_to_sheet(budgetData);
  wsBudget['!cols'] = [{ wch: 24 }, { wch: 24 }, { wch: 18 }, { wch: 16 }, { wch: 16 }];
  XLSX.utils.book_append_sheet(wb, wsBudget, 'Budget');

  XLSX.writeFile(wb, 'construire-son-itineraire.xlsx');
}

function effacerTout() {
  if (!confirm('Effacer toutes les données et revenir à l\'état initial ?')) return;
  localStorage.removeItem(STORAGE_KEY);
  chargerEtat();
  renderAll();
}

/* ----------------------------- INITIALISATION ---------------------------- */

document.addEventListener('DOMContentLoaded', () => {
  chargerEtat();
  plafonnerNuitsReparties();
  propagerToutesLesVilles();
  renderAll();

  $$('.tab').forEach(t => {
    t.addEventListener('click', () => activerOnglet(t.dataset.tab));
  });

  $('#btn-export-json').addEventListener('click', exporterJSON);
  $('#btn-import-json').addEventListener('click', () => $('#file-import').click());
  $('#file-import').addEventListener('change', (e) => {
    if (e.target.files[0]) importerJSON(e.target.files[0]);
    e.target.value = '';
  });
  $('#btn-export-csv-dest').addEventListener('click', exporterCSVDestinations);
  $('#btn-export-csv-itin').addEventListener('click', exporterCSVItineraire);
  $('#btn-export-csv-budget').addEventListener('click', exporterCSVBudget);
  $('#btn-export-xlsx').addEventListener('click', exporterXLSX);
  $('#btn-reset').addEventListener('click', effacerTout);
});
