// Wczytuje pliki JSON z /data i buduje jeden spójny model w pamięci.
//
// Model:
//   - timelineRecords: rekordy trafiające na oś czasu (każdy ma .row i .color)
//   - locations:       rekordy z geometrią (punkt / obszar / trasa)
//   - sources:         bibliografia
//   - byId:            wszystkie rekordy po id
//   - related:         Map id -> Set id; relacje DWUSTRONNE (many-to-many) zbudowane
//                      z pól relatedLocations i relatedEvents w obu kierunkach.
//
// Dodanie wydarzenia = dopisanie rekordu do odpowiedniego pliku JSON. Nic w kodzie.
// Działa tylko przez HTTP(S) (Live Server, GitHub Pages) — fetch() nie działa z file://.

import { fold } from "./utils.js";
import { typeLabel, LAYERS } from "./labels.js";

// Pliki z rekordami osi czasu (klucz tablicy: "records"; timeline.json ma "items").
const TIMELINE_FILES = ["empires", "biblical-events", "biblical-books", "canon-books", "archaeology"];
// Pliki "świeckie": rekordy trafiają do wierszy państw, a rodzaj (warstwa) wynika z pliku.
const FILE_LAYER = { empires: "politics", archaeology: "archaeology", "canon-books": "canon" };

const LOCATION_COLORS = { city: "#1f3d38", site: "#5c4636", place: "#3a4554" };

async function fetchJson(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`Nie udało się wczytać ${path}: HTTP ${res.status}`);
  return res.json();
}

