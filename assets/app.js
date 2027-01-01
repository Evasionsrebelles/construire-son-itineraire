/* ============================================================================
   CONSTRUIRE SON ITINÉRAIRE : Application web statique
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
  transport: ['Train', 'Shinkansen', 'Romancecar', 'Hakone Tozan', 'Funiculaire', 'Téléphérique', 'Croisière', 'Haruka', 'Thunderbird', 'Azusa', 'Bus', 'Avion', 'Métro', 'Voiture'],
  role: ['Base', 'Étape', 'Excursion'],
  bagages: ['Coin locker', 'Takuhaibin', 'Hands-free aéroport', 'Rien de particulier'],
  hebergement: ['Ryokan', "Hôtel d'affaires", 'Hôtel', 'Auberge', 'Autre'],
  postesBudget: ['Hébergement', 'Nourriture', 'Transports locaux', 'Activités / visites', 'Shopping / divers', 'Autre']
};

const TARIFS_PASS_YEN = {
  officiel: { '7 jours': 50000, '14 jours': 80000, '21 jours': 100000 },
  agences: { '7 jours': 53000, '14 jours': 84000, '21 jours': 105000 }
};
const SUGGESTIONS_TERRITOIRES = ['Kantō', 'Tokyo', 'Kamakura', 'Nikkō', 'Hakone', 'Kansai', 'Kyoto', 'Osaka', 'Nara', 'Alpes japonaises', 'Matsumoto', 'Takayama', 'Kanazawa', 'Shirakawa-gō', 'Hiroshima', 'Miyajima (Itsukushima)', 'Shikoku', 'Kyūshū', 'Hokkaidō'];


/* ----------------------------- ÉTAT GLOBAL ------------------------------- */

function etatInitial() {
  return {
    ongletActif: 'aide',
    destinations: [{ nom: '', priorite: 'Souhaitée', duree: '', decision: 'À décider' }],
    itineraire: {
      dateArrivee: '',
      dateDepart: '',
      dureeManuelle: '',
      lignes: []
    },
    budget: {
      taux: TAUX_YEN_DEFAUT,
      postesManuels: [],
      trajets: [],
      canalPass: 'officiel',
      jourActivationPass: 1,
      nombrePersonnes: 2,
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
  for (let i = 0; i < MAX_TRAJETS; i++) t.push({ trajet: '', type: '', prixYen: '', jour: '', couvert: true });
  return t;
}


function normaliserTrajets(trajets) {
  const base = creerTrajetsVides();
  if (!Array.isArray(trajets)) return base;
  return base.map((vide, i) => {
    const t = trajets[i] || {};
    let prixYen = t.prixYen;
    if ((prixYen === undefined || prixYen === '') && t.prix !== undefined && t.prix !== '') {
      const taux = parseFloat(state && state.budget && state.budget.taux) || TAUX_YEN_DEFAUT;
      prixYen = Math.round(parseFloat(t.prix) * taux);
    }
    return { trajet: t.trajet || '', type: t.type || '', prixYen: prixYen === undefined ? '' : prixYen,
      jour: t.jour === undefined ? '' : t.jour, couvert: t.couvert !== false };
  });
}
function normaliserBudget(b) {
  b = b && typeof b === 'object' ? b : {};
  if (!Array.isArray(b.postesManuels)) b.postesManuels = [];
  b.postesManuels = b.postesManuels.map(x => ({ ville: x.ville || x.region || '', poste: x.poste || '',
    montant: x.montant === '' || x.montant === undefined ? 0 : Number(x.montant),
    jours: x.jours === '' || x.jours === undefined ? 1 : Number(x.jours),
    base: x.base === 'pour deux' ? 'pour deux' : 'par personne' }));
  if (!b.montantsAuto || typeof b.montantsAuto !== 'object') b.montantsAuto = {};
  b.trajets = normaliserTrajets(b.trajets);
  delete b.tarifsPass; delete b.postes;
  if (!['officiel', 'agences'].includes(b.canalPass)) b.canalPass = 'officiel';
  b.jourActivationPass = parseInt(b.jourActivationPass, 10) > 0 ? parseInt(b.jourActivationPass, 10) : 1;
  b.nombrePersonnes = parseInt(b.nombrePersonnes, 10) > 0 ? parseInt(b.nombrePersonnes, 10) : 2;
  if (!b.dureePassChoisie) b.dureePassChoisie = '7 jours';
  if (b.taux === undefined || b.taux === '' || isNaN(parseFloat(b.taux)) || parseFloat(b.taux) <= 0) b.taux = TAUX_YEN_DEFAUT;
  return b;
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
      delete b.tarifsPass;
      if (!['officiel', 'agences'].includes(b.canalPass)) b.canalPass = 'officiel';
      b.jourActivationPass = parseInt(b.jourActivationPass, 10) > 0 ? parseInt(b.jourActivationPass, 10) : 1;
      b.nombrePersonnes = parseInt(b.nombrePersonnes, 10) > 0 ? parseInt(b.nombrePersonnes, 10) : 2;
      if (!b.dureePassChoisie) b.dureePassChoisie = '7 jours';
      if (b.taux === undefined || b.taux === '' || isNaN(parseFloat(b.taux))) b.taux = TAUX_YEN_DEFAUT;
      state.budget = normaliserBudget(b);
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

function joursDemandes() {
  const arr = parseDate(state.itineraire.dateArrivee);
  const dep = parseDate(state.itineraire.dateDepart);
  if (arr && dep) return Math.round((dep - arr) / 86400000) + 1;
  const manuel = parseInt(state.itineraire.dureeManuelle, 10);
  return manuel > 0 ? manuel : 0;
}
function messageDates() {
  const arr = parseDate(state.itineraire.dateArrivee);
  const dep = parseDate(state.itineraire.dateDepart);
  if (arr && dep && dep < arr) return 'Dates inversées : la date de départ est avant la date d\'arrivée. Corrigez les dates pour afficher l\'itinéraire.';
  const j = joursDemandes();
  if (j > MAX_JOURS) return 'Voyage de ' + j + ' jours : cet outil affiche au maximum ' + MAX_JOURS + ' jours. Les ' + MAX_JOURS + ' premiers jours sont affichés, sans perte des données saisies.';
  return '';
}
function joursCalendaires() {
  const j = joursDemandes();
  return j > 0 ? Math.min(j, MAX_JOURS) : 0;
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
    .filter(d => d.decision !== 'Retirer')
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
    postes.push({ ville, poste: 'Hébergement', jours: nuits, auto: true, base: 'pour deux' });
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
      base: 'pour deux',
      cle
    };
  });

  const manuels = state.budget.postesManuels.map((p, i) => ({
    ville: p.ville || '',
    poste: p.poste || '',
    jours: p.jours === '' || p.jours === undefined || isNaN(parseFloat(p.jours)) ? 1 : Number(p.jours),
    montant: p.montant === '' || p.montant === undefined || isNaN(parseFloat(p.montant)) ? 0 : Number(p.montant),
    auto: false,
    base: p.base === 'pour deux' ? 'pour deux' : 'par personne',
    idxManuel: i
  }));

  return autos.concat(manuels);
}

