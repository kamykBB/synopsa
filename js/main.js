// Punkt wejścia: ładuje dane, tworzy stan i łączy moduły.
// Przepływ: zdarzenie UI -> store.set(...) -> computeView() -> update() każdego modułu.

import { loadModel } from "./data-loader.js";
import { createStore } from "./store.js";
import { computeView, bookScope, narrativeSiblings, narrativeContext } from "./filters.js";
import { createControls, createTimeBar, createPanBar, FONT_SCALE_MIN, FONT_SCALE_MAX } from "./controls.js";
import { createTimeline } from "./timeline.js";
import { createMap } from "./map.js";
import { createDetail } from "./detail.js";
import { createSplitters } from "./splitters.js";

const $ = (id) => document.getElementById(id);

const FONT_KEY = "synopsa.fontScale";
function loadFontScale() {
  try {
    const v = Number(localStorage.getItem(FONT_KEY));
    if (Number.isFinite(v) && v >= FONT_SCALE_MIN && v <= FONT_SCALE_MAX) return v;
  } catch { /* brak dostępu do localStorage */ }
  return 1;
}

async function init() {
  let model;
  try {
    model = await loadModel("data/");
  } catch (err) {
    $("timeline").innerHTML = `<p class="tl-empty">Nie udało się wczytać danych: ${err.message}<br>
      Uruchom stronę przez serwer HTTP (np. rozszerzenie „Live Server” w VS Code) — patrz README.</p>`;
    return;
  }

  const { min, max } = model.config.range;
  // Opcjonalne parametry adresu: ?from=-700&to=-500&q=babilon
  const params = new URLSearchParams(location.search);
  const num = (key, fallback, lo = min, hi = max) => {
    const v = Number(params.get(key));
    return params.has(key) && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : fallback;
  };
  const from = num("from", min);
  const to = Math.max(num("to", max), from + 50);
  const store = createStore({
    enabledRows: new Set(model.rows.keys()),
    layers: new Set(model.layers.map((l) => l.id)),
    collapsed: new Set(),                                    // grupy zwinięte na osi czasu
    menuCollapsed: new Set(model.groups.map((g) => g.id)),   // grupy zwinięte w menu warstw (domyślnie wszystkie)
    query: params.get("q") ?? "",
    from,
    to,
    selectedId: null,
    canBack: false,       // czy jest poprzedni opis do pokazania (przycisk „Wstecz”)
    tab: params.get("tab") === "books" ? "books" : "layers", // zakładka lewego panelu: layers | books
    fontScale: num("fs", loadFontScale(), FONT_SCALE_MIN, FONT_SCALE_MAX),  // skala czcionki całej strony (przyciski A− / A+ w pasku czasu)
  });

  // Historia opisów: przed zmianą zaznaczenia zapamiętujemy opis wraz z ustawieniem filtrów
  // (warstwy i okno czasu), bo wybór księgi lub elementu może je zmienić. „Wstecz” je przywraca.
  const backStack = [];
  function remember(state, nextId) {
    if (!state.selectedId || state.selectedId === nextId) return;
    const top = backStack[backStack.length - 1];
    if (top?.selectedId === state.selectedId) return;
    backStack.push({ selectedId: state.selectedId, enabledRows: state.enabledRows, from: state.from, to: state.to });
    if (backStack.length > 50) backStack.shift();
  }
  function goBack() {
    const snap = backStack.pop();
    if (snap) store.set({ ...snap, canBack: backStack.length > 0 });
  }

  /** Wybór elementu (z osi czasu, mapy albo panelu). Rozszerza okno czasu, jeśli element jest poza nim. */
  function select(id) {
    const rec = model.byId.get(id);
    if (!rec) return;
    const state = store.get();
    remember(state, id);
    const patch = { selectedId: id };
    if (rec.kind === "timeline") {
      patch.from = Math.min(state.from, rec.startYear);
      patch.to = Math.max(state.to, rec.endYear);
      if (!state.enabledRows.has(rec.row.id)) patch.enabledRows = new Set([...state.enabledRows, rec.row.id]);
    }
    patch.canBack = backStack.length > 0;
    store.set(patch);
  }

  function clearSelection() {
    backStack.length = 0; // zamknięcie opisu kończy ścieżkę „Wstecz”
    store.set({ selectedId: null, canBack: false });
  }

  /** Wybór księgi: zaznacza ją i ustawia w "Warstwach" tylko te, w których leżą jej elementy (tło, historia, powstawanie). */
  function selectBook(id) {
    const scope = bookScope(model, id);
    if (!scope) return;
    const rec = scope.book;
    const state = store.get();
    remember(state, rec.id);
    store.set({
      canBack: backStack.length > 0,
      selectedId: rec.id,
      enabledRows: new Set(scope.rowIds),
      // Warstwy (polityka, archeologia, kanon) elementów księgi też muszą być włączone, inaczej część zakresu byłaby ukryta.
      layers: new Set([...state.layers, ...[...scope.ids].map((i) => model.byId.get(i)?.layer).filter(Boolean)]),
      from: Math.min(state.from, rec.startYear),
      to: Math.max(state.to, rec.endYear),
    });
  }

  /**
   * Przejście do narracji (strzałki, pasek bloku): zaznacza ją i ustawia oś i mapę tak, by pokazywały też kontekst:
   * wiersze i warstwy narracji, jej tła historycznego, źródeł i księgi oraz okno czasu obejmujące narrację i jej tło.
   * Nie zapisuje historii „Wstecz” (wstecz wraca do elementu sprzed przeglądania narracji).
   */
  function goNarrative(rec) {
    if (!rec) return;
    const state = store.get();
    const context = narrativeContext(model, rec);
    const book = model.byId.get(`canon-${rec.category.slice(3)}`);
    const scope = book ? bookScope(model, book.id) : null;
    const involved = [rec, ...context];
    const rows = new Set([...(scope?.rowIds ?? []), ...involved.map((r) => r.row?.id).filter(Boolean)]);
    const layers = new Set([...state.layers, ...involved.map((r) => r.layer).filter(Boolean)]);
    const spanOf = involved.filter((r) => r.row?.groupId !== "formation");
    const lo = Math.min(...spanOf.map((r) => r.startYear));
    const hi = Math.max(...spanOf.map((r) => r.endYear));
    const pad = Math.max(50, (hi - lo) * 0.06);
    let from = Math.max(min, Math.round(lo - pad));
    let to = Math.min(max, Math.round(hi + pad));
    if (to - from < 400) { const mid = Math.round((from + to) / 2); from = Math.max(min, mid - 200); to = Math.min(max, mid + 200); }
    store.set({ selectedId: rec.id, enabledRows: rows, layers, from, to, canBack: backStack.length > 0 });
  }

  /** Poprzednia / następna narracja tej samej księgi (z rekordu księgi „następna” przechodzi do pierwszej narracji). */
  function stepNarrative(dir) {
    const rec = model.byId.get(store.get().selectedId);
    const list = narrativeSiblings(model, rec);
    if (!rec || !list.length) return;
    const i = rec.type === "narrative" ? list.indexOf(rec) : -1;
    const next = i === -1 ? (dir > 0 ? list[0] : null) : list[i + dir];
    if (next) goNarrative(next);
  }

  const controls = createControls({ mount: $("controls"), model, store, onSelectBook: selectBook });
  const timeBar = createTimeBar({ mount: $("time-bar"), model, store });
  const panBar = createPanBar({ mount: $("pan-bar"), wheelTarget: $("timeline"), model, store });
  const timeline = createTimeline({
    mount: $("timeline"), model, onSelect: select,
    onToggleGroup: (id) => {
      const next = new Set(store.get().collapsed);
      next.has(id) ? next.delete(id) : next.add(id);
      store.set({ collapsed: next });
    },
  });
  const map = createMap({ mount: $("map-panel"), model, onSelect: select });
  const detail = createDetail({
    mount: $("detail"), model, onSelect: select, onClose: clearSelection, onBack: goBack, onSelectBook: selectBook,
    onStep: stepNarrative, onGoNarrative: (id) => goNarrative(model.byId.get(id)),
    onShowOnMap: () => map.refocus(computeView(model, store.get()).selection),
  });

  createSplitters({ atlas: document.querySelector(".atlas"), top: document.querySelector(".top"), wrap: document.querySelector(".timeline-wrap") });

  let appliedScale = null;
  function refresh() {
    const state = store.get();
    if (state.fontScale !== appliedScale) {
      appliedScale = state.fontScale;
      document.documentElement.style.setProperty("--s", String(appliedScale));
      try { localStorage.setItem(FONT_KEY, String(appliedScale)); } catch { /* tryb prywatny */ }
    }
    const view = computeView(model, state);
    controls.update(state, view);
    timeBar.update(state);
    panBar.update(state);
    timeline.update(state, view);
    map.update(state, view);
    detail.update(state);
    // Adres z #id pozwala linkować do konkretnego elementu
    const hash = state.selectedId ? `#${state.selectedId}` : "";
    if (location.hash !== hash) history.replaceState(null, "", `${location.pathname}${location.search}${hash}`);
  }

  let frame = 0;
  store.subscribe(() => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(refresh);
  });

  // Odnośnik do narracji pokazuje ją od razu z kontekstem (jak strzałki); inne elementy zaznacza zwykły wybór.
  function openFromLink(id) {
    const rec = model.byId.get(id);
    if (rec?.type === "narrative") goNarrative(rec); else select(id);
  }

  window.addEventListener("keydown", (e) => {
    const typing = ["INPUT", "TEXTAREA"].includes(e.target.tagName) && e.target.type !== "range";
    if (e.key === "/" && !typing) { e.preventDefault(); controls.focusSearch(); }
    if (e.altKey && e.key === "ArrowLeft" && !typing && store.get().canBack) { e.preventDefault(); goBack(); }
    // PageDown / PageUp (także z pilota do prezentacji): następna / poprzednia narracja księgi.
    if ((e.key === "PageDown" || e.key === "PageUp") && !typing && !e.altKey && !e.ctrlKey && !e.metaKey) {
      e.preventDefault(); stepNarrative(e.key === "PageDown" ? 1 : -1);
    }
    if (e.key === "Escape") {
      if (map.isFullscreen()) map.setFullscreen(false);
      else if (store.get().selectedId) clearSelection();
    }
  });

  window.addEventListener("hashchange", () => {
    const id = location.hash.slice(1);
    if (id && id !== store.get().selectedId) openFromLink(id);
  });

  // Hash trzeba odczytać PRZED pierwszym refresh(), bo ten synchronizuje adres ze stanem.
  const initial = location.hash.slice(1);
  if (initial) openFromLink(initial);
  refresh();

  if (model.warnings.length) console.info(`[dane] ${model.warnings.length} ostrzeżeń — zobacz powyżej.`);
}

init();
