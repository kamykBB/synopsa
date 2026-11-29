// Cała logika filtrowania w jednym miejscu (czyste funkcje, bez DOM).
// computeView() jest wywoływane raz po każdej zmianie stanu; moduły UI tylko rysują wynik.

import { fold } from "./utils.js";

/** Czy rekord nakłada się na okno czasu [from, to]? Rekord bez dat jest zawsze "w oknie". */
export function overlaps(rec, from, to) {
  if (rec.startYear == null) return true;
  return rec.startYear <= to && (rec.endYear ?? rec.startYear) >= from;
}

/**
 * Zakres księgi: księga (canon-*), jej rekord powstania (comp-*), wszystko, co jest z nimi powiązane
 * (tło historyczne, wydarzenia biblijne, źródła) oraz pasek okresu z jej wiersza; rowIds = jej warstwy.
 * Zwraca { book, comp, ids, locationIds } albo null, gdy id nie wskazuje księgi.
 */
export function bookScope(model, id) {
  const rec = model.byId.get(id);
  if (!rec) return null;
  let book = rec;
  let comp = null;
  if (rec.id.startsWith("comp-")) {
    comp = rec;
    book = model.neighbors(rec.id).events.find((e) => e.id.startsWith("canon-")) ?? null;
  }
  if (!book || !book.id.startsWith("canon-")) return null;
  comp ??= model.neighbors(book.id).events.find((e) => e.id.startsWith("comp-")) ?? null;

  const ids = new Set([book.id]);
  if (comp) ids.add(comp.id);
  for (const r of [book, comp]) {
    if (!r) continue;
    for (const e of model.neighbors(r.id).events) if (e.kind === "timeline") ids.add(e.id);
  }
  // Narracje i wydarzenia z wiersza tej księgi. Ich własnych powiązań NIE dołączamy (zakres kończy się na 1 kroku od księgi).
  for (const r of model.timelineRecords) if (r.category === book.category) ids.add(r.id);

  const locationIds = new Set();
  for (const rid of ids) for (const p of model.neighbors(rid).places) locationIds.add(p.id);
  // Wiersze (warstwy), w których leżą elementy księgi – to one są "kluczowe" dla tej księgi.
  const rowIds = new Set();
  for (const rid of ids) { const r = model.byId.get(rid); if (r?.row) rowIds.add(r.row.id); }
  return { book, comp, ids, locationIds, rowIds };
}

/** Narracje tej samej księgi (wiersza) w kolejności z danych; dla rekordu księgi (canon-*) zwraca narracje jej wiersza. */
export function narrativeSiblings(model, rec) {
  if (!rec) return [];
  const category = rec.type === "narrative" ? rec.category : rec.id?.startsWith("canon-") ? rec.category : null;
  return category ? model.timelineRecords.filter((r) => r.type === "narrative" && r.category === category) : [];
}

/**
 * Kontekst narracji: jej powiązania z tłem historycznym (państwa, wydarzenia, archeologia) i źródłami,
 * bez rekordu księgi. Z niego wynika, które wiersze, warstwy i jakie okno czasu pokazać podczas wykładu.
 */
export function narrativeContext(model, rec) {
  return model.neighbors(rec.id).events.filter((e) => e.kind === "timeline" && !e.id.startsWith("canon-") && !e.id.startsWith("comp-"));
}

function matches(rec, tokens) {
  return tokens.every((t) => rec._haystack.includes(t));
}

/**
 * Zwraca:
 *   visibleTimeline  – rekordy do narysowania na osi czasu
 *   visibleIds       – Set ich id
 *   rowCounts        – Map rowId -> liczba rekordów (po filtrach czasu i wyszukiwania, bez filtra wierszy)
 *   visibleLocations – Set id miejsc widocznych na mapie
 *   selection        – { id, locationIds, eventIds } | null  (to, co ma być podświetlone)
 */
export function computeView(model, state) {
  const { from, to, enabledRows, query, selectedId, layers } = state;
  const tokens = fold(query).split(/\s+/).filter(Boolean);

  const rowCounts = new Map();
  const visibleTimeline = [];
  // layoutTimeline: te same filtry, ale BEZ okna czasu. Oś układa wiersze i pasy na jego podstawie,
  // dzięki czemu przesuwanie okna w bok nie zmienia wysokości wierszy ani liczby widocznych wierszy.
  const layoutTimeline = [];
  for (const rec of model.timelineRecords) {
    if (rec.layer && !layers.has(rec.layer)) continue;
    if (!rec.row || !matches(rec, tokens)) continue;
    const inWindow = overlaps(rec, from, to);
    if (inWindow) rowCounts.set(rec.row.id, (rowCounts.get(rec.row.id) ?? 0) + 1);
    if (!enabledRows.has(rec.row.id)) continue;
    layoutTimeline.push(rec);
    if (inWindow) visibleTimeline.push(rec);
  }
  const visibleIds = new Set(visibleTimeline.map((r) => r.id));

  // Zaznaczenie: co podświetlić na mapie i na osi
  let selection = null;
  const selected = selectedId ? model.byId.get(selectedId) : null;
  if (selected) {
    const { events, places } = model.neighbors(selected.id);
    const locationIds = new Set(places.map((p) => p.id));
    if (selected.kind === "location" || selected.geometry) locationIds.add(selected.id);
    if (selected.kind === "row") for (const ev of events) for (const p of model.neighbors(ev.id).places) locationIds.add(p.id);
    // Narracja bez własnych miejsc: mapa pokazuje miejsca jej tła historycznego, żeby nie zostawała na poprzednim widoku.
    if (selected.type === "narrative" && locationIds.size === 0) {
      for (const e of narrativeContext(model, selected)) {
        if (e.row?.groupId === "formation") continue;
        for (const p of model.neighbors(e.id).places) locationIds.add(p.id);
      }
    }
    const eventIds = new Set(events.map((e) => e.id));
    // Księga: podświetlamy cały jej zakres (narracje, powstawanie, tło historyczne i wszystkie ich miejsca).
    const scope = selected.id.startsWith("canon-") ? bookScope(model, selected.id) : null;
    if (scope) {
      for (const id of scope.ids) eventIds.add(id);
      for (const id of scope.locationIds) locationIds.add(id);
    }
    selection = { id: selected.id, locationIds, eventIds };
  }

  // Miejsce jest widoczne, jeśli: mieści się w oknie czasu ORAZ jest powiązane z jakimś
  // widocznym rekordem osi czasu (albo nie ma żadnych powiązań i nie trwa wyszukiwanie).
  const visibleLocations = new Set();
  for (const loc of model.locations) {
    if (selection?.locationIds.has(loc.id)) { visibleLocations.add(loc.id); continue; }
    // Scalony rekord (oś czasu + geometria): na mapie jest widoczny dokładnie wtedy, gdy jest widoczny na osi.
    if (loc.kind === "timeline") { if (visibleIds.has(loc.id)) visibleLocations.add(loc.id); continue; }
    if (!overlaps(loc, from, to)) continue;
    const eventLinks = [...model.related.get(loc.id)].filter((id) => model.byId.get(id).kind === "timeline");
    const relevant = eventLinks.length === 0 ? tokens.length === 0 : eventLinks.some((id) => visibleIds.has(id));
    if (relevant) visibleLocations.add(loc.id);
  }

  return { visibleTimeline, visibleIds, rowCounts, visibleLocations, selection, layoutTimeline };
}