function montantParPersonne(p) {
  const total = (parseFloat(p.montant) || 0) * (parseFloat(p.jours) || 0);
  return p.base === 'pour deux' ? total / 2 : total;
}
function totalBudgetQuotidien() {
  return postesBudgetComplets().reduce((acc, p) => acc + montantParPersonne(p), 0);
}
function coutParJourParPersonne() {
  const j = joursCalendaires();
  return j > 0 ? totalBudgetQuotidien() / j : 0;
}
function prixTrajetEuros(t) {
  const yen = parseFloat(t.prixYen);
  const taux = parseFloat(state.budget.taux) || TAUX_YEN_DEFAUT;
  return isNaN(yen) ? 0 : yen / taux;
}
function totalTrajets() {
  return state.budget.trajets.reduce((acc, t) => acc + prixTrajetEuros(t), 0);
}
function dureePassJours() { return parseInt(state.budget.dureePassChoisie, 10) || 7; }
function trajetsDansFenetre() {
  const debut = parseInt(state.budget.jourActivationPass, 10) || 1;
  const fin = debut + dureePassJours() - 1;
  return state.budget.trajets.filter(t => {
    const jour = parseInt(t.jour, 10);
    return t.couvert !== false && jour >= debut && jour <= fin;
  });
}
function totalTrajetsDansFenetre() {
  return trajetsDansFenetre().reduce((acc, t) => acc + prixTrajetEuros(t), 0);
}
function prixPassYen() {
  return TARIFS_PASS_YEN[state.budget.canalPass || 'officiel'][state.budget.dureePassChoisie];
}
function prixPassChoisi() {
  const taux = parseFloat(state.budget.taux) || TAUX_YEN_DEFAUT;
  return prixPassYen() / taux;
}
function verdictPass() {
  const billets = totalTrajets();
  const dansFenetre = totalTrajetsDansFenetre();
  const pass = prixPassChoisi();
  const totalAvecPass = pass + (billets - dansFenetre);
  const ecart = billets - totalAvecPass;
  return { billets, dansFenetre, pass, totalAvecPass, ecart,
    statut: Math.abs(ecart) < 0.005 ? 'egalite' : (ecart > 0 ? 'pass' : 'billets') };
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
    <div class="guide-start guide-depart"><strong>Vous commencez ici :</strong> allez dans l'onglet <strong>Vos territoires</strong> et écrivez une première destination dans la case jaune, par exemple Kyoto. Les cases encadrées sont à remplir, la case jaune indique par où commencer, les cases grises en pointillés sont calculées pour vous.</div>

    <div class="card">
      <h3>À quoi sert cet outil</h3>
      <p>Un outil de lucidité : il vous aide à voir clair sur vos <strong>jours</strong>,
      vos <strong>nuits</strong> et vos <strong>euros</strong>. Ce n'est pas un planificateur
      automatique : c'est vous qui décidez, l'outil se contente de rendre les conséquences visibles.</p>
    </div>

    <div class="card">
      <h3>Dans quel ordre remplir</h3>
      <ol>
        <li><strong>Vos territoires</strong> : listez vos envies, classez vos priorités, décidez.</li>
        <li><strong>Votre itinéraire jour par jour</strong> : un jour = une ligne. Choisissez vos étapes, vos nuits, vos expériences.</li>
        <li><strong>Budget &amp; JR Pass</strong> : le tableau A se pré-remplit tout seul à partir de vos nuits ; saisissez vos montants.</li>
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
      <p>Ouvrez l'onglet <strong>Exemple</strong> pour voir l'itinéraire de 14 jours du guide, Tokyo, Hakone et Kansai, et comprendre comment les calculs s'enchaînent. C'est en lecture seule.</p>
    </div>
  `;
}

/* ---------- VOS TERRITOIRES ---------- */

function resumeDureesHtml() {
  const somme = (filtre) => state.destinations.filter(filtre).reduce((a, d) => a + (parseFloat(d.duree) || 0), 0);
  const conservees = somme(d => d.decision === 'Conserver');
  const nonRetirees = somme(d => d.decision !== 'Retirer');
  const j = joursCalendaires();
  const activite = joursActiviteReels();
  const ecart = j ? nonRetirees - j : 0;
  const verdict = !j ? 'Renseignez vos dates ou votre durée dans l\'itinéraire pour comparer.'
    : ecart > 0 ? 'Attention : ' + ecart + ' jour(s) de trop par rapport au voyage.'
    : ecart < 0 ? 'Il reste ' + Math.abs(ecart) + ' jour(s) non affecté(s).'
    : 'La somme correspond aux jours calendaires du voyage.';
  return `<div class="comparatif ${j && ecart > 0 ? 'red' : 'neutral'}">Durées conservées : ${conservees} jour(s) · Durées non retirées : ${nonRetirees} jour(s) · Voyage : ${j} jour(s) calendaires, ${activite.toLocaleString('fr-FR')} jour(s) d'activité réels. ${verdict}</div>`;
}
function alertesRoles() {
  const J = joursCalendaires(); const alertes = []; const nuits = nuitsParVille();
  const rolesParVille = {};
  for (let i = 0; i < J; i++) {
    const l = state.itineraire.lignes[i];
    if (l.role === 'Excursion' && i > 0 && l.nuitA && state.itineraire.lignes[i - 1].nuitA && l.nuitA !== state.itineraire.lignes[i - 1].nuitA) {
      alertes.push('Jour ' + (i + 1) + ' : excursion avec changement de nuit, contraire à la définition du guide.');
    }
    const ville = (l.nuitA || '').trim();
    if (ville && l.role) { rolesParVille[ville] = rolesParVille[ville] || new Set(); rolesParVille[ville].add(l.role); }
  }
  Object.keys(rolesParVille).forEach(ville => {
    const n = nuits.get(ville) || 0;
    if (rolesParVille[ville].has('Base') && n > 0 && n < 2) alertes.push(ville + ' : base de ' + n + ' nuit seulement, le guide prévoit plusieurs nuits pour une base.');
    if (rolesParVille[ville].has('Étape') && n > 2) alertes.push(ville + ' : étape de ' + n + ' nuits, le guide prévoit une ou deux nuits pour une étape.');
  });
  return alertes;
}

