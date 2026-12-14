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
  bagages: ['Coin locker', 'Takuhaibin', 'Rien de particulier']
};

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
      lignes: [] // rempli par creerLignesVides()
    },
    budget: {
      taux: TAUX_YEN_DEFAUT,
      postes: [], // rempli par creerPostesBudget()
      trajets: [],
      tarifsPass: { '7 jours': 53000, '14 jours': '', '21 jours': '' },
      dureePassChoisie: '7 jours'
    }
  };
}

function creerLignesVides() {
  const lignes = [];
  for (let i = 0; i < MAX_JOURS; i++) {
    lignes.push({
      ville: '', nuitA: '', nbNuits: '', programme: '', transport: '',
      dureeTransport: '', remarques: '', role: '', bagages: '', aReserver: ''
    });
  }
  return lignes;
}

function creerPostesBudget() {
  return [
    { region: 'Kantō (Tokyo)',     poste: 'Hébergement',          montant: 140, base: 'nuits' },
    { region: 'Kantō (Tokyo)',     poste: 'Nourriture',           montant: 35,  base: 'jours' },
    { region: 'Kantō (Tokyo)',     poste: 'Transports locaux',    montant: 10,  base: 'jours' },
    { region: 'Kantō (Tokyo)',     poste: 'Activités / visites',  montant: 15,  base: 'jours' },
    { region: 'Kantō (Tokyo)',     poste: 'Shopping / divers',    montant: 15,  base: 'jours' },
    { region: 'Kyoto',             poste: 'Hébergement',          montant: 140, base: 'nuits' },
    { region: 'Kyoto',             poste: 'Nourriture',           montant: 35,  base: 'jours' },
    { region: 'Kyoto',             poste: 'Transports locaux',    montant: 10,  base: 'jours' },
    { region: 'Kyoto',             poste: 'Activités / visites',  montant: 15,  base: 'jours' },
    { region: 'Kyoto',             poste: 'Shopping / divers',    montant: 15,  base: 'jours' },
    { region: 'Osaka',             poste: 'Hébergement',          montant: 105, base: 'nuits' },
    { region: 'Osaka',             poste: 'Nourriture',           montant: 35,  base: 'jours' },
    { region: 'Osaka',             poste: 'Transports locaux',    montant: 10,  base: 'jours' },
    { region: 'Osaka',             poste: 'Activités / visites',  montant: 15,  base: 'jours' },
    { region: 'Osaka',             poste: 'Shopping / divers',    montant: 15,  base: 'jours' },
    { region: 'Ouest (Hiroshima)', poste: 'Hébergement',          montant: 85,  base: 'nuits' },
    { region: 'Ouest (Hiroshima)', poste: 'Nourriture',           montant: 30,  base: 'jours' },
    { region: 'Ouest (Hiroshima)', poste: 'Transports locaux',    montant: 10,  base: 'jours' },
    { region: 'Ouest (Hiroshima)', poste: 'Activités / visites',  montant: 15,  base: 'jours' },
    { region: 'Ouest (Hiroshima)', poste: 'Shopping / divers',    montant: 10,  base: 'jours' }
  ];
}

function creerTrajetsVides() {
  const t = [];
  for (let i = 0; i < MAX_TRAJETS; i++) t.push({ trajet: '', type: '', prix: '' });
  return t;
}

let state = null;