export async function loadModel(base = "data/") {
  const config = await fetchJson(`${base}timeline.json`);
  const names = [...TIMELINE_FILES, "locations", "sources"];
  const loaded = Object.fromEntries(
    await Promise.all(names.map(async (name) => [name, await fetchJson(`${base}${name}.json`)])),
  );
  // Narracje ksiąg: po jednym pliku na księgę (data/narratives/<skrót>.json), lista w timeline.json → narrativeFiles.
  const narratives = await Promise.all((config.narrativeFiles ?? []).map((name) => fetchJson(`${base}narratives/${name}.json`)));
  // Powstawanie Biblii: po jednym pliku na wiersz (data/formation/<wiersz>.json), lista w timeline.json → formationFiles.
  const formation = await Promise.all((config.formationFiles ?? []).map((name) => fetchJson(`${base}formation/${name}.json`)));
  const warnings = [];
  const warn = (msg) => { warnings.push(msg); console.warn(`[dane] ${msg}`); };

  // Wiersze i grupy osi czasu
  const rows = new Map();
  for (const group of config.groups) {
    for (const row of group.rows) rows.set(row.id, { ...row, groupId: group.id, groupName: group.name, color: group.color });
  }

  // Rekordy osi czasu
  for (const name of TIMELINE_FILES) {
    if (FILE_LAYER[name]) for (const rec of loaded[name].records) rec.layer = rec.layer ?? FILE_LAYER[name];
  }
  const layerById = new Map(LAYERS.map((l) => [l.id, l]));
  const timelineRecords = [
    ...TIMELINE_FILES.flatMap((name) => loaded[name].records),
    ...narratives.flatMap((n) => n.records),
    ...formation.flatMap((n) => n.records),
    ...(config.items ?? []),
  ];
  for (const rec of timelineRecords) {
    rec.kind = "timeline";
    rec.row = rows.get(rec.category) ?? null;
    rec.color = layerById.get(rec.layer)?.color ?? rec.row?.color ?? "#555";
    if (!rec.row) warn(`"${rec.id}": kategoria "${rec.category}" nie ma wiersza w timeline.json`);
    if (rec.startYear == null) warn(`"${rec.id}": brak startYear`);
    if (rec.endYear == null) rec.endYear = rec.startYear;
  }

  // Wiersze osi czasu jako pełnoprawne obiekty: opis, powiązane miejsca, a w relacjach wszystkie ich elementy.
  const ROW_TYPES = { political: "row-state", biblical: "row-period", formation: "row-formation" };
  const rowRecords = [...rows.values()].map((row) => {
    const children = timelineRecords.filter((r) => r.row === row);
    return {
      id: row.id, name: row.name, kind: "row", type: ROW_TYPES[row.groupId] ?? "row-book",
      category: row.groupName, color: row.color, description: row.description,
      startYear: children.length ? Math.min(...children.map((r) => r.startYear)) : null,
      endYear: children.length ? Math.max(...children.map((r) => r.endYear)) : null,
      relatedLocations: row.relatedLocations ?? [], relatedEvents: children.map((r) => r.id),
      references: row.references ?? [], row,
    };
  });

  // Miejsca
  const locations = loaded.locations.records;
  for (const loc of locations) {
    loc.kind = "location";
    loc.color = loc.color ?? LOCATION_COLORS[loc.type] ?? "#6a6156";
  }

  // Bibliografia
  const sources = loaded.sources.records;
  for (const s of sources) s.kind = "source";

  // Indeks po id
  const byId = new Map();
  for (const rec of [...timelineRecords, ...rowRecords, ...locations, ...sources]) {
    if (byId.has(rec.id)) warn(`zduplikowane id "${rec.id}"`);
    byId.set(rec.id, rec);
  }

  // Relacje dwustronne
  const related = new Map([...byId.keys()].map((id) => [id, new Set()]));
  // Narracja jest zawsze powiązana ze swoją księgą (wiersz "bk-rdz" ↔ rekord księgi "canon-rdz").
  for (const rec of timelineRecords) {
    const book = rec.type === "narrative" && rec.category?.startsWith("bk-") ? byId.get(`canon-${rec.category.slice(3)}`) : null;
    if (book) { related.get(rec.id).add(book.id); related.get(book.id).add(rec.id); }
  }
  for (const rec of [...timelineRecords, ...rowRecords, ...locations]) {
    for (const field of ["relatedLocations", "relatedEvents"]) {
      for (const otherId of rec[field] ?? []) {
        if (!byId.has(otherId)) { warn(`"${rec.id}".${field}: nieistniejące id "${otherId}"`); continue; }
        if (otherId === rec.id) continue;
        related.get(rec.id).add(otherId);
        related.get(otherId).add(rec.id);
      }
    }
  }

  // Tekst do wyszukiwania (bez polskich znaków i wielkości liter)
  for (const rec of [...timelineRecords, ...locations]) {
    rec._haystack = fold([
      rec.name, rec.description, rec.historicalSignificance, rec.biblicalSignificance, rec.passage, rec.ancientContext, rec.compositionNote,
      ...Object.values(rec.fulfillment ?? {}), ...(rec.teaching ?? []),
      ...(rec.typology ?? []).flatMap((t) => [t.type, t.antitype, t.nt]),
      rec.tradition, rec.dating, rec.languageGenre, rec.structure, rec.sourcesNote, rec.witnesses, rec.canonicity, rec.debates,
      rec.culture, rec.language, rec.region, typeLabel(rec.type), rec.row?.name, rec.row?.groupName, rec.category, layerById.get(rec.layer)?.name, rec.section, rec.abbr,
    ].filter(Boolean).join(" "));
  }

  const neighbors = (id) => {
    const out = { events: [], places: [] };
    for (const otherId of related.get(id) ?? []) {
      const other = byId.get(otherId);
      if (other.kind === "location" || other.geometry) out.places.push(other);
      if (other.kind === "timeline" || other.kind === "row") out.events.push(other);
    }
    const byStart = (a, b) => (a.startYear ?? 0) - (b.startYear ?? 0);
    out.events.sort(byStart);
    return out;
  };

  // Rekordy osi czasu z polem "geometry" (scalone duplikaty: państwo + jego obszar, stanowisko + jego miejsce, wydarzenie + trasa)
  // są jednocześnie miejscami na mapie. To ten sam obiekt: jedno id, jeden opis, jedne powiązania.
  const mapPlaces = [...locations, ...timelineRecords.filter((r) => r.geometry)];

  return { layers: LAYERS, config, groups: config.groups, rows, timelineRecords, locations: mapPlaces, sources, byId, related, neighbors, warnings };
}
