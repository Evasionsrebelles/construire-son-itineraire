/* Cartes du guide GCI — gabarit commun.
   Chaque page définit DATA : centre, zoom, calques, points, tracés.
   Le numéro d'un point est porté par le point lui-même (n) :
   ordre de la journée pour le chapitre 4, numéro de jour pour le chapitre 6.
   Les points de détail d'un même jour portent le même numéro, en contour. */
(function () {
  "use strict";

  var JAPAN_CENTER = DATA.center || [36.2, 138.25];
  var JAPAN_ZOOM = DATA.zoom || 6;
  var elBasemapSwitch = document.getElementById("basemap-switch");

  // ============================================================
  // 1) Carte + fond de carte commutable
  // ============================================================
  const map = L.map("map", {
    center: JAPAN_CENTER,
    zoom: JAPAN_ZOOM,
    zoomControl: true,
    preferCanvas: true,
    minZoom: 3,
    worldCopyJump: true,
  });

  const BASEMAP_DEFS = {
    roadmap:   { url: "https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}", maxZoom: 20 },
    terrain:   { url: "https://mt1.google.com/vt/lyrs=p&x={x}&y={y}&z={z}", maxZoom: 20 },
    satellite: { url: "https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}", maxZoom: 20 },
    hybrid:    { url: "https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}", maxZoom: 20 },
  };

  const BASEMAP_ATTRIBUTION = '&copy; <a href="https://www.google.com/maps" target="_blank" rel="noopener">Google Maps</a>';
  let currentBasemapKey = "roadmap";
  let currentTileLayer = null;

  function setBasemap(key) {
    const def = BASEMAP_DEFS[key];
    if (!def) return;
    if (currentTileLayer) map.removeLayer(currentTileLayer);
    currentTileLayer = L.tileLayer(def.url, {
      attribution: BASEMAP_ATTRIBUTION,
      maxZoom: def.maxZoom,
      subdomains: ["mt0", "mt1", "mt2", "mt3"],
    }).addTo(map);
    currentBasemapKey = key;

    elBasemapSwitch.querySelectorAll("button").forEach((b) => {
      b.classList.toggle("active", b.dataset.key === key);
    });
  }
  setBasemap(currentBasemapKey);
  setTimeout(() => map.invalidateSize(), 200);
  window.addEventListener("resize", () => map.invalidateSize());

  elBasemapSwitch.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-key]");
    if (!btn) return;
    setBasemap(btn.dataset.key);
  });

  // ============================================================
  // 2) Calques, tracés, marqueurs, panneau latéral
  // ============================================================
  var ROUTE_STYLE = {
    journee:   { color: "#333333", weight: 3, opacity: 0.8 },
    etape:     { color: "#333333", weight: 3, opacity: 0.8 },
    transfert: { color: "#777777", weight: 3, opacity: 0.9, dashArray: "6 7" },
    excursion: { color: "#777777", weight: 2.5, opacity: 0.9, dashArray: "2 6" }
  };
  var ROLE_LABEL = {
    base: "Base — on y dort plusieurs nuits",
    etape: "Étape — on y dort, le temps de la parenthèse",
    excursion: "Excursion — aller-retour dans la journée, sans bagages",
    journee: "Étape de la journée",
    depart: "Départ",
    detail: "Point de détail du même jour"
  };

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  var layersEl = document.getElementById("layers-list");
  var registry = [];
  var allBounds = [];

  DATA.layers.forEach(function (layer) {
    var group = L.layerGroup().addTo(map);

    (layer.routes || []).forEach(function (r) {
      var st = ROUTE_STYLE[r.kind] || ROUTE_STYLE.journee;
      var line = L.polyline(r.coords, st).addTo(group);
      if (r.label) {
        line.bindPopup('<div class="pop"><b class="t">' + esc(r.label) + "</b>" +
          (r.desc ? esc(r.desc) : "") + "</div>");
      }
      r.coords.forEach(function (c) { allBounds.push(c); });
    });

    var div = document.createElement("div");
    div.className = "layer";
    var head = document.createElement("label");
    head.className = "layer-head";
    head.innerHTML = '<input type="checkbox" checked> ' + esc(layer.name) +
      '<span class="count">' + layer.points.length + " points</span>";
    head.querySelector("input").addEventListener("change", function (e) {
      if (e.target.checked) group.addTo(map); else map.removeLayer(group);
    });
    div.appendChild(head);

    layer.points.forEach(function (p) {
      var sub = !!p.sub;
      var icon = L.divIcon({
        className: "",
        html: '<div class="pin' + (sub ? " sub" : "") + '"><span>' + esc(p.n) + "</span></div>",
        iconSize: [27, 27], iconAnchor: [13, 25], popupAnchor: [0, -23]
      });
      var m = L.marker(p.coords, { icon: icon, title: p.name }).addTo(group);

      var pop = "";
      if (p.img) pop += '<img class="pop-img" src="' + esc(p.img) + '" alt="' + esc(p.name) + '">';
      pop += '<div class="pop">';
      if (p.when) pop += '<span class="when">' + esc(p.when) + "</span>";
      pop += '<b class="t">' + esc(p.name) + "</b>" + esc(p.desc);
      if (p.access) pop += "<br><br>" + esc(p.access);
      if (p.credit) {
        pop += '<div class="credit">Photo : ' + esc(p.credit.author) + ", " +
          esc(p.credit.license) + ' — <a href="' + esc(p.credit.url) +
          '" target="_blank" rel="noopener">Wikimedia Commons</a></div>';
      }
      pop += "</div>";
      m.bindPopup(pop, { maxWidth: 264 });
      registry.push({ n: p.n, coords: p.coords, marker: m });
      allBounds.push(p.coords);

      var item = document.createElement("div");
      item.className = "item";
      item.innerHTML =
        '<div class="num' + (sub ? " sub" : "") + '">' + esc(p.n) + "</div>" +
        (p.img ? '<img class="thumb" src="' + esc(p.img) + '" alt="" loading="lazy">' : "") +
        '<div class="txt">' +
          (p.when ? '<div class="when">' + esc(p.when) + "</div>" : "") +
          '<div class="t">' + esc(p.name) + "</div>" +
          '<div class="d">' + esc(p.desc) + "</div>" +
          (p.access ? '<div class="d">' + esc(p.access) + "</div>" : "") +
          '<div class="role">' + esc(ROLE_LABEL[p.role] || "") + "</div>" +
        "</div>";
      item.addEventListener("click", function () {
        if (!map.hasLayer(group)) {
          group.addTo(map);
          head.querySelector("input").checked = true;
        }
        map.flyTo(p.coords, Math.max(map.getZoom(), DATA.pointZoom || 14), { duration: 0.7 });
        setTimeout(function () { m.openPopup(); }, 750);
      });
      div.appendChild(item);
    });

    layersEl.appendChild(div);
  });

  if (DATA.fit !== false && allBounds.length) {
    map.fitBounds(allBounds, { padding: [34, 34] });
  }

  // Lien profond : ?point=7 centre la carte sur le point 7 et ouvre sa fiche.
  var wanted = new URLSearchParams(window.location.search).get("point");
  if (wanted) {
    var hit = registry.filter(function (r) { return String(r.n) === wanted; })[0];
    if (hit) {
      map.setView(hit.coords, Math.max(map.getZoom(), DATA.pointZoom || 14));
      setTimeout(function () { hit.marker.openPopup(); }, 600);
    }
  }
})();