function chargerEtat() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      // Fusionner avec les valeurs par défaut pour robustesse
      const base = etatInitial();
      state = Object.assign(base, parsed);
      if (!state.itineraire.lignes || state.itineraire.lignes.length !== MAX_JOURS) {
        state.itineraire.lignes = creerLignesVides();
      }
      if (!state.budget.postes || !state.budget.postes.length) {
        state.budget.postes = creerPostesBudget();
      }
      if (!state.budget.trajets || state.budget.trajets.length !== MAX_TRAJETS) {
        state.budget.trajets = creerTrajetsVides();
      }
      if (!state.budget.tarifsPass) {
        state.budget.tarifsPass = { '7 jours': 53000, '14 jours': '', '21 jours': '' };
      }
      if (!state.budget.dureePassChoisie) state.budget.dureePassChoisie = '7 jours';
    } else {
      state = etatInitial();
      state.itineraire.lignes = creerLignesVides();
      state.budget.postes = creerPostesBudget();
      state.budget.trajets = creerTrajetsVides();
    }
  } catch (e) {
    state = etatInitial();
    state.itineraire.lignes = creerLignesVides();
    state.budget.postes = creerPostesBudget();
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

function sommeNuitsReparties() {
  return state.itineraire.lignes.reduce((acc, l) => {
    const n = parseFloat(l.nbNuits);
    return acc + (isNaN(n) ? 0 : n);
  }, 0);
}

function destinationsConservees() {
  return state.destinations
    .filter(d => d.nom && d.decision === 'Conserver')
    .map(d => d.nom);
}

function totalBudgetQuotidien() {
  const J = joursCalendaires();
  const N = nuitsCalendaires();
  let total = 0;
  state.budget.postes.forEach(p => {
    const m = parseFloat(p.montant);
    if (isNaN(m)) return;
    const jours = p.base === 'nuits' ? N : J;
    total += m * jours;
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
  // Les tarifs sont stockés en yens pour 7 jours, en euros pour 14/21 si saisis
  if (duree === '7 jours') {
    const taux = parseFloat(state.budget.taux) || TAUX_YEN_DEFAUT;
    return n / taux;
  }
  return n;
}

/* ----------------------------- RENDU ------------------------------------- */

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

function renderAll() {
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
        <li><strong>Budget &amp; JR Pass</strong> — estimez le quotidien par région, comparez le pass aux billets à l'unité.</li>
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
        <td class="left"><input type="text" data-dest="${i}" data-champ="nom" value="${escapeAttr(d.nom)}" aria-label="Destination ${i + 1}"></td>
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
    Les destinations « Conserver » alimentent les listes déroulantes de l'itinéraire.</p>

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
    input.addEventListener('change', (e) => {
      const i = parseInt(e.target.dataset.dest, 10);
      const champ = e.target.dataset.champ;
      let val = e.target.value;
      if (champ === 'duree') val = val === '' ? '' : parseInt(val, 10);
      state.destinations[i][champ] = val;
      sauvegarder();
      renderDestinations();
      renderItineraire(); // les listes déroulantes peuvent changer
    });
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

/* ---------- MON ITINÉRAIRE ---------- */

function renderItineraire() {
  const el = $('#tab-itineraire');
  const J = joursCalendaires();
  const N = nuitsCalendaires();
  const nuitsReparties = sommeNuitsReparties();
  const activiteReelle = joursActiviteReels();
  const conservees = destinationsConservees();

  // Options de ville/nuit
  const optionsVille = (val) => {
    let opts = `<option value=""></option>`;
    conservees.forEach(c => {
      opts += `<option ${c === val ? 'selected' : ''}>${escapeAttr(c)}</option>`;
    });
    // Si la valeur saisie n'est pas dans la liste, on ajoute une option libre
    if (val && conservees.indexOf(val) === -1) {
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

  let rows = '';
  for (let i = 0; i < J; i++) {
    const l = state.itineraire.lignes[i];
    const numJour = i + 1;
    const dateJour = state.itineraire.dateArrivee
      ? addDays(state.itineraire.dateArrivee, i)
      : '';
    const disp = disponibiliteLigne(i);
    const clsDisp = disp === 0.5 ? 'c-yellow c-bold' : 'c-grey';

    const prec = i > 0 ? state.itineraire.lignes[i - 1] : null;
    let clsNuit = '';
    if (l.nuitA && prec && l.nuitA !== prec.nuitA) clsNuit = 'c-red c-bold';
    else if (l.nuitA && prec && l.nuitA === prec.nuitA) clsNuit = 'c-blue';

    const clsRole = l.role === 'Base' ? 'c-blue'
      : l.role === 'Étape' ? 'c-yellow'
      : l.role === 'Excursion' ? 'c-green' : '';

    const clsNuits = l.nbNuits !== '' ? 'c-blue c-bold' : '';

    let clsReserver = '';
    let aReserverValeur = l.aReserver;
    if (aReserverValeur) {
      const dt = parseDate(aReserverValeur);
      if (dt) {
        const aujourdhui = new Date();
        aujourdhui.setHours(0, 0, 0, 0);
        const seuil = new Date(aujourdhui.getTime() + 7 * 86400000);
        if (dt <= seuil) clsReserver = 'c-red c-bold';
        else clsReserver = 'c-green';
      }
    }

    rows += `
      <tr>
        <td>${numJour}</td>
        <td>${dateJour ? formatDateFr(dateJour, true) : ''}</td>
        <td class="left">
          <select data-itin="${i}" data-champ="ville" aria-label="Ville visitée jour ${numJour}">${optionsVille(l.ville)}</select>
        </td>
        <td class="${clsNuit}">
          <select data-itin="${i}" data-champ="nuitA" aria-label="Nuit à jour ${numJour}">${optionsVille(l.nuitA)}</select>
        </td>
        <td class="${clsNuits}"><input type="number" class="num" min="0" step="1" data-itin="${i}" data-champ="nbNuits" value="${escapeAttr(l.nbNuits)}" aria-label="Nombre de nuits jour ${numJour}"></td>
        <td class="left"><input type="text" data-itin="${i}" data-champ="programme" value="${escapeAttr(l.programme)}" aria-label="Programme jour ${numJour}"></td>
        <td class="left">
          <select data-itin="${i}" data-champ="transport" aria-label="Transport jour ${numJour}">${optionsListe(LISTES.transport, l.transport)}</select>
        </td>
        <td><input type="text" data-itin="${i}" data-champ="dureeTransport" placeholder="HH:MM" value="${escapeAttr(l.dureeTransport)}" aria-label="Durée transport jour ${numJour}"></td>
        <td class="left"><input type="text" data-itin="${i}" data-champ="remarques" value="${escapeAttr(l.remarques)}" aria-label="Remarques jour ${numJour}"></td>
        <td class="${clsRole}">
          <select data-itin="${i}" data-champ="role" aria-label="Rôle jour ${numJour}">${optionsListe(LISTES.role, l.role)}</select>
        </td>
        <td class="${clsDisp}">${disp === '' ? '' : disp.toLocaleString('fr-FR', { maximumFractionDigits: 1 })}</td>
        <td>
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

  // Écouteurs paramètres
  el.querySelector('#date-arrivee').addEventListener('change', (e) => {
    state.itineraire.dateArrivee = e.target.value;
    sauvegarder();
    renderItineraire();
  });
  el.querySelector('#date-depart').addEventListener('change', (e) => {
    state.itineraire.dateDepart = e.target.value;
    sauvegarder();
    renderItineraire();
  });
  el.querySelector('#duree-manuelle').addEventListener('change', (e) => {
    state.itineraire.dureeManuelle = e.target.value;
    sauvegarder();
    renderItineraire();
  });

  // Écouteurs lignes
  el.querySelectorAll('[data-itin]').forEach(input => {
    input.addEventListener('change', (e) => {
      const i = parseInt(e.target.dataset.itin, 10);
      const champ = e.target.dataset.champ;
      let val = e.target.value;
      if (champ === 'nbNuits') val = val === '' ? '' : parseInt(val, 10);
      state.itineraire.lignes[i][champ] = val;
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
  const J = joursCalendaires();
  const N = nuitsCalendaires();
  const totalQuotidien = totalBudgetQuotidien();
  const totalT = totalTrajets();
  const passPrix = prixPassChoisi();
  const dureePass = state.budget.dureePassChoisie;

  // Lignes du tableau A
  let rowsA = '';
  state.budget.postes.forEach((p, i) => {
    const jours = p.base === 'nuits' ? N : J;
    const m = parseFloat(p.montant);
    const sousTotal = isNaN(m) ? 0 : m * jours;
    rowsA += `
      <tr>
        <td class="left"><input type="text" data-post="${i}" data-champ="region" value="${escapeAttr(p.region)}" aria-label="Région ${i + 1}"></td>
        <td class="left"><input type="text" data-post="${i}" data-champ="poste" value="${escapeAttr(p.poste)}" aria-label="Poste ${i + 1}"></td>
        <td><input type="number" class="num" min="0" step="1" data-post="${i}" data-champ="montant" value="${escapeAttr(p.montant)}" aria-label="Montant ${i + 1}"></td>
        <td>${jours}</td>
        <td>${sousTotal.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })}</td>
        <td><button class="btn btn-small btn-danger" data-suppr-post="${i}" aria-label="Supprimer la ligne ${i + 1}">✕</button></td>
      </tr>
    `;
  });

  // Lignes du tableau B (trajets)
  let rowsB = '';
  state.budget.trajets.forEach((t, i) => {
    rowsB += `
      <tr>
        <td class="left"><input type="text" data-traj="${i}" data-champ="trajet" value="${escapeAttr(t.trajet)}" aria-label="Trajet ${i + 1}"></td>
        <td class="left"><input type="text" data-traj="${i}" data-champ="type" value="${escapeAttr(t.type)}" aria-label="Type de train ${i + 1}"></td>
        <td><input type="number" class="num" min="0" step="1" data-traj="${i}" data-champ="prix" value="${escapeAttr(t.prix)}" aria-label="Prix ${i + 1}"></td>
      </tr>
    `;
  });

  // Comparatif
  let comparatifHtml = '';
  if (passPrix === null) {
    comparatifHtml = `
      <div class="comparatif neutral">
        COMPARATIF : billets à l'unité = ${formatEuros(totalT)} • Prix du JR Pass non renseigné pour cette durée (à vérifier sur japanrailpass.net)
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

  // Tarifs pass
  const tarifs = state.budget.tarifsPass;
  const prix7 = (parseFloat(tarifs['7 jours']) || 0) / (parseFloat(state.budget.taux) || TAUX_YEN_DEFAUT);

  el.innerHTML = `
    <h2>Budget &amp; JR Pass</h2>
    <p class="note">Chapitre 1 du guide : budget quotidien en euros par région, puis comparatif JR Pass vs billets à l'unité. Tous les montants sont en €.</p>

    <div class="params">
      <label>Taux indicatif (¥ pour 1 €)
        <input type="number" id="taux-yen" min="1" step="1" value="${escapeAttr(state.budget.taux)}">
      </label>
    </div>
    <p class="note">Les tarifs du guide donnés en ¥ (JR Pass 7 jours = 53 000 ¥) sont convertis en € à partir de ce taux. Modifiez-le si besoin.</p>

    <h3>A. Budget quotidien estimé — en euros, par région</h3>
    <p class="note">Repères du guide : 120 à 180 € / jour / personne pour un voyage confortable en autonomie (base chambre double).
    Hôtel d'affaires : 80–130 € la nuit pour deux ; ryokan : 300–500 € la nuit pour deux ; déjeuner : 6–10 € ; dîner izakaya : 20–35 €.
    Écart régional : Kantō 120–160 €/nuit, Kyoto comparable, Osaka 20–30 % moins cher, Ouest (Hiroshima) 70–100 €/nuit.</p>

    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Région</th>
            <th>Poste de dépense</th>
            <th>Budget / jour (€)</th>
            <th>Jours concernés</th>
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
    <p class="note">Ajustez les budgets/jour selon votre style de voyage et les régions réellement visitées.
    Supprimez les lignes des régions que vous ne traversez pas.</p>
    <p style="text-align:center;">
      <button class="btn" id="btn-ajouter-post">+ Ajouter un poste</button>
    </p>

    <h3>B. JR Pass vs billets à l'unité — montants en €</h3>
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

    <h3>Tarifs JR Pass national (classe ordinaire, adulte) — en €</h3>
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Durée du pass</th>
            <th>Prix (€)</th>
            <th>Source / note</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>7 jours</td>
            <td>${formatEuros(prix7)}</td>
            <td class="left note">Guide : 53 000 ¥ (converti via le taux)</td>
          </tr>
          <tr>
            <td>14 jours</td>
            <td>
              <input type="number" class="num" min="0" step="1" data-pass="14 jours" value="${escapeAttr(tarifs['14 jours'])}" aria-label="Tarif 14 jours en euros" placeholder="À saisir">
            </td>
            <td class="left note">À vérifier sur japanrailpass.net</td>
          </tr>
          <tr>
            <td>21 jours</td>
            <td>
              <input type="number" class="num" min="0" step="1" data-pass="21 jours" value="${escapeAttr(tarifs['21 jours'])}" aria-label="Tarif 21 jours en euros" placeholder="À saisir">
            </td>
            <td class="left note">À vérifier sur japanrailpass.net</td>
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
    (soit ≈ ${formatEuros(28000 / (parseFloat(state.budget.taux) || TAUX_YEN_DEFAUT))}). Un pass 7 jours à 53 000 ¥ ne devient donc rentable
    que si vous ajoutez, dans la même semaine, une extension significative. Pour un circuit concentré sur une seule région,
    les billets à l'unité sont souvent moins chers.</p>
  `;

  // Écouteurs
  el.querySelector('#taux-yen').addEventListener('change', (e) => {
    state.budget.taux = e.target.value === '' ? TAUX_YEN_DEFAUT : parseFloat(e.target.value);
    sauvegarder();
    renderBudget();
  });

  el.querySelectorAll('[data-post]').forEach(input => {
    input.addEventListener('change', (e) => {
      const i = parseInt(e.target.dataset.post, 10);
      const champ = e.target.dataset.champ;
      let val = e.target.value;
      if (champ === 'montant') val = val === '' ? '' : parseFloat(val);
      state.budget.postes[i][champ] = val;
      sauvegarder();
      renderBudget();
    });
  });

  el.querySelectorAll('[data-suppr-post]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const i = parseInt(e.target.dataset.supprPost, 10);
      state.budget.postes.splice(i, 1);
      sauvegarder();
      renderBudget();
    });
  });

  const btnAjoutPost = el.querySelector('#btn-ajouter-post');
  if (btnAjoutPost) {
    btnAjoutPost.addEventListener('click', () => {
      state.budget.postes.push({ region: '', poste: '', montant: '', base: 'jours' });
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

  el.querySelectorAll('[data-pass]').forEach(input => {
    input.addEventListener('change', (e) => {
      const duree = e.target.dataset.pass;
      state.budget.tarifsPass[duree] = e.target.value === '' ? '' : parseFloat(e.target.value);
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
              <th>Programme / idées</th><th>Transport utilisé</th><th>Durée transport</th>
              <th>Remarques</th><th>Rôle</th><th>Disponibilité</th><th>Bagages</th><th>À réserver avant le</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>1</td><td>dim. 04/04</td><td class="left">Tokyo</td><td>Tokyo</td><td class="c-blue c-bold">2</td>
              <td class="left">Asakusa, Skytree</td><td class="left"></td><td></td><td class="left"></td>
              <td class="c-blue">Base</td><td class="c-yellow c-bold">0,5</td><td>Coin locker</td><td></td>
            </tr>
            <tr>
              <td>2</td><td>lun. 05/04</td><td class="left">Tokyo</td><td class="c-blue">Tokyo</td><td></td>
              <td class="left">Shinjuku, Shibuya</td><td class="left"></td><td></td><td class="left"></td>
              <td class="c-blue">Base</td><td class="c-grey">1</td><td></td><td></td>
            </tr>
            <tr>
              <td>3</td><td>mar. 06/04</td><td class="left">Hakone</td><td class="c-red c-bold">Hakone</td><td class="c-blue c-bold">1</td>
              <td class="left">Lac Ashi, bateau pirate</td><td class="left">Train</td><td>02:00</td>
              <td class="left">Prendre Hakone free pass</td>
              <td class="c-yellow">Étape</td><td class="c-yellow c-bold">0,5</td><td>Takuhaibin</td><td></td>
            </tr>
            <tr>
              <td>4</td><td>mer. 07/04</td><td class="left">Kyoto</td><td class="c-red c-bold">Kyoto</td><td class="c-blue c-bold">3</td>
              <td class="left">Arashiyama, Gion</td><td class="left">Shinkansen</td><td>03:00</td>
              <td class="left"></td>
              <td class="c-blue">Base</td><td class="c-yellow c-bold">0,5</td><td></td><td></td>
            </tr>
            <tr>
              <td>5</td><td>jeu. 08/04</td><td class="left">Kyoto</td><td class="c-blue">Kyoto</td><td></td>
              <td class="left">Fushimi Inari</td><td class="left"></td><td></td>
              <td class="left">Quartier des brasseries ?</td>
              <td class="c-blue">Base</td><td class="c-grey">1</td><td></td><td></td>
            </tr>
            <tr>
              <td>6</td><td>ven. 09/04</td><td class="left">Kyoto</td><td class="c-blue">Kyoto</td><td></td>
              <td class="left">Chemin de la philosophie</td><td class="left"></td><td></td><td class="left"></td>
              <td class="c-blue">Base</td><td class="c-grey">1</td><td></td><td></td>
            </tr>
            <tr>
              <td>7</td><td>sam. 10/04</td><td class="left">Osaka</td><td class="c-blue">Kyoto</td><td></td>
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
      }
      if (!state.budget.postes || !state.budget.postes.length) {
        state.budget.postes = creerPostesBudget();
      }
      if (!state.budget.trajets || state.budget.trajets.length !== MAX_TRAJETS) {
        state.budget.trajets = creerTrajetsVides();
      }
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
  const lignes = [['Jour', 'Date', 'Ville visitée', 'Nuit à', 'Nombre Nuits', 'Programme / idées',
    'Transport utilisé', 'Durée transport', 'Remarques', 'Rôle', 'Disponibilité', 'Bagages', 'À réserver avant le']];
  for (let i = 0; i < J; i++) {
    const l = state.itineraire.lignes[i];
    const dateJour = state.itineraire.dateArrivee ? addDays(state.itineraire.dateArrivee, i) : '';
    const disp = disponibiliteLigne(i);
    lignes.push([
      i + 1,
      dateJour ? formatDateCourt(dateJour) : '',
      l.ville, l.nuitA, l.nbNuits, l.programme, l.transport, l.dureeTransport,
      l.remarques, l.role, disp, l.bagages, l.aReserver
    ]);
  }
  telecharger('itineraire.csv', lignes.map(l => l.map(csvEscape).join(';')).join('\n'), 'text/csv;charset=utf-8');
}

function exporterCSVBudget() {
  const J = joursCalendaires();
  const N = nuitsCalendaires();
  const lignes = [['Section', 'Détail', 'Montant (€)']];
  state.budget.postes.forEach(p => {
    const jours = p.base === 'nuits' ? N : J;
    const m = parseFloat(p.montant) || 0;
    lignes.push([p.region, p.poste + ' (' + jours + ' j)', m * jours]);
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

function effacerTout() {
  if (!confirm('Effacer toutes les données et revenir à l\'état initial ?')) return;
  localStorage.removeItem(STORAGE_KEY);
  chargerEtat();
  renderAll();
}

/* ----------------------------- INITIALISATION ---------------------------- */

document.addEventListener('DOMContentLoaded', () => {
  chargerEtat();
  renderAll();

  // Navigation onglets
  $$('.tab').forEach(t => {
    t.addEventListener('click', () => activerOnglet(t.dataset.tab));
  });

  // Export / import
  $('#btn-export-json').addEventListener('click', exporterJSON);
  $('#btn-import-json').addEventListener('click', () => $('#file-import').click());
  $('#file-import').addEventListener('change', (e) => {
    if (e.target.files[0]) importerJSON(e.target.files[0]);
    e.target.value = '';
  });
  $('#btn-export-csv-dest').addEventListener('click', exporterCSVDestinations);
  $('#btn-export-csv-itin').addEventListener('click', exporterCSVItineraire);
  $('#btn-export-csv-budget').addEventListener('click', exporterCSVBudget);
  $('#btn-reset').addEventListener('click', effacerTout);
});