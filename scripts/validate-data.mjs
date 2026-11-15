// Walidacja plików JSON: uruchom `node scripts/validate-data.mjs` (z katalogu głównego repozytorium).
// Sprawdza: unikalność id, istnienie odwołań, kategorie z wierszami osi czasu, daty i geometrię.
// Kod wyjścia 1 przy błędach — można podpiąć do CI.

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const dir = join(dirname(fileURLToPath(import.meta.url)), "..", "data");
const read = (name) => JSON.parse(readFileSync(join(dir, `${name}.json`), "utf8"));

const timelineFiles = ["empires", "biblical-events", "biblical-books", "archaeology", "cultures", "languages"];
const config = read("timeline");
const rows = new Set(config.groups.flatMap((g) => g.rows.map((r) => r.id)));
const { min, max } = config.range;

const errors = [];
const warns = [];
const ids = new Map(); // id -> plik

const sets = {
  ...Object.fromEntries(timelineFiles.map((f) => [f, read(f).records])),
  "timeline (items)": config.items ?? [],
  locations: read("locations").records,
  sources: read("sources").records,
};

for (const [file, records] of Object.entries(sets)) {
  for (const r of records) {
    const where = `${file}: "${r.id}"`;
    for (const key of ["id", "name", "type", "category", "description"]) {
      if (!r[key]) errors.push(`${where} — brak pola ${key}`);
    }
    if (ids.has(r.id)) errors.push(`${where} — duplikat id (też w ${ids.get(r.id)})`);
    ids.set(r.id, file);
  }
}

for (const [file, records] of Object.entries(sets)) {
  for (const r of records) {
    const where = `${file}: "${r.id}"`;
    for (const field of ["relatedLocations", "relatedEvents"]) {
      if (!Array.isArray(r[field])) { warns.push(`${where} — brak tablicy ${field}`); continue; }
      for (const ref of r[field]) if (!ids.has(ref)) errors.push(`${where}.${field} — nieistniejące id "${ref}"`);
    }
    for (const ref of r.references ?? []) {
      // 'references' może zawierać id źródeł albo zwykły tekst; id wyglądające jak id rekordu, ale nieistniejące, to zwykle literówka
      if (/^[a-z0-9]+(-[a-z0-9]+)+$/.test(ref) && !ids.has(ref)) warns.push(`${where}.references — "${ref}" wygląda jak id, ale nie istnieje`);
    }

    if (timelineFiles.includes(file) || file === "timeline (items)") {
      if (!rows.has(r.category)) errors.push(`${where} — kategoria "${r.category}" nie ma wiersza w timeline.json`);
      if (typeof r.startYear !== "number") errors.push(`${where} — startYear musi być liczbą`);
      else if (r.endYear != null && r.endYear < r.startYear) errors.push(`${where} — endYear < startYear`);
      if (r.startYear > max || (r.endYear ?? r.startYear) < min) warns.push(`${where} — poza zakresem suwaka (${min}…${max}), nigdy nie będzie widoczny`);
      if (!["established", "probable", "approximate", "disputed"].includes(r.confidence)) warns.push(`${where} — nieznana wartość confidence "${r.confidence}"`);
    }

    if (file === "locations") {
      const g = r.geometry;
      if (!g || !["point", "area", "route"].includes(g.kind)) errors.push(`${where} — zła geometria`);
      else {
        const pts = g.kind === "point" ? [g.coords] : g.coords;
        const minPts = { point: 1, area: 3, route: 2 }[g.kind];
        if (pts.length < minPts) errors.push(`${where} — za mało punktów geometrii`);
        for (const p of pts) if (!Array.isArray(p) || p.length !== 2 || Math.abs(p[0]) > 90 || Math.abs(p[1]) > 180) errors.push(`${where} — zła współrzędna ${JSON.stringify(p)}`);
      }
    }
  }
}

const total = [...ids.keys()].length;
console.log(`Sprawdzono ${total} rekordów w ${Object.keys(sets).length} zbiorach.`);
for (const w of warns) console.warn(`  ostrzeżenie: ${w}`);
for (const e of errors) console.error(`  BŁĄD: ${e}`);
if (errors.length) { console.error(`\n${errors.length} błędów.`); process.exit(1); }
console.log(warns.length ? `OK (${warns.length} ostrzeżeń).` : "OK.");