function renderDestinations() {
  const el = $('#tab-destinations');
  const aucuneDestination = !state.destinations.some(d => (d.nom || '').trim());
  let rows = '';
  state.destinations.forEach((d, i) => {
    const clsDecision = d.decision === 'Conserver' ? 'c-green'
      : d.decision === 'Retirer' ? 'c-red'
      : d.decision === 'Réduire' ? 'c-yellow' : '';
    rows += `
      <tr>
        <td class="left auto-w"><input type="text" class="${aucuneDestination && i === 0 ? 'point-depart' : ''}" data-dest="${i}" data-champ="nom" value="${escapeAttr(d.nom)}" placeholder="Écrivez une destination, par exemple Kyoto" list="suggestions-territoires" aria-label="Destination ${i + 1}"></td>
        <td>
          <select data-dest="${i}" data-champ="priorite" aria-label="Priorité ${i + 1}">
            ${LISTES.priorite.map(p => `<option ${p === d.priorite ? 'selected' : ''}>${p}</option>`).join('')}
          </select>
        </td>
        <td><input type="number" class="num" min="0" step="1" data-dest="${i}" data-champ="duree" placeholder="Nombre de jours" value="${escapeAttr(d.duree)}" aria-label="Durée ${i + 1}"></td>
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
    <h2>Vos territoires</h2>
    <p class="note">Listez vos envies, classez vos priorités, puis choisissez avant de construire votre itinéraire.
    Les destinations conservées, à décider ou à réduire alimentent les listes « Ville visitée » et « Nuit à ». Celles en décision Retirer en sont exclues. Suggestions du guide, saisie libre conservée.</p>
    <datalist id="suggestions-territoires">${SUGGESTIONS_TERRITOIRES.map(x => `<option value="${escapeAttr(x)}"></option>`).join('')}</datalist>
    ${state.destinations.some(d => (d.nom || '').trim()) ? '' : (state.destinations.length ? '<div class="guide-start guide-depart"><strong>Commencez ici, étape 1 sur 3 :</strong> écrivez une destination dans la première case jaune, par exemple Kyoto, puis indiquez combien de jours vous voulez y passer. Ajoutez ensuite vos autres envies, une ligne par destination.</div>' : '<div class="guide-start guide-depart"><strong>Commencez ici, étape 1 sur 3 :</strong> cliquez sur le bouton Ajouter une destination ci-dessous, puis écrivez votre première destination dans la case jaune, par exemple Kyoto.</div>')}
    ${resumeDureesHtml()}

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
        e.target.classList.toggle('point-depart', !val.trim() && !state.destinations.some((d, j) => j !== i && (d.nom || '').trim()));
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
    let opts = `<option value="">Choisir</option>`;
    villes.forEach(c => {
      opts += `<option ${c === courant ? 'selected' : ''}>${escapeAttr(c)}</option>`;
    });
    if (courant && villes.indexOf(courant) === -1) {
      opts += `<option selected>${escapeAttr(courant)}</option>`;
    }
    sel.innerHTML = opts;
  });
}

/* ---------- VOTRE ITINÉRAIRE JOUR PAR JOUR ---------- */

function renderItineraire() {
  const el = $('#tab-itineraire');
  const J = joursCalendaires();
  const N = nuitsCalendaires();
  const nuitsReparties = sommeNuitsReparties();
  const activiteReelle = joursActiviteReels();
  const villes = destinationsSaisies();
  const { locked, blocIndex } = blocsNuits();

  const optionsVille = (val) => {
    let opts = `<option value="">Choisir</option>`;
    villes.forEach(c => {
      opts += `<option ${c === val ? 'selected' : ''}>${escapeAttr(c)}</option>`;
    });
    if (val && villes.indexOf(val) === -1) {
      opts += `<option selected>${escapeAttr(val)}</option>`;
    }
    return opts;
  };

  const optionsListe = (liste, val) => {
    let opts = `<option value="">Choisir</option>`;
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
      cellNuitsHtml = `<input type="number" class="num" min="0" max="${max}" step="1" data-itin="${i}" data-champ="nbNuits" placeholder="Nuits" value="${escapeAttr(l.nbNuits)}" aria-label="Nombre de nuits jour ${numJour}">`;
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
        <td class="left wide"><input type="text" data-itin="${i}" data-champ="programme" placeholder="Vos idées pour la journée" value="${escapeAttr(l.programme)}" aria-label="Programme jour ${numJour}"></td>
        <td class="left auto-w">
          <select data-itin="${i}" data-champ="transport" aria-label="Transport jour ${numJour}">${optionsListe(LISTES.transport, l.transport)}</select>
        </td>
        <td><input type="text" data-itin="${i}" data-champ="dureeTransport" placeholder="02:30" value="${escapeAttr(l.dureeTransport)}" aria-label="Durée transport jour ${numJour}"></td>
        <td class="left wide"><input type="text" data-itin="${i}" data-champ="remarques" placeholder="Écrivez une remarque utile" value="${escapeAttr(l.remarques)}" aria-label="Remarques jour ${numJour}"></td>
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
    <h2>Votre itinéraire jour par jour</h2>
    <p class="note">Un jour = une ligne. Choisissez vos étapes, vos nuits et les expériences qui vous font envie.</p>
    ${!villes.length ? '<div class="guide-start guide-depart"><strong>Avant cet onglet, étape 1 sur 3 :</strong> écrivez d\'abord vos destinations dans l\'onglet Vos territoires. Elles apparaîtront ensuite ici, dans les listes Ville visitée et Nuit à.</div>' : (!state.itineraire.dateArrivee && !state.itineraire.dureeManuelle ? '<div class="guide-start guide-depart"><strong>Étape 2 sur 3 :</strong> choisissez votre date d\'arrivée dans la case jaune ci-dessous, ou écrivez simplement le nombre de jours du voyage dans la case encadrée voisine. Puis, pour chaque jour, choisissez la ville où vous dormez dans la colonne Nuit à.</div>' : '<div class="guide-start"><strong>Étape 2 sur 3 :</strong> pour chaque jour, choisissez la ville visitée et la ville où vous dormez, puis écrivez vos idées dans la colonne Programme. Quand vos nuits sont réparties, passez à l\'onglet Budget &amp; JR Pass.</div>')}

    <div class="params">
      <label>Date d'arrivée
        <input type="date" id="date-arrivee" class="${villes.length && !state.itineraire.dateArrivee && !state.itineraire.dureeManuelle ? 'point-depart' : ''}" value="${escapeAttr(state.itineraire.dateArrivee)}">
      </label>
      <label>Date de départ
        <input type="date" id="date-depart" value="${escapeAttr(state.itineraire.dateDepart)}">
      </label>
      <label>Durée (jours) : si dates vides
        <input type="number" id="duree-manuelle" placeholder="Par exemple 14" min="1" max="${MAX_JOURS}" value="${escapeAttr(state.itineraire.dureeManuelle)}">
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

    ${messageDates() ? `<div class="comparatif red" role="alert">${messageDates()}</div>` : ''}
    ${alertesRoles().length ? `<div class="card"><h3>Contrôles de rôles, sans blocage</h3><ul>${alertesRoles().map(a => `<li>${escapeAttr(a)}</li>`).join('')}</ul></div>` : ''}
    <details class="card" style="margin:.4rem 0;">
      <summary style="cursor:pointer;font-weight:700;">Aide sur les colonnes</summary>
      <ul>
        <li><strong>Nombre Nuits</strong> : Saisissez un nombre X sur la première ligne d'un bloc de même « Nuit à » : la ville est automatiquement propagée sur les X-1 jours suivants et les champs « Nombre Nuits » correspondants sont verrouillés (même couleur que le bloc).</li>
        <li><strong>Plafond</strong> : La somme des « Nombre Nuits » ne peut pas dépasser le total réel de nuits du voyage (Nuits = Jours − 1). Toute saisie au-delà est ramenée automatiquement au maximum disponible.</li>
        <li><strong>Couleurs par bloc</strong> : Chaque bloc consécutif de « Nuit à » reçoit une teinte différente, appliquée à « Ville visitée », « Nuit à » et « Nombre Nuits ».</li>
        <li><strong>Type d'hébergement</strong> : Ryokan, Hôtel d'affaires, Hôtel, Auberge, Autre.</li>
        <li><strong>Rôle</strong> : Base : plusieurs nuits, on rayonne autour sans défaire ses valises. Étape : 1 à 2 nuits pour une expérience précise. Excursion : aller-retour dans la journée, sans changer d'hébergement.</li>
        <li><strong>Disponibilité</strong> : Calculée automatiquement : 0,5 pour le jour d'arrivée, le jour de départ, ou un jour de transfert avec changement d'hébergement (sauf excursion). 1 sinon. Une excursion reste un jour plein.</li>
        <li><strong>Bagages</strong> : Coin locker, quatre tailles de 300 à 1 000 ¥ par jour en gare. Takuhaibin, livraison d'hôtel à hôtel en un à deux jours, environ 2 200 ¥, 2 800 ¥ et 3 200 ¥ entre Tokyo et Kyoto selon la valise, commande la veille à la réception. Hands-free aéroport à Narita et Haneda, environ 2 000 à 3 000 ¥ au lendemain dans la région de Tokyo, sensiblement plus le jour même. Repères du guide, slide 36.</li>
        <li><strong>À réserver avant le</strong> : hébergements sakura et momiji et vols en haute saison, 6 à 9 mois avant. Ryokans réputés, choix préparé 6 à 8 mois avant puis réservation dès l'ouverture, souvent 6 mois avant. Parcs et teamLab, 2 à 3 mois avant : Disney et Universal deux mois avant, Disney chaque jour à 14 h heure du Japon, Ghibli Park le 10 du mois à 14 h pour le mois situé deux mois plus tard, teamLab par mois sans vente sur place. Shinkansen, un mois avant à 10 h heure du Japon sur smartEX, demandes anticipées jusqu'à un an sans garantie de place. Shibuya Sky, 14 jours avant à minuit heure du Japon. Repères du guide, slides 35, 46 et 47. La cellule passe en rouge si l'échéance est proche ou dépassée.</li>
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

  const budgetVide = postes.every(p => !(parseFloat(p.montant) > 0))
    && state.budget.trajets.every(t => !(t.trajet || '').trim() && !(parseFloat(t.prixYen) > 0));
  let rowsA = '';
  postes.forEach((p, i) => {
    const sousTotal = montantParPersonne(p);
    const idxManuel = p.auto ? null : p.idxManuel;
    rowsA += `
      <tr data-post-row="${i}">
        <td class="left auto-w"><input type="text" data-post="${i}" data-champ="ville" placeholder="Écrivez la ville, par exemple Tokyo" value="${escapeAttr(p.ville)}" ${p.auto ? 'readonly' : ''} aria-label="Ville ${i + 1}"></td>
        <td class="left auto-w"><input type="text" data-post="${i}" data-champ="poste" placeholder="Écrivez le poste, par exemple Repas" value="${escapeAttr(p.poste)}" ${p.auto ? 'readonly' : ''} aria-label="Poste ${i + 1}"></td>
        <td><input type="number" class="num ${budgetVide && i === 0 ? 'point-depart' : ''}" min="0" step="1" data-post="${i}" data-champ="montant" placeholder="Montant en euros" value="${escapeAttr(p.montant)}" aria-label="Budget par jour ${i + 1}"></td>
        <td>
          <div class="nb-stepper">
            <button type="button" data-step="${i}" data-dir="-1" aria-label="Diminuer le nombre de jours ${i + 1}">−</button>
            <input type="number" min="0" step="1" data-post="${i}" data-champ="jours" placeholder="Jours" value="${escapeAttr(p.jours)}" ${p.auto ? 'readonly' : ''} aria-label="Nombre de jours ${i + 1}">
            <button type="button" data-step="${i}" data-dir="1" aria-label="Augmenter le nombre de jours ${i + 1}">+</button>
          </div>
        </td>
        <td>${p.auto ? 'pour deux' : `<select data-post="${i}" data-champ="base" aria-label="Base de calcul ${i + 1}"><option ${p.base === 'par personne' ? 'selected' : ''}>par personne</option><option ${p.base === 'pour deux' ? 'selected' : ''}>pour deux</option></select>`}</td>
        <td>${formatEuros(sousTotal)}</td>
        <td>
          ${p.auto
            ? `<span class="note" title="Généré depuis l'itinéraire">auto</span>`
            : `<button class="btn btn-small btn-danger" data-suppr-manuel="${idxManuel}" aria-label="Supprimer la ligne ${i + 1}">✕</button>`}
        </td>
      </tr>
    `;
  });
  if (postes.length === 0) {
    rowsA = `<tr><td colspan="7" class="left note" style="text-align:center;">Aucune ville de nuit dans l'itinéraire pour l'instant. Remplissez la colonne « Nuit à » de l'onglet Votre itinéraire jour par jour, ou ajoutez un poste manuel ci-dessous.</td></tr>`;
  }

  let rowsB = '';
  state.budget.trajets.forEach((t, i) => {
    rowsB += `
      <tr>
        <td class="left auto-w"><input type="text" data-traj="${i}" data-champ="trajet" placeholder="Tokyo vers Kyoto" value="${escapeAttr(t.trajet)}" aria-label="Trajet ${i + 1}"></td>
        <td class="left auto-w"><input type="text" data-traj="${i}" data-champ="type" placeholder="Écrivez le train, par exemple Shinkansen" value="${escapeAttr(t.type)}" aria-label="Type de train ${i + 1}"></td>
        <td><input type="number" class="num" min="1" step="1" data-traj="${i}" data-champ="jour" placeholder="Jour" value="${escapeAttr(t.jour)}" aria-label="Jour du voyage du trajet ${i + 1}"></td>
        <td><input type="number" class="num" min="0" step="1" data-traj="${i}" data-champ="prixYen" placeholder="Prix en yens" value="${escapeAttr(t.prixYen)}" aria-label="Prix en yens ${i + 1}"></td>
        <td>${formatEuros(prixTrajetEuros(t))}</td>
        <td><input type="checkbox" data-traj="${i}" data-champ="couvert" ${t.couvert !== false ? 'checked' : ''} aria-label="Trajet couvert par le JR Pass ${i + 1}"></td>
      </tr>
    `;
  });

  const verdict = verdictPass();
  const debutFenetre = parseInt(state.budget.jourActivationPass, 10) || 1;
  const finFenetre = debutFenetre + dureePassJours() - 1;
  const texteVerdict = verdict.statut === 'egalite'
    ? 'ÉGALITÉ : le pass et les billets reviennent au même prix'
    : verdict.statut === 'pass' ? 'LE JR PASS EST PLUS AVANTAGEUX' : 'LES BILLETS À L\'UNITÉ SONT PLUS AVANTAGEUX';
  const comparatifHtml = `
    <div class="comparatif ${verdict.statut === 'pass' ? 'green' : verdict.statut === 'egalite' ? 'neutral' : 'red'}">
      COMPARATIF, fenêtre du pass du jour ${debutFenetre} au jour ${finFenetre} : billets couverts dans la fenêtre = ${formatEuros(verdict.dansFenetre)} · JR Pass (${dureePass}, ${state.budget.canalPass === 'agences' ? 'agences à l\'étranger' : 'site officiel'}) = ${formatEuros(verdict.pass)} · total avec pass, trajets hors fenêtre compris = ${formatEuros(verdict.totalAvecPass)} · total billets à l\'unité = ${formatEuros(verdict.billets)} · ${texteVerdict}
    </div>`;
  const tarifs = TARIFS_PASS_YEN[state.budget.canalPass || 'officiel'];
  const prix7 = (parseFloat(tarifs['7 jours']) || 0) / taux;
  const prix14 = (parseFloat(tarifs['14 jours']) || 0) / taux;
  const prix21 = (parseFloat(tarifs['21 jours']) || 0) / taux;

  el.innerHTML = `
    <h2>Budget &amp; JR Pass</h2>
    <p class="note">Budget du séjour et comparatif JR Pass contre billets à l'unité. Les postes sont ramenés par personne, les trajets se saisissent en yens.</p>
    <div class="guide-start ${budgetVide ? 'guide-depart' : '' }"><strong>Étape 3 sur 3 :</strong> ${budgetVide ? 'commencez par la case jaune, puis écrivez' : 'écrivez'} vos montants en euros dans les cases encadrées du tableau A. Puis, dans le tableau B, écrivez vos grands trajets en train avec leur prix en yens : l'outil vous dira si le JR Pass vaut le coup pour votre voyage.</div>

    <div class="params">
      <label>Taux indicatif fin 2026, vérifié le 29 décembre 2026, modifiable (¥ pour 1 €)
        <input type="number" id="taux-yen" placeholder="Yens pour 1 euro" min="1" step="1" value="${escapeAttr(state.budget.taux)}">
      </label>
    </div>
    <p class="note">Tarifs JR Pass vérifiés le 29 décembre 2026 : site officiel JAPAN RAIL PASS 50 000 ¥, 80 000 ¥ et 100 000 ¥ ; agences à l'étranger 53 000 ¥, 84 000 ¥ et 105 000 ¥. Choisissez votre canal d'achat ci-dessous, le site officiel est sélectionné par défaut.</p>

    <h3>A. Budget du séjour, ramené par personne</h3>
    <p class="note">Ce tableau se pré-remplit automatiquement à partir des colonnes « Nuit à » et « Nombre Nuits » de l'itinéraire.
    Les montants « Budget / jour » sont à 0 € : à vous de saisir vos estimations (repères du guide, slide 11 : 100 à 160 € par jour et par personne hors vols internationaux, base chambre double, estimations fin 2026 ; hôtel d'affaires 80 à 130 € la nuit pour deux ; ryokan 300 à 500 € la nuit pour deux ; déjeuner 6 à 10 € par personne ; dîner izakaya 20 à 35 € par personne. L'hébergement automatique est en base pour deux, divisé par deux dans les totaux par personne).</p>

    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Ville</th>
            <th>Poste de dépense</th>
            <th>Budget / jour (€)</th>
            <th>Nombre de jours</th>
            <th>Base</th>
            <th>Sous-total par personne (€)</th>
            <th></th>
          </tr>
        </thead>
        <tbody>${rowsA}</tbody>
        <tfoot>
          <tr>
            <td colspan="5" style="text-align:right;font-weight:700;background:var(--header-bg);">Total des postes, par personne</td>
            <td style="font-weight:700;background:var(--header-bg);">${formatEuros(totalQuotidien)}</td>
            <td style="background:var(--header-bg);"></td>
          </tr>
        </tfoot>
      </table>
    </div>

    <div class="add-poste-panel" id="add-poste-panel">
      <label>Ville
        <input type="text" id="new-poste-region" class="${budgetVide && postes.length === 0 ? 'point-depart' : ''}" placeholder="Écrivez la ville, par exemple Tokyo" list="liste-regions">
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
        <input type="number" id="new-poste-montant" placeholder="Montant en euros par jour" min="0" step="1" value="">
      </label>
      <label>Nombre de jours
        <input type="number" id="new-poste-jours" placeholder="Nombre de jours" min="0" step="1" value="1">
      </label>
      <label>Base
        <select id="new-poste-base"><option>par personne</option><option>pour deux</option></select>
      </label>
      <button class="btn" id="btn-ajouter-post">+ Ajouter un poste</button>
    </div>

    <h3>B. JR Pass contre billets à l'unité, trajets en yens</h3>
    <div class="navitime-link">
      <a href="https://japantravel.navitime.com/fr/area/jp/route/" target="_blank" rel="noopener">
        Calculer vos déplacements avec Navitime
      </a>
    </div>
    <p class="note">Le JR Pass national ne permet pas de monter dans les Nozomi et Mizuho (les Shinkansen les plus rapides sur Tōkaidō/Sanyō).
    Il ne couvre pas non plus les métros urbains (Tokyo Metro, Osaka Metro) ni les lignes privées.
    Supplément Nozomi du guide : 4 960 ¥ pour un Tokyo-Kyoto, slide 13. Décochez « Couvert » pour les trajets non couverts, ils restent comptés dans les deux totaux. Indiquez le jour du voyage de chaque trajet : seuls les trajets couverts dans la fenêtre d'activation sont comparés au pass.</p>

    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Trajet</th>
            <th>Type de train</th>
            <th>Jour du voyage</th>
            <th>Prix billet normal (¥)</th>
            <th>Prix converti (€)</th>
            <th>Couvert par le pass</th>
          </tr>
        </thead>
        <tbody>${rowsB}</tbody>
        <tfoot>
          <tr>
            <td colspan="5" style="text-align:right;font-weight:700;background:var(--header-bg);">Total billets à l'unité, par personne</td>
            <td style="font-weight:700;background:var(--header-bg);">${formatEuros(totalT)}</td>
          </tr>
        </tfoot>
      </table>
    </div>

    <h3>Tarifs JR Pass national, classe ordinaire adulte, vérifiés le 29 décembre 2026</h3>
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Durée du pass</th>
            <th>Site officiel (¥)</th>
            <th>Agences à l'étranger (¥)</th>
            <th>Canal choisi (¥)</th>
            <th>Prix (€)</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>7 jours</td>
            <td>50 000 ¥</td><td>53 000 ¥</td><td>${tarifs['7 jours'].toLocaleString('fr-FR')} ¥</td>
            <td>${formatEuros(prix7)}</td>
          </tr>
          <tr>
            <td>14 jours</td>
            <td>80 000 ¥</td><td>84 000 ¥</td><td>${tarifs['14 jours'].toLocaleString('fr-FR')} ¥</td>
            <td>${formatEuros(prix14)}</td>
          </tr>
          <tr>
            <td>21 jours</td>
            <td>100 000 ¥</td><td>105 000 ¥</td><td>${tarifs['21 jours'].toLocaleString('fr-FR')} ¥</td>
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
      <label>Canal d'achat du pass
        <select id="canal-pass">
          <option value="officiel" ${state.budget.canalPass !== 'agences' ? 'selected' : ''}>Site officiel JAPAN RAIL PASS</option>
          <option value="agences" ${state.budget.canalPass === 'agences' ? 'selected' : ''}>Agences à l'étranger</option>
        </select>
      </label>
      <label>Jour d'activation du pass
        <input type="number" id="jour-activation-pass" placeholder="Par exemple 1" min="1" step="1" value="${escapeAttr(state.budget.jourActivationPass)}">
      </label>
      <label>Nombre de voyageurs
        <input type="number" id="nombre-personnes" placeholder="Par exemple 2" min="1" step="1" value="${escapeAttr(state.budget.nombrePersonnes)}">
      </label>
      <label>Prix du JR Pass choisi, par personne
        <span class="readonly">${formatEuros(passPrix)}</span>
      </label>
    </div>

    ${comparatifHtml}
    <div class="card">
      <h3>Totaux du séjour, hors vols internationaux</h3>
      <ul>
        <li>Total des postes : ${formatEuros(totalQuotidien)} par personne, soit ${formatEuros(totalQuotidien * (parseInt(state.budget.nombrePersonnes, 10) || 1))} pour ${parseInt(state.budget.nombrePersonnes, 10) || 1} voyageur(s).</li>
        <li>Coût par jour et par personne, postes seuls : ${joursCalendaires() ? formatEuros(coutParJourParPersonne()) : 'renseignez la durée du voyage'}.</li>
        <li>Total du séjour avec billets à l'unité : ${formatEuros(totalQuotidien + verdict.billets)} par personne.</li>
        <li>Total du séjour avec le JR Pass choisi : ${formatEuros(totalQuotidien + verdict.totalAvecPass)} par personne.</li>
        <li>Coût par jour et par personne, transport compris : ${joursCalendaires() ? formatEuros((totalQuotidien + Math.min(verdict.billets, verdict.totalAvecPass)) / joursCalendaires()) + ' avec l\'option la moins chère' : 'renseignez la durée du voyage'}.</li>
      </ul>
    </div>

    <p class="note">Rappel du guide, slide 13 : un aller-retour Tokyo-Kyoto en Shinkansen, place réservée, coûte environ 28 000 ¥, soit environ ${formatEuros(28000 / taux)} au taux affiché. Un pass 7 jours à 50 000 ¥ sur le site officiel ou 53 000 ¥ en agence ne devient rentable que si vous ajoutez, dans la même semaine, un long trajet supplémentaire.</p>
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
      state.budget.postesManuels.push({ ville, poste, montant, jours, base: el.querySelector('#new-poste-base').value });
      sauvegarder();
      renderBudget();
    });
  }

  el.querySelectorAll('[data-traj]').forEach(input => {
    input.addEventListener('change', (e) => {
      const i = parseInt(e.target.dataset.traj, 10);
      const champ = e.target.dataset.champ;
      let val = e.target.value;
      if (champ === 'couvert') val = e.target.checked;
      else if (champ === 'prixYen' || champ === 'jour') val = val === '' ? '' : parseFloat(val);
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
  el.querySelector('#canal-pass').addEventListener('change', (e) => {
    state.budget.canalPass = e.target.value;
    sauvegarder();
    renderBudget();
  });
  el.querySelector('#jour-activation-pass').addEventListener('change', (e) => {
    state.budget.jourActivationPass = Math.max(1, parseInt(e.target.value, 10) || 1);
    sauvegarder();
    renderBudget();
  });
  el.querySelector('#nombre-personnes').addEventListener('change', (e) => {
    state.budget.nombrePersonnes = Math.max(1, parseInt(e.target.value, 10) || 1);
    sauvegarder();
    renderBudget();
  });
}

/* ---------- EXEMPLE ---------- */

function renderExemple() {
  const el = $('#tab-exemple');
  const destinations = [
    ['Tokyo', 'Indispensable', 4, 'Conserver'],
    ['Hakone', 'Souhaitée', 2, 'Conserver'],
    ['Kyoto', 'Indispensable', 7, 'Conserver'],
    ['Nara', 'Souhaitée', 1, 'Conserver'],
    ['Osaka', 'Souhaitée', 1, 'Conserver']
  ];
  const lignes = [
    [1, 'Tokyo', 'Tokyo', 4, "Hôtel d'affaires", 'Arrivée, installation, soirée légère près de l\u2019hébergement', '', '', 'Base', '0,5', 'Hands-free aéroport'],
    [2, 'Tokyo', 'Tokyo', '', '', 'Asakusa, Sensō-ji, Nakamise-dōri, parc d\u2019Ueno et musées', 'Métro', '00:10', 'Base', '1', ''],
    [3, 'Tokyo', 'Tokyo', '', '', 'Meiji-jingū, Harajuku, Omotesandō, Shibuya', '', '', 'Base', '1', ''],
    [4, 'Tokyo', 'Tokyo', '', '', 'Shinjuku, Omoide Yokochō, Shinjuku Gyoen, observatoire de la mairie, Golden Gai', '', '', 'Base', '1', ''],
    [5, 'Hakone', 'Hakone', 2, 'Ryokan', 'Romancecar Shinjuku vers Hakone-Yumoto, installation au ryokan, premier bain', 'Romancecar', '01:20 à 01:35', 'Étape', '0,5', 'Takuhaibin'],
    [6, 'Hakone', 'Hakone', '', 'Ryokan', 'Boucle Hakone : Gora, funiculaire, téléphérique, Owakudani, lac Ashi, Moto-Hakone, sanctuaire Hakone', 'Hakone Tozan', '', 'Étape', '1', ''],
    [7, 'Kyoto', 'Kyoto', 7, "Hôtel d'affaires", 'Retour à Hakone-Yumoto, train vers Odawara environ 15 minutes, Shinkansen Hikari vers Kyoto, installation', 'Shinkansen', '02:00 environ en Hikari direct', 'Base', '0,5', 'Takuhaibin'],
    [8, 'Kyoto', 'Kyoto', '', '', 'Higashiyama, Kiyomizu-dera, Sannenzaka, Gion', '', '', 'Base', '1', ''],
    [9, 'Kyoto', 'Kyoto', '', '', 'Arashiyama, bambouseraie, Tenryū-ji, pont Togetsukyō', '', '', 'Base', '1', ''],
    [10, 'Kyoto', 'Kyoto', '', '', 'Fushimi Inari tôt le matin, Tōfuku-ji', '', '', 'Base', '1', ''],
    [11, 'Nara', 'Kyoto', '', '', 'Parc aux daims, Tōdai-ji, sanctuaire Kasuga Taisha, retour à Kyoto', 'Train', '00:45', 'Excursion', '1', 'Coin locker'],
    [12, 'Osaka', 'Kyoto', '', '', 'Château d\u2019Osaka, Dōtonbori, Shinsekai, retour à Kyoto', 'Train', '00:30', 'Excursion', '1', ''],
    [13, 'Kyoto', 'Kyoto', '', '', 'Journée libre à Kyoto, marge volontaire', '', '', 'Base', '1', ''],
    [14, 'Kyoto', '', '', '', 'Départ, train Haruka vers l\u2019aéroport du Kansai', 'Haruka', '01:15 environ', 'Base', '0,5', '']
  ];
  const trajets = [
    ['Shinjuku vers Hakone-Yumoto, supplément express Romancecar, jour 5', 'Odakyu Romancecar', 1200, 'non couvert, ligne privée'],
    ['Hakone Freepass, deux jours, jours 5 et 6', 'Transports de la zone de Hakone', 7100, 'non couvert par le JR Pass'],
    ['Tokyo-Kyoto, repère du guide slide 13, aller simple smartEX', 'Shinkansen', 13970, 'repère, le trajet réel de l\u2019exemple part d\u2019Odawara, prix non établi dans le guide']
  ];
  const totalYen = trajets.reduce((a, t) => a + t[2], 0);
  el.innerHTML = `
    <h2>Exemple</h2>
    <div style="text-align:center;">
      <span class="badge-exemple">EXEMPLE DU GUIDE : ITINÉRAIRE 2, TOKYO, HAKONE ET KANSAI, 14 JOURS</span>
    </div>
    <div class="guide-start"><strong>Exemple en lecture seule :</strong> regardez comment les territoires, les journées et les trajets s'enchaînent, puis remplissez vos propres cases encadrées dans les trois onglets précédents, en commençant par la case jaune de chaque étape, dans l'ordre.</div>
    <p class="note">Déroulé des slides 67 à 71 du guide : Tokyo 4 nuits, Hakone 2 nuits, Kyoto 7 nuits, soit 13 nuits. Nara et Osaka en excursions depuis Kyoto, départ de l'aéroport du Kansai. Lecture seule.</p>
    <div class="card">
      <h3>Vos territoires, exemple</h3>
      <div class="table-wrap"><table>
        <thead><tr><th>Destination envisagée</th><th>Priorité</th><th>Durée envisagée (jours)</th><th>Décision</th></tr></thead>
        <tbody>${destinations.map(d => `<tr><td class="left">${d[0]}</td><td>${d[1]}</td><td>${d[2]}</td><td class="c-green">${d[3]}</td></tr>`).join('')}</tbody>
      </table></div>
    </div>
    <div class="card">
      <h3>Votre itinéraire jour par jour, exemple 14 jours</h3>
      <div class="table-wrap"><table>
        <thead><tr><th>Jour</th><th>Ville visitée</th><th>Nuit à</th><th>Nombre Nuits</th><th>Type d'hébergement</th><th>Programme / idées</th><th>Transport utilisé</th><th>Durée transport</th><th>Rôle</th><th>Disponibilité</th><th>Bagages</th></tr></thead>
        <tbody>${lignes.map(l => `<tr><td>${l[0]}</td><td class="left">${l[1]}</td><td>${l[2]}</td><td>${l[3]}</td><td class="left">${l[4]}</td><td class="left">${l[5]}</td><td class="left">${l[6]}</td><td>${l[7]}</td><td>${l[8]}</td><td>${l[9]}</td><td>${l[10]}</td></tr>`).join('')}</tbody>
      </table></div>
      <p class="note">Jours d'activité réels : 0,5 + 1 + 1 + 1 + 0,5 + 1 + 0,5 + 1 + 1 + 1 + 1 + 1 + 1 + 0,5 = 12 sur 14 jours calendaires. Les excursions à Nara et Osaka restent des jours pleins, sans changement d'hébergement.</p>
    </div>
    <div class="card">
      <h3>Trajets et repères chiffrés du guide, en yens</h3>
      <div class="table-wrap"><table>
        <thead><tr><th>Trajet ou repère</th><th>Type</th><th>Prix (¥)</th><th>Prix converti au taux de 170 ¥ pour 1 €</th><th>Couverture</th></tr></thead>
        <tbody>${trajets.map(t => `<tr><td class="left">${t[0]}</td><td class="left">${t[1]}</td><td>${t[2].toLocaleString('fr-FR')} ¥</td><td>${formatEuros(t[2] / 170)}</td><td class="left">${t[3]}</td></tr>`).join('')}</tbody>
        <tfoot><tr><td colspan="2" style="text-align:right;font-weight:700;background:var(--header-bg);">Total des seuls montants établis ci-dessus</td><td style="font-weight:700;background:var(--header-bg);">${totalYen.toLocaleString('fr-FR')} ¥</td><td style="font-weight:700;background:var(--header-bg);">${formatEuros(totalYen / 170)}</td><td style="background:var(--header-bg);"></td></tr></tfoot>
      </table></div>
      <p class="note">Prix non établis dans le guide, donc non inventés ici : billet de base Shinjuku vers Hakone-Yumoto hors supplément, Odawara vers Kyoto, Kyoto vers Nara, Kyoto vers Osaka et Haruka vers l'aéroport du Kansai. Saisissez leurs prix en yens dans l'onglet Budget pour obtenir votre verdict complet. Repères du guide : JR Pass 14 jours 80 000 ¥ sur le site officiel et 84 000 ¥ en agences, vérifiés le 29 décembre 2026 ; aller-retour Tokyo-Kyoto environ 28 000 ¥. Sur ce parcours en un seul sens, sans retour à Tokyo, le guide conclut que les billets à l'unité sont très souvent plus économiques pour Tokyo-Kyoto-Osaka, slide 13.</p>
      <p class="note">Carte de l'itinéraire 14 jours : <a href="https://evasionsrebelles.github.io/construire-son-itineraire/cartes/itineraire-14-jours.html" target="_blank" rel="noopener">ouvrir la carte</a>.</p>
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
      state.budget = normaliserBudget(b);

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
  state.destinations.filter(d => (d.nom || '').trim()).forEach(d => {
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
  const verdict = verdictPass();
  const lignes = [['Section', 'Détail', 'Base', 'Montant par personne (€)']];
  postesBudgetComplets().forEach(p => {
    lignes.push([p.ville, p.poste + ' (' + (p.jours || 0) + ' j)', p.base, montantParPersonne(p)]);
  });
  lignes.push(['Total des postes', '', 'par personne', totalBudgetQuotidien()]);
  lignes.push(['Coût par jour et par personne, postes seuls', '', 'par personne', coutParJourParPersonne()]);
  state.budget.trajets.forEach(t => {
    if (t.trajet || t.prixYen) {
      lignes.push(['Trajet jour ' + (t.jour || 'non renseigné'), t.trajet + ' (' + t.type + ', ' + (t.prixYen || 0) + ' ¥, ' + (t.couvert !== false ? 'couvert' : 'non couvert') + ')', 'par personne', prixTrajetEuros(t)]);
    }
  });
  lignes.push(['Total billets à l\'unité', '', 'par personne', verdict.billets]);
  lignes.push(['Billets couverts dans la fenêtre du pass', '', 'par personne', verdict.dansFenetre]);
  lignes.push(['JR Pass ' + state.budget.dureePassChoisie + ', canal ' + state.budget.canalPass, prixPassYen() + ' ¥', 'par personne', verdict.pass]);
  lignes.push(['Total du séjour avec billets à l\'unité', '', 'par personne', totalBudgetQuotidien() + verdict.billets]);
  lignes.push(['Total du séjour avec JR Pass', '', 'par personne', totalBudgetQuotidien() + verdict.totalAvecPass]);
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
  state.destinations.filter(d => (d.nom || '').trim()).forEach(d => {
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

  const verdict = verdictPass();
  const budgetData = [];
  budgetData.push(['A. Budget du séjour, ramené par personne']);
  budgetData.push(['Ville', 'Poste de dépense', 'Budget / jour (€)', 'Nombre de jours', 'Base', 'Sous-total par personne (€)']);
  postesBudgetComplets().forEach(p => {
    budgetData.push([p.ville || '', p.poste || '', p.montant || 0, p.jours || 0, p.base, montantParPersonne(p)]);
  });
  budgetData.push(['Total des postes, par personne', '', '', '', '', totalBudgetQuotidien()]);
  budgetData.push(['Coût par jour et par personne, postes seuls', '', '', '', '', coutParJourParPersonne()]);
  budgetData.push([]);
  budgetData.push(['B. JR Pass contre billets à l\'unité, trajets en yens']);
  budgetData.push(['Trajet', 'Type de train', 'Jour du voyage', 'Prix (¥)', 'Prix converti (€)', 'Couvert par le pass']);
  state.budget.trajets.forEach(t => {
    if (t.trajet || t.prixYen || t.type) {
      budgetData.push([t.trajet || '', t.type || '', t.jour === '' ? '' : t.jour, parseFloat(t.prixYen) || 0, prixTrajetEuros(t), t.couvert !== false ? 'oui' : 'non']);
    }
  });
  budgetData.push(['Total billets à l\'unité, par personne', '', '', '', verdict.billets, '']);
  budgetData.push(['Billets couverts dans la fenêtre du pass', '', '', '', verdict.dansFenetre, '']);
  budgetData.push([]);
  budgetData.push(['Tarifs JR Pass national, classe ordinaire adulte, vérifiés le 29 décembre 2026']);
  budgetData.push(['Durée du pass', 'Site officiel (¥)', 'Agences à l\'étranger (¥)', 'Canal choisi', 'Prix converti (€)']);
  ['7 jours', '14 jours', '21 jours'].forEach(d => {
    const yen = TARIFS_PASS_YEN[state.budget.canalPass || 'officiel'][d];
    budgetData.push([d, TARIFS_PASS_YEN.officiel[d], TARIFS_PASS_YEN.agences[d], state.budget.canalPass, yen / taux]);
  });
  budgetData.push(['Total du séjour avec billets à l\'unité, par personne', '', '', '', totalBudgetQuotidien() + verdict.billets]);
  budgetData.push(['Total du séjour avec JR Pass, par personne', '', '', '', totalBudgetQuotidien() + verdict.totalAvecPass]);
  budgetData.push(['Verdict', verdict.statut === 'egalite' ? 'Égalité' : verdict.statut === 'pass' ? 'JR Pass plus avantageux' : 'Billets à l\'unité plus avantageux']);
  const wsBudget = XLSX.utils.aoa_to_sheet(budgetData);
  wsBudget['!cols'] = [{ wch: 34 }, { wch: 24 }, { wch: 18 }, { wch: 16 }, { wch: 18 }, { wch: 24 }];
  XLSX.utils.book_append_sheet(wb, wsBudget, 'Budget');

  XLSX.writeFile(wb, 'construire-son-itineraire.xlsx');
}

function effacerTout() {
  if (!confirm('Effacer toutes les données ? L\'outil repartira vide, sans destinations, sans dates et sans budget.')) return;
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
