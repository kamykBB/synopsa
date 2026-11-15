// Mapa (Leaflet): punkty, obszary i trasy z jednego modelu danych.
// Reaguje na stan: filtruje warstwy wg okna czasu i filtrów, a po wyborze elementu
// osi czasu centruje widok i podświetla powiązane miejsca.

const ACCENT = "#a63d2f";
const POINT_STYLE = { radius: 6, weight: 1.5, color: "#faf7f1", fillOpacity: 0.95 };

export function createMap({ mount, model, onSelect }) {
  const L = window.L;
  const container = mount.querySelector("#map");
  const map = L.map(container, { minZoom: 3, zoomSnap: 0.5 });
  const HOME_BOUNDS = [[24, 24], [42.5, 56]]; // Bliski Wschód
  map.fitBounds(HOME_BOUNDS);

  // Podkład zapasowy (rastrowy OSM) – działa od razu i gdy wektorowy się nie wczyta.
  const rasterBase = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 12,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  }).addTo(map);
  addVectorBase();

  /** OpenFreeMap (kafelki wektorowe, bez klucza API). Style domyślnie podpisują miejsca
   *  w alfabecie łacińskim + lokalnym; tu podmieniamy podpisy na: polski -> łaciński -> angielski -> lokalny. */
  async function addVectorBase() {
    if (!window.maplibregl || !L.maplibreGL) return;
    try {
      const res = await fetch("https://tiles.openfreemap.org/styles/liberty");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const style = await res.json();
      const polish = ["coalesce", ["get", "name:pl"], ["get", "name:latin"], ["get", "name_en"], ["get", "name"]];
      for (const layer of style.layers) {
        const tf = layer.layout?.["text-field"];
        if (tf !== undefined && JSON.stringify(tf).includes("name")) layer.layout["text-field"] = polish;
      }
      const vector = L.maplibreGL({
        style, pane: "tilePane",
        attribution: '&copy; <a href="https://openfreemap.org">OpenFreeMap</a> <a href="https://www.openmaptiles.org/">&copy; OpenMapTiles</a> Data from <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map);
      // Wektorowa warstwa jest niewidoczna, dopóki się nie wczyta; do tego czasu (i przy awarii) widać OSM.
      const gl = vector.getMaplibreMap();
      const pane = gl.getContainer();
      pane.style.visibility = "hidden";
      gl.on("error", (e) => console.warn("[mapa] MapLibre:", e.error?.message ?? e));
      gl.once("load", () => { pane.style.visibility = ""; map.removeLayer(rasterBase); });
    } catch (err) {
      console.warn("[mapa] OpenFreeMap niedostępny, zostaje podkład OSM:", err.message);
    }
  }

  map.createPane("areas").style.zIndex = 410;
  map.createPane("routes").style.zIndex = 420;
  map.createPane("points").style.zIndex = 430;

  const note = document.createElement("div");
  note.className = "map-note";
  note.hidden = true;
  mount.append(note);
  let noteTimer;
  const showNote = (text) => {
    note.textContent = text;
    note.hidden = false;
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => { note.hidden = true; }, 3500);
  };

  // Przycisk pełnego ekranu
  const FullscreenControl = L.Control.extend({
    options: { position: "topleft" },
    onAdd() {
      const btn = L.DomUtil.create("button", "map-fs-btn leaflet-bar");
      btn.type = "button";
      btn.title = "Pełny ekran";
      btn.setAttribute("aria-label", "Przełącz pełny ekran mapy");
      btn.textContent = "⤢";
      L.DomEvent.disableClickPropagation(btn);
      L.DomEvent.on(btn, "click", () => setFullscreen(!mount.classList.contains("is-fullscreen")));
      return btn;
    },
  });
  map.addControl(new FullscreenControl());

  function setFullscreen(on) {
    mount.classList.toggle("is-fullscreen", on);
    setTimeout(() => map.invalidateSize(), 50);
  }
  // Dopasowanie mapy po zmianie rozmiaru jednorazowo, po ustaniu zmian (bez przeliczania w każdej klatce).
  let mapResizeTimer = 0;
  new ResizeObserver(() => {
    clearTimeout(mapResizeTimer);
    mapResizeTimer = setTimeout(() => map.invalidateSize(), 120);
  }).observe(container);

  // --- Warstwy ---------------------------------------------------------------
  const entries = new Map(); // id -> { loc, layer, shown, mode }
  for (const loc of model.locations) {
    const { kind, coords } = loc.geometry;
    let layer;
    if (kind === "point") {
      layer = L.circleMarker(coords, { pane: "points", ...POINT_STYLE, fillColor: loc.color, bubblingMouseEvents: false });
      layer.on("click", () => onSelect(loc.id));
    } else if (kind === "area") {
      // Obszary nie mają własnego kliknięcia: klik w mapę sprawdza wszystkie obszary pod kursorem (patrz niżej),
      // bo obszary nakładają się na siebie i bez tego dałoby się trafić tylko ten leżący na wierzchu.
      layer = L.polygon(coords, { pane: "areas" });
      layer.on("mouseover", () => { const e = entries.get(loc.id); if (e.mode !== "active") layer.setStyle({ fillOpacity: 0.22 }); });
      layer.on("mouseout", () => { const e = entries.get(loc.id); if (e.mode) layer.setStyle(styleFor(loc, e.mode)); });
    } else {
      // Szersza tolerancja kliknięcia dla cienkich tras
      layer = L.polyline(coords, { pane: "routes", lineCap: "round", renderer: L.canvas({ pane: "routes", tolerance: 8 }), bubblingMouseEvents: false });
      layer.on("click", () => onSelect(loc.id));
    }
    entries.set(loc.id, { loc, layer, shown: false, mode: null, size: kind === "area" ? areaSize(coords) : 0 });
  }

  /** Przybliżone pole obszaru (do kolejności rysowania: mniejsze na wierzchu). */
  function areaSize(coords) {
    let s = 0;
    for (let i = 0; i < coords.length; i++) {
      const [y1, x1] = coords[i];
      const [y2, x2] = coords[(i + 1) % coords.length];
      s += x1 * y2 - x2 * y1;
    }
    return Math.abs(s) / 2;
  }

  /** Czy punkt leży wewnątrz obszaru (reguła parzystości). */
  function inside(latlng, coords) {
    let c = false;
    for (let i = 0, j = coords.length - 1; i < coords.length; j = i++) {
      const [yi, xi] = coords[i];
      const [yj, xj] = coords[j];
      if (yi > latlng.lat !== yj > latlng.lat && latlng.lng < ((xj - xi) * (latlng.lat - yi)) / (yj - yi) + xi) c = !c;
    }
    return c;
  }

  // Klik w puste miejsce mapy: obszary pod kursorem. Jeden – wybierz; kilka – pokaż listę do wyboru.
  map.on("click", (e) => {
    const hits = [...entries.values()].filter((en) => en.shown && en.loc.geometry.kind === "area" && inside(e.latlng, en.loc.geometry.coords))
      .sort((a, b) => a.size - b.size);
    if (hits.length === 0) return;
    if (hits.length === 1) { onSelect(hits[0].loc.id); return; }
    const box = document.createElement("div");
    box.className = "area-picker";
    const title = document.createElement("p");
    title.textContent = "Obszary w tym miejscu:";
    box.append(title);
    for (const en of hits) {
      const b = document.createElement("button");
      b.type = "button";
      b.innerHTML = `<i style="background:${en.loc.color}"></i>`;
      b.append(en.loc.name);
      b.addEventListener("click", () => { map.closePopup(); onSelect(en.loc.id); });
      box.append(b);
    }
    L.popup({ className: "area-popup", closeButton: true, maxWidth: 260 }).setLatLng(e.latlng).setContent(box).openOn(map);
  });

  function styleFor(loc, mode) {
    const { kind } = loc.geometry;
    const active = mode === "active";
    const muted = mode === "muted";
    if (kind === "point") {
      return { radius: active ? 9 : 6, fillColor: active ? ACCENT : loc.color, fillOpacity: muted ? 0.35 : 0.95, opacity: muted ? 0.4 : 1, weight: active ? 2.5 : 1.5 };
    }
    if (kind === "area") {
      // Delikatne kolory zbliżone do pasków na osi czasu (pole loc.color z locations.json)
      return { color: active ? ACCENT : loc.color, weight: active ? 2.5 : 1.5, dashArray: active ? null : "5 3", fillColor: active ? ACCENT : loc.color, fillOpacity: active ? 0.22 : muted ? 0.04 : 0.12, opacity: muted ? 0.35 : 0.85 };
    }
    return { color: active ? ACCENT : "#6e3f35", weight: active ? 4 : 2.5, dashArray: active ? null : "7 6", opacity: muted ? 0.3 : 0.9 };
  }

  function applyMode(entry, mode) {
    entry.layer.setStyle(styleFor(entry.loc, mode));
    entry.layer.unbindTooltip();
    entry.layer.bindTooltip(entry.loc.name, mode === "active"
      ? { permanent: true, direction: "top", className: "map-label map-label-active", offset: [0, -4] }
      : { sticky: true, direction: "top", className: "map-label" });
    if (mode === "active") entry.layer.bringToFront();
    entry.mode = mode;
  }

  /** Mniejsze obszary leżą na większych, żeby żaden nie był całkowicie przykryty. */
  function stackAreas() {
    const areas = [...entries.values()].filter((en) => en.shown && en.loc.geometry.kind === "area").sort((a, b) => b.size - a.size);
    for (const en of areas) if (en.mode !== "active") en.layer.bringToFront();
  }

  let lastSelected = null;

  function update(state, view) {
    const sel = view.selection;
    let changed = false;
    for (const entry of entries.values()) {
      const visible = view.visibleLocations.has(entry.loc.id);
      if (visible && !entry.shown) { entry.layer.addTo(map); entry.shown = true; entry.mode = null; changed = true; }
      if (!visible && entry.shown) { entry.layer.remove(); entry.shown = false; changed = true; }
      if (!visible) continue;
      const mode = sel ? (sel.locationIds.has(entry.loc.id) ? "active" : "muted") : "normal";
      if (entry.mode !== mode) { applyMode(entry, mode); changed = true; }
    }
    if (changed) stackAreas();

    if (state.selectedId !== lastSelected) {
      lastSelected = state.selectedId;
      if (sel) focusOn([...sel.locationIds]);
    }
  }

  function focusOn(ids) {
    const bounds = L.latLngBounds([]);
    for (const id of ids) {
      const entry = entries.get(id);
      if (!entry) continue;
      const layer = entry.layer;
      bounds.extend(layer.getBounds ? layer.getBounds() : layer.getLatLng());
    }
    if (!bounds.isValid()) {
      showNote("Ten element nie ma powiązanych miejsc na mapie.");
      return;
    }
    const opts = { padding: [50, 50], maxZoom: 8, duration: 0.7 };
    if (bounds.getSouthWest().equals(bounds.getNorthEast())) map.flyTo(bounds.getCenter(), 8, { duration: 0.7 });
    else map.flyToBounds(bounds, opts);
  }

  /** Ponowne wycentrowanie na bieżącym zaznaczeniu (przycisk "Pokaż na mapie"). */
  const refocus = (selection) => { if (selection) focusOn([...selection.locationIds]); };

  return { update, refocus, setFullscreen, isFullscreen: () => mount.classList.contains("is-fullscreen"), invalidate: () => map.invalidateSize() };
}
