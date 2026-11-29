// Edytor geometrii z podglądem na mapie (Leaflet, ładowany w editor.html jako globalne L).
// Punkt: klik w mapę ustawia go, przeciąganie przesuwa. Obszar / trasa: klik dodaje kolejny wierzchołek,
// przeciąganie przesuwa, prawy klik na wierzchołku usuwa. Współrzędne można też wpisać (jedna para na linię).
// Format wyjścia jak w danych: { kind, coords } ze współrzędnymi [szerokość, długość].

const round = (n) => Math.round(n * 1000) / 1000;
const KIND_LABEL = { "": "Brak (rekord bez miejsca na mapie)", point: "Punkt", area: "Obszar", route: "Trasa" };

export function createGeoEditor({ onChange }) {
  let kind = "";
  let pts = [];       // punkt: [[lat, lon]]; obszar/trasa: lista
  let color = "#5a5248";
  let adding = true;

  const kindSelect = document.createElement("select");
  for (const [v, l] of Object.entries(KIND_LABEL)) kindSelect.append(new Option(l, v));
  const addBtn = btn("Dodawaj punkty klikiem", "Włącz / wyłącz dodawanie wierzchołków klikiem w mapę");
  const undoBtn = btn("Cofnij ostatni", "Usuń ostatni wierzchołek");
  const clearBtn = btn("Wyczyść", "Usuń wszystkie punkty");
  const bar = div("geo-bar", kindSelect, addBtn, undoBtn, clearBtn);
  const coordsBox = document.createElement("textarea");
  coordsBox.rows = 4;
  coordsBox.spellcheck = false;
  coordsBox.placeholder = "szerokość, długość (jedna para na linię), np. 31.771, 35.217";
  const hint = div("geo-hint");
  const mapEl = div("geo-map");
  const el = div("geo-editor", bar, mapEl, hint, coordsBox);

  function btn(text, title) {
    const b = document.createElement("button");
    b.type = "button"; b.textContent = text; b.title = title; b.className = "mini-btn";
    return b;
  }
  function div(cls, ...kids) { const d = document.createElement("div"); d.className = cls; d.append(...kids); return d; }

  let map = null;
  let layer = null;
  function ensureMap() {
    if (map) return;
    map = L.map(mapEl, { minZoom: 2, zoomSnap: 0.5 }).setView([32, 37], 5);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 18, attribution: "© OpenStreetMap" }).addTo(map);
    map.on("click", (e) => {
      if (!kind) return;
      const p = [round(e.latlng.lat), round(e.latlng.lng)];
      if (kind === "point") pts = [p];
      else if (adding) pts.push(p);
      else return;
      redraw(false); emit();
    });
  }

  const vertexIcon = () => L.divIcon({ className: "geo-vertex", iconSize: [12, 12] });

  function redraw(fit) {
    ensureMap();
    layer?.remove();
    layer = L.layerGroup().addTo(map);
    const latlngs = pts;
    if (kind === "area" && pts.length >= 3) L.polygon(latlngs, { color, weight: 2, fillOpacity: 0.18, dashArray: "6 4" }).addTo(layer);
    else if ((kind === "route" || kind === "area") && pts.length >= 2) L.polyline(latlngs, { color, weight: 3, dashArray: kind === "route" ? "8 6" : null }).addTo(layer);
    pts.forEach((p, i) => {
      const m = L.marker(p, { draggable: true, icon: kind === "point" ? new L.Icon.Default() : vertexIcon() }).addTo(layer);
      m.on("dragend", () => { const ll = m.getLatLng(); pts[i] = [round(ll.lat), round(ll.lng)]; redraw(false); emit(); });
      m.on("contextmenu", () => { if (kind !== "point") { pts.splice(i, 1); redraw(false); emit(); } });
      if (kind !== "point") m.bindTooltip(String(i + 1), { permanent: false, direction: "top" });
    });
    if (fit && pts.length) map.fitBounds(L.latLngBounds(pts), { padding: [30, 30], maxZoom: kind === "point" ? 8 : 9 });
    coordsBox.value = pts.map((p) => `${p[0]}, ${p[1]}`).join("\n");
    updateUi();
  }

  function updateUi() {
    const drawing = kind === "area" || kind === "route";
    addBtn.hidden = !drawing; undoBtn.hidden = !drawing; clearBtn.hidden = !kind; coordsBox.hidden = !kind;
    addBtn.classList.toggle("is-on", drawing && adding);
    addBtn.textContent = adding ? "Dodawanie punktów: włączone" : "Dodawanie punktów: wyłączone";
    mapEl.classList.toggle("is-drawing", !!kind && (kind === "point" || adding));
    const need = kind === "area" ? 3 : kind === "route" ? 2 : 1;
    hint.textContent = !kind ? "Bez geometrii rekord nie pojawi się na mapie."
      : kind === "point" ? "Kliknij w mapę, aby ustawić punkt; przeciągnij znacznik, aby go przesunąć."
      : `Klikaj kolejne wierzchołki (min. ${need}); przeciągnij, aby przesunąć; prawy klik na wierzchołku usuwa go. Teraz: ${pts.length}.`;
  }

  function value() {
    if (!kind || !pts.length) return null;
    return { kind, coords: kind === "point" ? pts[0] : pts.map((p) => [...p]) };
  }
  const emit = () => onChange?.(value());

  kindSelect.addEventListener("change", () => {
    const next = kindSelect.value;
    if (next === "point" && pts.length > 1) pts = [pts[0]];
    kind = next;
    if (!kind) pts = [];
    adding = true;
    redraw(true); emit();
  });
  addBtn.addEventListener("click", () => { adding = !adding; updateUi(); });
  undoBtn.addEventListener("click", () => { pts.pop(); redraw(false); emit(); });
  clearBtn.addEventListener("click", () => { pts = []; redraw(false); emit(); });
  coordsBox.addEventListener("change", () => {
    const parsed = coordsBox.value.split("\n").map((l) => l.trim()).filter(Boolean).map((l) => l.split(/[,;\s]+/).map(Number));
    if (parsed.every((p) => p.length === 2 && p.every(Number.isFinite))) { pts = kind === "point" ? parsed.slice(0, 1) : parsed; redraw(true); emit(); }
    else hint.textContent = "Nie rozumiem współrzędnych: wpisz po jednej parze „szerokość, długość” w linii.";
  });

  return {
    el,
    /** Ustawia wartość z rekordu (bez wywoływania onChange). */
    set(geometry, newColor) {
      color = newColor || "#5a5248";
      kind = geometry?.kind ?? "";
      pts = !geometry ? [] : geometry.kind === "point" ? [[...geometry.coords]] : geometry.coords.map((p) => [...p]);
      kindSelect.value = kind;
      adding = true;
      redraw(true);
    },
    get: value,
    /** Wołać, gdy mapa staje się widoczna (Leaflet musi przeliczyć rozmiar). */
    refresh() { ensureMap(); map.invalidateSize(); if (pts.length) map.fitBounds(L.latLngBounds(pts), { padding: [30, 30], maxZoom: kind === "point" ? 8 : 9 }); },
  };
}
