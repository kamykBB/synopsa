// Walidacja plików danych: `node scripts/validate-data.mjs` (z katalogu głównego repozytorium), używana też w CI.
// Błędy (kod wyjścia 1): brak pól wymaganych, duplikaty id, odwołania do nieistniejących rekordów, kategoria bez wiersza osi,
// odwrócone lata, zła geometria, niepoprawny JSON. Ostrzeżenia: plik nie jest w formacie kanonicznym edytora.
// Odpowiednik bez Node: scripts/audit.ps1 (PowerShell, więcej uwag). Reguły edytora: editor/validate.js.

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { serializeFile } from "../editor/serialize.js";

const dir = join(dirname(fileURLToPath(import.meta.url)), "..", "data");
const errors = [];
const warns = [];

function readFile(name) {
  const text = readFileSync(join(dir, `${name}.json`), "utf8");
  try { return { text, data: JSON.parse(text) }; } catch (e) { errors.push(`${name}.json: niepoprawny JSON (${e.message})`); return null; }
}

const config = readFile("timeline")?.data;
if (!config) { console.error(errors.join("\n")); process.exit(1); }

const names = ["empires", "archaeology", "biblical-events", "biblical-books", "canon-books", "locations", "sources",
  ...(config.narrativeFiles ?? []).map((n) => `narratives/${n}`), ...(config.formationFiles ?? []).map((n) => `formation/${n}`)];
const rows = new Set(config.groups.flatMap((g) => g.rows.map((r) => r.id)));
const { min, max } = config.range;
const KINDS = { point: 1, area: 3, route: 2 };
const isNum = (v) => typeof v === "number" && Number.isFinite(v);

const sets = new Map();
for (const name of names) {
  const f = readFile(name);
  if (!f) continue;
  sets.set(name, f.data.records ?? []);
  if (f.text !== serializeFile(f.data)) warns.push(`${name}.json: format inny niż kanoniczny (edytor: Narzędzia → „Znormalizuj format plików”)`);
}

const ids = new Map();
for (const row of rows) ids.set(row, "timeline.json (wiersz osi)");
for (const [file, records] of sets) {
  for (const r of records) {
    const where = `${file}: "${r.id}"`;
    for (const key of ["id", "name", "type", "category", "description"]) if (!r[key]) errors.push(`${where}: brak pola ${key}`);
    if (ids.has(r.id)) errors.push(`${where}: duplikat id (też w ${ids.get(r.id)})`);
    ids.set(r.id, file);
  }
}

for (const [file, records] of sets) {
  const place = file === "locations" || file === "sources";
  for (const r of records) {
    const where = `${file}: "${r.id}"`;
    if (!place && !rows.has(r.category)) errors.push(`${where}: category "${r.category}" nie ma wiersza w timeline.json`);
    if (isNum(r.startYear) && isNum(r.endYear) && r.startYear > r.endYear) errors.push(`${where}: startYear > endYear`);
    for (const k of ["startYear", "endYear"]) if (isNum(r[k]) && (r[k] < min || r[k] > max)) warns.push(`${where}: ${k} ${r[k]} poza zakresem osi`);
    for (const field of ["relatedLocations", "relatedEvents"]) {
      for (const other of r[field] ?? []) if (!ids.has(other)) errors.push(`${where}: ${field} wskazuje nieistniejące id "${other}"`);
    }
    for (const ref of r.references ?? []) if (/^(src|bib)-/.test(ref) && !ids.has(ref)) warns.push(`${where}: references "${ref}" wygląda na id, ale go nie ma`);
    if (r.geometry) {
      const g = r.geometry;
      const need = KINDS[g.kind];
      const ok = need && (g.kind === "point"
        ? Array.isArray(g.coords) && g.coords.length === 2 && g.coords.every(isNum)
        : Array.isArray(g.coords) && g.coords.length >= need && g.coords.every((p) => Array.isArray(p) && p.length === 2 && p.every(isNum)));
      if (!ok) errors.push(`${where}: niepoprawna geometria`);
    }
  }
}
for (const row of config.groups.flatMap((g) => g.rows)) {
  for (const other of row.relatedLocations ?? []) if (!ids.has(other)) errors.push(`timeline.json: wiersz "${row.id}" wskazuje nieistniejące miejsce "${other}"`);
}

const total = [...sets.values()].reduce((n, l) => n + l.length, 0);
for (const w of warns) console.warn(`UWAGA  ${w}`);
for (const e of errors) console.error(`BŁĄD   ${e}`);
console.log(`Rekordów: ${total} w ${sets.size} plikach; błędy: ${errors.length}, uwagi: ${warns.length}.`);
process.exit(errors.length ? 1 : 0);
